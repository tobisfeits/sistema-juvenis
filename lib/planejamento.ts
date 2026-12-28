export const FUNCOES_AULA = [
  { campo: "recepcao_id", nome: "Recepção" },
  { campo: "oracao_id", nome: "Oração" },
  { campo: "missoes_id", nome: "Momento missionário" },
  { campo: "revisao_id", nome: "Revisão da lição" },
  { campo: "acolhimento_id", nome: "Acolhimento de visitantes" },
] as const;

export type Planejamento = {
  data_aula: string;
  professor_id: string | null;
  apoio_id: string | null;
  objetivo: string;
  materiais: string;
  atividades: string;
  recepcao_id: number | null;
  oracao_id: number | null;
  missoes_id: number | null;
  revisao_id: number | null;
  acolhimento_id: number | null;
  preparado: boolean;
  versao: number;
  atualizado_por?: string | null;
  atualizado_em?: string;
};

export function planejamentoVazio(data: string): Planejamento {
  return { data_aula: data, professor_id: null, apoio_id: null, objetivo: "", materiais: "", atividades: "", recepcao_id: null, oracao_id: null, missoes_id: null, revisao_id: null, acolhimento_id: null, preparado: false, versao: 0 };
}

export function validarPlanejamento(plano: Planejamento): string | null {
  if (plano.objetivo.length > 2000 || plano.materiais.length > 4000 || plano.atividades.length > 8000) return "O texto ultrapassou o limite permitido.";
  if (plano.preparado && (!plano.professor_id || !plano.objetivo.trim() || !plano.atividades.trim())) return "Para marcar a aula como pronta, escolha o professor e preencha o objetivo e as atividades.";
  return null;
}
