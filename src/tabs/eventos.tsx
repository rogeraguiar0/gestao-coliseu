import { useEffect, useState } from "react";
import { CalendarDays, Info, MapPin, RefreshCw, Users, Wallet } from "lucide-react";

import { supabase } from "../lib/supabase";
import { dataExtensa } from "../utils/date";
import { plural, reais, totalDePaginas } from "../utils/format";
import { usePapel } from "../utils/roles";
import EventosAdmin from "../components/eventosAdmin";
import Alert from "../components/ui/alert";
import LoadState from "../components/ui/loadState";
import PageHeader from "../components/ui/pageHeader";
import Pagination from "../components/ui/pagination";
import SectionCard from "../components/ui/sectionCard";
import StatCard from "../components/ui/statCard";
import type { ListaEventos } from "../types/eventos";

function EventosLista() {
  const [lista, setLista] = useState<ListaEventos | null>(null);
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;

    setAtualizando(true);

    supabase
      .rpc("painel_eventos", { p_pagina: pagina })
      .then(({ data, error }) => {
        if (ignorar) return;

        setAtualizando(false);

        if (error) {
          setErro(error.message);
          return;
        }

        setErro("");
        setLista(data as unknown as ListaEventos);
      });

    return () => {
      ignorar = true;
    };
  }, [pagina, versao]);

  const tentarNovamente = () => {
    setErro("");
    setVersao((v) => v + 1);
  };

  if (!lista) {
    return (
      <LoadState
        message="Carregando eventos..."
        error={erro}
        onRetry={tentarNovamente}
      />
    );
  }

  const paginas = totalDePaginas(lista.total, lista.por_pagina);

  return (
    <section className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Eventos"
        description="Consulte os eventos cadastrados e suas informações."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-coliseu-border bg-coliseu-surface px-3 py-1.5 text-sm font-medium text-coliseu-muted">
            <CalendarDays size={15} />
            {lista.total} {lista.total === 1 ? "evento" : "eventos"}
          </span>
        }
      />

      <Alert message={erro} onClose={() => setErro("")} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard
          label="Eventos cadastrados"
          value={lista.total}
          description="Total de eventos disponíveis"
          icon={<CalendarDays size={19} />}
        />

        <StatCard
          label="Página atual"
          value={`${pagina} / ${paginas}`}
          description={`${lista.por_pagina} eventos por página`}
          icon={<Users size={19} />}
        />
      </div>

      <SectionCard
        title="Eventos cadastrados"
        description="Informações gerais dos eventos."
        action={
          atualizando ? (
            <span className="inline-flex items-center gap-2 text-xs text-coliseu-muted">
              <RefreshCw size={14} className="animate-spin" />
              Atualizando
            </span>
          ) : undefined
        }
      >
        <div
          aria-busy={atualizando}
          className={`-mx-4 -mb-4 divide-y divide-coliseu-border transition-opacity sm:-mx-5 sm:-mb-5 ${atualizando ? "opacity-50" : ""
            }`}
        >
          {lista.eventos.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-14 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-coliseu-background text-coliseu-muted">
                <CalendarDays size={25} />
              </div>

              <p className="mt-4 font-semibold text-coliseu-text">
                Nenhum evento cadastrado
              </p>

              <p className="mt-1 max-w-xs text-sm text-coliseu-muted">
                Os eventos cadastrados pela administração aparecerão aqui.
              </p>
            </div>
          ) : (
            lista.eventos.map((evento) => {
              const dia = new Date(`${evento.data}T00:00:00`).getDate();

              return (
                <article
                  key={evento.id}
                  className="flex items-start gap-4 px-4 py-5 transition-colors hover:bg-coliseu-raised/60 sm:px-5"
                >
                  <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-coliseu-red/40 bg-coliseu-red-light text-coliseu-red-bright">
                    <span className="text-lg font-bold leading-none">
                      {String(dia).padStart(2, "0")}
                    </span>
                    <span className="mt-1 text-[9px] font-bold uppercase tracking-wide">
                      {new Date(`${evento.data}T00:00:00`)
                        .toLocaleDateString("pt-BR", { month: "short" })
                        .replace(".", "")}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-sm font-semibold text-coliseu-text">
                      {evento.titulo}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-coliseu-muted">
                      <span>{dataExtensa(evento.data)}</span>

                      {evento.local && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin size={13} className="shrink-0" />
                          <span className="break-words">{evento.local}</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-coliseu-border bg-coliseu-background px-2.5 py-1.5 text-xs text-coliseu-muted">
                        <Users size={13} />
                        <strong className="text-coliseu-text">
                          {evento.participantes}
                        </strong>
                        {evento.participantes === 1
                          ? "participante"
                          : "participantes"}
                      </span>

                      {evento.valor_padrao > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-coliseu-border bg-coliseu-background px-2.5 py-1.5 text-xs text-coliseu-muted">
                          <Wallet size={13} />
                          <strong className="text-coliseu-text">
                            {reais(evento.valor_padrao)}
                          </strong>
                          <span className="text-coliseu-muted">
                            / participante
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <Pagination
          page={pagina}
          totalPages={paginas}
          onPageChange={setPagina}
          disabled={atualizando}
          summary={
            lista.total === 0
              ? "Nenhum evento cadastrado."
              : `${plural(lista.total, "evento", "eventos")} no total`
          }
          className="-mx-4 -mb-4 mt-4 sm:-mx-5 sm:-mb-5"
        />
      </SectionCard>

      <div className="flex items-start gap-3 rounded-xl border border-coliseu-border bg-coliseu-background px-4 py-3">
        <Info size={16} className="mt-0.5 shrink-0 text-coliseu-muted" />

        <p className="text-xs leading-relaxed text-coliseu-muted">
          Participantes e pagamentos dos eventos são gerenciados exclusivamente
          pela administração.
        </p>
      </div>
    </section>
  );
}

export default function EventosTab() {
  const papel = usePapel();

  if (!papel) return <LoadState />;

  return papel === "admin" ? <EventosAdmin /> : <EventosLista />;
}
