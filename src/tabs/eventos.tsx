import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client
import { usePapel } from "../utils/roles";
import EventosAdmin from "../components/eventosAdmin";

type Linha = {
  id: string; titulo: string; data: string; local: string | null;
  valor_padrao: number; participantes: number;
};
type Lista = { total: number; por_pagina: number; eventos: Linha[] };

const reais = (v: number) =>
  v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataExtensa = (data: string) => {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("pt-BR", {
    day: "numeric", month: "long", year: "numeric",
  });
};

/** Gestão: só a lista. Detalhes, participantes e pagamentos são da administradora. */
function EventosLista() {
  const [lista, setLista] = useState<Lista | null>(null);
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;
    setAtualizando(true);
    supabase.rpc("painel_eventos", { p_pagina: pagina }).then(({ data, error }) => {
      if (ignorar) return;
      setAtualizando(false);
      if (error) return setErro(error.message);
      setErro("");
      setLista(data as unknown as Lista);
    });
    return () => {
      ignorar = true;
    };
  }, [pagina, versao]);

  if (!lista) {
    return (
      <div className="text-sm">
        {erro ? (
          <>
            <p role="alert" className="mb-2 text-red-600">{erro}</p>
            <button className="underline" onClick={() => setVersao((v) => v + 1)}>
              Tentar de novo
            </button>
          </>
        ) : (
          <p className="text-neutral-500">Carregando eventos...</p>
        )}
      </div>
    );
  }

  const paginas = Math.max(1, Math.ceil(lista.total / lista.por_pagina));

  return (
    <section className="w-full min-w-0 bg-white text-black">
      <header className="mb-6">
        <h2 className="text-xl font-semibold">Eventos</h2>
        <div className="mt-2 h-0.5 w-8 bg-red-600" />
      </header>

      {erro && <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">{erro}</p>}

      <ul aria-busy={atualizando}
        className={`border-t border-black ${atualizando ? "opacity-50" : ""}`}>
        {lista.eventos.map((e) => (
          <li key={e.id} className="border-b border-neutral-200 border-l-2 border-l-red-600 py-4 pl-4">
            <p className="wrap-break-word text-lg font-semibold">{e.titulo}</p>
            <p className="text-sm text-neutral-600">
              {dataExtensa(e.data)}{e.local ? ` · ${e.local}` : ""}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {e.participantes} {e.participantes === 1 ? "participante" : "participantes"}
              {e.valor_padrao > 0 && ` · ${reais(e.valor_padrao)} por participante`}
            </p>
          </li>
        ))}
      </ul>

      <footer className="mt-3 flex items-center justify-between text-sm text-neutral-500">
        <span>
          {lista.total === 0
            ? "Nenhum evento cadastrado."
            : `${lista.total} ${lista.total === 1 ? "evento" : "eventos"}`}
        </span>
        {paginas > 1 && (
          <div className="flex items-center gap-3">
            <button aria-label="Página anterior" className="px-3 py-1 disabled:opacity-30"
              disabled={atualizando || pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
              ‹
            </button>
            <span>{pagina} de {paginas}</span>
            <button aria-label="Próxima página" className="px-3 py-1 disabled:opacity-30"
              disabled={atualizando || pagina >= paginas} onClick={() => setPagina((p) => p + 1)}>
              ›
            </button>
          </div>
        )}
      </footer>

      <p className="mt-6 text-xs text-neutral-500">
        Participantes e pagamentos dos eventos são lançados pela administradora.
      </p>
    </section>
  );
}

export default function EventosTab() {
  const papel = usePapel();
  if (!papel) return <p className="text-sm text-neutral-500">Carregando...</p>;
  return papel === "admin" ? <EventosAdmin /> : <EventosLista />;
}