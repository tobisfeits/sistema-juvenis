"use client";

import { useEffect, useRef, useState } from "react";
import { useSala } from "@/components/SalaProvider";
import { exibirDataLicao, type Licao } from "@/lib/licoes";
import { FUNCOES_AULA, planejamentoVazio, validarPlanejamento, type Planejamento } from "@/lib/planejamento";
import type { Juvenil } from "@/types";

export function PlanejamentoAula({ licao, juvenis, autor, onFechar }: { licao: Licao; juvenis: Juvenil[]; autor: string; onFechar: () => void }) {
  const { supabase, sala } = useSala();
  const [plano, setPlano] = useState<Planejamento>(() => planejamentoVazio(licao.dataAula));
  const [professores, setProfessores] = useState<{ id: string; nome: string }[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [alterado, setAlterado] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [carregado, setCarregado] = useState(false);
  const [conflito, setConflito] = useState(false);
  const dialogo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    dialogo.current?.focus();
    const manterFoco = (evento: KeyboardEvent) => {
      if (evento.key !== "Tab" || !dialogo.current) return;
      const controles = [...dialogo.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')];
      const primeiro = controles[0], ultimo = controles[controles.length - 1];
      if (!primeiro) { evento.preventDefault(); return; }
      if (evento.shiftKey && (document.activeElement === primeiro || document.activeElement === dialogo.current)) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener("keydown", manterFoco);
    return () => { document.removeEventListener("keydown", manterFoco); anterior?.focus(); };
  }, []);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      const membros = await supabase.from("salas_professores").select("professor_id").eq("sala_id", sala?.id ?? "");
      const [aula, equipe] = await Promise.all([
        supabase.from("planejamentos_aula").select("*").eq("data_aula", licao.dataAula).maybeSingle(),
        supabase.from("profiles").select("id,nome").in("id", (membros.data ?? []).map((m: { professor_id: string }) => m.professor_id)).order("nome"),
      ]);
      if (!ativo) return;
      if (aula.error || equipe.error || membros.error) { setErro("Não foi possível carregar o planejamento. Tente recarregar."); setCarregado(false); }
      else {
        setPlano((aula.data as Planejamento | null) ?? planejamentoVazio(licao.dataAula));
        setProfessores(equipe.data ?? []);
        setCarregado(true); setAlterado(false); setErro(""); setConflito(false);
      }
      setCarregando(false);
    }
    void carregar();
    return () => { ativo = false; };
  }, [licao.dataAula, recarga, supabase, sala?.id]);

  useEffect(() => {
    const antesDeSair = (evento: BeforeUnloadEvent) => { if (alterado || salvando) { evento.preventDefault(); evento.returnValue = ""; } };
    window.addEventListener("beforeunload", antesDeSair);
    return () => window.removeEventListener("beforeunload", antesDeSair);
  }, [alterado, salvando]);

  function mudar<K extends keyof Planejamento>(campo: K, valor: Planejamento[K]) {
    setPlano((anterior) => ({ ...anterior, [campo]: valor })); setAlterado(true); setSucesso("");
  }
  function fechar() {
    if (salvando) return;
    if (alterado && !confirm("Descartar as alterações não salvas deste planejamento?")) return;
    onFechar();
  }
  function recarregar() {
    if (alterado && !confirm("Recarregar descarta seu rascunho e traz a versão salva. Continuar?")) return;
    setCarregando(true); setRecarga((valor) => valor + 1); setSucesso("");
  }
  async function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!carregado || salvando || conflito) return;
    const invalidacao = validarPlanejamento(plano);
    if (invalidacao) { setErro(invalidacao); return; }
    setSalvando(true); setErro(""); setSucesso("");
    const payload = { ...plano, atualizado_por: autor, versao: plano.versao + 1 };
    delete payload.atualizado_em;
    try {
      const consulta = plano.versao === 0
        ? supabase.from("planejamentos_aula").insert(payload)
        : supabase.from("planejamentos_aula").update(payload).eq("data_aula", plano.data_aula).eq("versao", plano.versao);
      const { data, error } = await consulta.select("*").maybeSingle();
      if (error?.code === "23505" || (!error && !data)) { setConflito(true); setErro("Outro professor atualizou esta aula. Seu rascunho foi mantido; copie o que precisar e recarregue a versão salva antes de editar novamente."); return; }
      if (error) throw error;
      setPlano(data as Planejamento); setAlterado(false); setSucesso("Planejamento e escala salvos.");
    } catch (error) {
      console.error("Erro ao salvar planejamento:", error);
      setErro("Não foi possível salvar. Seu rascunho continua aqui para tentar novamente.");
    } finally { setSalvando(false); }
  }
  const repetidos = FUNCOES_AULA.map((funcao) => plano[funcao.campo]).filter((id): id is number => id !== null);
  const temAcumulo = new Set(repetidos).size < repetidos.length;
  const campo = "w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-slate-100";

  return (
    <div ref={dialogo} tabIndex={-1} className="fixed inset-0 z-[80] overflow-y-auto bg-black/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="titulo-planejamento">
      <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-gradient-to-b from-slate-900 to-slate-950 p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><p className="text-xs font-bold text-purple-300">{licao.numero ? `Lição ${licao.numero} · ` : ""}{exibirDataLicao(licao.dataAula)}</p><h2 id="titulo-planejamento" className="mt-1 text-xl font-black text-white">Planejamento da aula</h2><p className="mt-1 text-sm text-slate-400">{licao.titulo}</p></div>
          <button type="button" disabled={salvando} onClick={fechar} className="rounded-xl border border-white/10 px-3 py-2 text-sm" aria-label="Fechar planejamento">✕</button>
        </div>
        {carregando ? <p className="py-8 text-center text-sm text-slate-400">Carregando planejamento…</p> : (
          <form onSubmit={salvar}>
            {erro && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{erro}</p>}
            {sucesso && <p role="status" className="mb-4 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300">{sucesso}</p>}
            <fieldset disabled={!carregado || salvando} className="space-y-4 disabled:opacity-60">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold">Professor responsável<select aria-label="Professor responsável" className={`${campo} mt-2`} value={plano.professor_id ?? ""} onChange={(e) => mudar("professor_id", e.target.value || null)}><option value="">A definir</option>{professores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
                <label className="block text-xs font-bold">Professor de apoio<select aria-label="Professor de apoio" className={`${campo} mt-2`} value={plano.apoio_id ?? ""} onChange={(e) => mudar("apoio_id", e.target.value || null)}><option value="">A definir</option>{professores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
              </div>
              <label className="block text-xs font-bold">Objetivo da aula<textarea aria-label="Objetivo da aula" className={`${campo} mt-2`} rows={2} maxLength={2000} value={plano.objetivo} onChange={(e) => mudar("objetivo", e.target.value)} placeholder="O que a turma deve compreender e colocar em prática?" /></label>
              <label className="block text-xs font-bold">Materiais<textarea aria-label="Materiais" className={`${campo} mt-2`} rows={2} maxLength={4000} value={plano.materiais} onChange={(e) => mudar("materiais", e.target.value)} placeholder="Bíblias, papel, lápis…" /></label>
              <label className="block text-xs font-bold">Roteiro e atividades<textarea aria-label="Roteiro e atividades" className={`${campo} mt-2`} rows={4} maxLength={8000} value={plano.atividades} onChange={(e) => mudar("atividades", e.target.value)} placeholder="Acolhimento, perguntas, estudo e aplicação prática." /></label>
              <div className="rounded-2xl border border-white/10 p-4">
                <h3 className="text-base font-bold text-white">Escala de participação</h3><p className="mt-1 mb-4 text-xs text-slate-400">Convide alunos diferentes a participar ao longo das semanas.</p>
                <div className="grid gap-3 sm:grid-cols-2">{FUNCOES_AULA.map((funcao) => <label key={funcao.campo} className="block text-xs font-bold">{funcao.nome}<select aria-label={funcao.nome} className={`${campo} mt-1`} value={plano[funcao.campo] ?? ""} onChange={(e) => mudar(funcao.campo, e.target.value ? Number(e.target.value) : null)}><option value="">A definir</option>{juvenis.filter((j) => j.ativo !== false || j.id === plano[funcao.campo]).map((j) => <option key={j.id} value={j.id}>{j.nome}{j.ativo === false ? " (inativo)" : ""}</option>)}</select></label>)}</div>
                {temAcumulo && <p className="mt-3 text-xs text-amber-300">Um aluno está em mais de uma função. Confira se consegue dividir as oportunidades.</p>}
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={plano.preparado} onChange={(e) => mudar("preparado", e.target.checked)} />Aula pronta para sábado</label>
            </fieldset>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <span className="text-xs text-slate-400">{alterado ? "Rascunho com alterações não salvas" : plano.versao ? `Versão ${plano.versao} salva` : "Nenhum planejamento salvo ainda"}</span>
              <div className="flex gap-2"><button type="button" disabled={salvando} onClick={recarregar} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold">Recarregar plano</button><button type="submit" disabled={salvando || !carregado || conflito || !alterado} className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{salvando ? "Salvando…" : "Salvar planejamento"}</button></div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

