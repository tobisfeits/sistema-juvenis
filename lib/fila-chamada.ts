export type AlteracaoChamada = {
  data: string;
  juvenilId: number;
  autor: string;
  campos: Partial<Record<"presenca" | "pontualidade" | "participacao" | "estudo_licao" | "verso_aureo" | "biblia", boolean>>;
};

type Item = { alteracao: AlteracaoChamada | null; timer?: ReturnType<typeof setTimeout>; executando: boolean };
type Opcoes<T> = {
  salvar: (alteracao: AlteracaoChamada) => Promise<T>;
  confirmado: (alteracao: AlteracaoChamada, resultado: T) => void;
  falhou: (alteracao: AlteracaoChamada, erro: unknown) => void;
  estado: (pendentes: number, erros: number) => void;
  espera?: number;
};

/** Uma operação por aluno/data. Cliques durante uma gravação formam o lote seguinte. */
export class FilaChamada<T> {
  private itens = new Map<string, Item>();
  private erros = new Set<string>();
  private ativa = true;
  constructor(private opcoes?: Opcoes<T>) {}
  configurar(opcoes: Opcoes<T>) { this.opcoes = opcoes; }
  private get config() { if (!this.opcoes) throw new Error("Fila não configurada"); return this.opcoes; }
  confirmarLeitura() { if (!this.pendentes) { this.erros.clear(); this.notificar(); } }
  get pendentes() { return [...this.itens.values()].filter((item) => item.executando || item.alteracao).length; }
  iniciar() { this.ativa = true; }
  adicionar(alteracao: AlteracaoChamada) {
    if (!this.ativa) return;
    const chave = `${alteracao.data}:${alteracao.juvenilId}`;
    const item = this.itens.get(chave) ?? { alteracao: null, executando: false };
    item.alteracao = { ...alteracao, campos: { ...item.alteracao?.campos, ...alteracao.campos } };
    if (item.timer) clearTimeout(item.timer);
    this.itens.set(chave, item);
    this.notificar();
    if (!item.executando) item.timer = setTimeout(() => void this.executar(chave, item), this.config.espera ?? 600);
  }
  private notificar() { if (this.ativa) this.config.estado(this.pendentes, this.erros.size); }
  private async executar(chave: string, item: Item) {
    if (!this.ativa || !item.alteracao || item.executando) return;
    const alteracao = { ...item.alteracao, campos: { ...item.alteracao.campos } };
    item.alteracao = null;
    item.timer = undefined;
    item.executando = true;
    try {
      const resultado = await this.config.salvar(alteracao);
      this.erros.delete(chave);
      if (this.ativa) this.config.confirmado(alteracao, resultado);
    } catch (erro) {
      // Descarta intenções dependentes da gravação que falhou; a tela volta ao confirmado.
      item.alteracao = null;
      this.erros.add(chave);
      if (this.ativa) this.config.falhou(alteracao, erro);
    } finally {
      item.executando = false;
      if (!item.alteracao) this.itens.delete(chave);
      this.notificar();
      if (item.alteracao && this.ativa) void this.executar(chave, item);
    }
  }
  encerrar() {
    this.ativa = false;
    for (const item of this.itens.values()) if (item.timer) clearTimeout(item.timer);
    this.itens.clear();
  }
}
