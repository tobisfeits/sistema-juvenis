"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";
import { clienteDaSala, SALA_NULA } from "@/lib/cliente-sala";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

export type Sala = { id: string; nome: string; categoria: "pre-adolescentes" | "adolescentes" };
type Contexto = {
  sala: Sala | null; salas: Sala[]; administrador: boolean;
  selecionarSala: (id: string) => void; recarregarSalas: () => void;
  supabase: ReturnType<typeof createClient>;
};
const ContextoSala = createContext<Contexto | null>(null);

export function SalaProvider({ children }: { children: React.ReactNode }) {
  const base = useMemo(() => createClient(), []);
  const [usuario, setUsuario] = useState<string | null | undefined>(undefined);
  const [acessos, setAcessos] = useState<{ usuario: string; salas: Sala[]; admin: boolean; erro: string } | null>(null);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);
  useEffect(() => {
    let ativo = true;
    let eventoRecebido = false;
    void base.auth.getSession().then(({ data }: { data: { session: Session | null } }) => { if (ativo && !eventoRecebido) setUsuario(data.session?.user.id ?? null); });
    const { data } = base.auth.onAuthStateChange((_evento: AuthChangeEvent, sessao: Session | null) => { eventoRecebido = true; setUsuario(sessao?.user.id ?? null); });
    return () => { ativo = false; data.subscription.unsubscribe(); };
  }, [base]);
  useEffect(() => {
    if (!usuario) return;
    let ativo = true;
    void (async () => {
      const [turmas, admin] = await Promise.all([
        base.from("salas").select("id,nome,categoria").order("nome"),
        base.from("administradores").select("professor_id").eq("professor_id", usuario),
      ]);
      if (!ativo) return;
      const salas = (turmas.data ?? []) as Sala[];
      let anterior: string | null = null;
      try { anterior = localStorage.getItem(`sala-ativa:${usuario}`); } catch {}
      setSelecionada(salas.find((sala) => sala.id === anterior)?.id ?? salas.find((sala) => sala.categoria === "pre-adolescentes")?.id ?? salas[0]?.id ?? null);
      setAcessos({ usuario, salas, admin: !!admin.data?.length, erro: turmas.error || admin.error ? "Não foi possível carregar suas salas. Tente novamente." : "" });
    })();
    return () => { ativo = false; };
  }, [base, usuario, revisao]);
  const salas = useMemo(() => acessos && acessos.usuario === usuario ? acessos.salas : [], [acessos, usuario]);
  const sala = salas.find((item) => item.id === selecionada) ?? null;
  const supabase = useMemo(() => clienteDaSala(base, sala?.id ?? SALA_NULA), [base, sala?.id]);
  const selecionarSala = useCallback((id: string) => {
    if (!salas.some((item) => item.id === id) || !usuario) return;
    try { localStorage.setItem(`sala-ativa:${usuario}`, id); } catch {}
    setSelecionada(id);
  }, [salas, usuario]);
  const valor = { sala, salas, supabase, administrador: acessos?.usuario === usuario && !!acessos?.admin, selecionarSala, recarregarSalas: () => setRevisao((n) => n + 1) };
  const carregando = usuario === undefined || (!!usuario && acessos?.usuario !== usuario);
  if (carregando) return <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">Carregando acesso às salas…</main>;
  if (usuario && (acessos?.erro || !sala)) return <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-200"><div className="max-w-md space-y-4"><h1 className="text-xl font-bold">{acessos?.erro ? "Não foi possível abrir suas salas" : "Seu acesso aguarda uma sala"}</h1><p>{acessos?.erro || "Peça ao administrador para vincular seu usuário à sala em que você trabalha."}</p><button onClick={() => setRevisao((n) => n + 1)} className="rounded-xl bg-teal-700 px-4 py-2">Tentar novamente</button><button onClick={() => void base.auth.signOut()} className="ml-3 underline">Sair</button></div></main>;
  return <ContextoSala.Provider value={valor}><Fragment key={`${usuario}:${sala?.id ?? "login"}`}>{children}</Fragment></ContextoSala.Provider>;
}

export function useSala() {
  const contexto = useContext(ContextoSala);
  if (!contexto) throw new Error("SalaProvider ausente");
  return contexto;
}

export function SeletorSala({ podeTrocar }: { podeTrocar?: () => boolean }) {
  const { sala, salas, selecionarSala } = useSala();
  return <label className="flex items-center gap-2 text-sm font-semibold">Sala<select aria-label="Sala atual" value={sala?.id ?? ""} onChange={(e) => { if (!podeTrocar || podeTrocar()) selecionarSala(e.target.value); }} className="max-w-full rounded-xl border border-slate-400/40 bg-slate-800 px-3 py-2 text-white">{salas.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>;
}
