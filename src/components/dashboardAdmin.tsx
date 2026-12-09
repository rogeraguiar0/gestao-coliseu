
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import PainelGestao from "./painelGestao";
import DespesasAdmin from "./despesasAdmin";
import { Colunas, Faixa, Rosca } from "./ui/grafico";

type Aba = "geral" | "resultado" | "despesas" | "parcerias";

type Resultado = {
  mes: string;
  receitas: {
    mensalidades: number;
    eventos: number;
    vendas: number;
    parcerias: number;
    total: number;
  };
  despesas: {
    total: number;
    pago: number;
    a_pagar: number;
    fixas: number;
    pontuais: number;
    por_categoria: { categoria: string; valor: number }[];
  };
  saldo: number;
  saldo_caixa: number;
  alertas: {
    fixas_aguardando: number;
    parcerias_pendentes: string[];
  };
  serie: {
    mes: string;
    receitas: number;
    despesas: number;
    saldo: number;
  }[];
};

type Parcerias = {
  mes: string;
  repasses: {
    id: string;
    plataforma: string;
    valor: number;
    observacao: string | null;
  }[];
  historico: {
    mes: string;
    wellhub: number | null;
    totalpass: number | null;
    total: number;
  }[];
};

const ABAS: [Aba, string][] = [
  ["geral", "Visão geral"],
  ["resultado", "Resultado"],
  ["despesas", "Despesas"],
  ["parcerias", "Parcerias"],
];

const DESCRICOES: Record<Aba, string> = {
  geral: "Acompanhe os indicadores e a operação da academia.",
  resultado: "Acompanhe as receitas, despesas e o saldo da academia.",
  despesas: "Gerencie contas, pagamentos e despesas fixas.",
  parcerias: "Acompanhe e registre os repasses das plataformas.",
};

const CATEGORIAS: Record<string, string> = {
  aluguel: "Aluguel",
  energia_agua: "Energia e água",
  pessoal: "Pessoal",
  manutencao: "Manutenção",
  marketing: "Marketing",
  impostos: "Impostos",
  produtos: "Produtos para revenda",
  eventos: "Eventos",
  servicos: "Serviços",
  outros: "Outros",
};

const PLATAFORMAS: Record<string, string> = {
  wellhub: "Wellhub",
  totalpass: "TotalPass",
};

const CAMPO =
  "mt-1 w-full rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2.5 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10";

const BOTAO_PRETO =
  "inline-flex items-center justify-center rounded-lg bg-coliseu-dark px-4 py-2.5 text-sm font-medium text-white transition hover:bg-coliseu-red disabled:cursor-not-allowed disabled:opacity-50";

const reais = (v: number) =>
  v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const dois = (n: number) => String(n).padStart(2, "0");

const mesAtual = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-01`;
};

const somarMeses = (mes: string, n: number) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-01`;
};

const nomeMes = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  const t = new Date(a, m - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const mesCurto = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return new Date(a, m - 1, 1)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");
};

const mesBr = (mes: string) =>
  mes.slice(0, 7).split("-").reverse().join("/");

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

function SeletorMes(props: {
  mes: string;
  aoMudar: (m: string) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-coliseu-border bg-coliseu-surface p-1">
      <button
        type="button"
        aria-label="Mês anterior"
        className="grid size-9 place-items-center rounded-lg text-lg text-coliseu-muted transition hover:bg-coliseu-background hover:text-coliseu-text"
        onClick={() => props.aoMudar(somarMeses(props.mes, -1))}
      >
        ‹
      </button>

      <span className="min-w-36 px-2 text-center text-sm font-semibold capitalize text-coliseu-text">
        {nomeMes(props.mes)}
      </span>

      <button
        type="button"
        aria-label="Próximo mês"
        className="grid size-9 place-items-center rounded-lg text-lg text-coliseu-muted transition hover:bg-coliseu-background hover:text-coliseu-text disabled:cursor-not-allowed disabled:opacity-30"
        disabled={props.mes >= mesAtual()}
        onClick={() => props.aoMudar(somarMeses(props.mes, 1))}
      >
        ›
      </button>
    </div>
  );
}

function Cabecalho(props: { children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
      {props.children}
    </div>
  );
}

function Indicador(props: {
  titulo: string;
  valor: string;
  detalhe?: string;
  alerta?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-coliseu-border bg-coliseu-surface p-4 shadow-sm transition hover:shadow-md ${props.alerta
          ? "border-l-4 border-l-coliseu-red"
          : "border-l-4 border-l-coliseu-dark"
        }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-coliseu-muted">
        {props.titulo}
      </p>

      <p
        className={`mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.7rem] ${props.alerta ? "text-coliseu-red" : "text-coliseu-text"
          }`}
      >
        {props.valor}
      </p>

      {props.detalhe && (
        <p
          className={`mt-1.5 text-xs leading-relaxed ${props.alerta ? "text-coliseu-red" : "text-coliseu-muted"
            }`}
        >
          {props.detalhe}
        </p>
      )}
    </div>
  );
}

function Bloco({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-coliseu-border bg-coliseu-surface p-4 shadow-sm sm:p-5">
      <h3 className="mb-4 flex items-center gap-2 border-b border-coliseu-border pb-3 text-xs font-semibold uppercase tracking-[0.12em] text-coliseu-text">
        <span className="h-4 w-1 rounded-full bg-coliseu-red" />
        {titulo}
      </h3>

      {children}
    </div>
  );
}

function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {texto}
    </p>
  ) : null;
}

/* ------------------------------------------------------------------ */
/* Resultado do mês                                                    */
/* ------------------------------------------------------------------ */

function ResultadoPainel(props: { ir: (a: Aba) => void }) {
  const [mes, setMes] = useState(mesAtual());
  const [dados, setDados] = useState<Resultado | null>(null);
  const [versao, setVersao] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;

    setAtualizando(true);

    supabase
      .rpc("painel_resultado", { p_mes: mes })
      .then(({ data, error }) => {
        if (ignorar) return;

        setAtualizando(false);

        if (error) return setErro(error.message);

        setErro("");
        setDados(data as unknown as Resultado);
      });

    return () => {
      ignorar = true;
    };
  }, [mes, versao]);

  if (!dados) {
    return (
      <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-5 text-sm">
        {erro ? (
          <>
            <p role="alert" className="mb-3 text-coliseu-red">
              {erro}
            </p>

            <button
              className="font-medium text-coliseu-text underline underline-offset-4 hover:text-coliseu-red"
              onClick={() => setVersao((v) => v + 1)}
            >
              Tentar de novo
            </button>
          </>
        ) : (
          <p className="text-coliseu-muted">Carregando resultado...</p>
        )}
      </div>
    );
  }

  const { receitas, despesas, alertas } = dados;
  const colunas = "grid grid-cols-1 gap-4 xl:grid-cols-2";

  return (
    <section aria-busy={atualizando} className="w-full space-y-5">
      <Cabecalho>
        <div className="flex flex-wrap items-center gap-3">
          <SeletorMes mes={mes} aoMudar={setMes} />

          <button
            disabled={atualizando}
            onClick={() => setVersao((v) => v + 1)}
            className={BOTAO_PRETO}
          >
            {atualizando ? "Atualizando..." : "Atualizar dados"}
          </button>
        </div>
      </Cabecalho>

      <Erro texto={erro} />

      {(alertas.fixas_aguardando > 0 ||
        alertas.parcerias_pendentes.length > 0) && (
          <ul className="space-y-2">
            {alertas.fixas_aguardando > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 border-l-4 border-l-coliseu-red bg-red-50/70 px-4 py-3 text-sm text-coliseu-text">
                <span>
                  {plural(
                    alertas.fixas_aguardando,
                    "despesa fixa aguardando",
                    "despesas fixas aguardando",
                  )}{" "}
                  validação e ainda não{" "}
                  {alertas.fixas_aguardando === 1 ? "entrou" : "entraram"} no
                  resultado.
                </span>

                <button
                  className="shrink-0 font-semibold text-coliseu-red underline underline-offset-4"
                  onClick={() => props.ir("despesas")}
                >
                  Validar agora
                </button>
              </li>
            )}

            {alertas.parcerias_pendentes.length > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 border-l-4 border-l-coliseu-red bg-red-50/70 px-4 py-3 text-sm text-coliseu-text">
                <span>
                  Repasse{" "}
                  {alertas.parcerias_pendentes
                    .map((p) => PLATAFORMAS[p] ?? p)
                    .join(" e ")}{" "}
                  ainda não lançado neste mês.
                </span>

                <button
                  className="shrink-0 font-semibold text-coliseu-red underline underline-offset-4"
                  onClick={() => props.ir("parcerias")}
                >
                  Lançar
                </button>
              </li>
            )}
          </ul>
        )}

      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 ${atualizando ? "opacity-50" : ""
          }`}
      >
        <Indicador
          titulo="Receitas"
          valor={reais(receitas.total)}
          detalhe="Mensalidades, eventos, vendas e parcerias"
        />

        <Indicador
          titulo="Despesas"
          valor={reais(despesas.total)}
          detalhe={`${reais(despesas.a_pagar)} a pagar`}
          alerta={despesas.a_pagar > 0}
        />

        <Indicador
          titulo="Resultado do mês"
          valor={reais(dados.saldo)}
          detalhe={`Em caixa (só o que foi pago): ${reais(dados.saldo_caixa)}`}
          alerta={dados.saldo < 0}
        />
      </div>

      <div
        className={`space-y-5 transition-opacity ${atualizando ? "opacity-60" : ""
          }`}
      >
        <Bloco titulo="Receitas, despesas e resultado · últimos 6 meses">
          <Colunas
            titulo="Receitas e despesas por mês"
            destaqueUltimo
            categorias={dados.serie.map((s) => mesCurto(s.mes))}
            series={[
              {
                nome: "Receitas",
                cor: "#171717",
                valores: dados.serie.map((s) => s.receitas),
              },
              {
                nome: "Despesas",
                cor: "#dc2626",
                valores: dados.serie.map((s) => s.despesas),
              },
            ]}
            linha={{
              nome: "Resultado",
              cor: "#2563eb",
              valores: dados.serie.map((s) => s.saldo),
            }}
            formato={reais}
            curto={(n: number) =>
              Math.abs(n) >= 1000 ? `${n / 1000}k` : String(n)
            }
          />
        </Bloco>

        <div className={colunas}>
          <Bloco titulo="Receitas por origem">
            <Faixa
              itens={[
                {
                  rotulo: "Mensalidades",
                  valor: receitas.mensalidades,
                  texto: reais(receitas.mensalidades),
                },
                {
                  rotulo: "Eventos",
                  valor: receitas.eventos,
                  texto: reais(receitas.eventos),
                },
                {
                  rotulo: "Vendas",
                  valor: receitas.vendas,
                  texto: reais(receitas.vendas),
                },
                {
                  rotulo: "Parcerias",
                  valor: receitas.parcerias,
                  texto: reais(receitas.parcerias),
                },
              ]}
              vazio="Nenhuma receita neste mês."
            />

            <p className="mt-4 rounded-lg bg-coliseu-background px-3 py-2 text-xs leading-relaxed text-coliseu-muted">
              Conta o que foi recebido no mês. Parcerias entram quando você
              lança o repasse.
            </p>
          </Bloco>

          <Bloco titulo="Despesas por categoria">
            <Rosca
              centro={reais(despesas.total)}
              legenda="no mês"
              vazio="Nenhuma despesa validada neste mês."
              itens={despesas.por_categoria.map((c) => ({
                rotulo: CATEGORIAS[c.categoria] ?? c.categoria,
                valor: c.valor,
                texto: reais(c.valor),
              }))}
            />

            {despesas.total > 0 && (
              <p className="mt-4 rounded-lg bg-coliseu-background px-3 py-2 text-xs leading-relaxed text-coliseu-muted">
                Fixas: {reais(despesas.fixas)} · Pontuais:{" "}
                {reais(despesas.pontuais)}
              </p>
            )}
          </Bloco>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Parcerias                                                           */
/* ------------------------------------------------------------------ */

function CartaoPlataforma(props: {
  mes: string;
  plataforma: string;
  lancado: Parcerias["repasses"][number] | undefined;
  aoMudar: () => void;
}) {
  const { lancado } = props;

  const [editando, setEditando] = useState(!lancado);
  const [valor, setValor] = useState(lancado ? String(lancado.valor) : "");
  const [obs, setObs] = useState(lancado?.observacao ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const nome = PLATAFORMAS[props.plataforma];

  async function salvar(e: FormEvent) {
    e.preventDefault();

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("salvar_repasse", {
      p_mes: props.mes,
      p_plataforma: props.plataforma,
      p_valor: Number(valor),
      p_observacao: obs || undefined,
    });

    setOcupado(false);

    if (error) return setErro(error.message);

    setEditando(false);
    props.aoMudar();
  }

  async function remover() {
    if (!lancado || !window.confirm(`Remover o lançamento de ${nome}?`)) {
      return;
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("excluir_repasse", {
      p_id: lancado.id,
    });

    setOcupado(false);

    if (error) return setErro(error.message);

    setValor("");
    setObs("");
    setEditando(true);
    props.aoMudar();
  }

  return (
    <div
      className={`rounded-xl border border-coliseu-border bg-coliseu-surface p-4 shadow-sm ${lancado
          ? "border-t-4 border-t-coliseu-dark"
          : "border-t-4 border-t-coliseu-red"
        }`}
    >
      <p className="text-xs uppercase text-coliseu-muted">{nome}</p>

      {!editando && lancado ? (
        <>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-coliseu-text">
            {reais(lancado.valor)}
          </p>

          {lancado.observacao && (
            <p className="mt-1 break-words text-xs text-coliseu-muted">
              {lancado.observacao}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <button
              className="font-medium text-coliseu-text underline underline-offset-4 hover:text-coliseu-red"
              onClick={() => setEditando(true)}
            >
              Corrigir
            </button>

            <button
              className="font-medium text-coliseu-red hover:underline"
              disabled={ocupado}
              onClick={remover}
            >
              Remover
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={salvar} className="mt-3 space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Valor recebido (R$)
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={valor}
              className={CAMPO}
              aria-label={`Valor de ${nome}`}
              onChange={(e) => setValor(e.target.value)}
            />
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Observação
            <input
              maxLength={500}
              value={obs}
              className={`${CAMPO} normal-case`}
              placeholder="Ex.: conforme o portal da empresa"
              aria-label={`Observação de ${nome}`}
              onChange={(e) => setObs(e.target.value)}
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              disabled={ocupado}
              className={BOTAO_PRETO}
              aria-label={`${lancado ? "Salvar" : "Lançar"} ${nome}`}
            >
              {ocupado ? "Salvando..." : lancado ? "Salvar" : "Lançar"}
            </button>

            {lancado && (
              <button
                type="button"
                className="text-sm font-medium text-coliseu-muted hover:text-coliseu-red"
                onClick={() => {
                  setEditando(false);
                  setValor(String(lancado.valor));
                  setObs(lancado.observacao ?? "");
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      )}

      <div className="mt-2">
        <Erro texto={erro} />
      </div>
    </div>
  );
}

function ParceriasPainel() {
  const [mes, setMes] = useState(mesAtual());
  const [dados, setDados] = useState<Parcerias | null>(null);
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;

    setDados(null);

    supabase
      .rpc("painel_parcerias", { p_mes: mes })
      .then(({ data, error }) => {
        if (ignorar) return;

        if (error) return setErro(error.message);

        setErro("");
        setDados(data as unknown as Parcerias);
      });

    return () => {
      ignorar = true;
    };
  }, [mes, versao]);

  return (
    <section className="w-full space-y-5">
      <Cabecalho>
        <SeletorMes mes={mes} aoMudar={setMes} />

        <button
          type="button"
          onClick={() => setVersao((v) => v + 1)}
          className={BOTAO_PRETO}
        >
          Atualizar dados
        </button>
      </Cabecalho>

      <p className="rounded-xl border border-coliseu-border bg-coliseu-surface px-4 py-3 text-sm leading-relaxed text-coliseu-muted">
        No fim do mês, lance quanto cada plataforma repassou, conforme o
        portal da empresa. Lançar de novo no mesmo mês corrige o valor.
        Entra no resultado do mês escolhido.
      </p>

      <Erro texto={erro} />

      {!dados ? (
        !erro && (
          <p className="text-sm text-coliseu-muted">Carregando...</p>
        )
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Object.keys(PLATAFORMAS).map((p) => (
              <CartaoPlataforma
                key={`${mes}-${p}-${dados.repasses.find((r) => r.plataforma === p)?.valor ?? "novo"}`}
                mes={mes}
                plataforma={p}
                lancado={dados.repasses.find((r) => r.plataforma === p)}
                aoMudar={() => setVersao((v) => v + 1)}
              />
            ))}
          </div>

          <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-4 shadow-sm sm:p-5">
            <h3 className="mb-3 border-b border-coliseu-border pb-3 text-xs font-semibold uppercase tracking-[0.12em] text-coliseu-text">
              Últimos lançamentos
            </h3>

            {dados.historico.length === 0 ? (
              <p className="py-5 text-sm text-coliseu-muted">
                Nenhum repasse lançado ainda.
              </p>
            ) : (
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wide text-coliseu-muted">
                      <th className="py-2 font-medium">Mês</th>
                      <th className="py-2 text-right font-medium">Wellhub</th>
                      <th className="py-2 text-right font-medium">TotalPass</th>
                      <th className="py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>

                  <tbody>
                    {dados.historico.map((h) => (
                      <tr key={h.mes} className="border-t border-coliseu-border">
                        <td className="py-3">{mesBr(h.mes)}</td>
                        <td className="py-3 text-right tabular-nums">
                          {h.wellhub === null ? "-" : reais(h.wellhub)}
                        </td>
                        <td className="py-3 text-right tabular-nums">
                          {h.totalpass === null ? "-" : reais(h.totalpass)}
                        </td>
                        <td className="py-3 text-right font-semibold tabular-nums text-coliseu-text">
                          {reais(h.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard da administradora                                         */
/* ------------------------------------------------------------------ */

export default function DashboardAdmin() {
  const [aba, setAba] = useState<Aba>("geral");

  const titulo = ABAS.find(([chave]) => chave === aba)?.[1] ?? "Dashboard";

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Cabeçalho principal */}
      <header className="border-b border-coliseu-border pb-5">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-coliseu-red">
          Gestão administrativa
        </p>

        <h1 className="text-2xl font-bold tracking-tight text-coliseu-text sm:text-3xl">
          {titulo}
        </h1>

        <p className="mt-1 text-sm text-coliseu-muted">
          {DESCRICOES[aba]}
        </p>
      </header>

      {/* Navegação das seções */}
      <nav
        aria-label="Seções do dashboard"
        className="flex w-full gap-1 overflow-x-auto border-b border-coliseu-border"
      >
        {ABAS.map(([chave, rotulo]) => {
          const ativa = aba === chave;

          return (
            <button
              key={chave}
              type="button"
              aria-current={ativa ? "page" : undefined}
              aria-pressed={ativa}
              onClick={() => setAba(chave)}
              className={`
                relative shrink-0 px-4 py-3 text-sm font-medium transition-colors
                ${ativa
                  ? "text-coliseu-red"
                  : "text-coliseu-muted hover:text-coliseu-text"
                }
              `}
            >
              {rotulo}

              {ativa && (
                <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-coliseu-red" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Conteúdo da seção */}
      <main className="min-w-0">
        {aba === "geral" && <PainelGestao financeiro />}

        {aba === "resultado" && <ResultadoPainel ir={setAba} />}

        {aba === "despesas" && <DespesasAdmin />}

        {aba === "parcerias" && <ParceriasPainel />}
      </main>
    </div>
  );
}
