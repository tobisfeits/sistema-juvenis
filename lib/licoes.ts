export type Licao = {
  numero: number;
  titulo: string;
  ano: number;
  trimestre: number;
  inicioEstudo: string;
  fimEstudo: string;
  dataAula: string;
  leitura: string;
  verso: string;
};

// Metadados conferidos no auxiliar para professores, 1º trimestre de 2027.
// As datas de aula são as de recapitulação; o estudo começa uma semana antes.
const PROGRAMA = [
  ["Serviço de espionagem", "2027-01-02", "Números 13", "Números 13:30"],
  ["Aventura e desafio", "2027-01-09", "Números 13:31-33; 14", "Colossenses 3:23"],
  ["Cruzando o rio Jordão", "2027-01-16", "Josué 1–4", "Josué 1:9"],
  ["Vitória e derrota", "2027-01-23", "Josué 6–8", "Provérbios 3:5"],
  ["Laços de família", "2027-01-30", "João 11:13, 36", "João 1:12, 13"],
  ["Morte ou sono?", "2027-02-06", "João 11:1-16", "Jó 19:25, 26"],
  ["A tristeza de duas irmãs", "2027-02-13", "João 11:17-37", "João 11:25, 26"],
  ["Lázaro e a promessa da ressurreição", "2027-02-20", "João 11:38-44; 1 Tessalonicenses 4:13-18", "1 Tessalonicenses 4:16"],
  ["Louvar a Deus – na tristeza ou na alegria", "2027-02-27", "1 Samuel 1; 2:1-11", "Filipenses 4:6"],
  ["Sacerdotes problemáticos", "2027-03-06", "1 Samuel 2:12-36", "Isaías 56:11"],
  ["A feiticeira e o rei", "2027-03-13", "1 Samuel 28:3-25", "Eclesiastes 9:5, 6"],
  ["Escolhas", "2027-03-20", "2 Samuel 11; 12:1-24; Salmo 51", "1 Coríntios 6:18-20"],
  ["Um dom especial", "2027-03-27", "Apocalipse 12:17; 19:10", "Amós 3:7"],
] as const;

function deslocarDias(dataISO: string, dias: number): string {
  const data = new Date(`${dataISO}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export const LICOES_2027: readonly Licao[] = PROGRAMA.map(([titulo, dataAula, leitura, verso], index) => ({
  numero: index + 1,
  titulo,
  ano: 2027,
  trimestre: 1,
  inicioEstudo: deslocarDias(dataAula, -7),
  fimEstudo: deslocarDias(dataAula, -1),
  dataAula,
  leitura,
  verso,
}));

/** No sábado, destaca a recapitulação de hoje antes da nova semana de estudo. */
export function obterLicaoDaSemana(hoje: string): Licao | null {
  return LICOES_2027.find((licao) => hoje >= licao.inicioEstudo && hoje <= licao.dataAula) ?? null;
}

export function obterDataSaoPaulo(agora: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(agora);
  const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value;
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}

export function exibirDataLicao(dataISO: string): string {
  return dataISO.split("-").reverse().join("/");
}
