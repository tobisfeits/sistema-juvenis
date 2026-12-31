This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3001](http://localhost:3001) with your browser to see the result.

## Calendário de lições de 2027

O painel autenticado mostra o cartão de estudo e o calendário das 13 lições do primeiro trimestre. Os metadados estão em `lib/licoes.ts`, conferidos com o auxiliar para professores de 2027 (calendário na página impressa 7). Os textos completos do manual não são publicados pelo sistema.

A semana de estudo é independente da data selecionada na chamada. A lição 1 começa em 26/12/2026 e é recapitulada em 02/01/2027. No sábado, o cartão destaca a aula de hoje e indica o estudo seguinte; no domingo, passa para a próxima lição. As datas do cartão seguem America/Sao_Paulo e são atualizadas a cada minuto e quando a página volta ao foco. Após 27/03/2027, o sistema informa que o trimestre foi concluído, mantendo o calendário disponível para consulta.

Para verificar calendário, limites de semana e virada do ano:

```bash
npm test
```

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Chamada e planejamento das aulas

A chamada agrupa cliques rápidos e serializa as gravações por aluno e sábado. Só mostra confirmação após o banco devolver a linha salva. Em falhas, reverte o aluno para a última versão confirmada; a navegação de data fica bloqueada enquanto há gravações pendentes.

No cartão da lição, use **Planejar aula e escala** para definir professor, apoio, objetivo, materiais, atividades e cinco funções dos alunos. Rascunhos podem ficar incompletos; marcar a aula como pronta exige professor, objetivo e atividades. Alterações simultâneas usam controle de versão e preservam o rascunho quando outro professor já salvou.

O esquema inicial está em `database/planejamento-aulas.sql`, seguido de `database/salas.sql`. A escala é salva no mesmo registro do planejamento, identificado pela sala e pela data.

## Padrão visual

Todas as páginas e janelas compartilham o tema claro Soul+: fundo de papel, textos escuros, cartões suaves e ações em verde. Histórico, secretaria, ranking, premiações, recuperação de senha e telas de acesso usam o mesmo padrão, inclusive quando o aparelho ou uma preferência antiga do navegador está em modo escuro. As antigas opções de alternar tema foram retiradas de ranking e premiações; o manifesto e a barra do aplicativo instalado também usam a cor clara.

## Salas e acessos

O sistema compartilha a hospedagem e o banco entre salas. Cada professor é vinculado em `salas_professores`; `administradores` concede acesso a todas as salas. Somente o administrador gerencia salas e vínculos pelo botão **Salas e professores**. Criar um usuário não concede acesso aos alunos: sem vínculo, o painel informa que é necessário aguardar a autorização.

A migração `database/salas.sql` preserva o histórico em Pré-adolescentes, cria Adolescentes vazia, mantém Tobias e Bianca na equipe atual e define Tobias como administrador. Ela cria uma cópia dos dados anteriores em `privado.backup_salas`, sem acesso pela API pública. Executar uma única vez: não é um script idempotente. O programa dos pré-adolescentes permanece exclusivo dessa categoria; os adolescentes planejam aulas por sábado, independentemente da data da chamada.

Todas as seis tabelas de alunos, avaliações, premiações, visitantes, presenças de visitantes e planejamentos têm `sala_id`. O cliente de apresentação inclui o escopo nas consultas e gravações; RLS valida o acesso mesmo quando a API é usada diretamente. Chaves estrangeiras compostas impedem ligar alunos/visitantes de uma sala aos registros de outra. A sala de um registro histórico não pode ser alterada por atualização direta.

## Transferência de alunos

Após aplicar `database/transferencia-alunos.sql`, o administrador usa **Gerenciar → Transferir**, escolhe a sala e confirma. O cadastro de origem fica inativo; o destino recebe uma matrícula para a mesma pessoa. No retorno a uma sala anterior, a matrícula existente é reutilizada. Uma pessoa só pode ter uma matrícula ativa, e a operação é atômica: falhas e colisões de nomes não deixam alterações parciais.

Chamadas, premiações e participações anteriores ficam na sala de origem, sem copiar pontos para a nova sala. O estado **Transferido** impede a reativação manual de uma matrícula antiga; para voltar, transfira a matrícula ativa na sala atual. Cada operação registra autor e data em `transferencias_alunos`, consultável apenas pelo administrador. A função pública é invoker e chama uma função privada com verificação de administração antes de qualquer consulta; professores comuns e anônimos não podem transferir.

Os testes de integração do banco estão em `tests/transferencias-banco.sql` e executam dentro de transação revertida. A operação pontual `database/zerar-pontos-2026.sql`, solicitada para encerrar os testes, zera os seis critérios de 2026 e desmarca as premiações daquele ano. Os cadastros e todos os dados a partir de 2027 permanecem intactos.

Os professores não podem se promover a administrador, adicionar vínculos nem modificar perfis de colegas. Novos acessos devem ser cadastrados em Authentication e depois vinculados à sala pelo administrador; nenhuma senha administrativa é exposta no navegador. O cadastro antigo `equipe_aulas` fica preservado, sem acesso pela API, e não controla mais o planejamento.
