-- Aplicar uma vez após salas.sql. Não transfere nenhum aluno automaticamente.
begin;
alter table public.juvenis add column pessoa_id uuid not null default gen_random_uuid(),
 add column transferido_para uuid references public.salas(id);
alter table public.juvenis add unique(sala_id,pessoa_id);
create unique index uma_matricula_ativa_por_aluno on public.juvenis(pessoa_id) where ativo is not false;

create table public.transferencias_alunos (
 id uuid primary key default gen_random_uuid(),
 pessoa_id uuid not null,
 origem_id bigint not null references public.juvenis(id),
 destino_id bigint not null references public.juvenis(id),
 sala_origem uuid not null references public.salas(id),
 sala_destino uuid not null references public.salas(id),
 realizado_por uuid not null references public.profiles(id),
 realizado_em timestamptz not null default now(),
 check (sala_origem<>sala_destino), check(origem_id<>destino_id)
);
alter table public.transferencias_alunos enable row level security;
revoke all on public.transferencias_alunos from public,anon,authenticated;
grant select on public.transferencias_alunos to authenticated;
create policy administrador_le_transferencias on public.transferencias_alunos for select to authenticated using((select privado.eh_admin()));
create index transferencias_pessoa_data on public.transferencias_alunos(pessoa_id,realizado_em);

-- Somente a operação interna pode definir identidade e estado de transferência.
revoke insert,update on public.juvenis from authenticated;
grant insert(nome,nascimento,aniversario_dia,aniversario_mes,ativo,sala_id) on public.juvenis to authenticated;
grant update(nome,nascimento,aniversario_dia,aniversario_mes,ativo,sala_id) on public.juvenis to authenticated;
create function public.manter_identidade_aluno() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.pessoa_id<>old.pessoa_id then raise exception 'A identidade do aluno não pode ser alterada'; end if;
 return new;
end $$;
revoke all on function public.manter_identidade_aluno() from public,anon,authenticated;
create trigger manter_identidade before update on public.juvenis for each row execute function public.manter_identidade_aluno();

-- Privilégio restrito à transação de transferência: autenticação e administração são
-- verificadas antes de consultar aluno, sala ou identidade. Nenhum SQL dinâmico.
create function privado.transferir_aluno(p_aluno_id bigint,p_sala_origem uuid,p_sala_destino uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare origem public.juvenis%rowtype; destino public.juvenis%rowtype; evento uuid;
begin
 if not privado.eh_admin() then raise exception 'Somente o administrador pode transferir alunos' using errcode='42501'; end if;
 if p_sala_origem is null or p_sala_destino is null or p_sala_origem=p_sala_destino then raise exception 'Escolha uma sala de destino diferente'; end if;
 select * into origem from public.juvenis where id=p_aluno_id and sala_id=p_sala_origem for update;
 if not found then raise exception 'Aluno não encontrado na sala de origem. Recarregue a lista'; end if;
 if origem.ativo is false then raise exception 'Este aluno não está mais ativo nesta sala. Recarregue a lista'; end if;
 if not exists(select 1 from public.salas where id=p_sala_destino) then raise exception 'Sala de destino não encontrada'; end if;
 select * into destino from public.juvenis where sala_id=p_sala_destino and pessoa_id=origem.pessoa_id for update;
 if found and destino.ativo is not false then raise exception 'O aluno já está ativo na sala de destino'; end if;
 update public.juvenis set ativo=false,transferido_para=p_sala_destino where id=origem.id;
 if destino.id is null then
  insert into public.juvenis(nome,nascimento,aniversario_dia,aniversario_mes,ativo,sala_id,pessoa_id)
   values(origem.nome,origem.nascimento,origem.aniversario_dia,origem.aniversario_mes,true,p_sala_destino,origem.pessoa_id)
   returning * into destino;
 else
  update public.juvenis set ativo=true,transferido_para=null,nome=origem.nome,nascimento=origem.nascimento,
   aniversario_dia=origem.aniversario_dia,aniversario_mes=origem.aniversario_mes
   where id=destino.id returning * into destino;
 end if;
 insert into public.transferencias_alunos(pessoa_id,origem_id,destino_id,sala_origem,sala_destino,realizado_por)
  values(origem.pessoa_id,origem.id,destino.id,p_sala_origem,p_sala_destino,auth.uid()) returning id into evento;
 return jsonb_build_object('transferencia_id',evento,'aluno_id',origem.id,'novo_id',destino.id,'nome',destino.nome,'sala_destino',p_sala_destino);
exception when unique_violation then
 raise exception 'Já existe um cadastro com esse nome na sala de destino ou uma matrícula ativa para este aluno' using errcode='23505';
end $$;
revoke all on function privado.transferir_aluno(bigint,uuid,uuid) from public,anon,authenticated;
grant execute on function privado.transferir_aluno(bigint,uuid,uuid) to authenticated;
create function public.transferir_aluno(p_aluno_id bigint,p_sala_origem uuid,p_sala_destino uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select privado.transferir_aluno(p_aluno_id,p_sala_origem,p_sala_destino);
$$;
revoke all on function public.transferir_aluno(bigint,uuid,uuid) from public,anon,authenticated;
grant execute on function public.transferir_aluno(bigint,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
