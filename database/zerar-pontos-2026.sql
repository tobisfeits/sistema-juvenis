-- Operação solicitada por Tobias: critérios de teste de 2026 passam a valer zero.
-- Não exclui alunos, matrículas nem altera qualquer lançamento de 2027.
begin;
lock table public.avaliacoes,public.premiacoes in share row exclusive mode;
create temporary table conferencias_2027 on commit drop as select jsonb_build_object(
 'avaliacoes',(select coalesce(jsonb_agg(to_jsonb(a) order by a.id),'[]') from public.avaliacoes a where data_avaliacao>='2027-01-01'),
 'premiacoes',(select coalesce(jsonb_agg(to_jsonb(p) order by p.id),'[]') from public.premiacoes p where ano>=2027)
) dados;
update public.avaliacoes set presenca=false,pontualidade=false,participacao=false,
 estudo_licao=false,verso_aureo=false,biblia=false,
 atualizado_por='47542325-ed3c-4bf4-85d6-6132f9947757',atualizado_em=now()
 where data_avaliacao>='2026-01-01' and data_avaliacao<'2027-01-01';
update public.premiacoes set entregue=false,data_entrega=null,responsavel=null where ano=2026;
do $$ declare depois jsonb; begin
 select jsonb_build_object(
 'avaliacoes',(select coalesce(jsonb_agg(to_jsonb(a) order by a.id),'[]') from public.avaliacoes a where data_avaliacao>='2027-01-01'),
 'premiacoes',(select coalesce(jsonb_agg(to_jsonb(p) order by p.id),'[]') from public.premiacoes p where ano>=2027)
 ) into depois;
 if depois<>(select dados from conferencias_2027) then raise exception 'Dados de 2027 divergentes'; end if;
 if exists(select 1 from public.avaliacoes where data_avaliacao>='2026-01-01' and data_avaliacao<'2027-01-01' and (presenca or pontualidade or participacao or estudo_licao or verso_aureo or biblia)) then raise exception 'Pontuação de 2026 não foi zerada'; end if;
end $$;
commit;
