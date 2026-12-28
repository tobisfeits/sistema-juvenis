import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import ts from 'typescript';
const arquivo = new URL('../lib/cliente-sala.ts', import.meta.url);
const modulo = new Module(arquivo.pathname);
modulo._compile(ts.transpileModule(fs.readFileSync(arquivo,'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, arquivo.pathname);
const { clienteDaSala, TABELAS_DA_SALA } = modulo.exports;

function preparar(sala) {
  const chamadas=[];
  const filtro={eq:(...args)=>{chamadas.push(['eq',...args]);return filtro;}};
  const cliente={auth:{identidade:true},from:tabela=>Object.fromEntries(['select','insert','upsert','update','delete'].map(op=>[op,(...args)=>{chamadas.push([tabela,op,...args]);return filtro;}]))};
  return {db:clienteDaSala(cliente,sala),chamadas,cliente};
}
test('leituras e alterações das seis tabelas sempre carregam a sala selecionada',()=>{
  for(const tabela of TABELAS_DA_SALA){
    for(const op of ['select','update','delete']){
      const {db,chamadas}=preparar('sala-a');
      db.from(tabela)[op](...(op==='update'?[{nome:'Aluno'}]:[]));
      assert.deepEqual(chamadas.at(-1),['eq','sala_id','sala-a']);
    }
  }
});
test('inserção e upsert em lote não aceitam sobrescrever a sala pelo payload',()=>{
  const {db,chamadas}=preparar('sala-a');
  const opcoes={onConflict:'data_avaliacao,juvenil_id',ignoreDuplicates:true};
  db.from('avaliacoes').upsert([{juvenil_id:1,sala_id:'sala-b'},{juvenil_id:2}],opcoes);
  assert.deepEqual(chamadas[0],['avaliacoes','upsert',[{juvenil_id:1,sala_id:'sala-a'},{juvenil_id:2,sala_id:'sala-a'}],opcoes]);
  db.from('juvenis').insert({nome:'Mesmo nome',sala_id:'sala-b'});
  assert.equal(chamadas[1][2].sala_id,'sala-a');
});
test('clientes de duas salas preservam seu escopo mesmo com operações intercaladas',()=>{
  const a=preparar('a'),b=preparar('b');
  a.db.from('planejamentos_aula').select('*');b.db.from('planejamentos_aula').select('*');
  a.db.from('avaliacoes').update({presenca:true});
  assert.equal(a.chamadas.at(-1)[2],'a');assert.equal(b.chamadas.at(-1)[2],'b');
});
test('autenticação e cadastros administrativos mantêm sua API original',()=>{
  const {db,chamadas,cliente}=preparar('a');
  assert.equal(db.auth,cliente.auth);
  db.from('profiles').select('id,nome');
  assert.equal(chamadas.length,1);assert.deepEqual(chamadas[0],['profiles','select','id,nome']);
});
