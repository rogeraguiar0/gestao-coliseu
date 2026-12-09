
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { supabase } from "../lib/supabase";

type Plano = {
  nome: string;
  duracao_meses: number;
  valor_credito: number;
  valor_a_vista: number;
  parceiro?: string | null;
  nivel?: string | null;
};

type Periodo = {
  inicio: string;
  fim: string;
  plano: string;
  meses: number;
  total: number;
  pago: number;
  falta: number;
  atrasado: number;
};

type Aluno = {
  id: string;
  nome: string;
  data_nascimento: string;
  cpf_mascarado: string;
  telefone: string | null;
  responsavel_nome: string | null;
  forma_pagamento: string;
  inadimplente: boolean;
  vigente: boolean;
  atrasado: number;
  coberto_ate: string | null;
  modalidades: string[];
  plano: Plano | null;
  periodos: Periodo[];
  ultimos: {
    id: string;
    data_pagamento: string;
    periodo_inicio: string;
    periodo_fim: string;
    valor: number;
    estornado: boolean;
  }[];
};

type Lancamento = {
  id: string;
  aluno: string;
  plano: string;
  data_pagamento: string;
  periodo_inicio: string;
  periodo_fim: string;
  valor: number;
  forma: string;
  parcelas: number;
  observacao: string | null;
  estornado: boolean;
  estorno_motivo: string | null;
  modalidades: { nome: string; valor: number }[];
  total_periodo: number;
  falta_periodo: number | null;
};

type Painel = {
  resumo: {
    recebido_mes: number;
    lancamentos_mes: number;
    a_receber: number;
  };
  total: number;
  por_pagina: number;
  alunos: Aluno[];
  lancamentos: Lancamento[];
};

type Formulario = {
  data: string;
  periodo: string;
  inicio: string;
  aVista: boolean;
  ajuste: string | null;
  valor: string | null;
  forma: string;
  parcelas: number;
  observacao: string;
};

type Janela =
  | { tipo: "receber"; aluno: Aluno; form: Formulario }
  | { tipo: "lancamento"; item: Lancamento; motivo: string | null };

const VISOES = [
  ["a_receber", "A receber"],
  ["todos", "Todos os alunos"],
  ["lancamentos", "Lançamentos"],
];

const PAGAMENTOS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
};

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2.5 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10 disabled:cursor-not-allowed disabled:bg-coliseu-background";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-4 py-2.5 text-sm font-semibold text-coliseu-text transition hover:bg-coliseu-background disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark disabled:cursor-not-allowed disabled:opacity-50";

const reais = (v: number) =>
  v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const br = (data: string) => data.split("-").reverse().join("/");
const dois = (n: number) => String(n).padStart(2, "0");

const iso = (d: Date) =>
  `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

const hoje = () => iso(new Date());

function diaSeguinte(data: string) {
  const [a, m, d] = data.split("-").map(Number);
  return iso(new Date(a, m - 1, d + 1));
}

// Mesma conta do banco: início + N meses - 1 dia
function fimDoPeriodo(inicio: string, meses: number) {
  if (!inicio) return "";

  const [a, m, d] = inicio.split("-").map(Number);
  const ultimoDia = new Date(a, m - 1 + meses + 1, 0).getDate();

  return iso(
    new Date(a, m - 1 + meses, Math.min(d, ultimoDia) - 1)
  );
}

const centavos = (v: number) => Math.round(v * 100) / 100;

function calcular(aluno: Aluno, form: Formulario) {
  const aberto = aluno.periodos.find(
    (p) => p.inicio === form.periodo
  );

  const plano = aluno.plano;

  if (!aberto && !plano) return null;

  const tabela = aberto
    ? aberto.total
    : form.aVista
      ? plano!.valor_a_vista
      : plano!.valor_credito;

  const total =
    !aberto && form.ajuste !== null
      ? Number(form.ajuste)
      : tabela;

  const meses = aberto?.meses ?? plano!.duracao_meses;
  const pago = aberto?.pago ?? 0;
  const falta = centavos(total - pago);
  const mensal = centavos(total / meses);

  const sugerido =
    form.aVista || falta - mensal < 1
      ? falta
      : mensal;

  const valor = Number(form.valor ?? sugerido);

  return {
    aberto,
    tabela,
    total,
    meses,
    pago,
    falta,
    mensal,
    sugerido,
    valor,
  };
}

const formatarTelefone = (t: string) =>
  t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

function Icone({
  nome,
  className = "size-5",
}: {
  nome:
  | "money"
  | "receipt"
  | "alert"
  | "check"
  | "search"
  | "plus"
  | "close"
  | "arrow"
  | "empty"
  | "undo";
  className?: string;
}) {
  const paths: Record<string, ReactNode> = {
    money: (
      <>
        <path d="M12 2v20m5-15H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </>
    ),
    receipt: (
      <>
        <path d="M4 3h16v18l-4-2-4 2-4-2-4 2V3Z" />
        <path d="M8 8h8M8 12h8M8 16h4" />
      </>
    ),
    alert: (
      <>
        <path d="M12 3 2.8 19h18.4L12 3Z" />
        <path d="M12 9v4m0 3h.01" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    arrow: <path d="m9 18 6-6-6-6" />,
    empty: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
    undo: (
      <>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10a6 6 0 0 1 0 12h-2" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[nome]}
    </svg>
  );
}

function Modal(props: {
  titulo: string;
  fecharNoFundo: boolean;
  aoFechar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;

    if (dialogo && !dialogo.open) dialogo.showModal();

    return () => dialogo?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={props.titulo}
      className="m-auto w-[min(680px,calc(100%-1.5rem))] overflow-hidden rounded-2xl border border-coliseu-border bg-coliseu-surface p-0 text-coliseu-text shadow-2xl backdrop:bg-black/50"
      onCancel={(e) => {
        e.preventDefault();
        props.aoFechar();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          props.aoFechar();
        }
      }}
      onClick={(e) => {
        if (
          e.target === ref.current &&
          props.fecharNoFundo
        ) {
          props.aoFechar();
        }
      }}
    >
      <div className="max-h-[88vh] overflow-y-auto p-4 sm:p-6">
        {props.children}
      </div>
    </dialog>
  );
}

function Dado({
  rotulo,
  children,
}: {
  rotulo: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-coliseu-border bg-coliseu-background/60 p-3">
      <dt className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-coliseu-muted">
        {rotulo}
      </dt>
      <dd className="break-words text-sm font-medium text-coliseu-text">
        {children}
      </dd>
    </div>
  );
}

function Secao({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold text-coliseu-text">
          {titulo}
        </h4>

        {descricao && (
          <p className="mt-0.5 text-xs text-coliseu-muted">
            {descricao}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

function Indicador({
  titulo,
  valor,
  descricao,
  tipo = "neutro",
}: {
  titulo: string;
  valor: string | number;
  descricao: string;
  tipo?: "neutro" | "positivo" | "alerta";
}) {
  const estilos = {
    neutro: {
      borda: "border-t-coliseu-border",
      icone: "bg-coliseu-background text-coliseu-muted",
    },
    positivo: {
      borda: "border-t-emerald-500",
      icone: "bg-emerald-50 text-emerald-700",
    },
    alerta: {
      borda: "border-t-coliseu-red",
      icone: "bg-coliseu-red-light text-coliseu-red",
    },
  };

  const estilo = estilos[tipo];

  return (
    <div
      className={`min-w-0 rounded-xl border border-coliseu-border border-t-[3px] ${estilo.borda} bg-coliseu-surface p-4 sm:p-5`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-coliseu-muted">
            {titulo}
          </p>

          <p className="mt-2 break-words text-2xl font-bold tracking-tight text-coliseu-text sm:text-3xl">
            {valor}
          </p>

          <p className="mt-1 text-xs text-coliseu-muted">
            {descricao}
          </p>
        </div>

        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${estilo.icone}`}
        >
          {tipo === "positivo" ? (
            <Icone nome="check" />
          ) : tipo === "alerta" ? (
            <Icone nome="alert" />
          ) : (
            <Icone nome="money" />
          )}
        </span>
      </div>
    </div>
  );
}

function EstadoVazio({
  titulo,
  descricao,
}: {
  titulo: string;
  descricao: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-coliseu-background text-coliseu-muted">
        <Icone nome="empty" className="size-6" />
      </span>

      <p className="text-sm font-semibold text-coliseu-text">
        {titulo}
      </p>

      <p className="mt-1 max-w-xs text-xs leading-relaxed text-coliseu-muted">
        {descricao}
      </p>
    </div>
  );
}

export default function PagamentosTab() {
  const [busca, setBusca] = useState("");

  const [consulta, setConsulta] = useState({
    visao: "a_receber",
    busca: "",
    pagina: 1,
  });

  const [versao, setVersao] = useState(0);

  const [dados, setDados] = useState<{
    visao: string;
    painel: Painel;
  } | null>(null);

  const [janela, setJanela] = useState<Janela | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  // Aguarda a digitação parar antes de consultar o banco.
  useEffect(() => {
    const espera = setTimeout(() => {
      setConsulta((c) =>
        c.busca === busca
          ? c
          : { ...c, busca, pagina: 1 }
      );
    }, 300);

    return () => clearTimeout(espera);
  }, [busca]);

  // Consulta paginada do painel.
  useEffect(() => {
    let ignorar = false;

    setErro("");
    setAtualizando(true);

    supabase
      .rpc("painel_pagamentos", {
        p_visao: consulta.visao,
        p_busca: consulta.busca,
        p_pagina: consulta.pagina,
      })
      .then(({ data, error }) => {
        if (ignorar) return;

        setAtualizando(false);

        if (error) {
          setErro(error.message);
          return;
        }

        const painel = data as unknown as Painel;

        const itens =
          consulta.visao === "lancamentos"
            ? painel.lancamentos
            : painel.alunos;

        if (itens.length === 0 && consulta.pagina > 1) {
          setConsulta((c) => ({
            ...c,
            pagina: c.pagina - 1,
          }));
        } else {
          setDados({
            visao: consulta.visao,
            painel,
          });
        }
      });

    return () => {
      ignorar = true;
    };
  }, [consulta, versao]);

  function abrir(nova: Janela) {
    setErro("");
    setAviso("");
    setJanela(nova);
  }

  function receber(aluno: Aluno) {
    abrir({
      tipo: "receber",
      aluno,
      form: {
        data: hoje(),
        periodo: aluno.periodos[0]?.inicio ?? "novo",
        inicio: aluno.coberto_ate
          ? diaSeguinte(aluno.coberto_ate)
          : hoje(),
        aVista: false,
        ajuste: null,
        valor: null,
        forma: aluno.forma_pagamento,
        parcelas: 1,
        observacao: "",
      },
    });
  }

  function fechar() {
    if (ocupado) return;

    setErro("");
    setJanela(null);
  }

  function concluir(mensagem: string) {
    setJanela(null);
    setAviso(mensagem);
    setVersao((v) => v + 1);
  }

  async function registrar(e: FormEvent) {
    e.preventDefault();

    if (janela?.tipo !== "receber") return;

    const { aluno, form } = janela;
    const c = calcular(aluno, form);

    if (!c) return;

    if (!(c.total > 0)) {
      return setErro("Informe o total do período.");
    }

    if (!(c.valor > 0)) {
      return setErro("Informe um valor maior que zero.");
    }

    if (c.valor > c.falta) {
      return setErro(
        `O valor passa do que falta receber (${reais(c.falta)}).`
      );
    }

    const ajustado = !c.aberto && c.total !== c.tabela;

    if (ajustado && !form.observacao.trim()) {
      return setErro(
        "O total é diferente do plano: explique na observação."
      );
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc(
      "registrar_pagamento",
      {
        p_aluno_id: aluno.id,
        p_data_pagamento: form.data,
        p_periodo_inicio: c.aberto?.inicio ?? form.inicio,
        p_valor: c.valor,
        p_forma: form.forma,
        p_parcelas:
          form.forma === "credito" && c.valor > c.mensal
            ? form.parcelas
            : 1,
        p_observacao: form.observacao,
        p_a_vista: !c.aberto && form.aVista,
        p_total: ajustado ? c.total : undefined,
      }
    );

    setOcupado(false);

    if (error) return setErro(error.message);

    const resta = centavos(c.falta - c.valor);

    concluir(
      `Recebido ${reais(c.valor)} de ${aluno.nome}. ` +
      (resta > 0
        ? `Faltam ${reais(resta)} no período.`
        : "Período quitado.")
    );
  }

  async function estornar(e: FormEvent) {
    e.preventDefault();

    if (
      janela?.tipo !== "lancamento" ||
      janela.motivo === null
    ) {
      return;
    }

    if (!janela.motivo.trim()) {
      return setErro("Informe o motivo do estorno.");
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc(
      "estornar_pagamento",
      {
        p_id: janela.item.id,
        p_motivo: janela.motivo,
      }
    );

    setOcupado(false);

    if (error) return setErro(error.message);

    concluir(
      `Pagamento de ${janela.item.aluno} estornado.`
    );
  }

  const alertaErro = erro ? (
    <p
      role="alert"
      className="my-3 rounded-lg border border-red-200 bg-coliseu-red-light px-3 py-2.5 text-sm text-coliseu-red-dark"
    >
      {erro}
    </p>
  ) : null;

  function formularioDePagamento(
    aluno: Aluno,
    form: Formulario
  ) {
    const plano = aluno.plano;
    const c = calcular(aluno, form);

    const mudar = (parte: Partial<Formulario>) =>
      setJanela({
        tipo: "receber",
        aluno,
        form: { ...form, ...parte },
      });

    const temDesconto =
      !!plano &&
      plano.valor_a_vista < plano.valor_credito;

    return (
      <>
        <header className="mb-6 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="mb-2 inline-flex rounded-md bg-coliseu-red-light px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-coliseu-red">
              Novo recebimento
            </span>

            <h3 className="break-words text-xl font-bold tracking-tight text-coliseu-text">
              {aluno.nome}
            </h3>

            <p className="mt-1 text-xs text-coliseu-muted">
              Confira os dados e informe os detalhes do pagamento.
            </p>
          </div>

          <button
            type="button"
            aria-label="Fechar"
            disabled={ocupado}
            onClick={fechar}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-coliseu-muted transition hover:bg-coliseu-background hover:text-coliseu-text disabled:opacity-50"
          >
            <Icone nome="close" />
          </button>
        </header>

        <Secao
          titulo="Dados do aluno"
          descricao="Informações cadastrais e situação atual."
        >
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Dado rotulo="Plano atual">
              {plano?.nome ?? "Sem plano"}
            </Dado>

            <Dado rotulo="Nascimento">
              {br(aluno.data_nascimento)}
            </Dado>

            <Dado rotulo="CPF">
              {aluno.cpf_mascarado}
            </Dado>

            <Dado rotulo="Telefone">
              {aluno.telefone
                ? formatarTelefone(aluno.telefone)
                : "-"}
            </Dado>

            {aluno.responsavel_nome && (
              <Dado rotulo="Responsável">
                {aluno.responsavel_nome}
              </Dado>
            )}

            <Dado rotulo="Coberto até">
              {aluno.coberto_ate
                ? br(aluno.coberto_ate)
                : "Nenhum pagamento"}
            </Dado>

            <Dado rotulo="Situação">
              <span
                className={
                  aluno.inadimplente
                    ? "font-semibold text-coliseu-red"
                    : "text-emerald-700"
                }
              >
                {aluno.inadimplente
                  ? "Inadimplente"
                  : "Sem marcação"}
              </span>
            </Dado>

            <Dado rotulo="Modalidades">
              {aluno.modalidades.join(" · ") || "-"}
            </Dado>
          </dl>
        </Secao>

        {aluno.ultimos.length > 0 && (
          <div className="mt-5 rounded-xl border border-coliseu-border p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
                Últimos pagamentos
              </h4>

              <span className="text-[10px] text-coliseu-muted">
                Histórico recente
              </span>
            </div>

            <ul className="space-y-2">
              {aluno.ultimos.map((u) => (
                <li
                  key={u.id}
                  className={`flex items-center justify-between gap-3 text-sm ${u.estornado
                      ? "text-coliseu-muted line-through opacity-60"
                      : "text-coliseu-text"
                    }`}
                >
                  <span className="min-w-0 truncate">
                    {br(u.data_pagamento)}
                    <span className="text-coliseu-muted">
                      {" "}· período de {br(u.periodo_inicio)}
                    </span>
                  </span>

                  <span className="shrink-0 font-semibold tabular-nums">
                    {reais(u.valor)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!c ? (
          <div className="mt-5 rounded-xl border border-red-200 bg-coliseu-red-light p-4 text-sm text-coliseu-red-dark">
            Defina o plano deste aluno na aba Alunos para registrar o pagamento.
          </div>
        ) : (
          <form
            onSubmit={registrar}
            className="mt-6 space-y-6 border-t border-coliseu-border pt-5"
          >
            <Secao
              titulo="Período de referência"
              descricao="Selecione um período em aberto ou inicie um novo."
            >
              {aluno.periodos.length > 0 && (
                <label className="block text-xs font-semibold text-coliseu-muted">
                  Período
                  <select
                    value={form.periodo}
                    className={CAMPO}
                    onChange={(e) =>
                      mudar({
                        periodo: e.target.value,
                        aVista: false,
                        ajuste: null,
                        valor: null,
                      })
                    }
                  >
                    {aluno.periodos.map((p) => (
                      <option key={p.inicio} value={p.inicio}>
                        {br(p.inicio)} a {br(p.fim)} · {p.plano}
                      </option>
                    ))}

                    {plano && (
                      <option value="novo">
                        Novo período
                      </option>
                    )}
                  </select>
                </label>
              )}

              {!c.aberto && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-coliseu-muted">
                    Início do período
                    <input
                      type="date"
                      required
                      value={form.inicio}
                      className={CAMPO}
                      onChange={(e) =>
                        mudar({ inicio: e.target.value })
                      }
                    />
                  </label>

                  <label className="block text-xs font-semibold text-coliseu-muted">
                    Válido até
                    <input
                      readOnly
                      tabIndex={-1}
                      className={`${CAMPO} bg-coliseu-background text-coliseu-muted`}
                      value={
                        form.inicio
                          ? br(fimDoPeriodo(form.inicio, c.meses))
                          : "-"
                      }
                    />
                  </label>
                </div>
              )}
            </Secao>

            {!c.aberto && (
              <Secao
                titulo="Condições comerciais"
                descricao="Defina se haverá desconto ou ajuste no valor original."
              >
                <div className="space-y-3 rounded-xl border border-coliseu-border p-3">
                  {temDesconto && form.forma !== "credito" && (
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={form.aVista}
                        className="mt-0.5 size-4 accent-coliseu-red"
                        onChange={(e) =>
                          mudar({
                            aVista: e.target.checked,
                            ajuste: null,
                            valor: null,
                          })
                        }
                      />

                      <span>
                        <span className="block text-sm font-medium text-coliseu-text">
                          Pagamento integral à vista
                        </span>

                        <span className="mt-0.5 block text-xs text-coliseu-muted">
                          Aplicar valor com desconto de{" "}
                          {reais(plano!.valor_a_vista)}
                        </span>
                      </span>
                    </label>
                  )}

                  <div className="border-t border-coliseu-border pt-3">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={form.ajuste !== null}
                        className="mt-0.5 size-4 accent-coliseu-red"
                        onChange={(e) =>
                          mudar({
                            ajuste: e.target.checked
                              ? c.tabela.toFixed(2)
                              : null,
                            valor: null,
                          })
                        }
                      />

                      <span>
                        <span className="block text-sm font-medium text-coliseu-text">
                          Ajustar o total do período
                        </span>

                        <span className="mt-0.5 block text-xs text-coliseu-muted">
                          Permite aplicar desconto ou acréscimo manual.
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </Secao>
            )}

            <Secao
              titulo="Resumo financeiro"
              descricao="Valores calculados para o período selecionado."
            >
              <div className="rounded-xl border border-coliseu-border bg-coliseu-background/50 p-3 sm:p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block text-xs font-semibold text-coliseu-muted">
                    Valor mensal
                    <input
                      readOnly
                      tabIndex={-1}
                      className={`${CAMPO} bg-coliseu-surface font-semibold`}
                      value={reais(c.mensal)}
                    />
                  </label>

                  <label className="block text-xs font-semibold text-coliseu-muted">
                    Total do período

                    {!c.aberto && form.ajuste !== null ? (
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={form.ajuste}
                        className={CAMPO}
                        onChange={(e) =>
                          mudar({
                            ajuste: e.target.value,
                            valor: null,
                          })
                        }
                      />
                    ) : (
                      <input
                        readOnly
                        tabIndex={-1}
                        className={`${CAMPO} bg-coliseu-surface font-semibold`}
                        value={reais(c.total)}
                      />
                    )}
                  </label>

                  <label className="block text-xs font-semibold text-coliseu-muted">
                    Falta receber
                    <input
                      readOnly
                      tabIndex={-1}
                      className={`${CAMPO} bg-coliseu-surface font-bold text-coliseu-red`}
                      value={reais(c.falta)}
                    />
                  </label>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-coliseu-border pt-3 text-xs text-coliseu-muted">
                  <span>
                    {c.meses} {c.meses === 1 ? "mês" : "meses"}
                  </span>

                  <span>·</span>

                  <span>Já recebido: {reais(c.pago)}</span>

                  {c.aberto && c.aberto.atrasado > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-coliseu-red">
                        Em atraso: {reais(c.aberto.atrasado)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </Secao>

            <Secao
              titulo="Dados do recebimento"
              descricao="Informe o valor que está sendo recebido agora."
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-coliseu-muted">
                  Receber agora (R$)
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    className={CAMPO}
                    readOnly={form.aVista}
                    value={form.valor ?? c.sugerido.toFixed(2)}
                    onChange={(e) =>
                      mudar({ valor: e.target.value })
                    }
                  />
                </label>

                <label className="block text-xs font-semibold text-coliseu-muted">
                  Forma de pagamento
                  <select
                    value={form.forma}
                    className={CAMPO}
                    onChange={(e) =>
                      mudar(
                        e.target.value === "credito" && form.aVista
                          ? {
                            forma: e.target.value,
                            aVista: false,
                            ajuste: null,
                            valor: null,
                          }
                          : { forma: e.target.value }
                      )
                    }
                  >
                    {Object.entries(PAGAMENTOS).map(
                      ([valor, nome]) => (
                        <option key={valor} value={valor}>
                          {nome}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-coliseu-muted">
                  Data do pagamento
                  <input
                    type="date"
                    required
                    max={hoje()}
                    value={form.data}
                    className={CAMPO}
                    onChange={(e) =>
                      mudar({ data: e.target.value })
                    }
                  />
                </label>

                {form.forma === "credito" &&
                  c.valor > c.mensal && (
                    <label className="block text-xs font-semibold text-coliseu-muted">
                      Parcelas no cartão
                      <select
                        value={form.parcelas}
                        className={CAMPO}
                        onChange={(e) =>
                          mudar({
                            parcelas: Number(e.target.value),
                          })
                        }
                      >
                        {Array.from(
                          { length: 12 },
                          (_, i) => i + 1
                        ).map((n) => (
                          <option key={n} value={n}>
                            {n}x
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
              </div>

              <div className="rounded-lg border border-coliseu-border bg-coliseu-background/60 px-3 py-3">
                <p className="text-xs text-coliseu-muted">
                  Saldo restante após este recebimento
                </p>

                <p className="mt-1 text-xl font-bold tabular-nums text-coliseu-text">
                  {reais(
                    Math.max(
                      0,
                      centavos(c.falta - (c.valor || 0))
                    )
                  )}
                </p>
              </div>
            </Secao>

            <Secao
              titulo="Observações"
              descricao="Registre informações relevantes sobre este recebimento."
            >
              <label className="block text-xs font-semibold text-coliseu-muted">
                Observação{" "}
                {form.ajuste !== null && !c.aberto
                  ? ""
                  : "(opcional)"}
                <input
                  required={
                    !c.aberto && c.total !== c.tabela
                  }
                  maxLength={500}
                  value={form.observacao}
                  className={CAMPO}
                  placeholder="Descreva algum detalhe, se necessário..."
                  onChange={(e) =>
                    mudar({ observacao: e.target.value })
                  }
                />
              </label>
            </Secao>

            {alertaErro}

            <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={ocupado}
                className={BOTAO_SECUNDARIO}
                onClick={fechar}
              >
                Cancelar
              </button>

              <button
                disabled={ocupado}
                className={BOTAO_PRIMARIO}
              >
                {ocupado ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Registrando...
                  </>
                ) : (
                  "Confirmar pagamento"
                )}
              </button>
            </div>
          </form>
        )}
      </>
    );
  }

  function detalheDoLancamento(
    item: Lancamento,
    motivo: string | null
  ) {
    return (
      <>
        <header className="mb-6 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-coliseu-background px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-coliseu-muted">
                Detalhes do lançamento
              </span>

              {item.estornado && (
                <span className="rounded-md bg-coliseu-red-light px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-coliseu-red">
                  Estornado
                </span>
              )}
            </div>

            <h3 className="break-words text-xl font-bold tracking-tight text-coliseu-text">
              {item.aluno}
            </h3>

            <p className="mt-1 text-xs text-coliseu-muted">
              Pagamento registrado em {br(item.data_pagamento)}
            </p>
          </div>

          <button
            type="button"
            aria-label="Fechar"
            disabled={ocupado}
            onClick={fechar}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-coliseu-muted transition hover:bg-coliseu-background hover:text-coliseu-text disabled:opacity-50"
          >
            <Icone nome="close" />
          </button>
        </header>

        <div
          className={`mb-6 rounded-xl border p-4 ${item.estornado
              ? "border-red-200 bg-coliseu-red-light"
              : "border-emerald-200 bg-emerald-50"
            }`}
        >
          <p
            className={`text-xs font-medium ${item.estornado
                ? "text-coliseu-red"
                : "text-emerald-700"
              }`}
          >
            Valor do pagamento
          </p>

          <p
            className={`mt-1 text-3xl font-bold tracking-tight tabular-nums ${item.estornado
                ? "text-coliseu-red line-through"
                : "text-coliseu-text"
              }`}
          >
            {reais(item.valor)}
          </p>

          <p className="mt-1 text-xs text-coliseu-muted">
            {PAGAMENTOS[item.forma] ?? item.forma}
            {item.parcelas > 1
              ? ` em ${item.parcelas}x`
              : ""}
          </p>
        </div>

        <Secao titulo="Informações do pagamento">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Dado rotulo="Data">
              {br(item.data_pagamento)}
            </Dado>

            <Dado rotulo="Plano">
              {item.plano}
            </Dado>

            <Dado rotulo="Forma">
              {PAGAMENTOS[item.forma] ?? item.forma}
              {item.parcelas > 1
                ? ` em ${item.parcelas}x`
                : ""}
            </Dado>

            <Dado rotulo="Início do período">
              {br(item.periodo_inicio)}
            </Dado>

            <Dado rotulo="Fim do período">
              {br(item.periodo_fim)}
            </Dado>

            <Dado rotulo="Total do período">
              {reais(item.total_periodo)}
            </Dado>

            {item.falta_periodo !== null && (
              <Dado rotulo="Falta receber no período">
                {reais(item.falta_periodo)}
              </Dado>
            )}
          </dl>
        </Secao>

        <div className="mt-6">
          <Secao titulo="Divisão por modalidade">
            <div className="overflow-hidden rounded-xl border border-coliseu-border">
              {item.modalidades.map((m, i) => (
                <div
                  key={m.nome}
                  className={`flex items-center justify-between gap-3 px-3 py-3 text-sm ${i > 0
                      ? "border-t border-coliseu-border"
                      : ""
                    }`}
                >
                  <span className="text-coliseu-muted">
                    {m.nome}
                  </span>

                  <span className="font-semibold tabular-nums text-coliseu-text">
                    {reais(m.valor)}
                  </span>
                </div>
              ))}
            </div>
          </Secao>
        </div>

        {item.observacao && (
          <div className="mt-6">
            <Secao titulo="Observação">
              <p className="rounded-lg bg-coliseu-background p-3 text-sm leading-relaxed text-coliseu-text">
                {item.observacao}
              </p>
            </Secao>
          </div>
        )}

        {item.estorno_motivo && (
          <div className="mt-5 rounded-xl border border-red-200 bg-coliseu-red-light p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-coliseu-red">
              Motivo do estorno
            </p>

            <p className="mt-1 text-sm text-coliseu-red-dark">
              {item.estorno_motivo}
            </p>
          </div>
        )}

        {!item.estornado && motivo === null && (
          <div className="mt-6 border-t border-coliseu-border pt-4">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-coliseu-red transition hover:bg-coliseu-red-light"
              onClick={() =>
                abrir({
                  tipo: "lancamento",
                  item,
                  motivo: "",
                })
              }
            >
              <Icone nome="undo" className="size-4" />
              Estornar pagamento
            </button>
          </div>
        )}

        {!item.estornado && motivo !== null && (
          <form
            onSubmit={estornar}
            className="mt-5 space-y-3 rounded-xl border border-red-200 bg-coliseu-red-light/50 p-4"
          >
            <div>
              <h4 className="text-sm font-semibold text-coliseu-red-dark">
                Confirmar estorno
              </h4>

              <p className="mt-1 text-xs text-coliseu-red">
                Informe o motivo para registrar o estorno deste pagamento.
              </p>
            </div>

            <label className="block text-xs font-semibold text-coliseu-muted">
              Motivo do estorno
              <input
                autoFocus
                required
                maxLength={500}
                value={motivo}
                className={CAMPO}
                placeholder="Descreva o motivo..."
                onChange={(e) =>
                  setJanela({
                    tipo: "lancamento",
                    item,
                    motivo: e.target.value,
                  })
                }
              />
            </label>

            {alertaErro}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={ocupado}
                className={BOTAO_SECUNDARIO}
                onClick={() =>
                  abrir({
                    tipo: "lancamento",
                    item,
                    motivo: null,
                  })
                }
              >
                Voltar
              </button>

              <button
                disabled={ocupado}
                className={BOTAO_PRIMARIO}
              >
                {ocupado
                  ? "Estornando..."
                  : "Confirmar estorno"}
              </button>
            </div>
          </form>
        )}
      </>
    );
  }

  if (!dados) {
    return (
      <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-6">
        {alertaErro || (
          <div className="flex items-center gap-3 text-sm text-coliseu-muted">
            <span className="size-4 animate-spin rounded-full border-2 border-coliseu-border border-t-coliseu-red" />
            Carregando pagamentos...
          </div>
        )}

        {erro && (
          <button
            className="mt-3 text-sm font-semibold text-coliseu-red hover:underline"
            onClick={() => {
              setErro("");
              setVersao((v) => v + 1);
            }}
          >
            Tentar novamente
          </button>
        )}
      </div>
    );
  }

  const { painel } = dados;
  const emLancamentos = dados.visao === "lancamentos";

  const paginas = Math.max(
    1,
    Math.ceil(painel.total / painel.por_pagina)
  );

  return (
    <section className="w-full min-w-0 space-y-6 text-coliseu-text">
      {/* Cabeçalho */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-coliseu-red-light text-coliseu-red">
            <Icone nome="money" />
          </div>

          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-coliseu-text sm:text-2xl">
              Pagamentos
            </h1>

            <p className="mt-1 text-sm text-coliseu-muted">
              Acompanhe recebimentos, pendências e histórico financeiro.
            </p>
          </div>
        </div>
      </header>

      {/* Indicadores */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Indicador
          titulo="Recebido no mês"
          valor={reais(painel.resumo.recebido_mes)}
          descricao="Total registrado neste mês"
          tipo="positivo"
        />

        <Indicador
          titulo="Lançamentos no mês"
          valor={painel.resumo.lancamentos_mes}
          descricao="Pagamentos registrados"
        />

        <Indicador
          titulo="Com pagamento pendente"
          valor={painel.resumo.a_receber}
          descricao="Alunos com valores a receber"
          tipo="alerta"
        />
      </dl>

      {/* Feedback */}
      {aviso && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <Icone nome="check" className="mt-0.5 size-5 shrink-0" />
          <p>{aviso}</p>
        </div>
      )}

      {!janela && alertaErro}

      {/* Área principal */}
      <div className="overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface">
        {/* Barra de filtros */}
        <div className="space-y-4 border-b border-coliseu-border p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-coliseu-text">
                Gestão financeira
              </h2>
              <p className="mt-0.5 text-xs text-coliseu-muted">
                Consulte pendências, alunos e movimentações.
              </p>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Icone
                nome="search"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-coliseu-muted"
              />

              <input
                type="search"
                aria-label="Buscar aluno"
                placeholder="Buscar aluno..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full rounded-lg border border-coliseu-border bg-coliseu-surface py-2.5 pl-9 pr-3 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10"
              />
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Visões de pagamentos"
            className="flex flex-wrap gap-1 rounded-lg bg-coliseu-background p-1"
          >
            {VISOES.map(([id, nome]) => (
              <button
                key={id}
                role="tab"
                aria-selected={consulta.visao === id}
                aria-pressed={consulta.visao === id}
                onClick={() =>
                  setConsulta((c) => ({
                    ...c,
                    visao: id,
                    pagina: 1,
                  }))
                }
                className={`rounded-md px-3 py-2 text-xs font-semibold transition sm:text-sm ${consulta.visao === id
                    ? "bg-coliseu-surface text-coliseu-red shadow-sm"
                    : "text-coliseu-muted hover:text-coliseu-text"
                  }`}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>

        {/* Conteúdo */}
        <div
          aria-busy={atualizando}
          className={`transition-opacity ${atualizando ? "opacity-50" : "opacity-100"
            }`}
        >
          {!emLancamentos && (
            <ul className="divide-y divide-coliseu-border">
              {painel.alunos.map((a) => {
                const aberto = a.periodos[0];
                const parceiro =
                  !aberto && !!a.plano?.parceiro;

                const quitado =
                  !aberto && a.vigente && !parceiro;

                const total =
                  aberto?.total ?? a.plano?.valor_credito;

                const meses =
                  aberto?.meses ?? a.plano?.duracao_meses;

                const pendente =
                  !a.vigente || a.atrasado > 0;

                return (
                  <li
                    key={a.id}
                    className="flex flex-col gap-3 px-4 py-4 transition hover:bg-coliseu-background/40 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                  >
                    <div
                      className={`min-w-0 flex-1 border-l-[3px] pl-3 ${pendente
                          ? "border-coliseu-red"
                          : "border-coliseu-border"
                        }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-words text-sm font-semibold text-coliseu-text">
                          {a.nome}
                        </p>

                        {a.inadimplente && (
                          <span className="rounded-md bg-coliseu-red-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-coliseu-red">
                            Inadimplente
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 truncate text-xs text-coliseu-muted">
                        {aberto?.plano ??
                          a.plano?.nome ??
                          "Sem plano"}
                      </p>

                      <p className="mt-1 text-xs text-coliseu-muted">
                        {a.atrasado > 0 ? (
                          <span className="font-semibold text-coliseu-red">
                            Em atraso: {reais(a.atrasado)}
                          </span>
                        ) : parceiro ? (
                          `Aluno parceiro${a.plano?.nivel
                            ? ` · ${a.plano.nivel}`
                            : ""
                          } · não paga direto`
                        ) : aberto ? (
                          `Período até ${br(aberto.fim)}`
                        ) : a.coberto_ate ? (
                          `${quitado ? "Quitado" : "Encerrado"} até ${br(a.coberto_ate)}`
                        ) : (
                          "Nenhum pagamento"
                        )}
                      </p>
                    </div>

                    {!parceiro &&
                      total !== undefined &&
                      meses !== undefined && (
                        <div className="flex items-center justify-between gap-4 rounded-lg bg-coliseu-background px-3 py-2 sm:block sm:min-w-[150px] sm:bg-transparent sm:px-0 sm:py-0 sm:text-right">
                          <div>
                            <p className="text-sm font-bold tabular-nums text-coliseu-text">
                              {reais(centavos(total / meses))}
                              <span className="ml-1 text-xs font-normal text-coliseu-muted">
                                /mês
                              </span>
                            </p>

                            <p className="mt-0.5 text-xs text-coliseu-muted">
                              Total {reais(total)}
                            </p>
                          </div>

                          <p
                            className={`mt-0.5 text-xs font-medium ${quitado
                                ? "text-emerald-700"
                                : "text-coliseu-muted"
                              }`}
                          >
                            {quitado
                              ? "Quitado"
                              : `Falta ${reais(aberto?.falta ?? total)}`}
                          </p>
                        </div>
                      )}

                    {parceiro ? (
                      <span className="self-start rounded-lg border border-coliseu-border bg-coliseu-background px-3 py-2 text-xs font-medium text-coliseu-muted sm:self-center">
                        Parceiro
                      </span>
                    ) : (
                      <button
                        disabled={ocupado}
                        onClick={() => receber(a)}
                        className={`${BOTAO_PRIMARIO} w-full shrink-0 sm:w-auto`}
                      >
                        <Icone nome="plus" className="size-4" />
                        Receber
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {emLancamentos && (
            <ul className="divide-y divide-coliseu-border">
              {painel.lancamentos.map((l) => (
                <li key={l.id}>
                  <button
                    aria-haspopup="dialog"
                    onClick={() =>
                      abrir({
                        tipo: "lancamento",
                        item: l,
                        motivo: null,
                      })
                    }
                    className={`flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-coliseu-background/50 sm:gap-4 sm:px-5 ${l.estornado ? "opacity-60" : ""
                      }`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${l.estornado
                          ? "bg-coliseu-red-light text-coliseu-red"
                          : "bg-coliseu-background text-coliseu-muted"
                        }`}
                    >
                      {l.estornado ? (
                        <Icone nome="close" />
                      ) : (
                        <Icone nome="receipt" />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="block truncate text-sm font-semibold text-coliseu-text">
                          {l.aluno}
                        </span>

                        {l.estornado && (
                          <span className="rounded-md bg-coliseu-red-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-coliseu-red">
                            Estornado
                          </span>
                        )}
                      </span>

                      <span className="mt-1 block truncate text-xs text-coliseu-muted">
                        {br(l.data_pagamento)} ·{" "}
                        {PAGAMENTOS[l.forma] ?? l.forma}
                        {l.parcelas > 1
                          ? ` ${l.parcelas}x`
                          : ""}{" "}
                        · {l.plano}
                      </span>
                    </span>

                    <span
                      className={`shrink-0 text-sm font-bold tabular-nums ${l.estornado
                          ? "text-coliseu-muted line-through"
                          : "text-coliseu-text"
                        }`}
                    >
                      {reais(l.valor)}
                    </span>

                    <Icone
                      nome="arrow"
                      className="hidden size-4 shrink-0 text-coliseu-muted sm:block"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Estado vazio */}
          {painel.total === 0 && (
            <EstadoVazio
              titulo={
                dados.visao === "a_receber" && !consulta.busca
                  ? "Nenhum pagamento pendente"
                  : "Nenhum resultado encontrado"
              }
              descricao={
                dados.visao === "a_receber" && !consulta.busca
                  ? "Não há alunos com pagamentos pendentes nesta consulta."
                  : "Tente alterar a busca ou selecionar outra visão."
              }
            />
          )}
        </div>

        {/* Rodapé e paginação */}
        <footer className="flex flex-col gap-3 border-t border-coliseu-border bg-coliseu-background/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-coliseu-muted">
            {painel.total === 0
              ? "0 resultados"
              : `${painel.total} ${emLancamentos
                ? painel.total === 1
                  ? "lançamento"
                  : "lançamentos"
                : painel.total === 1
                  ? "aluno"
                  : "alunos"
              }`}
          </span>

          {paginas > 1 && (
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <button
                aria-label="Página anterior"
                className="flex size-8 items-center justify-center rounded-lg border border-coliseu-border bg-coliseu-surface text-coliseu-muted transition hover:bg-coliseu-background disabled:cursor-not-allowed disabled:opacity-30"
                disabled={
                  atualizando || consulta.pagina <= 1
                }
                onClick={() =>
                  setConsulta((c) => ({
                    ...c,
                    pagina: c.pagina - 1,
                  }))
                }
              >
                ‹
              </button>

              <span className="text-xs font-medium tabular-nums text-coliseu-muted">
                Página {consulta.pagina} de {paginas}
              </span>

              <button
                aria-label="Próxima página"
                className="flex size-8 items-center justify-center rounded-lg border border-coliseu-border bg-coliseu-surface text-coliseu-muted transition hover:bg-coliseu-background disabled:cursor-not-allowed disabled:opacity-30"
                disabled={
                  atualizando ||
                  consulta.pagina >= paginas
                }
                onClick={() =>
                  setConsulta((c) => ({
                    ...c,
                    pagina: c.pagina + 1,
                  }))
                }
              >
                ›
              </button>
            </div>
          )}
        </footer>
      </div>

      {/* Modais */}
      {janela && (
        <Modal
          aoFechar={fechar}
          fecharNoFundo={
            janela.tipo === "lancamento" &&
            janela.motivo === null
          }
          titulo={
            janela.tipo === "receber"
              ? "Receber pagamento"
              : "Detalhe do pagamento"
          }
        >
          {janela.tipo === "receber"
            ? formularioDePagamento(
              janela.aluno,
              janela.form
            )
            : detalheDoLancamento(
              janela.item,
              janela.motivo
            )}
        </Modal>
      )}
    </section>
  );
}
