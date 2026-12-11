import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ImagePlus,
  LoaderCircle,
  Trash2,
  X,
} from "lucide-react";

import {
  MAX_ORIGINAL,
  MAX_POR_ITEM,
  enviarAnexo,
  excluirAnexo,
  linksTemporarios,
  listarAnexos,
  tamanhoLegivel,
  type Anexo,
} from "../lib/anexos";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2 text-sm font-medium text-coliseu-text transition hover:border-neutral-300 hover:bg-coliseu-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const TILE =
  "relative aspect-square overflow-hidden rounded-lg border border-coliseu-border bg-coliseu-background";

const BOTAO_TILE =
  "absolute right-1 top-1 flex size-7 items-center justify-center rounded-md bg-black/60 text-white transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50";

function Aviso({ texto, aoFechar }: { texto: string; aoFechar: () => void }) {
  if (!texto) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
    >
      <AlertCircle size={15} className="mt-0.5 shrink-0" />
      <p className="min-w-0 flex-1 whitespace-pre-line">{texto}</p>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={aoFechar}
        className="rounded p-0.5 text-red-600 hover:bg-red-100"
      >
        <X size={14} />
      </button>
    </div>
  );
}

function Ampliada({
  url,
  nome,
  aoFechar,
}: {
  url: string;
  nome: string;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;

    if (dialogo && !dialogo.open) dialogo.showModal();

    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={`Foto ${nome}`}
      className="m-auto max-h-[92vh] max-w-[min(960px,calc(100%-1rem))] overflow-hidden rounded-2xl border border-coliseu-border bg-coliseu-surface p-0 shadow-2xl backdrop:bg-black/70"
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      onClick={(e) => {
        if (e.target === ref.current) aoFechar();
      }}
    >
      <div className="flex max-h-[92vh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-coliseu-border px-4 py-3">
          <p className="min-w-0 truncate text-sm font-semibold text-coliseu-text">
            {nome}
          </p>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-coliseu-red hover:underline"
            >
              Abrir em nova aba
            </a>

            <button
              type="button"
              aria-label="Fechar foto"
              onClick={aoFechar}
              className="flex size-8 items-center justify-center rounded-lg text-coliseu-muted hover:bg-coliseu-background hover:text-coliseu-text"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="min-h-0 overflow-auto bg-black/5 p-2">
          <img
            src={url}
            alt={nome}
            className="mx-auto max-h-[78vh] w-auto max-w-full rounded-lg object-contain"
          />
        </div>
      </div>
    </dialog>
  );
}

// ---------------------------------------------------------------------
// Fotos de uma ocorrência já salva: ver, anexar e excluir
// ---------------------------------------------------------------------
export function Anexos({
  ocorrenciaId,
  aoMudar,
}: {
  ocorrenciaId: string;
  aoMudar?: () => void;
}) {
  const [itens, setItens] = useState<Anexo[] | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(0);
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const [aberta, setAberta] = useState<Anexo | null>(null);
  const [erro, setErro] = useState("");
  const entrada = useRef<HTMLInputElement>(null);

  async function carregar() {
    try {
      const lista = await listarAnexos(ocorrenciaId);
      const mapa = await linksTemporarios(lista.map((a) => a.caminho));

      setItens(lista);
      setLinks(mapa);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os anexos.");
      setItens((atual) => atual ?? []);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ocorrenciaId]);

  async function escolher(arquivos: FileList | null) {
    if (!arquivos || arquivos.length === 0 || !itens) return;

    const escolhidos = Array.from(arquivos);
    const vagas = MAX_POR_ITEM - itens.length;
    const aceitos = escolhidos.slice(0, Math.max(0, vagas));
    const falhas: string[] = [];

    if (escolhidos.length > aceitos.length) {
      falhas.push(`Cada ocorrência aceita até ${MAX_POR_ITEM} fotos.`);
    }

    setErro("");
    setEnviando(aceitos.length);

    for (const arquivo of aceitos) {
      try {
        await enviarAnexo(ocorrenciaId, arquivo);
      } catch (e) {
        falhas.push(e instanceof Error ? e.message : `Falha ao enviar "${arquivo.name}".`);
      }

      setEnviando((n) => n - 1);
    }

    if (entrada.current) entrada.current.value = "";

    await carregar();
    aoMudar?.();

    if (falhas.length) setErro(falhas.join("\n"));
  }

  async function excluir(anexo: Anexo) {
    if (!window.confirm(`Excluir a foto "${anexo.nome}"?\n\nEssa ação não pode ser desfeita.`)) {
      return;
    }

    setExcluindo(anexo.id);
    setErro("");

    try {
      await excluirAnexo(anexo.id);
      await carregar();
      aoMudar?.();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir a foto.");
    } finally {
      setExcluindo(null);
    }
  }

  const total = itens?.length ?? 0;
  const ocupado = enviando > 0 || excluindo !== null;
  const cheio = total >= MAX_POR_ITEM;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-coliseu-red" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-coliseu-muted">
            Fotos ({total}/{MAX_POR_ITEM})
          </h4>
        </div>

        <button
          type="button"
          disabled={ocupado || cheio || !itens}
          className={BOTAO_SECUNDARIO}
          onClick={() => entrada.current?.click()}
        >
          {enviando > 0 ? (
            <LoaderCircle size={16} className="animate-spin text-coliseu-red" />
          ) : (
            <ImagePlus size={16} />
          )}
          {enviando > 0 ? "Enviando..." : "Anexar foto"}
        </button>

        <input
          ref={entrada}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Escolher fotos"
          onChange={(e) => escolher(e.target.files)}
        />
      </div>

      <Aviso texto={erro} aoFechar={() => setErro("")} />

      {!itens ? (
        <p className="flex items-center gap-2 text-xs text-coliseu-muted">
          <LoaderCircle size={14} className="animate-spin text-coliseu-red" />
          Carregando fotos...
        </p>
      ) : total === 0 && enviando === 0 ? (
        <p className="text-sm text-coliseu-muted">
          Nenhuma foto anexada. As fotos são reduzidas automaticamente (até{" "}
          {tamanhoLegivel(MAX_ORIGINAL)} cada).
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {itens.map((a) => (
            <li key={a.id} className={TILE}>
              <button
                type="button"
                aria-label={`Ver foto ${a.nome}`}
                disabled={!links[a.caminho]}
                onClick={() => setAberta(a)}
                className="block size-full"
              >
                {links[a.caminho] && (
                  <img
                    src={links[a.caminho]}
                    alt={a.nome}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                )}
              </button>

              <button
                type="button"
                aria-label={`Excluir foto ${a.nome}`}
                disabled={ocupado}
                className={BOTAO_TILE}
                onClick={() => excluir(a)}
              >
                {excluindo === a.id ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
              </button>
            </li>
          ))}

          {Array.from({ length: enviando }).map((_, i) => (
            <li key={`env-${i}`} className={`${TILE} flex items-center justify-center`}>
              <LoaderCircle size={20} className="animate-spin text-coliseu-red" />
            </li>
          ))}
        </ul>
      )}

      {aberta && links[aberta.caminho] && (
        <Ampliada
          url={links[aberta.caminho]}
          nome={aberta.nome}
          aoFechar={() => setAberta(null)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// Fotos escolhidas no formulário de uma ocorrência NOVA: ficam esperando
// e são enviadas logo depois de salvar (só então existe o id).
// ---------------------------------------------------------------------
export function AnexosPendentes({
  arquivos,
  aoMudar,
  desabilitado,
}: {
  arquivos: File[];
  aoMudar: (arquivos: File[]) => void;
  desabilitado?: boolean;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState("");
  const [previas, setPrevias] = useState<string[]>([]);

  useEffect(() => {
    const urls = arquivos.map((a) => URL.createObjectURL(a));

    setPrevias(urls);

    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [arquivos]);

  function escolher(lista: FileList | null) {
    if (!lista) return;

    const novos = Array.from(lista);
    const problemas: string[] = [];
    const validos = novos.filter((a) => {
      if (!a.type.startsWith("image/")) {
        problemas.push(`"${a.name}" não é uma imagem.`);
        return false;
      }

      if (a.size > MAX_ORIGINAL) {
        problemas.push(`"${a.name}" passa de 10 MB.`);
        return false;
      }

      return true;
    });

    const vagas = MAX_POR_ITEM - arquivos.length;

    if (validos.length > vagas) {
      problemas.push(`Cada ocorrência aceita até ${MAX_POR_ITEM} fotos.`);
    }

    aoMudar([...arquivos, ...validos.slice(0, Math.max(0, vagas))]);
    setAviso(problemas.join("\n"));

    if (entrada.current) entrada.current.value = "";
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-coliseu-text">
          Fotos
          <span className="ml-1 font-normal text-coliseu-muted">
            (opcional, até {MAX_POR_ITEM})
          </span>
        </p>

        <button
          type="button"
          disabled={desabilitado || arquivos.length >= MAX_POR_ITEM}
          className={BOTAO_SECUNDARIO}
          onClick={() => entrada.current?.click()}
        >
          <ImagePlus size={16} />
          Escolher fotos
        </button>

        <input
          ref={entrada}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Escolher fotos"
          onChange={(e) => escolher(e.target.files)}
        />
      </div>

      <Aviso texto={aviso} aoFechar={() => setAviso("")} />

      {arquivos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {arquivos.map((a, i) => (
            <li key={`${a.name}-${i}`} className={TILE}>
              {previas[i] && (
                <img src={previas[i]} alt={a.name} className="size-full object-cover" />
              )}

              <button
                type="button"
                aria-label={`Remover foto ${a.name}`}
                disabled={desabilitado}
                className={BOTAO_TILE}
                onClick={() => aoMudar(arquivos.filter((_, j) => j !== i))}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}