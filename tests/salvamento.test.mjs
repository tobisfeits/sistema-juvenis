import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

function importar(arquivo) {
  const source = fileURLToPath(new URL(arquivo, import.meta.url));
  const compiled = ts.transpileModule(fs.readFileSync(source, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const loaded = new Module(source); loaded._compile(compiled, source); return loaded.exports;
}
const { FilaChamada } = importar('../lib/fila-chamada.ts');
const { planejamentoVazio, validarPlanejamento } = importar('../lib/planejamento.ts');
const esperar = () => new Promise(resolve => setTimeout(resolve, 10));
const alteracao = campos => ({ data: '2027-01-02', juvenilId: 1, autor: 'professor', campos });

test('vários cliques rápidos contam como uma pendência e salvam a intenção final', async () => {
  const gravacoes = [], estados = [];
  const fila = new FilaChamada({ espera: 1, salvar: async op => { gravacoes.push(op); return op; }, confirmado: () => {}, falhou: () => assert.fail(), estado: (n,e) => estados.push([n,e]) });
  fila.adicionar(alteracao({ presenca: true }));
  fila.adicionar(alteracao({ biblia: true }));
  fila.adicionar(alteracao({ biblia: false }));
  assert.equal(fila.pendentes, 1);
  await esperar();
  assert.equal(gravacoes.length, 1);
  assert.deepEqual(gravacoes[0].campos, { presenca: true, biblia: false });
  assert.deepEqual(estados.at(-1), [0,0]);
  fila.encerrar();
});

test('alterações durante uma gravação ficam serializadas, com a mesma data capturada', async () => {
  const gravacoes = [], resolver = [];
  const fila = new FilaChamada({ espera: 1, salvar: op => { gravacoes.push(op); return new Promise(resolve => resolver.push(resolve)); }, confirmado: () => {}, falhou: () => assert.fail(), estado: () => {} });
  fila.adicionar(alteracao({ presenca: true }));
  await esperar();
  fila.adicionar(alteracao({ biblia: true }));
  fila.adicionar(alteracao({ estudo_licao: true }));
  assert.equal(gravacoes.length, 1);
  resolver[0]({}); await esperar();
  assert.equal(gravacoes.length, 2);
  assert.equal(gravacoes[1].data, '2027-01-02');
  assert.deepEqual(gravacoes[1].campos, { biblia: true, estudo_licao: true });
  assert.equal(fila.pendentes, 1);
  resolver[1]({}); await esperar();
  assert.equal(fila.pendentes, 0); fila.encerrar();
});

test('falha de um aluno não desaparece quando outro aluno salva', async () => {
  const estados = [], falhas = [];
  const fila = new FilaChamada({ espera: 1, salvar: async op => { if(op.juvenilId===1) throw new Error('offline'); return op; }, confirmado: () => {}, falhou: op => falhas.push(op), estado: (n,e) => estados.push([n,e]) });
  fila.adicionar(alteracao({ presenca: true }));
  fila.adicionar({ ...alteracao({ presenca: true }), juvenilId: 2 });
  await esperar();
  assert.equal(falhas.length, 1);
  assert.deepEqual(estados.at(-1), [0,1]);
  fila.confirmarLeitura(); assert.deepEqual(estados.at(-1), [0,0]); fila.encerrar();
});

test('encerrar a fila cancela gravações ainda não iniciadas', async () => {
  let gravou = false;
  const fila = new FilaChamada({ espera: 1, salvar: async () => { gravou = true; }, confirmado: () => {}, falhou: () => {}, estado: () => {} });
  fila.adicionar(alteracao({ presenca: true })); fila.encerrar(); await esperar(); assert.equal(gravou,false);
});

test('planejamento permite rascunho, mas exige professor, objetivo e atividades para aula pronta', () => {
  const plano = planejamentoVazio('2027-01-02');
  assert.equal(validarPlanejamento(plano), null);
  plano.preparado = true; assert.match(validarPlanejamento(plano), /professor/);
  plano.professor_id = 'professor'; plano.objetivo = 'Confiar e servir'; plano.atividades = 'Leitura e conversa';
  assert.equal(validarPlanejamento(plano), null);
  plano.objetivo = 'x'.repeat(2001); assert.match(validarPlanejamento(plano), /limite/);
});
