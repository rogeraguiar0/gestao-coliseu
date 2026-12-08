import {
  useEffect, useRef, useState, type FormEvent, type ReactNode,
} from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Produto = { id: string; nome: string; preco: number; ativo: boolean; vendidos: number };
type ItemVenda = { nome: string; quantidade: number; preco_unitario: number };
type Venda = {
  id: string; data: string; comprador: string | null; aluno: boolean; professor: boolean; forma: string;
  total: number; observacao: string | null; estornada: boolean;
  estorno_motivo: string | null; itens: ItemVenda[];
};
type Historico = {
  resumo: { vendido_mes: number; vendas_mes: number };
  total: number; por_pagina: number; vendas: Venda[];
};
type PessoaBusca = { id: string; nome: string; apelido?: string | null; telefone: string | null; tipo: "aluno" | "professor" };
type Vista = "nova" | "historico" | "produtos";

const VISTAS: [Vista, string][] = [
  ["nova", "Nova venda"], ["historico", "Histórico"], ["produtos", "Produtos"],
];
const PAGAMENTOS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito",
};
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";
const BOTAO_PRETO =
  "bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50";

const reais = (v: number) =>
  v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const br = (data: string) => data.split("-").reverse().join("/");
const resumoItens = (itens: ItemVenda[]) =>
  itens.map((i) => `${i.quantidade}x ${i.nome}`).join(", ");

function Modal(props: {
  titulo: string; fecharNoFundo?: boolean; aoFechar: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current!;
    if (!dialogo.open) dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={props.titulo}
      className="m-auto w-[min(560px,calc(100%-2rem))] border border-t-2 border-black border-t-red-600 bg-white p-0 text-black backdrop:bg-black/40"
      onCancel={(e) => { e.preventDefault(); props.aoFechar(); }}
      onClick={(e) => {
        if (e.target === ref.current && props.fecharNoFundo) props.aoFechar();
      }}>
      <div className="flex max-h-[85vh] flex-col p-4">{props.children}</div>
    </dialog>
  );
}

function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">
      {texto}
    </p>
  ) : null;
}

/* ------------------------------------------------------------------ */
/* Escolher um aluno ou professor comprador                            */
/* ------------------------------------------------------------------ */
function SeletorPessoa(props: {
  tipo: "aluno" | "professor";
  escolhido: PessoaBusca | null; aoEscolher: (a: PessoaBusca | null) => void;
}) {
  const rotulo = props.tipo === "professor" ? "professor" : "aluno";
  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<PessoaBusca[]>([]);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (props.escolhido) return;
    let ignorar = false;
    const espera = setTimeout(() => {
      supabase.rpc("buscar_pessoas", { p_busca: busca, p_tipo: props.tipo }).then(({ data, error }) => {
        if (ignorar) return;
        if (error) return setErro(error.message);
        setErro("");
        setResultado(data as unknown as PessoaBusca[]);
      });
    }, 250);
    return () => {
      ignorar = true;
      clearTimeout(espera);
    };
  }, [busca, props.escolhido, props.tipo]);

  if (props.escolhido) {
    return (
      <div className="mt-2 flex items-center justify-between gap-3 border border-neutral-300 px-3 py-2 text-sm">
        <span className="wrap-break-word">{props.escolhido.nome}{props.escolhido.apelido ? ` “${props.escolhido.apelido}”` : ""}</span>
        <button type="button" className="shrink-0 text-red-600 hover:underline"
          onClick={() => props.aoEscolher(null)}>
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div className="mt-2">
      <input type="search" aria-label={`Buscar ${rotulo}`} placeholder={`Buscar ${rotulo} pelo nome`}
        value={busca} onChange={(e) => setBusca(e.target.value)} className={CAMPO + " mt-0"} />
      <Erro texto={erro} />
      <ul className="max-h-48 overflow-y-auto border-x border-b border-neutral-200">
        {resultado.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => props.aoEscolher(a)}
              className="w-full wrap-break-word border-t border-neutral-200 px-3 py-2 text-left text-sm hover:bg-neutral-50">
              {a.nome}
              {a.apelido && <span className="ml-1 text-neutral-500">“{a.apelido}”</span>}
            </button>
          </li>
        ))}
        {resultado.length === 0 && (
          <li className="border-t border-neutral-200 px-3 py-2 text-sm text-neutral-500">
            Nenhum {rotulo} ativo encontrado.
          </li>
        )}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Nova venda                                                          */
/* ------------------------------------------------------------------ */
function NovaVenda(props: { produtos: Produto[]; aoVender: () => void }) {
  const [carrinho, setCarrinho] = useState<Map<string, number>>(new Map());
  const [comprador, setComprador] = useState<"nenhum" | "aluno" | "professor" | "avulso">("nenhum");
  const [pessoa, setPessoa] = useState<PessoaBusca | null>(null);
  const [avulso, setAvulso] = useState("");
  const [forma, setForma] = useState("pix");
  const [obs, setObs] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const ativos = props.produtos.filter((p) => p.ativo);
  const linhas = ativos
    .filter((p) => carrinho.has(p.id))
    .map((p) => ({ produto: p, quantidade: carrinho.get(p.id)! }));
  const total = linhas.reduce((s, l) => s + l.produto.preco * l.quantidade, 0);

  function mudar(id: string, delta: number) {
    setAviso("");
    const novo = new Map(carrinho);
    const qtd = Math.min(999, (novo.get(id) ?? 0) + delta);
    if (qtd <= 0) novo.delete(id);
    else novo.set(id, qtd);
    setCarrinho(novo);
  }

  async function finalizar(e: FormEvent) {
    e.preventDefault();
    if ((comprador === "aluno" || comprador === "professor") && !pessoa) {
      return setErro(`Escolha o ${comprador} ou mude a identificação.`);
    }
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("registrar_venda", {
      p_itens: linhas.map((l) => ({ produto_id: l.produto.id, quantidade: l.quantidade })),
      p_forma: forma,
      p_aluno_id: comprador === "aluno" ? pessoa?.id : undefined,
      p_professor_id: comprador === "professor" ? pessoa?.id : undefined,
      p_comprador: comprador === "avulso" ? avulso || undefined : undefined,
      p_observacao: obs || undefined,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    setAviso(`Venda de ${reais(total)} registrada.`);
    setCarrinho(new Map());
    setComprador("nenhum");
    setPessoa(null);
    setAvulso("");
    setObs("");
    props.aoVender();
  }

  if (ativos.length === 0) {
    return (
      <p className="py-6 text-sm text-neutral-500">
        Nenhum produto ativo. Cadastre produtos na aba "Produtos".
      </p>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <h3 className="mb-3 text-xs font-medium uppercase text-neutral-500">Toque para adicionar</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ativos.map((p) => {
            const qtd = carrinho.get(p.id) ?? 0;
            return (
              <li key={p.id}>
                <button type="button" onClick={() => mudar(p.id, 1)}
                  className={`relative flex h-full w-full flex-col items-start justify-between gap-2 border border-t-2 p-3 text-left hover:border-red-600 ${qtd ? "border-black border-t-red-600" : "border-neutral-200 border-t-black"
                    }`}>
                  <span className="wrap-break-word pr-7 text-sm font-medium">{p.nome}</span>
                  <span className="text-sm text-neutral-600">{reais(p.preco)}</span>
                  {qtd > 0 && (
                    <span className="absolute right-2 top-2 min-w-6 bg-red-600 px-1.5 text-center text-xs text-white">
                      {qtd}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <form onSubmit={finalizar} className="h-fit space-y-4 border border-neutral-200 p-4">
        <h3 className="text-xs font-medium uppercase text-neutral-500">Venda atual</h3>

        {linhas.length === 0 ? (
          <p className="text-sm text-neutral-500">Nenhum item.</p>
        ) : (
          <ul className="border-t border-black">
            {linhas.map(({ produto: p, quantidade }) => (
              <li key={p.id} className="flex items-center gap-2 border-b border-neutral-200 py-2 text-sm">
                <span className="min-w-0 flex-1 wrap-break-word">{p.nome}</span>
                <button type="button" aria-label={`Menos um ${p.nome}`}
                  className="size-8 border border-neutral-300 hover:border-black"
                  onClick={() => mudar(p.id, -1)}>
                  −
                </button>
                <span className="w-6 text-center" aria-label={`Quantidade de ${p.nome}`}>{quantidade}</span>
                <button type="button" aria-label={`Mais um ${p.nome}`}
                  className="size-8 border border-neutral-300 hover:border-black"
                  onClick={() => mudar(p.id, 1)}>
                  +
                </button>
                <span className="w-20 text-right font-medium">{reais(p.preco * quantidade)}</span>
              </li>
            ))}
          </ul>
        )}

        <p className="flex items-baseline justify-between text-lg font-semibold">
          <span>Total</span><span>{reais(total)}</span>
        </p>

        <div>
          <label className="block text-xs font-medium uppercase">
            Comprador
            <select value={comprador} className={CAMPO}
              onChange={(e) => {
                setComprador(e.target.value as typeof comprador);
                setPessoa(null);
              }}>
              <option value="nenhum">Sem identificação</option>
              <option value="aluno">Aluno</option>
              <option value="professor">Professor</option>
              <option value="avulso">Outra pessoa (nome)</option>
            </select>
          </label>
          {(comprador === "aluno" || comprador === "professor") && (
            <SeletorPessoa tipo={comprador} escolhido={pessoa} aoEscolher={setPessoa} />
          )}
          {comprador === "avulso" && (
            <input aria-label="Nome do comprador" maxLength={120} value={avulso}
              placeholder="Nome" className={CAMPO}
              onChange={(e) => setAvulso(e.target.value)} />
          )}
        </div>

        <label className="block text-xs font-medium uppercase">
          Forma de pagamento
          <select value={forma} className={CAMPO} onChange={(e) => setForma(e.target.value)}>
            {Object.entries(PAGAMENTOS).map(([v, nome]) => (
              <option key={v} value={v}>{nome}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium uppercase">
          Observação
          <input maxLength={500} value={obs} className={`${CAMPO} normal-case`}
            onChange={(e) => setObs(e.target.value)} />
        </label>

        <Erro texto={erro} />
        {aviso && <p role="status" className="border-l-2 border-black pl-3 text-sm">{aviso}</p>}

        <button disabled={ocupado || linhas.length === 0} className={`w-full ${BOTAO_PRETO}`}>
          {ocupado ? "Registrando..." : "Finalizar venda"}
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Histórico                                                           */
/* ------------------------------------------------------------------ */
function HistoricoVendas(props: { versao: number; aoMudar: () => void }) {
  const [dados, setDados] = useState<Historico | null>(null);
  const [pagina, setPagina] = useState(1);
  const [atualizando, setAtualizando] = useState(false);
  const [janela, setJanela] = useState<{ venda: Venda; motivo: string | null } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let ignorar = false;
    setAtualizando(true);
    supabase.rpc("painel_vendas", { p_pagina: pagina }).then(({ data, error }) => {
      if (ignorar) return;
      setAtualizando(false);
      if (error) return setErro(error.message);
      setErro("");
      setDados(data as unknown as Historico);
    });
    return () => {
      ignorar = true;
    };
  }, [pagina, props.versao, recarga]);

  async function estornar(e: FormEvent) {
    e.preventDefault();
    if (!janela || janela.motivo === null) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("estornar_venda", {
      p_id: janela.venda.id, p_motivo: janela.motivo,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    setJanela(null);
    setRecarga((v) => v + 1);
    props.aoMudar();
  }

  if (!dados) {
    return erro ? <Erro texto={erro} /> : (
      <p className="text-sm text-neutral-500">Carregando vendas...</p>
    );
  }

  const paginas = Math.max(1, Math.ceil(dados.total / dados.por_pagina));

  return (
    <>
      <dl className="mb-6 grid grid-cols-2 gap-3">
        {[
          ["Vendido no mês", reais(dados.resumo.vendido_mes)],
          ["Vendas no mês", dados.resumo.vendas_mes],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="border border-t-2 border-neutral-200 border-t-black p-3">
            <dt className="text-xs uppercase text-neutral-500">{rotulo}</dt>
            <dd className="mt-1 text-lg font-semibold sm:text-2xl">{valor}</dd>
          </div>
        ))}
      </dl>

      {!janela && <Erro texto={erro} />}

      <ul aria-busy={atualizando}
        className={`border-t border-black ${atualizando ? "opacity-50" : ""}`}>
        {dados.vendas.map((v) => (
          <li key={v.id} className="border-b border-neutral-200">
            <button type="button" aria-haspopup="dialog"
              onClick={() => { setErro(""); setJanela({ venda: v, motivo: null }); }}
              className={`flex w-full items-center gap-4 py-3 text-left hover:bg-neutral-50 ${v.estornada ? "text-neutral-400" : ""
                }`}>
              <span className="min-w-0 flex-1 border-l-2 border-black pl-3">
                <span className="block truncate text-sm font-medium">
                  {v.comprador ?? "Sem identificação"}{v.professor && " · professor"}
                </span>
                <span className="block truncate text-xs text-neutral-500">
                  {br(v.data)} · {PAGAMENTOS[v.forma]} · {resumoItens(v.itens)}
                </span>
              </span>
              {v.estornada && <span className="shrink-0 text-xs uppercase text-red-600">Estornada</span>}
              <span className={`shrink-0 text-sm ${v.estornada ? "line-through" : "font-semibold"}`}>
                {reais(v.total)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <footer className="mt-3 flex items-center justify-between text-sm text-neutral-500">
        <span>
          {dados.total === 0
            ? "Nenhuma venda registrada."
            : `${dados.total} ${dados.total === 1 ? "venda" : "vendas"}`}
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

      {janela && (
        <Modal titulo="Venda" fecharNoFundo={janela.motivo === null}
          aoFechar={() => { if (!ocupado) setJanela(null); }}>
          <header className="flex items-start justify-between gap-4 border-b border-black pb-3">
            <div>
              <p className="text-xs uppercase text-neutral-500">Venda de {br(janela.venda.data)}</p>
              <h3 className="wrap-break-word text-xl font-semibold">
                {janela.venda.comprador ?? "Sem identificação"}{janela.venda.professor && " · professor"}
              </h3>
            </div>
            <button type="button" aria-label="Fechar" disabled={ocupado}
              className="px-2 text-2xl leading-none hover:text-red-600"
              onClick={() => setJanela(null)}>
              ×
            </button>
          </header>

          <div className="min-h-0 overflow-y-auto py-4 text-sm">
            <ul className="border-t border-neutral-200">
              {janela.venda.itens.map((i) => (
                <li key={i.nome} className="flex justify-between gap-3 border-b border-neutral-200 py-2">
                  <span className="wrap-break-word">{i.quantidade}x {i.nome}</span>
                  <span className="shrink-0">{reais(i.quantidade * i.preco_unitario)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex justify-between text-base font-semibold">
              <span>Total · {PAGAMENTOS[janela.venda.forma]}</span>
              <span>{reais(janela.venda.total)}</span>
            </p>
            {janela.venda.observacao && (
              <p className="mt-3 whitespace-pre-wrap wrap-break-word text-neutral-600">
                {janela.venda.observacao}
              </p>
            )}
            {janela.venda.estornada && (
              <p className="mt-3 border-l-2 border-red-600 pl-3 text-red-600">
                Estornada: {janela.venda.estorno_motivo}
              </p>
            )}
          </div>

          {janela.motivo !== null ? (
            <form onSubmit={estornar} className="space-y-3 border-t border-neutral-200 pt-4">
              <label className="block text-xs font-medium uppercase">
                Motivo do estorno
                <input autoFocus required maxLength={200} value={janela.motivo} className={CAMPO}
                  onChange={(e) => setJanela({ ...janela, motivo: e.target.value })} />
              </label>
              <Erro texto={erro} />
              <div className="flex justify-end gap-3">
                <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
                  onClick={() => setJanela({ ...janela, motivo: null })}>
                  Voltar
                </button>
                <button disabled={ocupado} className="bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50">
                  {ocupado ? "Estornando..." : "Confirmar estorno"}
                </button>
              </div>
            </form>
          ) : (
            !janela.venda.estornada && (
              <div className="border-t border-neutral-200 pt-4">
                <button type="button" className="py-2 text-sm text-red-600 hover:underline"
                  onClick={() => setJanela({ ...janela, motivo: "" })}>
                  Estornar venda
                </button>
              </div>
            )
          )}
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Produtos                                                            */
/* ------------------------------------------------------------------ */
type FormProduto = { id?: string; nome: string; preco: string; ativo: boolean };

function ListaProdutos(props: { produtos: Produto[]; aoMudar: () => void }) {
  const [form, setForm] = useState<FormProduto | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("salvar_produto", {
      p_id: form.id, p_nome: form.nome, p_preco: Number(form.preco), p_ativo: form.ativo,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    setForm(null);
    props.aoMudar();
  }

  async function excluir() {
    if (!form?.id) return;
    if (!window.confirm(`Excluir "${form.nome}"?\n\nEssa ação não pode ser desfeita.`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("excluir_produto", { p_id: form.id });
    setOcupado(false);
    if (error) return setErro(error.message);
    setForm(null);
    props.aoMudar();
  }

  const abrir = (f: FormProduto) => { setErro(""); setForm(f); };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-neutral-500">
          {props.produtos.length} {props.produtos.length === 1 ? "produto" : "produtos"}
        </p>
        <button className={BOTAO_PRETO}
          onClick={() => abrir({ nome: "", preco: "", ativo: true })}>
          Novo produto
        </button>
      </div>

      <ul className="border-t border-black">
        {props.produtos.map((p) => (
          <li key={p.id} className="flex items-center gap-4 border-b border-neutral-200 py-3">
            <div className={`min-w-0 flex-1 border-l-2 pl-3 ${p.ativo ? "border-red-600" : "border-neutral-300 text-neutral-400"
              }`}>
              <p className="wrap-break-word text-sm font-medium">
                {p.nome}
                {!p.ativo && <span className="ml-2 text-xs uppercase">Inativo</span>}
              </p>
              <p className="text-xs text-neutral-500">
                {reais(p.preco)} · {p.vendidos} {p.vendidos === 1 ? "vendido" : "vendidos"}
              </p>
            </div>
            <button className="py-2 text-sm hover:underline"
              onClick={() => abrir({ id: p.id, nome: p.nome, preco: String(p.preco), ativo: p.ativo })}>
              Editar
            </button>
          </li>
        ))}
      </ul>
      {props.produtos.length === 0 && (
        <p className="py-4 text-sm text-neutral-500">Nenhum produto cadastrado.</p>
      )}

      {form && (
        <Modal titulo={form.id ? "Editar produto" : "Novo produto"} aoFechar={() => setForm(null)}>
          <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto">
            <h3 className="border-b border-black pb-3 text-xl font-semibold">
              {form.id ? "Editar produto" : "Novo produto"}
            </h3>
            <label className="block text-xs font-medium uppercase">
              Nome
              <input autoFocus required maxLength={120} value={form.nome} className={CAMPO}
                placeholder="Ex.: Camisa M Muay Thai"
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </label>
            <label className="block text-xs font-medium uppercase sm:w-1/2">
              Preço (R$)
              <input type="number" required min="0.01" step="0.01" value={form.preco} className={CAMPO}
                onChange={(e) => setForm({ ...form, preco: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.ativo} className="accent-red-600"
                onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
              Ativo (aparece na venda)
            </label>
            {form.id && (
              <p className="text-xs text-neutral-500">
                Mudar o preço não altera vendas já feitas.
              </p>
            )}
            <Erro texto={erro} />
            <div className="flex items-center justify-between gap-3">
              {form.id ? (
                <button type="button" disabled={ocupado}
                  className="py-2 text-sm text-red-600 hover:underline disabled:opacity-50"
                  onClick={excluir}>
                  Excluir
                </button>
              ) : <span />}
              <div className="flex gap-3">
                <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
                  onClick={() => setForm(null)}>
                  Cancelar
                </button>
                <button disabled={ocupado} className={BOTAO_PRETO}>
                  {ocupado ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
export default function VendasTab() {
  const [vista, setVista] = useState<Vista>("nova");
  const [produtos, setProdutos] = useState<Produto[] | null>(null);
  const [versaoProdutos, setVersaoProdutos] = useState(0);
  const [versaoVendas, setVersaoVendas] = useState(0);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;
    supabase.rpc("listar_produtos").then(({ data, error }) => {
      if (ignorar) return;
      if (error) return setErro(error.message);
      setErro("");
      setProdutos(data as unknown as Produto[]);
    });
    return () => {
      ignorar = true;
    };
  }, [versaoProdutos]);

  const recarregarProdutos = () => setVersaoProdutos((v) => v + 1);

  return (
    <section className="w-full">
      <header className="mb-6">
        <h2 className="text-xl font-semibold">Vendas</h2>
        <div className="mt-2 h-0.5 w-8 bg-red-600" />
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        {VISTAS.map(([id, nome]) => (
          <button key={id} aria-pressed={vista === id} onClick={() => setVista(id)}
            className={`border px-3 py-1 text-xs ${vista === id
              ? "border-black bg-black text-white"
              : "border-neutral-300 text-neutral-600 hover:border-red-600"
              }`}>
            {nome}
          </button>
        ))}
      </div>

      {!produtos ? (
        erro ? (
          <>
            <Erro texto={erro} />
            <button className="text-sm underline" onClick={recarregarProdutos}>Tentar de novo</button>
          </>
        ) : <p className="text-sm text-neutral-500">Carregando produtos...</p>
      ) : vista === "nova" ? (
        <NovaVenda produtos={produtos}
          aoVender={() => { setVersaoVendas((v) => v + 1); recarregarProdutos(); }} />
      ) : vista === "historico" ? (
        <HistoricoVendas versao={versaoVendas} aoMudar={recarregarProdutos} />
      ) : (
        <ListaProdutos produtos={produtos} aoMudar={recarregarProdutos} />
      )}
    </section>
  );
}