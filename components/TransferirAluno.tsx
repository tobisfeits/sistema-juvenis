"use client";

import { useEffect, useRef, useState } from "react";
import type { Juvenil } from "@/types";
import { useSala } from "./SalaProvider";

export function TransferirAluno({ aluno, onFechar, onTransferido }: { aluno: Juvenil; onFechar: () => void; onTransferido: (mensagem: string) => void }) {
  const { sala, salas, supabase } = useSala();
  const destinos = salas.filter((item) => item.id !== sala?.id);
  const [destino, setDestino] = useState(destinos.length === 1 ? destinos[0].id : "");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const dialogo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    dialogo.current?.focus();
    function teclado(evento: KeyboardEvent) {
      if (evento.key !== "Tab" || !dialogo.current) return;
      const controles = [...dialogo.current.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled)')];
      const primeiro = controles[0], ultimo = controles[controles.length - 1];
      if (!primeiro) { evento.preventDefault(); return; }
      if (evento.shiftKey && (document.activeElement === primeiro || document.activeElement === dialogo.current)) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
    }
    document.addEventListener("keydown", teclado);
    return () => { document.removeEventListener("keydown", teclado); anterior?.focus(); };
  }, []);
  useEffect(() => {
    const avisar = (evento: BeforeUnloadEvent) => { if (salvando) { evento.preventDefault(); evento.returnValue = ""; } };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [salvando]);
  async function confirmar(evento: React.FormEvent) {
    evento.preventDefault();
    if (salvando || !sala || !destinos.some((item) => item.id === destino)) return;
    setSalvando(true); setErro("");
    try {
      const { data, error } = await supabase.rpc("transferir_aluno", { p_aluno_id: aluno.id, p_sala_origem: sala.id, p_sala_destino: destino });
      if (error) {
        if (["23505", "42501", "P0001"].includes(error.code)) setErro(error.message);
        else setErro("Não foi possível confirmar a transferência. Recarregue a lista para conferir a sala do aluno antes de tentar novamente.");
        return;
      }
      if (!data?.novo_id || !data?.transferencia_id) throw new Error("Transferência sem confirmação");
      onTransferido(`${aluno.nome} foi transferido para ${destinos.find((item) => item.id === destino)?.nome}.`);
    } catch {
      setErro("Não foi possível confirmar a transferência. Recarregue a lista para conferir a sala do aluno antes de tentar novamente.");
    } finally { setSalvando(false); }
  }
  return <div ref={dialogo} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="titulo-transferir" className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/70 p-4" onClick={(e) => e.stopPropagation()}><form onSubmit={confirmar} className="my-8 w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-slate-900 p-6 text-slate-100 shadow-2xl">
    <h2 id="titulo-transferir" className="text-xl font-bold">Transferir aluno</h2>
    <p><strong>{aluno.nome}</strong><br /><span className="text-sm">Sala atual: {sala?.nome}</span></p>
    <label className="block text-sm font-semibold">Sala de destino<select aria-label="Sala de destino" required disabled={salvando} value={destino} onChange={(e) => { setDestino(e.target.value); setErro(""); }} className="mt-2 w-full rounded-xl border border-white/10 px-3 py-2"><option value="">Selecione a sala</option>{destinos.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
    <p className="rounded-xl border border-white/10 p-3 text-sm">O aluno sairá da chamada atual e passará a aparecer na sala de destino. Chamadas, pontos e participações anteriores permanecem na sala onde foram registrados. Se ele voltar, seu cadastro anterior será reutilizado.</p>
    {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
    <div className="flex flex-wrap justify-end gap-3"><button type="button" disabled={salvando} onClick={onFechar} className="rounded-xl border px-3 py-2">Cancelar</button><button type="submit" disabled={salvando || !destino} className="acao-sala rounded-xl bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{salvando ? "Transferindo…" : "Confirmar transferência"}</button></div>
  </form></div>;
}
