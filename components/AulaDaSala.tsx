"use client";

import { useState } from "react";
import { obterDataSaoPaulo, type Licao } from "@/lib/licoes";
import { useSala } from "./SalaProvider";

function proximoSabado() {
  const data = new Date(`${obterDataSaoPaulo(new Date())}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + (6 - data.getUTCDay() + 7) % 7);
  return data.toISOString().slice(0, 10);
}

export function AulaDaSala({ onPlanejar }: { onPlanejar: (licao: Licao) => void }) {
  const { sala } = useSala();
  const [data, setData] = useState(proximoSabado);
  const sabado = /^\d{4}-\d{2}-\d{2}$/.test(data) && new Date(`${data}T12:00:00Z`).getUTCDay() === 6;
  function abrir() {
    if (!sabado) return;
    onPlanejar({ numero: 0, titulo: `Aula — ${sala?.nome}`, ano: Number(data.slice(0, 4)), trimestre: Math.floor((Number(data.slice(5, 7)) - 1) / 3) + 1, inicioEstudo: data, fimEstudo: data, dataAula: data, leitura: "", verso: "" });
  }
  return <section className="mb-6 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="text-xl font-bold">Aula dos Adolescentes</h2><p className="text-sm">Organize as atividades e a participação da turma. O planejamento é independente da data da chamada.</p><label className="block text-sm font-semibold">Sábado da aula<input aria-label="Sábado da aula" type="date" value={data} onChange={(e) => setData(e.target.value)} className="ml-3 rounded-xl border px-3 py-2" /></label>{!sabado && <p role="alert" className="text-sm">Escolha um sábado para planejar a aula.</p>}<button disabled={!sabado} className="acao-sala rounded-xl bg-teal-700 px-4 py-2 font-bold text-white disabled:opacity-50" onClick={abrir}>Planejar aula e escala</button></section>;
}
