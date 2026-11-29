import {
  useEffect, useRef, useState, type FormEvent, type ReactNode,
} from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Ocorrencia = { id: string; data: string; descricao: string };
type Janela =
  | { modo: "ver"; item: Ocorrencia }
  // original = null quando é um lançamento novo
  | { modo: "editar"; original: Ocorrencia | null; data: string; descricao: string };

const POR_PAGINA = 20;
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";

// data local no formato AAAA-MM-DD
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
    day: "numeric", month: "long", year: "numeric",
  });
const diaDaSemana = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", { weekday: "long" });

function Modal(props: {
  titulo: string; fecharNoFundo: boolean; aoFechar: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current!;
    if (!dialogo.open) dialogo.showModal();
    dialogo.querySelector("textarea")?.focus();
    return () => dialogo.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={props.titulo}
      className="m-auto w-[min(640px,calc(100%-2rem))] border border-t-2 border-black border-t-red-600 bg-white p-0 text-black backdrop:bg-black/40"
      onCancel={(e) => { e.preventDefault(); props.aoFechar(); }}
      onKeyDown={(e) => {
        if (e.key === "Escape") { e.preventDefault(); props.aoFechar(); }
      }}
      // clique fora do conteúdo (no fundo escurecido)
      onClick={(e) => {
        if (e.target === ref.current && props.fecharNoFundo) props.aoFechar();
      }}>
      <div className="flex max-h-[85vh] flex-col p-6">{props.children}</div>
    </dialog>
  );
}

export default function Ocorrencias() {
  const [lista, setLista] = useState<Ocorrencia[] | null>(null);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false; // descarta respostas antigas
    setAtualizando(true);
    supabase
      .from("ocorrencias")
      .select("id, data, descricao", { count: "exact" })
      .order("data", { ascending: false })
      .order("criado_em", { ascending: false })
      .order("id")
      .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1)
      .then(({ data, count, error }) => {
        if (ignorar) return;
        setAtualizando(false);
        if (error) return setErro(error.message);
        setLista(data as Ocorrencia[]);
        setTotal(count ?? 0);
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
    });

  // houve digitação que ainda não foi salva?
  function alterado(j: Janela) {
    if (j.modo !== "editar") return false;
    if (!j.original) return j.descricao.trim() !== "";
    return j.data !== j.original.data || j.descricao !== j.original.descricao;
  }

  const podeDescartar = () =>
    !janela || !alterado(janela) || window.confirm("Descartar as alterações?");

  function fechar() {
    if (ocupado || !podeDescartar()) return;
    setErro("");
    setJanela(null);
  }

  // cancelar a edição volta para a leitura
  function cancelar() {
    if (janela?.modo !== "editar") return;
    if (!janela.original) return fechar();
    if (podeDescartar()) abrir({ modo: "ver", item: janela.original });
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (janela?.modo !== "editar") return;
    if (!janela.descricao.trim()) return setErro("Descreva a fiscalização.");

    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("salvar_ocorrencia", {
      p_id: janela.original?.id, // sem id = lançamento novo
      p_data: janela.data,
      p_descricao: janela.descricao,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    if (!janela.original) setPagina(1);
    setJanela(null);
    setVersao((v) => v + 1);
  }

  async function excluir(item: Ocorrencia) {
    const confirmado = window.confirm(
      `Excluir a ocorrência de ${dataExtensa(item.data)}?\n\nEssa ação não pode ser desfeita.`
    );
    if (!confirmado) return;

    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("excluir_ocorrencia", { p_id: item.id });
    setOcupado(false);
    if (error) return setErro(error.message);
    // era a última da página: volta uma
    if (lista?.length === 1 && pagina > 1) setPagina((p) => p - 1);
    setJanela(null);
    setVersao((v) => v + 1);
  }

  const alertaErro = erro && (
    <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">
      {erro}
    </p>
  );

  if (!lista) {
    return (
      <div className="">
        {alertaErro || <p className="text-sm text-neutral-500">Carregando ocorrências...</p>}
        {erro && (
          <button className="text-sm underline"
            onClick={() => { setErro(""); setVersao((v) => v + 1); }}>
            Tentar de novo
          </button>
        )}
      </div>
    );
  }

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <section className="w-full">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Ocorrências</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
        </div>
        <button disabled={ocupado} onClick={() => editar(null)}
          className="bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50">
          Nova ocorrência
        </button>
      </header>

      {!janela && alertaErro}

      {/* Histórico */}
      <ul aria-busy={atualizando}
        className={`border-t border-black ${atualizando ? "opacity-50" : ""}`}>
        {lista.map((o) => (
          <li key={o.id} className="border-b border-neutral-200 py-5">
            <button aria-haspopup="dialog" onClick={() => abrir({ modo: "ver", item: o })}
              className="group block w-full border-l-2 border-red-600 pl-4 text-left">
              <span className="block text-lg font-semibold group-hover:text-red-600">
                {dataExtensa(o.data)}
              </span>
              <span className="block text-xs uppercase text-neutral-400">
                {diaDaSemana(o.data)}
              </span>
              <span className="mt-3 line-clamp-2 wrap-break-word text-sm leading-6 text-neutral-600">
                {o.descricao}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <footer className="mt-3 flex items-center justify-between text-sm text-neutral-500">
        <span>
          {total === 0
            ? "Nenhuma ocorrência registrada."
            : `${total} ${total === 1 ? "ocorrência" : "ocorrências"}`}
        </span>
        {paginas > 1 && (
          <div className="flex items-center gap-3">
            <button aria-label="Página anterior" className="px-2 disabled:opacity-30"
              disabled={atualizando || pagina <= 1}
              onClick={() => setPagina((p) => p - 1)}>
              ‹
            </button>
            <span>{pagina} de {paginas}</span>
            <button aria-label="Próxima página" className="px-2 disabled:opacity-30"
              disabled={atualizando || pagina >= paginas}
              onClick={() => setPagina((p) => p + 1)}>
              ›
            </button>
          </div>
        )}
      </footer>
      {janela && (
        <Modal aoFechar={fechar} fecharNoFundo={janela.modo === "ver"}
          titulo={
            janela.modo === "ver"
              ? `Ocorrência de ${dataExtensa(janela.item.data)}`
              : janela.original ? "Editar ocorrência" : "Nova ocorrência"
          }>
          {janela.modo === "ver" ? (
            <div className="flex min-h-0 flex-col">
              <header className="flex items-start justify-between gap-4 border-b border-black pb-3">
                <div>
                  <h3 className="text-xl font-semibold">{dataExtensa(janela.item.data)}</h3>
                  <p className="text-xs uppercase text-neutral-400">
                    {diaDaSemana(janela.item.data)}
                  </p>
                </div>
                <button type="button" aria-label="Fechar" disabled={ocupado}
                  className="px-2 text-2xl leading-none hover:text-red-600" onClick={fechar}>
                  ×
                </button>
              </header>
              <p className="min-h-0 overflow-y-auto whitespace-pre-wrap wrap-break-word py-4 text-sm leading-6">
                {janela.item.descricao}
              </p>
              {alertaErro}
              <div className="flex justify-between gap-3 border-t border-neutral-200 pt-4">
                <button type="button" disabled={ocupado}
                  className="py-2 text-sm text-red-600 hover:underline disabled:opacity-50"
                  onClick={() => excluir(janela.item)}>
                  {ocupado ? "Excluindo..." : "Excluir"}
                </button>
                <button type="button" disabled={ocupado}
                  className="bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50"
                  onClick={() => editar(janela.item)}>
                  Editar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto">
              <h3 className="border-b border-black pb-3 text-xl font-semibold">
                {janela.original ? "Editar ocorrência" : "Nova ocorrência"}
              </h3>

              <label className="block w-48 text-xs font-medium uppercase">
                Data da fiscalização
                <input type="date" required max={hoje()} value={janela.data} className={CAMPO}
                  onChange={(e) => setJanela({ ...janela, data: e.target.value })} />
              </label>

              <label className="block text-xs font-medium uppercase">
                Descrição
                <textarea autoFocus required rows={10} maxLength={5000} value={janela.descricao}
                  className={`${CAMPO} resize-y normal-case`}
                  placeholder="O que foi observado na fiscalização"
                  onChange={(e) => setJanela({ ...janela, descricao: e.target.value })} />
              </label>

              {alertaErro}

              <div className="flex justify-end gap-3">
                <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
                  onClick={cancelar}>
                  Cancelar
                </button>
                <button disabled={ocupado}
                  className="bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
                  {ocupado ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}