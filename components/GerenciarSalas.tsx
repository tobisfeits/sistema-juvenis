"use client";

import { useEffect, useState } from "react";
import { useSala } from "./SalaProvider";

export function GerenciarSalas({ onFechar }: { onFechar: () => void }) {
  const { sala, salas, supabase, recarregarSalas } = useSala();
  const [salaId, setSalaId] = useState(sala?.id ?? "");
  const [perfis, setPerfis] = useState<{ id: string; nome: string; email: string }[]>([]);
  const [vinculos, setVinculos] = useState<{ sala_id: string; professor_id: string }[]>([]);
  const [professor, setProfessor] = useState("");
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("adolescentes");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    let ativo = true;
    void Promise.all([supabase.from("profiles").select("id,nome,email").order("nome"), supabase.from("salas_professores").select("sala_id,professor_id")]).then(([p, v]) => {
      if (!ativo) return;
      if (p.error || v.error) setErro("Não foi possível carregar a equipe.");
      else { setPerfis(p.data ?? []); setVinculos(v.data ?? []); }
    });
    return () => { ativo = false; };
  }, [supabase, recarga]);
  async function vincular() {
    if (!professor || !salaId) return;
    setOcupado(true); setErro("");
    const { error } = await supabase.from("salas_professores").insert({ sala_id: salaId, professor_id: professor });
    if (error) setErro("Não foi possível vincular. Confira se o professor já está nesta sala.");
    else { setProfessor(""); setRecarga((n) => n + 1); }
    setOcupado(false);
  }
  async function remover(id: string) {
    if (!confirm("Remover o vínculo deste professor com esta sala? O histórico será preservado.")) return;
    setOcupado(true); setErro("");
    const { error } = await supabase.from("salas_professores").delete().eq("sala_id", salaId).eq("professor_id", id);
    if (error) setErro("Não foi possível remover o vínculo.");
    else setRecarga((n) => n + 1);
    setOcupado(false);
  }
  async function criar(evento: React.FormEvent) {
    evento.preventDefault(); if (nome.trim().length < 2) return;
    setOcupado(true); setErro("");
    const { error } = await supabase.from("salas").insert({ nome: nome.trim(), categoria });
    if (error) { setErro("Não foi possível criar a sala. Confira o nome e tente novamente."); setOcupado(false); }
    else { recarregarSalas(); onFechar(); }
  }
  return <div role="dialog" aria-modal="true" aria-labelledby="titulo-salas" className="fixed inset-0 z-[90] overflow-y-auto bg-black/70 p-4"><div className="mx-auto max-w-xl space-y-5 rounded-3xl bg-slate-900 p-6 text-slate-100 shadow-xl">
    <div className="flex items-center justify-between"><h2 id="titulo-salas" className="text-xl font-bold">Salas e professores</h2><button aria-label="Fechar salas" disabled={ocupado} onClick={onFechar}>✕</button></div>
    <p className="text-sm">Você administra todas as salas. Os demais professores só acessam as salas em que estão vinculados.</p>
    {erro && <p role="alert" className="text-red-300">{erro}</p>}
    <label className="block">Sala da equipe<select aria-label="Sala da equipe" className="mt-2 w-full rounded-xl border p-2" value={salaId} onChange={(e) => setSalaId(e.target.value)}>{salas.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
    <ul className="space-y-2">{vinculos.filter((v) => v.sala_id === salaId).map((v) => <li key={v.professor_id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><span>{perfis.find((p) => p.id === v.professor_id)?.nome ?? "Professor"}</span><button disabled={ocupado} onClick={() => void remover(v.professor_id)} className="text-xs underline">Remover vínculo</button></li>)}</ul>
    {!vinculos.some((v) => v.sala_id === salaId) && <p className="text-sm">Esta sala ainda não tem professores vinculados.</p>}
    <label className="block">Professor<select aria-label="Professor para vincular" className="mt-2 w-full rounded-xl border p-2" value={professor} onChange={(e) => setProfessor(e.target.value)}><option value="">Selecione um acesso cadastrado</option>{perfis.filter((p) => !vinculos.some((v) => v.sala_id === salaId && v.professor_id === p.id)).map((p) => <option key={p.id} value={p.id}>{p.nome} — {p.email}</option>)}</select></label>
    <button disabled={ocupado || !professor} onClick={() => void vincular()} className="acao-sala rounded-xl bg-teal-700 px-4 py-2 disabled:opacity-50">Vincular professor</button>
    <p className="text-xs">Novos professores precisam ter um acesso cadastrado antes de aparecerem nesta lista.</p>
    <form onSubmit={criar} className="space-y-3 border-t pt-4"><h3 className="font-bold">Nova sala</h3><label className="block">Nome da sala<input aria-label="Nome da sala" maxLength={80} required minLength={2} value={nome} onChange={(e) => setNome(e.target.value)} className="mt-2 w-full rounded-xl border p-2" /></label><label className="block">Faixa da sala<select aria-label="Faixa da sala" value={categoria} onChange={(e) => setCategoria(e.target.value)} className="mt-2 w-full rounded-xl border p-2"><option value="pre-adolescentes">Pré-adolescentes</option><option value="adolescentes">Adolescentes</option></select></label><button disabled={ocupado} className="acao-sala rounded-xl bg-teal-700 px-4 py-2">Criar sala</button></form>
  </div></div>;
}
