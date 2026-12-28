"use client";

import { useState, useSyncExternalStore } from "react";
import { exibirDataLicao, LICOES_2027, obterDataSaoPaulo, obterLicaoDaSemana, type Licao } from "@/lib/licoes";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const getSnapshot = () => obterDataSaoPaulo(new Date());
const getServerSnapshot = () => "";

export function LicaoDaSemana({ onPlanejar }: { onPlanejar: (licao: Licao) => void }) {
  const hoje = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [numeroSelecionado, setNumeroSelecionado] = useState<number | null>(null);
  const licaoDaSemana = hoje ? obterLicaoDaSemana(hoje) : null;
  const selecionada = LICOES_2027.find((licao) => licao.numero === numeroSelecionado);
  const antesDoTrimestre = hoje && hoje < LICOES_2027[0].inicioEstudo;
  const licao = selecionada ?? licaoDaSemana ?? (antesDoTrimestre ? LICOES_2027[0] : null);
  const aulaHoje = licao?.dataAula === hoje;
  const proxima = aulaHoje ? LICOES_2027.find((item) => item.numero === licao.numero + 1) : null;

  return (
    <section aria-labelledby="titulo-licao-semana" className="mb-6 overflow-hidden rounded-3xl border border-purple-400/25 bg-gradient-to-br from-purple-950/70 via-slate-900 to-slate-950 shadow-xl">
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-purple-200">
            <span aria-hidden="true" className="text-lg">📖</span>
            <span>{selecionada ? "Consultando o calendário" : aulaHoje ? "Aula de hoje" : antesDoTrimestre ? "Prepare-se para o trimestre" : "Estudo desta semana"}</span>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">1º trimestre · 2027</span>
        </div>

        {!hoje ? (
          <h2 id="titulo-licao-semana" className="text-lg font-bold text-white">Carregando a lição da semana…</h2>
        ) : licao ? (
          <>
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-fuchsia-300">Lição {licao.numero} de 13</p>
            <h2 id="titulo-licao-semana" className="text-xl font-black text-white sm:text-2xl">{licao.titulo}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Estudo em casa</p>
                <p className="mt-1 text-sm font-semibold text-slate-100"><time dateTime={licao.inicioEstudo}>{exibirDataLicao(licao.inicioEstudo)}</time> a <time dateTime={licao.fimEstudo}>{exibirDataLicao(licao.fimEstudo)}</time></p>
              </div>
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Aula de recapitulação</p>
                <p className="mt-1 text-sm font-bold text-emerald-100">Sábado, <time dateTime={licao.dataAula}>{exibirDataLicao(licao.dataAula)}</time>{aulaHoje ? " · Hoje" : ""}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Leitura bíblica</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">{licao.leitura}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Verso para memorizar</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">{licao.verso}</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-300">Leia a lição em casa e traga uma descoberta e uma pergunta para compartilhar na classe.</p>
            <button type="button" onClick={() => onPlanejar(licao)} className="mt-4 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-2.5 text-sm font-bold text-white">Planejar aula e escala</button>
            {proxima && (
              <p className="mt-3 rounded-xl border border-purple-400/20 bg-purple-500/10 p-3 text-xs leading-relaxed text-purple-100">Para estudar a partir de hoje: <strong>Lição {proxima.numero} — {proxima.titulo}</strong>. Próxima aula: {exibirDataLicao(proxima.dataAula)}.</p>
            )}
          </>
        ) : (
          <>
            <h2 id="titulo-licao-semana" className="text-xl font-black text-white">Trimestre concluído</h2>
            <p className="mt-2 text-sm text-slate-300">As 13 aulas terminaram em 27/03/2027. Consulte o calendário para revisar as lições. O próximo trimestre ainda não foi cadastrado.</p>
          </>
        )}

        {selecionada && (
          <button type="button" onClick={() => setNumeroSelecionado(null)} className="mt-4 rounded-xl border border-purple-400/30 bg-purple-500/15 px-4 py-2 text-xs font-bold text-purple-100 transition hover:bg-purple-500/25">Voltar à lição da semana</button>
        )}
      </div>

      <details className="group border-t border-white/10">
        <summary className="cursor-pointer px-5 py-4 text-sm font-bold text-purple-200 transition hover:bg-white/5 sm:px-6">Calendário das 13 lições</summary>
        <div className="px-5 pb-5 sm:px-6">
          <p className="mb-4 text-xs leading-relaxed text-slate-400">Cada aula recapitula o estudo feito durante a semana. Consultar uma lição aqui mantém a data da chamada abaixo.</p>
          <ol className="grid gap-2 lg:grid-cols-2">
            {LICOES_2027.map((item) => {
              const atual = item.numero === licaoDaSemana?.numero;
              const status = hoje ? item.dataAula < hoje ? "Data passada" : item.dataAula === hoje ? "Aula de hoje" : atual ? "Em estudo" : "Programada" : "Programada";
              return (
                <li key={item.numero}>
                  <button type="button" aria-label={`Ver lição ${item.numero}: ${item.titulo}`} aria-pressed={item.numero === licao?.numero} onClick={() => setNumeroSelecionado(item.numero)} className={`h-full w-full rounded-2xl border p-4 text-left transition hover:border-purple-400/60 hover:bg-purple-500/10 ${item.numero === licao?.numero ? "border-purple-400/40 bg-purple-500/10" : "border-white/10 bg-white/[0.02]"}`}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-fuchsia-300">Lição {item.numero}</span>
                      <span className={`text-[10px] font-semibold ${atual ? "text-emerald-300" : "text-slate-400"}`}>{status}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-100">{item.titulo}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">Estudo: {exibirDataLicao(item.inicioEstudo)} a {exibirDataLicao(item.fimEstudo)}</p>
                    <p className="mt-1 text-xs font-semibold text-purple-200">Aula: {exibirDataLicao(item.dataAula)}</p>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </details>
    </section>
  );
}
