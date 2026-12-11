import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileText,
  LoaderCircle,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import PageHeader from "../components/ui/pageHeader";
import { Anexos, AnexosPendentes } from "../components/anexos";
import { enviarAnexo, removerArquivosDaOcorrencia } from "../lib/anexos";
import SectionCard from "../components/ui/sectionCard";

type Ocorrencia = {
  id: string;
  data: string;
  descricao: string;
  conferida_em: string | null;
  anexos?: { count: number }[];
};

type Janela =
  | { modo: "ver"; item: Ocorrencia }
  | {
    modo: "editar";
    original: Ocorrencia | null;
    data: string;
    descricao: string;
    arquivos: File[]; // fotos de uma ocorrência nova, enviadas depois de salvar
  };

const POR_PAGINA = 20;

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2.5 text-sm text-coliseu-text outline-none transition placeholder:text-neutral-400 focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10 disabled:cursor-not-allowed disabled:opacity-60";

const CHECK =
  "size-5 shrink-0 cursor-pointer rounded border-coliseu-border accent-coliseu-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-4 py-2.5 text-sm font-medium text-coliseu-text transition hover:border-neutral-300 hover:bg-coliseu-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

function hoje() {
  const d = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");

  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

function paraData(data: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

const dataExtensa = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const dataHora = (iso: string) => {
  const d = new Date(iso);

  return `${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

const diaDaSemana = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", {
    weekday: "long",
  });

function Modal(props: {
  titulo: string;
  fecharNoFundo: boolean;
  aoFechar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;

    if (!dialogo) return;

    if (!dialogo.open) dialogo.showModal();

    return () => {
      if (dialogo.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={props.titulo}
      className="m-auto max-h-[90vh] w-[min(640px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-coliseu-border bg-coliseu-surface p-0 text-coliseu-text shadow-2xl backdrop:bg-black/50"
      onCancel={(e) => {
        e.preventDefault();
        props.aoFechar();
      }}
      onClick={(e) => {
        if (e.target === ref.current && props.fecharNoFundo) {
          props.aoFechar();
        }
      }}
    >
      <div className="flex max-h-[90vh] flex-col">{props.children}</div>
    </dialog>
  );
}

function AlertaErro({
  mensagem,
  aoFechar,
}: {
  mensagem: string;
  aoFechar: () => void;
}) {
  if (!mensagem) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" />

      <p className="min-w-0 flex-1">{mensagem}</p>

      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={aoFechar}
        className="rounded-md p-1 text-red-600 transition hover:bg-red-100 hover:text-red-800"
      >
        <X size={16} />
      </button>
    </div>
  );
}

function Indicador({
  titulo,
  valor,
  detalhe,
  destaque = false,
  icon,
}: {
  titulo: string;
  valor: ReactNode;
  detalhe: string;
  destaque?: boolean;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-coliseu-muted">{titulo}</p>

        <span
          className={`flex size-9 items-center justify-center rounded-lg ${destaque
            ? "bg-coliseu-red-light text-coliseu-red"
            : "bg-coliseu-background text-coliseu-muted"
            }`}
        >
          {icon}
        </span>
      </div>

      <p
        className={`mt-3 text-2xl font-bold tabular-nums ${destaque ? "text-coliseu-red" : "text-coliseu-text"
          }`}
      >
        {valor}
      </p>

      <p className="mt-1 text-xs text-coliseu-muted">{detalhe}</p>
    </div>
  );
}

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

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  if (!lista) {
    return (
      <section className="w-full space-y-4">
        {erro ? (
          <>
            <AlertaErro mensagem={erro} aoFechar={() => setErro("")} />

            <button
              type="button"
              className="inline-flex items-center gap-2 text-sm font-medium text-coliseu-red hover:underline"
              onClick={() => {
                setErro("");
                setVersao((v) => v + 1);
              }}
            >
              <RefreshCw size={15} />
              Tentar novamente
            </button>
          </>
        ) : (
          <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-coliseu-muted">
            <LoaderCircle
              size={20}
              className="animate-spin text-coliseu-red"
            />
            Carregando ocorrências...
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Ocorrências"
        description="Registre e acompanhe as fiscalizações realizadas."
        icon={<FileText size={21} />}
        action={
          <button
            type="button"
            disabled={ocupado}
            onClick={() => editar(null)}
            className={BOTAO_PRIMARIO}
          >
            <Plus size={18} />
            Nova ocorrência
          </button>
        }
      />

      {!janela && (
        <AlertaErro mensagem={erro} aoFechar={() => setErro("")} />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Indicador
          titulo="Total de ocorrências"
          valor={total}
          detalhe="Registros no histórico"
          icon={<FileText size={18} />}
        />

        <Indicador
          titulo="Aguardando conferência"
          valor={pendentes}
          detalhe={
            pendentes === 0
              ? "Tudo conferido pelo dono"
              : "Ainda não conferidas pelo dono"
          }
          destaque={pendentes > 0}
          icon={<ClipboardCheck size={18} />}
        />

        <Indicador
          titulo="Página atual"
          valor={
            <>
              {pagina}
              <span className="ml-1 text-base font-medium text-coliseu-muted">
                / {paginas}
              </span>
            </>
          }
          detalhe={`Até ${POR_PAGINA} registros por página`}
          destaque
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
                className="animate-spin text-coliseu-red"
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
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-coliseu-red-light text-coliseu-red">
                <FileText size={25} />
              </div>

              <p className="font-semibold text-coliseu-text">
                Nenhuma ocorrência registrada
              </p>

              <p className="mt-1 max-w-sm text-sm leading-relaxed text-coliseu-muted">
                Quando uma fiscalização for registrada, ela aparecerá neste
                histórico.
              </p>

              <button
                type="button"
                disabled={ocupado}
                onClick={() => editar(null)}
                className={`${BOTAO_PRIMARIO} mt-5`}
              >
                <Plus size={17} />
                Nova ocorrência
              </button>
            </li>
          ) : (
            lista.map((o) => (
              <li
                key={o.id}
                className="flex items-stretch transition hover:bg-coliseu-background/70"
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
                  <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border border-coliseu-red/10 bg-coliseu-red-light text-coliseu-red">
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
                      <span className="text-sm font-semibold text-coliseu-text transition group-hover:text-coliseu-red">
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
                          <Check size={12} className="text-coliseu-red" />
                          Conferida
                        </span>
                      ) : (
                        <span className="rounded-md bg-coliseu-red-light px-2 py-0.5 text-[11px] font-semibold text-coliseu-red">
                          Aguardando conferência
                        </span>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-2 break-words text-sm leading-relaxed text-coliseu-muted">
                      {o.descricao}
                    </p>

                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-coliseu-red sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                      Ver detalhes
                      <ChevronRight size={14} />
                    </span>
                  </div>

                  <ChevronRight
                    size={19}
                    className="mt-1 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-coliseu-red"
                  />
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="-mx-4 mt-2 flex flex-col gap-3 border-t border-coliseu-border bg-coliseu-background/60 px-4 py-4 sm:-mx-5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span className="text-xs text-coliseu-muted">
            {total === 0
              ? "Nenhuma ocorrência registrada."
              : `Exibindo ${lista.length} de ${total} ${total === 1 ? "ocorrência" : "ocorrências"
              }`}
          </span>

          {paginas > 1 && (
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <button
                type="button"
                aria-label="Página anterior"
                className={BOTAO_SECUNDARIO}
                disabled={atualizando || pagina <= 1}
                onClick={() => setPagina((p) => p - 1)}
              >
                <ChevronLeft size={16} />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-coliseu-text">
                {pagina} de {paginas}
              </span>

              <button
                type="button"
                aria-label="Próxima página"
                className={BOTAO_SECUNDARIO}
                disabled={atualizando || pagina >= paginas}
                onClick={() => setPagina((p) => p + 1)}
              >
                <span className="hidden sm:inline">Próxima</span>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </SectionCard>

      {janela && (
        <Modal
          aoFechar={fechar}
          fecharNoFundo={janela.modo === "ver"}
          titulo={
            janela.modo === "ver"
              ? `Ocorrência de ${dataExtensa(janela.item.data)}`
              : janela.original
                ? "Editar ocorrência"
                : "Nova ocorrência"
          }
        >
          {janela.modo === "ver" ? (
            <div className="flex min-h-0 flex-col">
              <header className="flex items-start justify-between gap-4 border-b border-coliseu-border px-5 py-5">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-coliseu-red/10 bg-coliseu-red-light text-coliseu-red">
                    <CalendarDays size={20} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-tight text-coliseu-text">
                      {dataExtensa(janela.item.data)}
                    </h3>

                    <p className="mt-1 flex items-center gap-1.5 text-xs capitalize text-coliseu-muted">
                      <Clock3 size={13} />
                      {diaDaSemana(janela.item.data)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Fechar"
                  disabled={ocupado}
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg text-coliseu-muted transition hover:bg-coliseu-background hover:text-coliseu-text disabled:opacity-50"
                  onClick={fechar}
                >
                  <X size={19} />
                </button>
              </header>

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
                      className="mt-0.5 shrink-0 animate-spin text-coliseu-red"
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
                  <AlertaErro
                    mensagem={erro}
                    aoFechar={() => setErro("")}
                  />
                </div>
              )}

              <footer className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-coliseu-background/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={ocupado}
                  className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  onClick={() => excluir(janela.item)}
                >
                  {ocupado ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  {ocupado ? "Excluindo..." : "Excluir ocorrência"}
                </button>

                <button
                  type="button"
                  disabled={ocupado}
                  className={BOTAO_PRIMARIO}
                  onClick={() => editar(janela.item)}
                >
                  <Pencil size={16} />
                  Editar ocorrência
                </button>
              </footer>
            </div>
          ) : (
            <form onSubmit={salvar} className="flex min-h-0 flex-col">
              <header className="border-b border-coliseu-border px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-coliseu-red-light text-coliseu-red">
                    {janela.original ? (
                      <Pencil size={19} />
                    ) : (
                      <Plus size={20} />
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-coliseu-text">
                      {janela.original
                        ? "Editar ocorrência"
                        : "Nova ocorrência"}
                    </h3>

                    <p className="mt-0.5 text-sm text-coliseu-muted">
                      Registre os dados da fiscalização realizada.
                    </p>
                  </div>
                </div>
              </header>

              <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5">
                <label className="block max-w-xs text-sm font-semibold text-coliseu-text">
                  Data da fiscalização
                  <input
                    type="date"
                    required
                    max={hoje()}
                    disabled={ocupado}
                    value={janela.data}
                    className={CAMPO}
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
                    className={`${CAMPO} resize-y leading-relaxed`}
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
                  <AlertaErro
                    mensagem={erro}
                    aoFechar={() => setErro("")}
                  />
                )}
              </div>

              <footer className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-coliseu-background/60 px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={ocupado}
                  className={BOTAO_SECUNDARIO}
                  onClick={cancelar}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={ocupado}
                  className={BOTAO_PRIMARIO}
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
                </button>
              </footer>
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}