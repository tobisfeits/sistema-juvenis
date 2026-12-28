-- Executar uma vez. Migração atômica; histórico existente permanece em Pré-adolescentes.
begin;
set local lock_timeout = '8s';
lock table public.juvenis, public.avaliacoes, public.premiacoes, public.visitantes,
  public.visitas_presencas, public.planejamentos_aula, public.profiles in access exclusive mode;
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
create table privado.backup_salas as
select now() as criado_em, jsonb_build_object(
  'juvenis',(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.juvenis t),
  'avaliacoes',(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.avaliacoes t),
  'premiacoes',(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.premiacoes t),
  'visitantes',(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.visitantes t),
  'visitas_presencas',(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.visitas_presencas t),
  'planejamentos_aula',(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.planejamentos_aula t)
) as dados;
alter table privado.backup_salas enable row level security;
revoke all on privado.backup_salas from public, anon, authenticated;

create table public.salas (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(trim(nome)) between 2 and 80),
  categoria text not null check (categoria in ('pre-adolescentes','adolescentes'))
);
create table public.administradores (
  professor_id uuid primary key references public.profiles(id) on delete cascade
);
create table public.salas_professores (
  sala_id uuid not null references public.salas(id),
  professor_id uuid not null references public.profiles(id) on delete cascade,
  primary key (sala_id, professor_id)
);
create index salas_professores_professor on public.salas_professores(professor_id, sala_id);
insert into public.salas(id,nome,categoria) values
 ('10000000-0000-4000-8000-000000000001','Pré-adolescentes','pre-adolescentes'),
 ('10000000-0000-4000-8000-000000000002','Adolescentes','adolescentes');
insert into public.administradores values ('47542325-ed3c-4bf4-85d6-6132f9947757');
insert into public.salas_professores(sala_id,professor_id)
 select '10000000-0000-4000-8000-000000000001'::uuid,id from public.profiles
 where id in ('47542325-ed3c-4bf4-85d6-6132f9947757','afcb5075-113b-4b3a-83ba-e6475c6833f8');

-- Consultas internas de autorização: sem argumentos de usuário; nunca usam user_metadata.
create function privado.eh_admin() returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and exists(select 1 from public.administradores where professor_id=auth.uid());
$$;
create function privado.acessa_sala(sala uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and (privado.eh_admin() or exists(select 1 from public.salas_professores where professor_id=auth.uid() and sala_id=sala));
$$;
create function privado.mesma_equipe(professor uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and (professor=auth.uid() or privado.eh_admin() or exists(
  select 1 from public.salas_professores meu join public.salas_professores outro on outro.sala_id=meu.sala_id
  where meu.professor_id=auth.uid() and outro.professor_id=professor));
$$;
revoke all on all functions in schema privado from public, anon, authenticated;
grant usage on schema privado to authenticated;
grant execute on function privado.eh_admin(), privado.acessa_sala(uuid), privado.mesma_equipe(uuid) to authenticated;

do $$ declare t text; p record; begin
 foreach t in array array['juvenis','avaliacoes','premiacoes','visitantes','visitas_presencas','planejamentos_aula'] loop
  execute format('alter table public.%I add column sala_id uuid not null default %L references public.salas(id)',t,'10000000-0000-4000-8000-000000000001');
  execute format('create index %I on public.%I(sala_id)',t||'_sala_idx',t);
 end loop;
 -- As políticas antigas permitiam acesso global; todas são substituídas dentro da transação.
 for p in select tablename,policyname from pg_policies where schemaname='public' and tablename in
 ('juvenis','avaliacoes','premiacoes','visitantes','visitas_presencas','planejamentos_aula','profiles','equipe_aulas') loop
  execute format('drop policy %I on public.%I',p.policyname,p.tablename);
 end loop;
 foreach t in array array['juvenis','avaliacoes','premiacoes','visitantes','visitas_presencas','planejamentos_aula'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update on public.%I to authenticated',t);
  execute format('create policy sala_le on public.%I for select to authenticated using (privado.acessa_sala(sala_id))',t);
  execute format('create policy sala_insere on public.%I for insert to authenticated with check (privado.acessa_sala(sala_id))',t);
  execute format('create policy sala_atualiza on public.%I for update to authenticated using (privado.acessa_sala(sala_id)) with check (privado.acessa_sala(sala_id))',t);
 end loop;
end $$;
grant delete on public.visitas_presencas to authenticated;
create policy sala_remove_visita on public.visitas_presencas for delete to authenticated using (privado.acessa_sala(sala_id));
revoke all on public.equipe_aulas, public.participantes from public,anon,authenticated;
alter table public.participantes enable row level security;

alter table public.juvenis drop constraint uq_juvenis_nome;
alter table public.juvenis add unique (sala_id,nome), add unique(sala_id,id);
alter table public.visitantes add unique(sala_id,id);
alter table public.avaliacoes drop constraint avaliacoes_juvenil_id_fkey1;
alter table public.avaliacoes add foreign key(sala_id,juvenil_id) references public.juvenis(sala_id,id);
alter table public.premiacoes drop constraint premiacoes_juvenil_id_fkey;
alter table public.premiacoes add foreign key(sala_id,juvenil_id) references public.juvenis(sala_id,id);
alter table public.visitas_presencas drop constraint visitas_presencas_visitante_id_fkey;
alter table public.visitas_presencas add foreign key(sala_id,visitante_id) references public.visitantes(sala_id,id) on delete cascade;
alter table public.planejamentos_aula drop constraint planejamentos_aula_pkey,
 drop constraint planejamentos_aula_professor_id_fkey, drop constraint planejamentos_aula_apoio_id_fkey;
alter table public.planejamentos_aula add primary key(sala_id,data_aula),
 add foreign key(professor_id) references public.profiles(id) on delete set null,
 add foreign key(apoio_id) references public.profiles(id) on delete set null;
do $$ declare c text; begin
 foreach c in array array['recepcao_id','oracao_id','missoes_id','revisao_id','acolhimento_id'] loop
  execute format('alter table public.planejamentos_aula drop constraint %I','planejamentos_aula_'||c||'_fkey');
  execute format('alter table public.planejamentos_aula add foreign key(sala_id,%I) references public.juvenis(sala_id,id)',c);
 end loop;
end $$;

create function public.manter_sala_registro() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if new.sala_id <> old.sala_id then raise exception 'A sala de um registro histórico não pode ser alterada'; end if;
 return new;
end $$;
revoke all on function public.manter_sala_registro() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['juvenis','avaliacoes','premiacoes','visitantes','visitas_presencas','planejamentos_aula'] loop
  execute format('create trigger manter_sala before update on public.%I for each row execute function public.manter_sala_registro()',t);
 end loop;
end $$;
create or replace function public.validar_revisao_aula() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if TG_OP='UPDATE' and (new.data_aula<>old.data_aula or new.sala_id<>old.sala_id or new.versao<>old.versao+1) then raise exception 'Revisão inválida do planejamento'; end if;
 if TG_OP='INSERT' and new.versao<>1 then raise exception 'A revisão inicial deve ser 1'; end if;
 if new.professor_id is not null and not exists(select 1 from public.salas_professores where sala_id=new.sala_id and professor_id=new.professor_id) then raise exception 'Professor fora da equipe desta sala'; end if;
 if new.apoio_id is not null and not exists(select 1 from public.salas_professores where sala_id=new.sala_id and professor_id=new.apoio_id) then raise exception 'Apoio fora da equipe desta sala'; end if;
 new.atualizado_por:=auth.uid(); new.atualizado_em:=now(); return new;
end $$;

alter table public.profiles enable row level security;
revoke all on public.profiles from public,anon,authenticated;
grant select on public.profiles to authenticated;
grant update(nome,username,must_change_password,ultimo_login) on public.profiles to authenticated;
create policy perfil_equipe on public.profiles for select to authenticated using (privado.mesma_equipe(id));
create policy perfil_proprio on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));

alter table public.salas enable row level security;
alter table public.administradores enable row level security;
alter table public.salas_professores enable row level security;
revoke all on public.salas,public.administradores,public.salas_professores from public,anon,authenticated;
grant select on public.administradores to authenticated;
grant select,insert,update on public.salas to authenticated;
grant select,insert,delete on public.salas_professores to authenticated;
create policy admin_proprio on public.administradores for select to authenticated using (professor_id=(select auth.uid()));
create policy salas_autorizadas on public.salas for select to authenticated using (privado.acessa_sala(id));
create policy admin_cria_sala on public.salas for insert to authenticated with check ((select privado.eh_admin()));
create policy admin_edita_sala on public.salas for update to authenticated using ((select privado.eh_admin())) with check ((select privado.eh_admin()));
create policy equipe_da_sala on public.salas_professores for select to authenticated using (privado.acessa_sala(sala_id));
create policy admin_vincula on public.salas_professores for insert to authenticated with check ((select privado.eh_admin()));
create policy admin_desvincula on public.salas_professores for delete to authenticated using ((select privado.eh_admin()));
-- A função é usada apenas pelo trigger de criação de perfis, nunca como RPC pública.
revoke all on function public.handle_new_user() from public,anon,authenticated;

-- Sem perda nem alteração dos valores anteriores, exceto a coluna nova.
do $$ declare t text; diferentes integer; begin
 foreach t in array array['juvenis','avaliacoes','premiacoes','visitantes','visitas_presencas','planejamentos_aula'] loop
  execute format('select count(*) from ((select to_jsonb(x)-''sala_id'' as r from public.%I x except select value from privado.backup_salas b, jsonb_array_elements(b.dados->%L)) union all (select value from privado.backup_salas b,jsonb_array_elements(b.dados->%L) except select to_jsonb(x)-''sala_id'' from public.%I x)) d',t,t,t,t) into diferentes;
  if diferentes<>0 then raise exception 'Histórico divergente em %',t; end if;
 end loop;
end $$;
notify pgrst,'reload schema';
commit;
