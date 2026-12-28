import type { createClient } from "./supabase";

export const TABELAS_DA_SALA = new Set(["juvenis", "avaliacoes", "premiacoes", "visitantes", "visitas_presencas", "planejamentos_aula"]);
export const SALA_NULA = "00000000-0000-0000-0000-000000000000";
type Cliente = ReturnType<typeof createClient>;
type Valores = Record<string, unknown> | Record<string, unknown>[];

/** Filtro de apresentação. A autorização permanece nas políticas RLS do banco. */
export function clienteDaSala(cliente: Cliente, salaId: string): Cliente {
  const incluirSala = (valor: Valores) => Array.isArray(valor)
    ? valor.map((linha) => ({ ...linha, sala_id: salaId }))
    : { ...valor, sala_id: salaId };
  return new Proxy(cliente, {
    get(alvo, chave, receptor) {
      if (chave !== "from") return Reflect.get(alvo, chave, receptor);
      return (tabela: string) => {
        const consulta = alvo.from(tabela);
        if (!TABELAS_DA_SALA.has(tabela)) return consulta;
        return new Proxy(consulta, {
          get(construtor, operacao, destino) {
            if (operacao === "select") return (...args: Parameters<typeof consulta.select>) => construtor.select(...args).eq("sala_id", salaId);
            if (operacao === "insert") return (valores: Valores, opcoes?: Parameters<typeof consulta.insert>[1]) => construtor.insert(incluirSala(valores), opcoes);
            if (operacao === "upsert") return (valores: Valores, opcoes?: Parameters<typeof consulta.upsert>[1]) => construtor.upsert(incluirSala(valores), opcoes);
            if (operacao === "update") return (valores: Record<string, unknown>, opcoes?: Parameters<typeof consulta.update>[1]) => construtor.update({ ...valores, sala_id: salaId }, opcoes).eq("sala_id", salaId);
            if (operacao === "delete") return (...args: Parameters<typeof consulta.delete>) => construtor.delete(...args).eq("sala_id", salaId);
            return Reflect.get(construtor, operacao, destino);
          },
        });
      };
    },
  });
}
