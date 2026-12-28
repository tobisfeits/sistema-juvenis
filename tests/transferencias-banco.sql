-- Executar como postgres após database/transferencia-alunos.sql. Tudo é revertido.
begin;
insert into public.juvenis(id,nome,aniversario_dia,aniversario_mes,sala_id) overriding system value values
 (-2801,'Transferência teste aluno',2,3,'10000000-0000-4000-8000-000000000001'),
 (-2805,'Colisão teste aluno',5,6,'10000000-0000-4000-8000-000000000001'),
 (-2806,'Colisão teste aluno',7,8,'10000000-0000-4000-8000-000000000002');
insert into public.avaliacoes(id,juvenil_id,data_avaliacao,presenca,biblia,sala_id) overriding system value values
 (-2802,-2801,'2026-12-26',true,false,'10000000-0000-4000-8000-000000000001'),
 (-2803,-2801,'2027-01-02',false,true,'10000000-0000-4000-8000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='47542325-ed3c-4bf4-85d6-6132f9947757';
do $$ declare r jsonb; destino bigint; pessoa uuid; begin
 r:=public.transferir_aluno(-2801,'10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002');
 destino:=(r->>'novo_id')::bigint;
 select pessoa_id into pessoa from public.juvenis where id=-2801;
 if (select ativo from public.juvenis where id=-2801) is not false then raise exception 'Origem não foi inativada'; end if;
 if not exists(select 1 from public.juvenis where id=destino and ativo=true and pessoa_id=pessoa and aniversario_dia=2 and aniversario_mes=3) then raise exception 'Destino ou aniversário divergente'; end if;
 if (select count(*) from public.avaliacoes where juvenil_id=-2801 and sala_id='10000000-0000-4000-8000-000000000001')<>2 then raise exception 'Histórico foi movido'; end if;
 if exists(select 1 from public.avaliacoes where juvenil_id=destino) then raise exception 'Pontos indevidamente copiados'; end if;
 if not exists(select 1 from public.transferencias_alunos where origem_id=-2801 and destino_id=destino and realizado_por=auth.uid()) then raise exception 'Auditoria ausente'; end if;
 r:=public.transferir_aluno(destino,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001');
 if (r->>'novo_id')::bigint<>-2801 then raise exception 'Retorno não reutilizou matrícula'; end if;
 if (select count(*) from public.juvenis where pessoa_id=pessoa)<>2 then raise exception 'Matrículas duplicadas'; end if;
 if (select count(*) from public.juvenis where pessoa_id=pessoa and ativo is not false)<>1 then raise exception 'Mais de uma matrícula ativa'; end if;
 begin
  perform public.transferir_aluno(destino,'10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001');
  raise exception 'Repetição indevida';
 exception when raise_exception then if sqlerrm not like 'Este aluno não está mais ativo%' then raise; end if; end;
 begin
  perform public.transferir_aluno(-2801,'10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001');
  raise exception 'Mesma sala indevida';
 exception when raise_exception then if sqlerrm not like 'Escolha uma sala de destino%' then raise; end if; end;
 begin
  update public.juvenis set ativo=true where id=destino;
  raise exception 'Reativação de matrícula transferida indevida';
 exception when unique_violation then null; end;
 begin
  perform public.transferir_aluno(-2805,'10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002');
  raise exception 'Colisão não bloqueada';
 exception when unique_violation then null; end;
 if (select ativo from public.juvenis where id=-2805) is not true then raise exception 'Falha deixou transferência parcial'; end if;
 if (select count(*) from public.transferencias_alunos where pessoa_id=pessoa)<>2 then raise exception 'Repetição alterou auditoria'; end if;
end $$;
set local request.jwt.claim.sub='afcb5075-113b-4b3a-83ba-e6475c6833f8';
do $$ begin
 begin perform public.transferir_aluno(-2801,'10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002'); raise exception 'Professor transferiu'; exception when insufficient_privilege then null; end;
 begin update public.juvenis set pessoa_id=gen_random_uuid() where id=-2801; raise exception 'Professor alterou identidade'; exception when insufficient_privilege then null; end;
 if exists(select 1 from public.transferencias_alunos) then raise exception 'Professor leu auditoria administrativa'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.transferir_aluno(-2801,'10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002'); raise exception 'Anônimo transferiu'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'Transferência, retorno, histórico, aniversários, auditoria, repetição, colisão, professor e anônimo aprovados' resultado;
