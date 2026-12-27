import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Module from 'node:module';
import ts from 'typescript';

// Usa o mesmo TypeScript do projeto, sem instalar um segundo executor.
const source = fileURLToPath(new URL('../lib/licoes.ts', import.meta.url));
const compiled = ts.transpileModule(fs.readFileSync(source, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const lessonModule = new Module(source);
lessonModule._compile(compiled, source);
const { LICOES_2027, obterLicaoDaSemana, obterDataSaoPaulo } = lessonModule.exports;

test('calendário do manual: 13 aulas, de 02/01 a 27/03/2027, sempre aos sábados', () => {
  assert.equal(LICOES_2027.length, 13);
  assert.equal(LICOES_2027[0].dataAula, '2027-01-02');
  assert.equal(LICOES_2027[12].dataAula, '2027-03-27');
  for (const [index, lesson] of LICOES_2027.entries()) {
    assert.equal(lesson.numero, index + 1);
    assert.equal(lesson.ano, 2027);
    assert.equal(lesson.trimestre, 1);
    assert(lesson.titulo && lesson.leitura && lesson.verso);
    const aula = new Date(lesson.dataAula + 'T12:00:00Z');
    assert.equal(aula.getUTCDay(), 6);
    const inicio = new Date(lesson.inicioEstudo + 'T12:00:00Z');
    const fim = new Date(lesson.fimEstudo + 'T12:00:00Z');
    assert.equal(aula - inicio, 7 * 86400000);
    assert.equal(aula - fim, 86400000);
    if (index) assert.equal(lesson.inicioEstudo, LICOES_2027[index - 1].dataAula);
  }
});

test('a primeira lição pertence a 2027, mas começa em 26/12/2026', () => {
  const first = LICOES_2027[0];
  assert.equal(first.inicioEstudo, '2026-12-26');
  assert.equal(first.fimEstudo, '2027-01-01');
  assert.equal(first.leitura, 'Números 13');
  assert.equal(first.verso, 'Números 13:30');
  for (const day of ['2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01']) {
    assert.equal(obterLicaoDaSemana(day).numero, 1);
  }
});

test('no sábado, preserva a aula de hoje; no domingo, destaca o novo estudo', () => {
  for (const [index, lesson] of LICOES_2027.entries()) {
    assert.equal(obterLicaoDaSemana(lesson.dataAula).numero, lesson.numero);
    if (index < 12) {
      const sunday = new Date(lesson.dataAula + 'T12:00:00Z');
      sunday.setUTCDate(sunday.getUTCDate() + 1);
      assert.equal(obterLicaoDaSemana(sunday.toISOString().slice(0, 10)).numero, lesson.numero + 1);
    }
  }
});

test('não reutiliza uma lição antiga antes ou depois do período cadastrado', () => {
  assert.equal(obterLicaoDaSemana('2026-12-25'), null);
  assert.equal(obterLicaoDaSemana('2027-03-28'), null);
  assert.equal(obterLicaoDaSemana('2028-01-02'), null);
  assert.equal(obterLicaoDaSemana('2027-03-26').numero, 13);
});

test('a data da classe segue São Paulo, inclusive perto da meia-noite UTC', () => {
  assert.equal(obterDataSaoPaulo(new Date('2027-01-03T02:59:59Z')), '2027-01-02');
  assert.equal(obterDataSaoPaulo(new Date('2027-01-03T03:00:00Z')), '2027-01-03');
  assert.equal(obterDataSaoPaulo(new Date('2027-01-01T00:30:00Z')), '2026-12-31');
});
