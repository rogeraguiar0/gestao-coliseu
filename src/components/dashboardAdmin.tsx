import { useEffect, useState, type FormEvent } from "react";

import { supabase } from "../lib/supabase";
import { COR, corFixa } from "../styles/cores";
import { CAMPO_ROTULADO } from "../styles/classes";
import { CATEGORIAS_DESPESA, PARCEIROS } from "../utils/constants";
import { hojePorExtenso, mesAtual, mesBr, mesCurto } from "../utils/date";
import { plural, porcento, reais } from "../utils/format";
import DespesasAdmin from "./despesasAdmin";
import PainelGestao from "./painelGestao";
import Abas from "./ui/abas";
import Alert from "./ui/alert";
import Button from "./ui/button";
import { Barras, Colunas, Faixa } from "./ui/grafico";
import LoadState from "./ui/loadState";
import MonthSelector from "./ui/monthSelector";
import PageHeader from "./ui/pageHeader";
import Panel from "./ui/panel";
import StatCard from "./ui/statCard";
import type {
  Aba,
  CabecalhoProps,
  CartaoPlataformaProps,
  DashboardProps,
  Parcerias,
  Resultado,
  ResultadoPainelProps,
} from "../types/dashboard";

const ABAS: [Aba, string][] = [
  ["geral", "Visão geral"],
  ["resultado", "Resultado"],
  ["despesas", "Despesas"],
  ["parcerias", "Parcerias"],
];

const descricoes = (): Record<Aba, string> => ({
  geral: hojePorExtenso(),
  resultado: "Acompanhe as receitas, despesas e o saldo da academia.",
  despesas: "Gerencie contas, pagamentos e despesas fixas.",
  parcerias: "Acompanhe e registre os repasses das plataformas.",
});

function Cabecalho(props: CabecalhoProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
      {props.children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Resultado do mês                                                    */
/* ------------------------------------------------------------------ */

function ResultadoPainel(props: ResultadoPainelProps) {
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
      <LoadState
        message="Carregando resultado..."
        error={erro}
        onRetry={() => {
          setErro("");
          setVersao((v) => v + 1);
        }}
      />
    );
  }

  const { receitas, despesas, alertas } = dados;
  const colunas = "grid grid-cols-1 gap-4 xl:grid-cols-2";

  return (
    <section aria-busy={atualizando} className="w-full space-y-5">
      <Cabecalho>
        <div className="flex flex-wrap items-center gap-3">
          <MonthSelector month={mes} onChange={setMes} />

          <Button
            variant="secondary"
            disabled={atualizando}
            onClick={() => setVersao((v) => v + 1)}
          >
            {atualizando ? "Atualizando..." : "Atualizar dados"}
          </Button>
        </div>
      </Cabecalho>

      <Alert message={erro} />

      {(alertas.fixas_aguardando > 0 ||
        alertas.parcerias_pendentes.length > 0) && (
          <ul className="space-y-2">
            {alertas.fixas_aguardando > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-coliseu-warn-light px-4 py-3 text-sm text-coliseu-text">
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
                  className="shrink-0 font-semibold text-coliseu-warn underline underline-offset-4"
                  onClick={() => props.ir("despesas")}
                >
                  Validar agora
                </button>
              </li>
            )}

            {alertas.parcerias_pendentes.length > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-coliseu-warn-light px-4 py-3 text-sm text-coliseu-text">
                <span>
                  Repasse{" "}
                  {alertas.parcerias_pendentes
                    .map((p) => PARCEIROS[p] ?? p)
                    .join(" e ")}{" "}
                  ainda não lançado neste mês.
                </span>

                <button
                  className="shrink-0 font-semibold text-coliseu-warn underline underline-offset-4"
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
        <StatCard
          label="Receitas"
          value={reais(receitas.total)}
          description="Mensalidades, eventos, vendas e parcerias"
        />

        <StatCard
          label="Despesas"
          value={reais(despesas.total)}
          description={`${reais(despesas.a_pagar)} a pagar`}
          tone={despesas.a_pagar > 0 ? "highlight" : "default"}
        />

        <StatCard
          label="Resultado do mês"
          value={reais(dados.saldo)}
          description={`Em caixa (só o que foi pago): ${reais(dados.saldo_caixa)}`}
          tone={dados.saldo < 0 ? "highlight" : "default"}
        />
      </div>

      <div
        className={`space-y-5 transition-opacity ${atualizando ? "opacity-60" : ""
          }`}
      >
        <Panel title="Receitas, despesas e resultado · últimos 6 meses">
          <Colunas
            titulo="Receitas e despesas por mês"
            destaqueUltimo
            categorias={dados.serie.map((s) => mesCurto(s.mes))}
            series={[
              {
                nome: "Receitas",
                cor: COR.receita,
                valores: dados.serie.map((s) => s.receitas),
              },
              {
                nome: "Despesas",
                cor: COR.despesa,
                valores: dados.serie.map((s) => s.despesas),
              },
            ]}
            linha={{
              nome: "Resultado",
              cor: COR.resultado,
              valores: dados.serie.map((s) => s.saldo),
            }}
            formato={reais}
            curto={(n: number) =>
              Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString("pt-BR")} mil` : String(n)
            }
          />
        </Panel>

        <div className={colunas}>
          <Panel title="Receitas por origem">
            <Faixa
              itens={[
                {
                  rotulo: "Mensalidades",
                  valor: receitas.mensalidades,
                  texto: reais(receitas.mensalidades),
                  cor: corFixa(0),
                },
                {
                  rotulo: "Eventos",
                  valor: receitas.eventos,
                  texto: reais(receitas.eventos),
                  cor: corFixa(1),
                },
                {
                  rotulo: "Vendas",
                  valor: receitas.vendas,
                  texto: reais(receitas.vendas),
                  cor: corFixa(2),
                },
                {
                  rotulo: "Parcerias",
                  valor: receitas.parcerias,
                  texto: reais(receitas.parcerias),
                  cor: corFixa(3),
                },
              ]}
              vazio="Nenhuma receita neste mês."
            />

            <p className="mt-4 text-xs leading-relaxed text-coliseu-muted">
              Conta o que foi recebido no mês. Parcerias entram quando você
              lança o repasse.
            </p>
          </Panel>

          <Panel title="Despesas por categoria">
            <Barras
              vazio="Nenhuma despesa validada neste mês."
              itens={[...despesas.por_categoria]
                .sort((a, b) => b.valor - a.valor)
                .map((c) => ({
                rotulo: CATEGORIAS_DESPESA[c.categoria] ?? c.categoria,
                valor: c.valor,
                texto: `${reais(c.valor)} · ${porcento(c.valor, despesas.total)}`,
              }))}
            />

            {despesas.total > 0 && (
              <p className="mt-4 text-xs leading-relaxed text-coliseu-muted">
                Fixas: {reais(despesas.fixas)} · Pontuais:{" "}
                {reais(despesas.pontuais)}
              </p>
            )}
          </Panel>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Parcerias                                                           */
/* ------------------------------------------------------------------ */

function CartaoPlataforma(props: CartaoPlataformaProps) {
  const { lancado } = props;

  const [editando, setEditando] = useState(!lancado);
  const [valor, setValor] = useState(lancado ? String(lancado.valor) : "");
  const [obs, setObs] = useState(lancado?.observacao ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const nome = PARCEIROS[props.plataforma];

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
      className={`rounded-xl bg-coliseu-surface p-4`}
    >
      <p className="text-base font-bold">{nome}</p>

      {!editando && lancado ? (
        <>
          <p className="letreiro mt-3 text-4xl text-coliseu-text">
            {reais(lancado.valor)}
          </p>

          {lancado.observacao && (
            <p className="mt-1 break-words text-xs text-coliseu-muted">
              {lancado.observacao}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <button
              className="font-medium text-coliseu-text underline underline-offset-4 hover:text-coliseu-red-bright"
              onClick={() => setEditando(true)}
            >
              Corrigir
            </button>

            <button
              className="font-medium text-coliseu-red-bright hover:underline"
              disabled={ocupado}
              onClick={remover}
            >
              Remover
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={salvar} className="mt-3 space-y-3">
          <label className="block text-sm font-medium text-coliseu-text">
            Valor recebido (R$)
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={valor}
              className={CAMPO_ROTULADO}
              aria-label={`Valor de ${nome}`}
              onChange={(e) => setValor(e.target.value)}
            />
          </label>

          <label className="block text-sm font-medium text-coliseu-text">
            Observação
            <input
              maxLength={500}
              value={obs}
              className={CAMPO_ROTULADO}
              placeholder="Ex.: conforme o portal da empresa"
              aria-label={`Observação de ${nome}`}
              onChange={(e) => setObs(e.target.value)}
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={ocupado}
              aria-label={`${lancado ? "Salvar" : "Lançar"} ${nome}`}
            >
              {ocupado ? "Salvando..." : lancado ? "Salvar" : "Lançar"}
            </Button>

            {lancado && (
              <button
                type="button"
                className="text-sm font-medium text-coliseu-muted hover:text-coliseu-red-bright"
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
        <Alert message={erro} />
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
        <MonthSelector month={mes} onChange={setMes} />

        <Button
            variant="secondary"
          type="button"
          onClick={() => setVersao((v) => v + 1)}
        >
          Atualizar dados
        </Button>
      </Cabecalho>

      <p className="max-w-3xl text-sm leading-relaxed text-coliseu-muted">
        No fim do mês, lance quanto cada plataforma repassou, conforme o
        portal da empresa. Lançar de novo no mesmo mês corrige o valor.
        Entra no resultado do mês escolhido.
      </p>

      <Alert message={erro} />

      {!dados ? (
        !erro && <LoadState message="Carregando parcerias..." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Object.keys(PARCEIROS).map((p) => (
              <CartaoPlataforma
                key={`${mes}-${p}-${dados.repasses.find((r) => r.plataforma === p)?.valor ?? "novo"}`}
                mes={mes}
                plataforma={p}
                lancado={dados.repasses.find((r) => r.plataforma === p)}
                aoMudar={() => setVersao((v) => v + 1)}
              />
            ))}
          </div>

          <div className="rounded-xl bg-coliseu-surface p-4 sm:p-5">
            <h3 className="mb-3 text-base font-bold">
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
                    <tr className="text-left text-xs text-coliseu-muted">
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

export default function DashboardAdmin({ irPara }: DashboardProps) {
  const [aba, setAba] = useState<Aba>("geral");

  const titulo = ABAS.find(([chave]) => chave === aba)?.[1] ?? "Dashboard";

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        title={titulo}
        description={descricoes()[aba]}
        action={
          <Abas label="Seções do dashboard" options={ABAS} value={aba} onChange={setAba} />
        }
      />

      <div key={aba} className="surgir min-w-0">
        {aba === "geral" && <PainelGestao financeiro irPara={irPara} />}

        {aba === "resultado" && <ResultadoPainel ir={setAba} />}

        {aba === "despesas" && <DespesasAdmin />}

        {aba === "parcerias" && <ParceriasPainel />}
      </div>
    </div>
  );
}
