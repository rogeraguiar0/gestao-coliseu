import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileText,
  LoaderCircle,
  Paperclip,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

import { enviarAnexo, removerArquivosDaOcorrencia } from "../lib/anexos";
import { supabase } from "../lib/supabase";
import { CAMPO_ROTULADO } from "../styles/classes";
import { dataExtensa, dataHora, diaDaSemana, hoje, paraData } from "../utils/date";
import { plural, totalDePaginas } from "../utils/format";
import { Anexos, AnexosPendentes } from "../components/anexos";
import Alert from "../components/ui/alert";
import Button from "../components/ui/button";
import LoadState from "../components/ui/loadState";
import Modal, { ModalHeader } from "../components/ui/modal";
import PageHeader from "../components/ui/pageHeader";
import Pagination from "../components/ui/pagination";
import SectionCard from "../components/ui/sectionCard";
import StatCard from "../components/ui/statCard";
import type { Janela, Ocorrencia } from "../types/ocorrencias";

const POR_PAGINA = 20;

const CHECK =
  "size-5 shrink-0 cursor-pointer rounded border-coliseu-border accent-coliseu-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export default function Ocorrencias() {
  const [lista, setLista] = useState<Ocorrencia[] | null>(null);
  const [total, setTotal] = useState(0);
  const [pendentes, setPendentes] = useState(0);
  const [conferindo, setConferindo] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;

    setAtualizando(true);

    supabase
      .from("ocorrencias")
      .select("id, data, descricao, conferida_em, anexos(count)", { count: "exact" })
      .order("data", { ascending: false })
      .order("criado_em", { ascending: false })
      .order("id")
      .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1)
      .then(({ data, count, error }) => {
        if (ignorar) return;

        setAtualizando(false);

        if (error) {
          setErro(error.message);
          return;
        }

        setErro("");
        setLista(data as Ocorrencia[]);
        setTotal(count ?? 0);
      });

    // quantas ainda faltam o dono conferir
    supabase
      .from("ocorrencias")
      .select("id", { count: "exact", head: true })
      .is("conferida_em", null)
      .then(({ count, error }) => {
        if (!ignorar && !error) setPendentes(count ?? 0);
      });

    return () => {
      ignorar = true;
    };
  }, [pagina, versao]);

  function abrir(nova: Janela) {
    setErro("");
    setJanela(nova);
  }

  const editar = (item: Ocorrencia | null) =>
    abrir({
      modo: "editar",
      original: item,
      data: item?.data ?? hoje(),
      descricao: item?.descricao ?? "",
      arquivos: [],
    });

  function alterado(j: Janela) {
    if (j.modo !== "editar") return false;

    if (!j.original) {
      return j.descricao.trim() !== "" || j.arquivos.length > 0;
    }

    return (
      j.data !== j.original.data ||
      j.descricao !== j.original.descricao
    );
  }

  const podeDescartar = () =>
    !janela ||
    !alterado(janela) ||
    window.confirm("Descartar as alterações?");

  function fechar() {
    if (ocupado || !podeDescartar()) return;

    setErro("");
    setJanela(null);
  }

  function cancelar() {
    if (janela?.modo !== "editar") return;

    if (!janela.original) {
      return fechar();
    }

    if (podeDescartar()) {
      abrir({
        modo: "ver",
        item: janela.original,
      });
    }
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();

    if (janela?.modo !== "editar") return;

    if (!janela.descricao.trim()) {
      return setErro("Descreva a fiscalização.");
    }

    setOcupado(true);
    setErro("");

    const { data: idSalvo, error } = await supabase.rpc("salvar_ocorrencia", {
      p_id: janela.original?.id,
      p_data: janela.data,
      p_descricao: janela.descricao,
    });

    if (error) {
      setOcupado(false);
      return setErro(error.message);
    }

    // ocorrência nova: agora que existe o id, envia as fotos escolhidas
    const falhas: string[] = [];

    if (!janela.original && janela.arquivos.length > 0 && idSalvo) {
      for (const arquivo of janela.arquivos) {
        try {
          await enviarAnexo(idSalvo, arquivo);
        } catch (e) {
          falhas.push(e instanceof Error ? e.message : `Falha ao enviar "${arquivo.name}".`);
        }
      }
    }

    setOcupado(false);

    if (!janela.original) {
      setPagina(1);
    }

    setVersao((v) => v + 1);

    if (falhas.length > 0 && idSalvo) {
      // a ocorrência foi salva: abre o detalhe para tentar as fotos de novo
      setErro(`A ocorrência foi salva, mas nem todas as fotos foram enviadas:\n${falhas.join("\n")}`);
      return setJanela({
        modo: "ver",
        item: {
          id: idSalvo,
          data: janela.data,
          descricao: janela.descricao.trim(),
          conferida_em: null,
        },
      });
    }

    setJanela(null);
  }

  async function conferir(item: Ocorrencia, conferida: boolean) {
    if (conferindo) return;

    setConferindo(item.id);
    setErro("");

    const { data, error } = await supabase.rpc("conferir_ocorrencia", {
      p_id: item.id,
      p_conferida: conferida,
    });

    setConferindo(null);

    if (error) {
      return setErro(error.message);
    }

    const em = (data as string | null) ?? null;

    // mantém o detalhe aberto com a marca atualizada
    setJanela((atual) =>
      atual?.modo === "ver" && atual.item.id === item.id
        ? { modo: "ver", item: { ...atual.item, conferida_em: em } }
        : atual
    );
    setVersao((v) => v + 1);
  }

  async function excluir(item: Ocorrencia) {
    const confirmado = window.confirm(
      `Excluir a ocorrência de ${dataExtensa(item.data)} e as fotos anexadas?\n\nEssa ação não pode ser desfeita.`
    );

    if (!confirmado) return;

    setOcupado(true);
    setErro("");

    await removerArquivosDaOcorrencia(item.id);

    const { error } = await supabase.rpc("excluir_ocorrencia", {
      p_id: item.id,
    });

    setOcupado(false);

    if (error) {
      return setErro(error.message);
    }

    if (lista?.length === 1 && pagina > 1) {
      setPagina((p) => p - 1);
    }

    setJanela(null);
    setVersao((v) => v + 1);
  }

  const paginas = totalDePaginas(total, POR_PAGINA);

  if (!lista) {
    return (
      <LoadState
        message="Carregando ocorrências..."
        error={erro}
        onRetry={() => {
          setErro("");
          setVersao((v) => v + 1);
        }}
      />
    );
  }

  return (
    <section className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Ocorrências"
        description="Registre e acompanhe as fiscalizações realizadas."
        action={
          <Button
            type="button"
            disabled={ocupado}
            onClick={() => editar(null)}
            variant="primary"
          >
            <Plus size={18} />
            Nova ocorrência
          </Button>
        }
      />

      {!janela && (
        <Alert message={erro} onClose={() => setErro("")} />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Total de ocorrências"
          value={total}
          description="Registros no histórico"
          icon={<FileText size={18} />}
        />

        <StatCard
          label="Aguardando conferência"
          value={pendentes}
          description={
            pendentes === 0
              ? "Tudo conferido pelo dono"
              : "Ainda não conferidas pelo dono"
          }
          tone={pendentes > 0 ? "highlight" : "default"}
          icon={<ClipboardCheck size={18} />}
        />

        <StatCard
          label="Página atual"
          value={
            <>
              {pagina}
              <span className="ml-1 text-base font-medium text-coliseu-muted">
                / {paginas}
              </span>
            </>
          }
          description={`Até ${POR_PAGINA} registros por página`}
          icon={<CalendarDays size={18} />}
        />
      </div>

      <SectionCard
        title="Histórico de ocorrências"
        description="As fiscalizações são exibidas da mais recente para a mais antiga."
        action={
          atualizando ? (
            <span className="inline-flex items-center gap-2 text-xs text-coliseu-muted">
              <LoaderCircle
                size={14}
                className="animate-spin text-coliseu-red-bright"
              />
              Atualizando
            </span>
          ) : undefined
        }
      >
        <ul
          aria-busy={atualizando}
          className={`-mx-4 divide-y divide-coliseu-border transition-opacity sm:-mx-5 ${atualizando ? "opacity-50" : ""
            }`}
        >
          {lista.length === 0 ? (
            <li className="flex flex-col items-center px-5 py-12 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-coliseu-red-light text-coliseu-red-bright">
                <FileText size={25} />
              </div>

              <p className="font-semibold text-coliseu-text">
                Nenhuma ocorrência registrada
              </p>

              <p className="mt-1 max-w-sm text-sm leading-relaxed text-coliseu-muted">
                Quando uma fiscalização for registrada, ela aparecerá neste
                histórico.
              </p>

              <Button
                type="button"
                disabled={ocupado}
                onClick={() => editar(null)}
                variant="primary"
                className="mt-5"
              >
                <Plus size={17} />
                Nova ocorrência
              </Button>
            </li>
          ) : (
            lista.map((o) => (
              <li
                key={o.id}
                className="flex items-stretch transition hover:bg-coliseu-raised/70"
              >
                <div className="flex items-center pl-4 sm:pl-5">
                  <input
                    type="checkbox"
                    className={CHECK}
                    checked={!!o.conferida_em}
                    disabled={ocupado || conferindo !== null}
                    title="Conferida pelo dono da academia"
                    aria-label={`Conferida pelo dono: ocorrência de ${dataExtensa(o.data)}`}
                    onChange={(e) => conferir(o, e.target.checked)}
                  />
                </div>

                <button
                  type="button"
                  aria-haspopup="dialog"
                  disabled={ocupado}
                  onClick={() => abrir({ modo: "ver", item: o })}
                  className="group flex min-w-0 flex-1 items-start gap-3 py-5 pl-3 pr-4 text-left disabled:cursor-not-allowed sm:gap-4 sm:pl-4 sm:pr-5"
                >
                  <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border border-coliseu-red/10 bg-coliseu-red-light text-coliseu-red-bright">
                    <span className="text-base font-bold leading-none tabular-nums">
                      {paraData(o.data)
                        .getDate()
                        .toString()
                        .padStart(2, "0")}
                    </span>
                    <span className="mt-0.5 text-[9px] font-semibold uppercase">
                      {paraData(o.data).toLocaleDateString("pt-BR", {
                        month: "short",
                      })}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-coliseu-text transition group-hover:text-coliseu-red-bright">
                        {dataExtensa(o.data)}
                      </span>

                      <span className="text-xs capitalize text-coliseu-muted">
                        {diaDaSemana(o.data)}
                      </span>

                      {(o.anexos?.[0]?.count ?? 0) > 0 && (
                        <span
                          className="inline-flex items-center gap-1 text-xs text-coliseu-muted"
                          title="Fotos anexadas"
                        >
                          <Paperclip size={13} />
                          {o.anexos?.[0]?.count}
                        </span>
                      )}

                      {o.conferida_em ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-coliseu-background px-2 py-0.5 text-[11px] font-semibold text-coliseu-text">
                          <Check size={12} className="text-coliseu-red-bright" />
                          Conferida
                        </span>
                      ) : (
                        <span className="rounded-md bg-coliseu-red-light px-2 py-0.5 text-[11px] font-semibold text-coliseu-red-bright">
                          Aguardando conferência
                        </span>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-2 break-words text-sm leading-relaxed text-coliseu-muted">
                      {o.descricao}
                    </p>

                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-coliseu-red-bright sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                      Ver detalhes
                      <ChevronRight size={14} />
                    </span>
                  </div>

                  <ChevronRight
                    size={19}
                    className="mt-1 shrink-0 text-coliseu-muted transition group-hover:translate-x-0.5 group-hover:text-coliseu-red-bright"
                  />
                </button>
              </li>
            ))
          )}
        </ul>

        <Pagination
          page={pagina}
          totalPages={paginas}
          onPageChange={setPagina}
          disabled={atualizando}
          summary={
            total === 0
              ? "Nenhuma ocorrência registrada."
              : `Exibindo ${lista.length} de ${plural(total, "ocorrência", "ocorrências")}`
          }
          className="-mx-4 mt-2 sm:-mx-5"
        />
      </SectionCard>

      {janela && (
        <Modal
          onClose={fechar}
          closeOnBackdrop={janela.modo === "ver"}
          title={
            janela.modo === "ver"
              ? `Ocorrência de ${dataExtensa(janela.item.data)}`
              : janela.original
                ? "Editar ocorrência"
                : "Nova ocorrência"
          }
        >
          {janela.modo === "ver" ? (
            <div className="flex min-h-0 flex-col">
              <ModalHeader
                title={dataExtensa(janela.item.data)}
                description={
                  <span className="flex items-center gap-1.5 text-xs capitalize">
                    <Clock3 size={13} />
                    {diaDaSemana(janela.item.data)}
                  </span>
                }
                icon={<CalendarDays size={20} />}
                disabled={ocupado}
                onClose={fechar}
              />

              <div className="min-h-0 overflow-y-auto px-5 py-6">
                <label className="mb-6 flex cursor-pointer items-start gap-3 rounded-xl border border-coliseu-border bg-coliseu-background/60 p-4">
                  <input
                    type="checkbox"
                    className={`${CHECK} mt-0.5`}
                    checked={!!janela.item.conferida_em}
                    disabled={ocupado || conferindo !== null}
                    onChange={(e) =>
                      conferir(janela.item, e.target.checked)
                    }
                  />

                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block font-semibold text-coliseu-text">
                      Conferida pelo dono da academia
                    </span>

                    <span className="mt-0.5 block text-xs text-coliseu-muted">
                      {janela.item.conferida_em
                        ? `Marcada em ${dataHora(janela.item.conferida_em)}`
                        : "Marque quando o dono tiver conferido esta ocorrência."}
                    </span>
                  </span>

                  {conferindo === janela.item.id && (
                    <LoaderCircle
                      size={16}
                      className="mt-0.5 shrink-0 animate-spin text-coliseu-red-bright"
                    />
                  )}
                </label>

                <div className="mb-4 flex items-center gap-2">
                  <span className="size-2 rounded-full bg-coliseu-red" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-coliseu-muted">
                    Descrição da fiscalização
                  </h4>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-coliseu-text">
                  {janela.item.descricao}
                </p>

                <div className="mt-6 border-t border-coliseu-border pt-5">
                  <Anexos
                    ocorrenciaId={janela.item.id}
                    aoMudar={() => setVersao((v) => v + 1)}
                  />
                </div>
              </div>

              {erro && (
                <div className="px-5 pb-3">
                  <Alert
                    message={erro}
                    onClose={() => setErro("")}
                  />
                </div>
              )}

              <footer className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-coliseu-background/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={ocupado}
                  className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-coliseu-red-bright transition hover:bg-coliseu-red-light disabled:opacity-50"
                  onClick={() => excluir(janela.item)}
                >
                  {ocupado ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  {ocupado ? "Excluindo..." : "Excluir ocorrência"}
                </button>

                <Button
                  type="button"
                  disabled={ocupado}
                  variant="primary"
                  onClick={() => editar(janela.item)}
                >
                  <Pencil size={16} />
                  Editar ocorrência
                </Button>
              </footer>
            </div>
          ) : (
            <form onSubmit={salvar} className="flex min-h-0 flex-col">
              <ModalHeader
                title={
                  janela.original ? "Editar ocorrência" : "Nova ocorrência"
                }
                description="Registre os dados da fiscalização realizada."
                icon={
                  janela.original ? <Pencil size={19} /> : <Plus size={20} />
                }
                disabled={ocupado}
                onClose={fechar}
              />

              <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5">
                <label className="block max-w-xs text-sm font-semibold text-coliseu-text">
                  Data da fiscalização
                  <input
                    type="date"
                    required
                    max={hoje()}
                    disabled={ocupado}
                    value={janela.data}
                    className={CAMPO_ROTULADO}
                    onChange={(e) =>
                      setJanela({ ...janela, data: e.target.value })
                    }
                  />
                </label>

                <label className="block text-sm font-semibold text-coliseu-text">
                  Descrição
                  <span className="ml-1 font-normal text-coliseu-muted">
                    (obrigatória)
                  </span>

                  <textarea
                    autoFocus
                    required
                    rows={10}
                    maxLength={5000}
                    disabled={ocupado}
                    value={janela.descricao}
                    className={`${CAMPO_ROTULADO} resize-y leading-relaxed`}
                    placeholder="Descreva o que foi observado durante a fiscalização..."
                    onChange={(e) =>
                      setJanela({
                        ...janela,
                        descricao: e.target.value,
                      })
                    }
                  />

                  <span className="mt-1 block text-right text-xs font-normal text-coliseu-muted">
                    {janela.descricao.length}/5000 caracteres
                  </span>
                </label>

                {!janela.original && (
                  <AnexosPendentes
                    arquivos={janela.arquivos}
                    desabilitado={ocupado}
                    aoMudar={(arquivos) => setJanela({ ...janela, arquivos })}
                  />
                )}

                {janela.original?.conferida_em && (
                  <p className="rounded-lg bg-coliseu-background px-3 py-2 text-xs text-coliseu-muted">
                    Esta ocorrência está marcada como conferida. Se você
                    alterar a data ou a descrição, a marca é removida e o
                    dono precisa conferir de novo.
                  </p>
                )}

                {erro && (
                  <Alert
                    message={erro}
                    onClose={() => setErro("")}
                  />
                )}
              </div>

              <footer className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-coliseu-background/60 px-5 py-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  disabled={ocupado}
                  variant="secondary"
                  onClick={cancelar}
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  disabled={ocupado}
                  variant="primary"
                >
                  {ocupado ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {ocupado
                    ? janela.arquivos.length > 0
                      ? "Salvando e enviando fotos..."
                      : "Salvando..."
                    : "Salvar ocorrência"}
                </Button>
              </footer>
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}