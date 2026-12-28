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

O esquema está em `database/planejamento-aulas.sql`. A tabela `equipe_aulas` controla o acesso ao planejamento; novos professores precisam ser incluídos por um administrador do banco. Não há permissão pública nem inclusão de membros pelo aplicativo. A escala é salva no mesmo registro do planejamento.
