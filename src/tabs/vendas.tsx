
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  History,
  LoaderCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import PageHeader from "../components/ui/pageHeader";
import SectionCard from "../components/ui/sectionCard";

type Produto = {
  id: string;
  nome: string;
  preco: number;
  ativo: boolean;
  vendidos: number;
  estoque: number;
};

type ItemVenda = {
  nome: string;
  quantidade: number;
  preco_unitario: number;
};

type Venda = {
  id: string;
  data: string;
  comprador: string | null;
  aluno: boolean;
  professor: boolean;
  forma: string;
  total: number;
  observacao: string | null;
  estornada: boolean;
  estorno_motivo: string | null;
  itens: ItemVenda[];
};

type Historico = {
  resumo: {
    vendido_mes: number;
    vendas_mes: number;
  };
  total: number;
  por_pagina: number;
  vendas: Venda[];
};

type PessoaBusca = {
  id: string;
  nome: string;
  apelido?: string | null;
  telefone: string | null;
  tipo: "aluno" | "professor";
};

type Vista = "nova" | "historico" | "produtos";

type FormProduto = {
  id?: string;
  nome: string;
  preco: string;
  estoque: string;
  ativo: boolean;
};

const VISTAS: {
  id: Vista;
  nome: string;
  descricao: string;
  icon: ReactNode;
}[] = [
    {
      id: "nova",
      nome: "Nova venda",
      descricao: "Registrar uma venda",
      icon: <ShoppingCart size={18} />,
    },
    {
      id: "historico",
      nome: "Histórico",
      descricao: "Consultar movimentações",
      icon: <History size={18} />,
    },
    {
      id: "produtos",
      nome: "Produtos",
      descricao: "Gerenciar catálogo e estoque",
      icon: <Package size={18} />,
    },
  ];

const PAGAMENTOS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
};

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2.5 text-sm text-coliseu-text outline-none transition placeholder:text-neutral-400 focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10 disabled:cursor-not-allowed disabled:bg-coliseu-background disabled:opacity-70";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-4 py-2.5 text-sm font-medium text-coliseu-text transition hover:border-neutral-300 hover:bg-coliseu-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coliseu-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const reais = (valor: number) =>
  valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const br = (data: string) => data.split("-").reverse().join("/");

const resumoItens = (itens: ItemVenda[]) =>
  itens.map((item) => `${item.quantidade}x ${item.nome}`).join(", ");

function cx(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}

/* -------------------------------------------------------------------------- */
/* Componentes auxiliares                                                     */
/* -------------------------------------------------------------------------- */

function Erro({
  texto,
  aoFechar,
}: {
  texto: string;
  aoFechar?: () => void;
}) {
  if (!texto) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" />

      <span className="min-w-0 flex-1">{texto}</span>

      {aoFechar && (
        <button
          type="button"
          aria-label="Fechar aviso"
          onClick={aoFechar}
          className="shrink-0 rounded-md p-0.5 transition hover:bg-red-100"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

function Sucesso({ texto }: { texto: string }) {
  if (!texto) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700"
    >
      <Check size={17} className="mt-0.5 shrink-0" />
      <span>{texto}</span>
    </div>
  );
}

function Etiqueta({
  children,
  tipo = "neutro",
}: {
  children: ReactNode;
  tipo?: "neutro" | "sucesso" | "alerta" | "erro";
}) {
  const estilos = {
    neutro: "bg-neutral-100 text-neutral-600",
    sucesso: "bg-emerald-50 text-emerald-700",
    alerta: "bg-amber-50 text-amber-700",
    erro: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        estilos[tipo]
      )}
    >
      {children}
    </span>
  );
}

function Indicador({
  titulo,
  valor,
  detalhe,
  icon,
  destaque = false,
}: {
  titulo: string;
  valor: ReactNode;
  detalhe: string;
  icon: ReactNode;
  destaque?: boolean;
}) {
  return (
    <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-coliseu-muted">{titulo}</p>

        <span
          className={cx(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            destaque
              ? "bg-coliseu-red-light text-coliseu-red"
              : "bg-coliseu-background text-coliseu-muted"
          )}
        >
          {icon}
        </span>
      </div>

      <p
        className={cx(
          "mt-3 text-2xl font-bold tabular-nums",
          destaque ? "text-coliseu-red" : "text-coliseu-text"
        )}
      >
        {valor}
      </p>

      <p className="mt-1 text-xs text-coliseu-muted">{detalhe}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

function Modal(props: {
  titulo: string;
  fecharNoFundo?: boolean;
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
      className="m-auto max-h-[90vh] w-[min(560px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-coliseu-border bg-coliseu-surface p-0 text-coliseu-text shadow-2xl backdrop:bg-black/50"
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

function CabecalhoModal({
  titulo,
  descricao,
  icon,
  aoFechar,
  ocupado = false,
}: {
  titulo: string;
  descricao?: string;
  icon: ReactNode;
  aoFechar: () => void;
  ocupado?: boolean;
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-coliseu-border px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-coliseu-red-light text-coliseu-red">
          {icon}
        </span>

        <div className="min-w-0">
          <h3 className="text-lg font-bold text-coliseu-text">{titulo}</h3>
          {descricao && (
            <p className="mt-1 text-sm text-coliseu-muted">{descricao}</p>
          )}
        </div>
      </div>

      <button
        type="button"
        aria-label="Fechar"
        disabled={ocupado}
        onClick={aoFechar}
        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-coliseu-muted transition hover:bg-coliseu-background hover:text-coliseu-text disabled:opacity-50"
      >
        <X size={19} />
      </button>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Seletor de aluno ou professor                                              */
/* -------------------------------------------------------------------------- */

function SeletorPessoa(props: {
  tipo: "aluno" | "professor";
  escolhido: PessoaBusca | null;
  aoEscolher: (pessoa: PessoaBusca | null) => void;
}) {
  const rotulo = props.tipo === "professor" ? "professor" : "aluno";

  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<PessoaBusca[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (props.escolhido) return;

    let ignorar = false;

    const espera = setTimeout(() => {
      setCarregando(true);

      supabase
        .rpc("buscar_pessoas", {
          p_busca: busca,
          p_tipo: props.tipo,
        })
        .then(({ data, error }) => {
          if (ignorar) return;

          setCarregando(false);

          if (error) {
            setErro(error.message);
            return;
          }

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
      <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-700">
            <UserRound size={17} />
          </span>

          <div className="min-w-0">
            <p className="text-xs font-medium uppercase text-emerald-700">
              {rotulo} selecionado
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-coliseu-text">
              {props.escolhido.nome}
              {props.escolhido.apelido
                ? ` “${props.escolhido.apelido}”`
                : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
          onClick={() => props.aoEscolher(null)}
        >
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-2">
      <input
        type="search"
        aria-label={`Buscar ${rotulo}`}
        placeholder={`Buscar ${rotulo} pelo nome`}
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className={CAMPO}
      />

      <Erro texto={erro} />

      <ul className="max-h-48 overflow-y-auto rounded-lg border border-coliseu-border">
        {resultado.map((pessoa) => (
          <li key={pessoa.id}>
            <button
              type="button"
              onClick={() => props.aoEscolher(pessoa)}
              className="w-full border-b border-coliseu-border px-3 py-3 text-left text-sm transition last:border-b-0 hover:bg-coliseu-background"
            >
              <span className="block font-medium text-coliseu-text">
                {pessoa.nome}
              </span>

              {pessoa.apelido && (
                <span className="mt-0.5 block text-xs text-coliseu-muted">
                  “{pessoa.apelido}”
                </span>
              )}
            </button>
          </li>
        ))}

        {carregando && (
          <li className="flex items-center justify-center gap-2 px-3 py-4 text-sm text-coliseu-muted">
            <LoaderCircle size={15} className="animate-spin" />
            Buscando...
          </li>
        )}

        {!carregando && resultado.length === 0 && !erro && (
          <li className="px-3 py-4 text-center text-sm text-coliseu-muted">
            Nenhum {rotulo} ativo encontrado.
          </li>
        )}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Nova venda                                                                 */
/* -------------------------------------------------------------------------- */

function NovaVenda(props: {
  produtos: Produto[];
  aoVender: () => void;
}) {
  const [carrinho, setCarrinho] = useState<Map<string, number>>(new Map());

  const [comprador, setComprador] = useState<
    "nenhum" | "aluno" | "professor" | "avulso"
  >("nenhum");

  const [pessoa, setPessoa] = useState<PessoaBusca | null>(null);
  const [avulso, setAvulso] = useState("");
  const [forma, setForma] = useState("pix");
  const [obs, setObs] = useState("");

  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const ativos = props.produtos.filter((produto) => produto.ativo);

  const linhas = ativos
    .filter((produto) => carrinho.has(produto.id))
    .map((produto) => ({
      produto,
      quantidade: carrinho.get(produto.id)!,
    }));

  const total = linhas.reduce(
    (soma, linha) => soma + linha.produto.preco * linha.quantidade,
    0
  );

  const quantidadeItens = linhas.reduce(
    (soma, linha) => soma + linha.quantidade,
    0
  );

  function mudar(id: string, delta: number) {
    setAviso("");
    setErro("");

    const novo = new Map(carrinho);

    const limite = Math.min(
      999,
      props.produtos.find((produto) => produto.id === id)?.estoque ?? 0
    );

    const quantidade = Math.min(
      limite,
      (novo.get(id) ?? 0) + delta
    );

    if (quantidade <= 0) {
      novo.delete(id);
    } else {
      novo.set(id, quantidade);
    }

    setCarrinho(novo);
  }

  async function finalizar(e: FormEvent) {
    e.preventDefault();

    if (linhas.length === 0) {
      return setErro("Adicione pelo menos um produto à venda.");
    }

    if (
      (comprador === "aluno" || comprador === "professor") &&
      !pessoa
    ) {
      return setErro(
        `Escolha o ${comprador} ou mude a identificação.`
      );
    }

    setOcupado(true);
    setErro("");
    setAviso("");

    const { error } = await supabase.rpc("registrar_venda", {
      p_itens: linhas.map((linha) => ({
        produto_id: linha.produto.id,
        quantidade: linha.quantidade,
      })),
      p_forma: forma,
      p_aluno_id: comprador === "aluno" ? pessoa?.id : undefined,
      p_professor_id:
        comprador === "professor" ? pessoa?.id : undefined,
      p_comprador: comprador === "avulso" ? avulso || undefined : undefined,
      p_observacao: obs || undefined,
    });

    setOcupado(false);

    if (error) {
      setErro(error.message);
      return;
    }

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
      <div className="rounded-xl border border-coliseu-border bg-coliseu-surface px-5 py-12 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-coliseu-background text-coliseu-muted">
          <Package size={25} />
        </div>

        <h3 className="mt-4 font-semibold text-coliseu-text">
          Nenhum produto disponível
        </h3>

        <p className="mx-auto mt-1 max-w-sm text-sm text-coliseu-muted">
          Cadastre ou ative produtos na aba Produtos para começar a vender.
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      {/* Catálogo de produtos */}
      <div className="min-w-0">
        <SectionCard
          title="Catálogo de produtos"
          description="Selecione os produtos para adicionar à venda."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            {ativos.map((produto) => {
              const quantidade = carrinho.get(produto.id) ?? 0;
              const esgotado = produto.estoque <= 0;

              return (
                <button
                  key={produto.id}
                  type="button"
                  disabled={esgotado || ocupado}
                  onClick={() => mudar(produto.id, 1)}
                  className={cx(
                    "relative flex min-h-36 flex-col justify-between rounded-xl border p-3 text-left transition sm:p-4",
                    esgotado
                      ? "cursor-not-allowed border-coliseu-border bg-coliseu-background opacity-60"
                      : quantidade > 0
                        ? "border-coliseu-red/40 bg-coliseu-red-light/50 ring-1 ring-coliseu-red/10 hover:border-coliseu-red"
                        : "border-coliseu-border bg-coliseu-surface hover:border-coliseu-red/40 hover:shadow-sm"
                  )}
                >
                  {quantidade > 0 && (
                    <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-coliseu-red text-xs font-bold text-white">
                      {quantidade}
                    </span>
                  )}

                  <div className="pr-6">
                    <span className="mb-3 flex size-8 items-center justify-center rounded-lg bg-coliseu-background text-coliseu-muted">
                      <Tag size={16} />
                    </span>

                    <p className="break-words text-sm font-semibold text-coliseu-text">
                      {produto.nome}
                    </p>
                  </div>

                  <div className="mt-4">
                    <p className="text-base font-bold text-coliseu-text">
                      {reais(produto.preco)}
                    </p>

                    <p
                      className={cx(
                        "mt-1 text-xs",
                        esgotado
                          ? "font-medium text-red-600"
                          : "text-coliseu-muted"
                      )}
                    >
                      {esgotado
                        ? "Esgotado"
                        : `${produto.estoque} em estoque`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Carrinho e finalização */}
      <form
        onSubmit={finalizar}
        className="flex h-fit min-w-0 flex-col overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface"
      >
        <div className="border-b border-coliseu-border bg-coliseu-background/70 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-coliseu-text">
                Venda atual
              </h3>
              <p className="mt-0.5 text-xs text-coliseu-muted">
                {quantidadeItens} {quantidadeItens === 1 ? "item" : "itens"}
              </p>
            </div>

            <span className="flex size-10 items-center justify-center rounded-lg bg-coliseu-red-light text-coliseu-red">
              <ShoppingCart size={19} />
            </span>
          </div>
        </div>

        <div className="space-y-4 p-4">
          {linhas.length === 0 ? (
            <div className="rounded-lg border border-dashed border-coliseu-border px-3 py-8 text-center">
              <ShoppingBag
                size={23}
                className="mx-auto text-coliseu-muted"
              />
              <p className="mt-3 text-sm font-medium text-coliseu-text">
                Carrinho vazio
              </p>
              <p className="mt-1 text-xs text-coliseu-muted">
                Selecione produtos ao lado para começar.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-coliseu-border">
              {linhas.map(({ produto, quantidade }) => (
                <li
                  key={produto.id}
                  className="flex min-w-0 items-center gap-2 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium text-coliseu-text">
                      {produto.nome}
                    </p>
                    <p className="mt-0.5 text-xs text-coliseu-muted">
                      {reais(produto.preco)} / unidade
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Menos um ${produto.nome}`}
                      disabled={ocupado}
                      className="flex size-7 items-center justify-center rounded-md border border-coliseu-border text-coliseu-muted transition hover:border-coliseu-red/40 hover:text-coliseu-red disabled:opacity-40"
                      onClick={() => mudar(produto.id, -1)}
                    >
                      <Minus size={13} />
                    </button>

                    <span className="w-6 text-center text-sm font-semibold tabular-nums text-coliseu-text">
                      {quantidade}
                    </span>

                    <button
                      type="button"
                      aria-label={`Mais um ${produto.nome}`}
                      disabled={ocupado || quantidade >= produto.estoque}
                      className="flex size-7 items-center justify-center rounded-md border border-coliseu-border text-coliseu-muted transition hover:border-coliseu-red/40 hover:text-coliseu-red disabled:cursor-not-allowed disabled:opacity-30"
                      onClick={() => mudar(produto.id, 1)}
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <span className="w-20 shrink-0 text-right text-sm font-semibold tabular-nums text-coliseu-text">
                    {reais(produto.preco * quantidade)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-lg bg-coliseu-background p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
              Total da venda
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-coliseu-text">
              {reais(total)}
            </p>
          </div>

          <label className="block text-sm font-medium text-coliseu-text">
            Comprador
            <select
              disabled={ocupado}
              value={comprador}
              className={CAMPO}
              onChange={(e) => {
                setComprador(e.target.value as typeof comprador);
                setPessoa(null);
                setErro("");
              }}
            >
              <option value="nenhum">Sem identificação</option>
              <option value="aluno">Aluno</option>
              <option value="professor">Professor</option>
              <option value="avulso">Outra pessoa (nome)</option>
            </select>
          </label>

          {(comprador === "aluno" || comprador === "professor") && (
            <SeletorPessoa
              tipo={comprador}
              escolhido={pessoa}
              aoEscolher={setPessoa}
            />
          )}

          {comprador === "avulso" && (
            <label className="block text-sm font-medium text-coliseu-text">
              Nome do comprador
              <input
                disabled={ocupado}
                maxLength={120}
                value={avulso}
                placeholder="Nome do comprador"
                className={CAMPO}
                onChange={(e) => setAvulso(e.target.value)}
              />
            </label>
          )}

          <label className="block text-sm font-medium text-coliseu-text">
            Forma de pagamento
            <select
              disabled={ocupado}
              value={forma}
              className={CAMPO}
              onChange={(e) => setForma(e.target.value)}
            >
              {Object.entries(PAGAMENTOS).map(([valor, nome]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-coliseu-text">
            Observação
            <input
              disabled={ocupado}
              maxLength={500}
              value={obs}
              placeholder="Informações adicionais (opcional)"
              className={CAMPO}
              onChange={(e) => setObs(e.target.value)}
            />
          </label>

          <Erro texto={erro} />
          <Sucesso texto={aviso} />

          <button
            type="submit"
            disabled={ocupado || linhas.length === 0}
            className={cx(BOTAO_PRIMARIO, "w-full py-3")}
          >
            {ocupado ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Check size={17} />
            )}
            {ocupado ? "Registrando venda..." : "Finalizar venda"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Histórico de vendas                                                       */
/* -------------------------------------------------------------------------- */

function HistoricoVendas(props: {
  versao: number;
  aoMudar: () => void;
}) {
  const [dados, setDados] = useState<Historico | null>(null);
  const [pagina, setPagina] = useState(1);
  const [atualizando, setAtualizando] = useState(false);

  const [janela, setJanela] = useState<{
    venda: Venda;
    motivo: string | null;
  } | null>(null);

  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let ignorar = false;

    setAtualizando(true);

    supabase
      .rpc("painel_vendas", { p_pagina: pagina })
      .then(({ data, error }) => {
        if (ignorar) return;

        setAtualizando(false);

        if (error) {
          setErro(error.message);
          return;
        }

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
      p_id: janela.venda.id,
      p_motivo: janela.motivo,
    });

    setOcupado(false);

    if (error) {
      setErro(error.message);
      return;
    }

    setJanela(null);
    setRecarga((valor) => valor + 1);
    props.aoMudar();
  }

  if (!dados) {
    return erro ? (
      <div className="space-y-3">
        <Erro texto={erro} aoFechar={() => setErro("")} />
        <button
          type="button"
          className={BOTAO_SECUNDARIO}
          onClick={() => setRecarga((valor) => valor + 1)}
        >
          <RefreshCw size={15} />
          Tentar novamente
        </button>
      </div>
    ) : (
      <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-coliseu-muted">
        <LoaderCircle size={19} className="animate-spin text-coliseu-red" />
        Carregando vendas...
      </div>
    );
  }

  const paginas = Math.max(
    1,
    Math.ceil(dados.total / dados.por_pagina)
  );

  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Indicador
          titulo="Vendido no mês"
          valor={reais(dados.resumo.vendido_mes)}
          detalhe="Valor total das vendas no mês"
          icon={<CircleDollarSign size={19} />}
          destaque
        />

        <Indicador
          titulo="Vendas no mês"
          valor={dados.resumo.vendas_mes}
          detalhe="Quantidade de vendas registradas"
          icon={<ShoppingBag size={19} />}
        />
      </div>

      <SectionCard
        title="Movimentações"
        description="Consulte os registros e detalhes das vendas."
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
        {!janela && erro && (
          <div className="mb-4">
            <Erro texto={erro} aoFechar={() => setErro("")} />
          </div>
        )}

        <div
          aria-busy={atualizando}
          className={cx(
            "-mx-4 overflow-hidden transition-opacity sm:-mx-5",
            atualizando && "opacity-60"
          )}
        >
          {dados.vendas.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-coliseu-background text-coliseu-muted">
                <History size={23} />
              </span>

              <p className="mt-3 font-semibold text-coliseu-text">
                Nenhuma venda encontrada
              </p>

              <p className="mt-1 text-sm text-coliseu-muted">
                As vendas registradas aparecerão nesta lista.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-coliseu-border">
              {dados.vendas.map((venda) => (
                <li key={venda.id}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => {
                      setErro("");
                      setJanela({ venda, motivo: null });
                    }}
                    className={cx(
                      "flex w-full min-w-0 flex-wrap items-center gap-3 px-4 py-4 text-left transition hover:bg-coliseu-background/70 sm:flex-nowrap sm:px-5",
                      venda.estornada && "bg-coliseu-background/50"
                    )}
                  >
                    <span
                      className={cx(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg",
                        venda.estornada
                          ? "bg-neutral-100 text-neutral-400"
                          : "bg-coliseu-red-light text-coliseu-red"
                      )}
                    >
                      {venda.professor ? (
                        <Users size={18} />
                      ) : (
                        <ShoppingBag size={18} />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className={cx(
                            "truncate text-sm font-semibold",
                            venda.estornada
                              ? "text-coliseu-muted"
                              : "text-coliseu-text"
                          )}
                        >
                          {venda.comprador ?? "Sem identificação"}
                        </span>

                        {venda.professor && <Etiqueta>Professor</Etiqueta>}

                        {venda.estornada && (
                          <Etiqueta tipo="erro">Estornada</Etiqueta>
                        )}
                      </span>

                      <span className="mt-1 block truncate text-xs text-coliseu-muted">
                        {br(venda.data)} · {PAGAMENTOS[venda.forma] ?? venda.forma} ·{" "}
                        {resumoItens(venda.itens)}
                      </span>
                    </span>

                    <span
                      className={cx(
                        "ml-auto shrink-0 text-sm font-bold tabular-nums",
                        venda.estornada
                          ? "text-coliseu-muted line-through"
                          : "text-coliseu-text"
                      )}
                    >
                      {reais(venda.total)}
                    </span>

                    <ChevronRight
                      size={18}
                      className="hidden shrink-0 text-neutral-300 sm:block"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="-mx-4 mt-2 flex flex-col gap-3 border-t border-coliseu-border bg-coliseu-background/60 px-4 py-4 sm:-mx-5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-coliseu-muted">
            {dados.total === 0
              ? "Nenhuma venda registrada."
              : `${dados.total} ${dados.total === 1 ? "venda" : "vendas"} no histórico`}
          </p>

          {paginas > 1 && (
            <div className="flex items-center justify-between gap-2 sm:justify-end">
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

              <span className="px-2 text-xs font-semibold tabular-nums text-coliseu-text">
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
        </footer>
      </SectionCard>

      {/* Detalhes da venda */}
      {janela && (
        <Modal
          titulo="Detalhes da venda"
          fecharNoFundo={janela.motivo === null}
          aoFechar={() => {
            if (!ocupado) setJanela(null);
          }}
        >
          <CabecalhoModal
            titulo={janela.venda.comprador ?? "Sem identificação"}
            descricao={`Venda de ${br(janela.venda.data)}${janela.venda.professor ? " · Professor" : ""
              }`}
            icon={<ShoppingBag size={19} />}
            ocupado={ocupado}
            aoFechar={() => {
              if (!ocupado) setJanela(null);
            }}
          />

          <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <Etiqueta>
                {PAGAMENTOS[janela.venda.forma] ?? janela.venda.forma}
              </Etiqueta>

              {janela.venda.aluno && <Etiqueta>Aluno</Etiqueta>}

              {janela.venda.professor && <Etiqueta>Professor</Etiqueta>}

              {janela.venda.estornada && (
                <Etiqueta tipo="erro">Estornada</Etiqueta>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-coliseu-muted">
                Itens da venda
              </h4>

              <ul className="divide-y divide-coliseu-border rounded-lg border border-coliseu-border px-3">
                {janela.venda.itens.map((item, index) => (
                  <li
                    key={`${item.nome}-${index}`}
                    className="flex justify-between gap-3 py-3 text-sm"
                  >
                    <span className="break-words text-coliseu-muted">
                      {item.quantidade}x {item.nome}
                    </span>

                    <span className="shrink-0 font-semibold tabular-nums text-coliseu-text">
                      {reais(item.quantidade * item.preco_unitario)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-coliseu-background p-4">
              <span className="text-sm font-medium text-coliseu-muted">
                Total da venda
              </span>

              <span className="text-lg font-bold tabular-nums text-coliseu-text">
                {reais(janela.venda.total)}
              </span>
            </div>

            {janela.venda.observacao && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-coliseu-muted">
                  Observação
                </p>

                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-coliseu-text">
                  {janela.venda.observacao}
                </p>
              </div>
            )}

            {janela.venda.estornada && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-bold uppercase text-red-700">
                  Motivo do estorno
                </p>

                <p className="mt-1 break-words text-sm text-red-700">
                  {janela.venda.estorno_motivo}
                </p>
              </div>
            )}
          </div>

          {janela.motivo !== null ? (
            <form
              onSubmit={estornar}
              className="space-y-3 border-t border-coliseu-border bg-coliseu-background/60 px-5 py-4"
            >
              <label className="block text-sm font-semibold text-coliseu-text">
                Motivo do estorno
                <input
                  autoFocus
                  required
                  disabled={ocupado}
                  maxLength={200}
                  value={janela.motivo}
                  placeholder="Informe o motivo"
                  className={CAMPO}
                  onChange={(e) =>
                    setJanela({
                      ...janela,
                      motivo: e.target.value,
                    })
                  }
                />
              </label>

              <Erro texto={erro} />

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={ocupado}
                  className={BOTAO_SECUNDARIO}
                  onClick={() => {
                    setErro("");
                    setJanela({ ...janela, motivo: null });
                  }}
                >
                  Voltar
                </button>

                <button
                  type="submit"
                  disabled={ocupado || !janela.motivo.trim()}
                  className={BOTAO_PRIMARIO}
                >
                  {ocupado ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <RefreshCw size={16} />
                  )}
                  {ocupado ? "Estornando..." : "Confirmar estorno"}
                </button>
              </div>
            </form>
          ) : (
            !janela.venda.estornada && (
              <div className="border-t border-coliseu-border px-5 py-4">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  onClick={() => {
                    setErro("");
                    setJanela({ ...janela, motivo: "" });
                  }}
                >
                  <RefreshCw size={16} />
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

/* -------------------------------------------------------------------------- */
/* Gerenciamento de produtos                                                 */
/* -------------------------------------------------------------------------- */

function ListaProdutos(props: {
  produtos: Produto[];
  aoMudar: () => void;
}) {
  const [form, setForm] = useState<FormProduto | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(e: FormEvent) {
    e.preventDefault();

    if (!form) return;

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("salvar_produto", {
      p_id: form.id,
      p_nome: form.nome,
      p_preco: Number(form.preco),
      p_ativo: form.ativo,
      p_estoque: Number(form.estoque || 0),
    });

    setOcupado(false);

    if (error) {
      setErro(error.message);
      return;
    }

    setForm(null);
    props.aoMudar();
  }

  async function excluir() {
    if (!form?.id) return;

    if (
      !window.confirm(
        `Excluir "${form.nome}"?\n\nEssa ação não pode ser desfeita.`
      )
    ) {
      return;
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("excluir_produto", {
      p_id: form.id,
    });

    setOcupado(false);

    if (error) {
      setErro(error.message);
      return;
    }

    setForm(null);
    props.aoMudar();
  }

  const abrir = (produto: FormProduto) => {
    setErro("");
    setForm(produto);
  };

  const ativos = props.produtos.filter((produto) => produto.ativo).length;

  const esgotados = props.produtos.filter(
    (produto) => produto.estoque <= 0 && produto.ativo
  ).length;

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Indicador
          titulo="Produtos"
          valor={props.produtos.length}
          detalhe="Itens cadastrados"
          icon={<Package size={19} />}
        />

        <Indicador
          titulo="Ativos"
          valor={ativos}
          detalhe="Disponíveis para venda"
          icon={<Check size={19} />}
          destaque
        />

        <div className="col-span-2 sm:col-span-1">
          <Indicador
            titulo="Sem estoque"
            valor={esgotados}
            detalhe="Produtos ativos esgotados"
            icon={<Archive size={19} />}
          />
        </div>
      </div>

      <SectionCard
        title="Catálogo de produtos"
        description="Gerencie os produtos disponíveis para venda."
        action={
          <button
            type="button"
            className={BOTAO_PRIMARIO}
            onClick={() =>
              abrir({
                nome: "",
                preco: "",
                estoque: "0",
                ativo: true,
              })
            }
          >
            <Plus size={17} />
            Novo produto
          </button>
        }
      >
        <div className="-mx-4 overflow-hidden sm:-mx-5">
          {props.produtos.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-coliseu-background text-coliseu-muted">
                <Package size={23} />
              </span>

              <p className="mt-3 font-semibold text-coliseu-text">
                Nenhum produto cadastrado
              </p>

              <p className="mt-1 max-w-sm text-sm text-coliseu-muted">
                Cadastre seu primeiro produto para disponibilizá-lo nas vendas.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-coliseu-border">
              {props.produtos.map((produto) => (
                <li
                  key={produto.id}
                  className="flex min-w-0 flex-wrap items-center gap-3 px-4 py-4 transition hover:bg-coliseu-background/60 sm:flex-nowrap sm:px-5"
                >
                  <div
                    className={cx(
                      "flex size-10 shrink-0 items-center justify-center rounded-lg",
                      produto.ativo
                        ? "bg-coliseu-red-light text-coliseu-red"
                        : "bg-coliseu-background text-coliseu-muted"
                    )}
                  >
                    <Package size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cx(
                          "break-words text-sm font-semibold",
                          produto.ativo
                            ? "text-coliseu-text"
                            : "text-coliseu-muted"
                        )}
                      >
                        {produto.nome}
                      </p>

                      {produto.ativo ? (
                        <Etiqueta tipo="sucesso">Ativo</Etiqueta>
                      ) : (
                        <Etiqueta>Inativo</Etiqueta>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-coliseu-muted">
                      <span className="font-semibold text-coliseu-text">
                        {reais(produto.preco)}
                      </span>

                      <span>
                        {produto.vendidos}{" "}
                        {produto.vendidos === 1 ? "vendido" : "vendidos"}
                      </span>

                      <span
                        className={
                          produto.estoque <= 0
                            ? "font-semibold text-red-600"
                            : ""
                        }
                      >
                        {produto.estoque <= 0
                          ? "Esgotado"
                          : `${produto.estoque} em estoque`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={BOTAO_SECUNDARIO}
                    onClick={() =>
                      abrir({
                        id: produto.id,
                        nome: produto.nome,
                        preco: String(produto.preco),
                        estoque: String(produto.estoque),
                        ativo: produto.ativo,
                      })
                    }
                  >
                    <Pencil size={15} />
                    Editar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SectionCard>

      {/* Formulário de produto */}
      {form && (
        <Modal
          titulo={form.id ? "Editar produto" : "Novo produto"}
          aoFechar={() => {
            if (!ocupado) setForm(null);
          }}
        >
          <CabecalhoModal
            titulo={form.id ? "Editar produto" : "Novo produto"}
            descricao="Preencha os dados do produto."
            icon={<Package size={19} />}
            ocupado={ocupado}
            aoFechar={() => {
              if (!ocupado) setForm(null);
            }}
          />

          <form
            onSubmit={salvar}
            className="min-h-0 space-y-4 overflow-y-auto px-5 py-5"
          >
            <label className="block text-sm font-semibold text-coliseu-text">
              Nome do produto
              <input
                autoFocus
                required
                disabled={ocupado}
                maxLength={120}
                value={form.nome}
                className={CAMPO}
                placeholder="Ex.: Camisa M Muay Thai"
                onChange={(e) =>
                  setForm({ ...form, nome: e.target.value })
                }
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-coliseu-text">
                Preço (R$)
                <input
                  type="number"
                  required
                  disabled={ocupado}
                  min="0.01"
                  step="0.01"
                  value={form.preco}
                  className={CAMPO}
                  placeholder="0,00"
                  onChange={(e) =>
                    setForm({ ...form, preco: e.target.value })
                  }
                />
              </label>

              <label className="block text-sm font-semibold text-coliseu-text">
                Quantidade em estoque
                <input
                  type="number"
                  required
                  disabled={ocupado}
                  min="0"
                  max="99999"
                  step="1"
                  inputMode="numeric"
                  value={form.estoque}
                  className={CAMPO}
                  onChange={(e) =>
                    setForm({ ...form, estoque: e.target.value })
                  }
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-coliseu-border p-3 transition hover:bg-coliseu-background">
              <input
                type="checkbox"
                disabled={ocupado}
                checked={form.ativo}
                className="size-4 accent-red-600"
                onChange={(e) =>
                  setForm({ ...form, ativo: e.target.checked })
                }
              />

              <span>
                <span className="block text-sm font-semibold text-coliseu-text">
                  Produto ativo
                </span>
                <span className="mt-0.5 block text-xs text-coliseu-muted">
                  Aparece no catálogo da tela de vendas.
                </span>
              </span>
            </label>

            {form.id && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                Mudar o preço não altera vendas já feitas. A venda desconta
                do estoque e o estorno devolve.
              </div>
            )}

            <Erro texto={erro} />

            <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              {form.id ? (
                <button
                  type="button"
                  disabled={ocupado}
                  className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  onClick={excluir}
                >
                  <Trash2 size={16} />
                  Excluir produto
                </button>
              ) : (
                <span />
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={ocupado}
                  className={BOTAO_SECUNDARIO}
                  onClick={() => setForm(null)}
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
                  {ocupado ? "Salvando..." : "Salvar produto"}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Componente principal                                                       */
/* -------------------------------------------------------------------------- */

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

      if (error) {
        setErro(error.message);
        return;
      }

      setErro("");
      setProdutos(data as unknown as Produto[]);
    });

    return () => {
      ignorar = true;
    };
  }, [versaoProdutos]);

  const recarregarProdutos = () => {
    setVersaoProdutos((valor) => valor + 1);
  };

  const abaAtual = VISTAS.find((item) => item.id === vista);

  return (
    <section className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Vendas"
        description="Gerencie vendas, acompanhe movimentações e controle seus produtos."
        icon={<ShoppingBag size={21} />}
      />

      {/* Navegação das áreas */}
      <nav
        aria-label="Seções de vendas"
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {VISTAS.map((item) => {
          const selecionada = vista === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selecionada}
              onClick={() => setVista(item.id)}
              className={cx(
                "flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition sm:p-4",
                selecionada
                  ? "border-coliseu-red/30 bg-coliseu-red-light/60 shadow-sm"
                  : "border-coliseu-border bg-coliseu-surface hover:border-neutral-300 hover:bg-coliseu-background/60"
              )}
            >
              <span
                className={cx(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg",
                  selecionada
                    ? "bg-coliseu-red text-white"
                    : "bg-coliseu-background text-coliseu-muted"
                )}
              >
                {item.icon}
              </span>

              <span className="min-w-0">
                <span
                  className={cx(
                    "block text-sm font-semibold",
                    selecionada
                      ? "text-coliseu-red"
                      : "text-coliseu-text"
                  )}
                >
                  {item.nome}
                </span>

                <span className="mt-0.5 block text-xs text-coliseu-muted">
                  {item.descricao}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Conteúdo da aba */}
      <div className="min-w-0">
        {!produtos ? (
          erro ? (
            <div className="space-y-4 rounded-xl border border-coliseu-border bg-coliseu-surface p-5">
              <Erro texto={erro} />

              <button
                type="button"
                className={BOTAO_SECUNDARIO}
                onClick={() => {
                  setErro("");
                  recarregarProdutos();
                }}
              >
                <RefreshCw size={15} />
                Tentar novamente
              </button>
            </div>
          ) : (
            <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-coliseu-muted">
              <LoaderCircle
                size={20}
                className="animate-spin text-coliseu-red"
              />
              Carregando informações...
            </div>
          )
        ) : (
          <>
            <div className="mb-5">
              <h3 className="text-lg font-bold text-coliseu-text">
                {abaAtual?.nome}
              </h3>

              <p className="mt-1 text-sm text-coliseu-muted">
                {abaAtual?.descricao}
              </p>
            </div>

            {vista === "nova" ? (
              <NovaVenda
                produtos={produtos}
                aoVender={() => {
                  setVersaoVendas((valor) => valor + 1);
                  recarregarProdutos();
                }}
              />
            ) : vista === "historico" ? (
              <HistoricoVendas
                versao={versaoVendas}
                aoMudar={recarregarProdutos}
              />
            ) : (
              <ListaProdutos
                produtos={produtos}
                aoMudar={recarregarProdutos}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
