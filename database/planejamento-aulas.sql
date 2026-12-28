-- Planejamento compartilhado da classe; executar uma vez antes de publicar a interface.
begin;
create table public.equipe_aulas (
  professor_id uuid primary key references public.profiles(id) on delete cascade
);
alter table public.equipe_aulas enable row level security;
revoke all on public.equipe_aulas from anon, authenticated;
grant select on public.equipe_aulas to authenticated;
create policy equipe_ve_proprio_acesso on public.equipe_aulas for select to authenticated
  using (professor_id = (select auth.uid()));
-- Somente a equipe já cadastrada recebe acesso. Criar um perfil não concede essa permissão.
insert into public.equipe_aulas(professor_id) select id from public.profiles;

create table public.planejamentos_aula (
  data_aula date primary key check (extract(isodow from data_aula) = 6),
  professor_id uuid references public.equipe_aulas(professor_id) on delete set null,
  apoio_id uuid references public.equipe_aulas(professor_id) on delete set null,
  objetivo text not null default '' check (char_length(objetivo) <= 2000),
  materiais text not null default '' check (char_length(materiais) <= 4000),
  atividades text not null default '' check (char_length(atividades) <= 8000),
  recepcao_id bigint references public.juvenis(id) on delete set null,
  oracao_id bigint references public.juvenis(id) on delete set null,
  missoes_id bigint references public.juvenis(id) on delete set null,
  revisao_id bigint references public.juvenis(id) on delete set null,
  acolhimento_id bigint references public.juvenis(id) on delete set null,
  preparado boolean not null default false,
  versao integer not null default 1 check (versao > 0),
  atualizado_por uuid references auth.users(id) on delete set null,
  atualizado_em timestamptz not null default now()
);
alter table public.planejamentos_aula enable row level security;
revoke all on public.planejamentos_aula from anon, authenticated;
grant select, insert, update on public.planejamentos_aula to authenticated;
-- Os planos pertencem à equipe desta classe e podem ser revisados por seus professores.
create policy equipe_le_planos on public.planejamentos_aula for select to authenticated
  using (exists (select 1 from public.equipe_aulas e where e.professor_id = (select auth.uid())));
create policy equipe_cria_planos on public.planejamentos_aula for insert to authenticated
  with check (atualizado_por = (select auth.uid()) and exists (select 1 from public.equipe_aulas e where e.professor_id = (select auth.uid())));
create policy equipe_atualiza_planos on public.planejamentos_aula for update to authenticated
  using (exists (select 1 from public.equipe_aulas e where e.professor_id = (select auth.uid())))
  with check (atualizado_por = (select auth.uid()) and exists (select 1 from public.equipe_aulas e where e.professor_id = (select auth.uid())));

create function public.validar_revisao_aula() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if TG_OP = 'UPDATE' and (NEW.data_aula <> OLD.data_aula or NEW.versao <> OLD.versao + 1) then
    raise exception 'Revisão inválida do planejamento';
  end if;
  if TG_OP = 'INSERT' and NEW.versao <> 1 then raise exception 'A revisão inicial deve ser 1'; end if;
  NEW.atualizado_por := auth.uid();
  NEW.atualizado_em := now();
  return NEW;
end $$;
revoke all on function public.validar_revisao_aula() from public, anon, authenticated;
create trigger validar_revisao_aula before insert or update on public.planejamentos_aula for each row execute function public.validar_revisao_aula();
commit;
