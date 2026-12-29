import { useEffect, useState, type FormEvent } from "react";

import { supabase } from "../lib/supabase";
import { CAMPO_ROTULADO } from "../styles/classes";
import { CATEGORIAS_DESPESA } from "../utils/constants";
import { br, brCurta, hoje, mesAtual, mesBr } from "../utils/date";
import { plural, reais } from "../utils/format";
import Abas from "./ui/abas";
import Alert from "./ui/alert";
import Button from "./ui/button";
import LoadState from "./ui/loadState";
import Modal from "./ui/modal";
import MonthSelector from "./ui/monthSelector";
import StatCard from "./ui/statCard";
import type {
  Despesa,
  Janela,
  JanelaDespesaProps,
  JanelaModeloProps,
  LinhaValidarProps,
  Painel,
} from "../types/despesas";

/* ------------------------------------------------------------------ */
/* Despesa fixa do mês aguardando validação                            */
/* ------------------------------------------------------------------ */
function LinhaValidar(props: LinhaValidarProps) {
  const d = props.despesa;
  const [valor, setValor] = useState(String(d.valor));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function validar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("validar_despesa", {
      p_id: d.id, p_valor: Number(valor),
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoMudar();
  }

  return (
    <li className="rounded-xl bg-coliseu-surface p-4">
      <form onSubmit={validar} className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-40">
          <p className="wrap-break-word text-sm font-medium">{d.descricao}</p>
          <p className="text-xs text-coliseu-muted">
            {CATEGORIAS_DESPESA[d.categoria] ?? d.categoria} · vence {brCurta(d.data)} · previsto {reais(d.valor)}
          </p>
        </div>
        <label className="text-xs uppercase text-coliseu-muted">
          <span className="sr-only">Valor de {d.descricao}</span>
          <input type="number" min="0" step="0.01" required value={valor}
            aria-label={`Valor de ${d.descricao}`}
            onChange={(e) => setValor(e.target.value)}
            className="w-32 rounded-lg border border-coliseu-border px-3 py-2.5 text-sm text-coliseu-text outline-none focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10" />
        </label>
        <Button disabled={ocupado} aria-label={`Validar ${d.descricao}`}>
          {ocupado ? "Validando..." : "Validar"}
        </Button>
      </form>
      {erro && <p role="alert" className="mt-2 text-xs text-coliseu-red-bright">{erro}</p>}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Janela da despesa (pontual: tudo; fixa: valor, observação e pago)   */
/* ------------------------------------------------------------------ */
function JanelaDespesa(props: JanelaDespesaProps) {
  const [form, setForm] = useState(props.inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const novo = !form.id;
  const fixa = form.tipo === "fixa";

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    let falha: string;
    if (fixa) {
      const r1 = await supabase.rpc("validar_despesa", {
        p_id: form.id!, p_valor: Number(form.valor), p_observacao: form.observacao || undefined,
      });
      falha = r1.error?.message ?? "";
      if (!falha && form.pago !== form.pagoAntes) {
        const r2 = await supabase.rpc("definir_pagamento_despesa", {
          p_id: form.id!, p_pago: form.pago,
          p_data_pagamento: form.pago ? form.data_pagamento : undefined,
        });
        falha = r2.error?.message ?? "";
      }
    } else {
      const r = await supabase.rpc("salvar_despesa", {
        p_id: form.id, p_descricao: form.descricao, p_categoria: form.categoria,
        p_valor: Number(form.valor), p_data: form.data,
        p_observacao: form.observacao || undefined,
        p_pago: form.pago, p_data_pagamento: form.pago ? form.data_pagamento : undefined,
      });
      falha = r.error?.message ?? "";
    }
    setOcupado(false);
    if (falha) return setErro(falha);
    props.aoSalvar();
  }

  async function excluir() {
    if (!window.confirm(`Excluir a despesa "${form.descricao}"?`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("excluir_despesa", { p_id: form.id! });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar();
  }

  const titulo = novo ? "Nova despesa" : fixa ? form.descricao : "Editar despesa";

  return (
    <Modal title={titulo} onClose={props.aoFechar}>
      <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto p-5 sm:p-6">
        <h3 className="wrap-break-word border-b border-coliseu-border pb-4 text-xl font-semibold tracking-tight">{titulo}</h3>

        {fixa ? (
          <p className="text-sm text-coliseu-muted">
            Despesa fixa · {CATEGORIAS_DESPESA[form.categoria] ?? form.categoria} · vence {br(form.data)}
          </p>
        ) : (
          <>
            <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
              Descrição
              <input autoFocus={novo} required maxLength={120} value={form.descricao} className={CAMPO_ROTULADO}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
              Categoria
              <select value={form.categoria} className={CAMPO_ROTULADO}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {Object.entries(CATEGORIAS_DESPESA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Valor (R$)
            <input type="number" min="0" step="0.01" required value={form.valor} className={CAMPO_ROTULADO}
              onChange={(e) => setForm({ ...form, valor: e.target.value })} />
          </label>
          {!fixa && (
            <label className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
              Data
              <input type="date" required value={form.data} className={CAMPO_ROTULADO}
                onChange={(e) => setForm({ ...form, data: e.target.value })} />
            </label>
          )}
        </div>

        <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
          Observação
          <textarea rows={2} maxLength={500} value={form.observacao}
            className={`${CAMPO_ROTULADO} resize-y`}
            onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
        </label>

        <div className="space-y-3 border-t border-coliseu-border pt-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 rounded border-coliseu-border accent-coliseu-red" checked={form.pago}
              onChange={(e) => setForm({ ...form, pago: e.target.checked })} />
            Já foi paga
          </label>
          {form.pago && (
            <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted sm:w-1/2">
              Data do pagamento
              <input type="date" required max={hoje()} value={form.data_pagamento} className={CAMPO_ROTULADO}
                onChange={(e) => setForm({ ...form, data_pagamento: e.target.value })} />
            </label>
          )}
        </div>

        <Alert message={erro} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!novo && !fixa ? (
            <button type="button" disabled={ocupado} onClick={excluir}
              className="px-4 py-2 text-sm text-coliseu-red-bright hover:underline">
              Excluir
            </button>
          ) : <span />}
          <div className="flex gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm" onClick={props.aoFechar}>
              Cancelar
            </button>
            <Button disabled={ocupado}>
              {ocupado ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Modelo de despesa fixa                                              */
/* ------------------------------------------------------------------ */
function JanelaModelo(props: JanelaModeloProps) {
  const [form, setForm] = useState(props.inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const novo = !form.id;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("salvar_despesa_fixa", {
      p_id: form.id, p_descricao: form.descricao, p_categoria: form.categoria,
      p_valor: Number(form.valor), p_dia: Number(form.dia),
      p_inicio: form.inicio ? `${form.inicio}-01` : undefined,
      p_fim: form.fim ? `${form.fim}-01` : undefined,
      p_ativa: form.ativa,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar();
  }

  async function excluir() {
    if (!window.confirm(
      `Excluir a despesa fixa "${form.descricao}"?\n\nO que já foi validado nos meses passados continua no histórico.`,
    )) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("excluir_despesa_fixa", { p_id: form.id! });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar();
  }

  const titulo = novo ? "Nova despesa fixa" : "Editar despesa fixa";

  return (
    <Modal title={titulo} onClose={props.aoFechar}>
      <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto p-5 sm:p-6">
        <h3 className="border-b border-coliseu-border pb-4 text-xl font-semibold tracking-tight">{titulo}</h3>
        <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
          Descrição
          <input autoFocus={novo} required maxLength={120} value={form.descricao} className={CAMPO_ROTULADO}
            placeholder="Ex.: Aluguel, internet, contador"
            onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
          Categoria
          <select value={form.categoria} className={CAMPO_ROTULADO}
            onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {Object.entries(CATEGORIAS_DESPESA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Valor previsto (R$)
            <input type="number" min="0" step="0.01" required value={form.valor} className={CAMPO_ROTULADO}
              onChange={(e) => setForm({ ...form, valor: e.target.value })} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Dia do vencimento
            <input type="number" min="1" max="28" step="1" required value={form.dia} className={CAMPO_ROTULADO}
              onChange={(e) => setForm({ ...form, dia: e.target.value })} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Vale a partir de
            <input type="month" required value={form.inicio} className={CAMPO_ROTULADO}
              onChange={(e) => setForm({ ...form, inicio: e.target.value })} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
            Vale até (opcional)
            <input type="month" value={form.fim} className={CAMPO_ROTULADO}
              onChange={(e) => setForm({ ...form, fim: e.target.value })} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 rounded border-coliseu-border accent-coliseu-red" checked={form.ativa}
            onChange={(e) => setForm({ ...form, ativa: e.target.checked })} />
          Ativa (gera uma previsão por mês)
        </label>
        <p className="text-xs text-coliseu-muted">
          Todo mês o valor previsto aparece em "Aguardando validação". Mudar o valor aqui
          não altera o que você já validou.
        </p>
        <Alert message={erro} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!novo ? (
            <button type="button" disabled={ocupado} onClick={excluir}
              className="px-4 py-2 text-sm text-coliseu-red-bright hover:underline">
              Excluir
            </button>
          ) : <span />}
          <div className="flex gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm" onClick={props.aoFechar}>
              Cancelar
            </button>
            <Button disabled={ocupado}>
              {ocupado ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Tela                                                                */
/* ------------------------------------------------------------------ */
export default function DespesasAdmin() {
  const [mes, setMes] = useState(mesAtual());
  const [vista, setVista] = useState<"mes" | "modelos">("mes");
  const [dados, setDados] = useState<Painel | null>(null);
  const [versao, setVersao] = useState(0);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;
    setAtualizando(true);
    supabase.rpc("painel_despesas", { p_mes: mes }).then(({ data, error }) => {
      if (ignorar) return;
      setAtualizando(false);
      if (error) return setErro(error.message);
      setErro("");
      setDados(data as unknown as Painel);
    });
    return () => {
      ignorar = true;
    };
  }, [mes, versao]);

  const recarregar = () => setVersao((v) => v + 1);

  async function pagar(d: Despesa) {
    setErro("");
    const { error } = await supabase.rpc("definir_pagamento_despesa", { p_id: d.id, p_pago: true });
    if (error) return setErro(error.message);
    recarregar();
  }

  function abrir(d: Despesa) {
    setJanela({
      tipo: "despesa",
      form: {
        id: d.id, tipo: d.tipo, descricao: d.descricao, categoria: d.categoria,
        valor: String(d.valor), data: d.data, observacao: d.observacao ?? "",
        pago: d.pago, pagoAntes: d.pago, data_pagamento: d.data_pagamento ?? hoje(),
      },
    });
  }

  if (!dados) {
    return (
      <LoadState
        message="Carregando despesas..."
        error={erro}
        onRetry={() => {
          setErro("");
          setVersao((v) => v + 1);
        }}
      />
    );
  }

  const { resumo } = dados;
  const aguardando = dados.despesas.filter((d) => !d.validada);
  const validadas = dados.despesas.filter((d) => d.validada);

  return (
    <section aria-busy={atualizando} className="w-full min-w-0 space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <div className="flex flex-wrap items-center gap-3">
          {vista === "mes" && (
            <MonthSelector
              month={mes}
              monthsAhead={2}
              onChange={setMes}
            />
          )}

          {vista === "mes" ? (
            <Button
              onClick={() =>
                setJanela({
                  tipo: "despesa",
                  form: {
                    tipo: "pontual",
                    descricao: "",
                    categoria: "outros",
                    valor: "",
                    data: hoje(),
                    observacao: "",
                    pago: false,
                    pagoAntes: false,
                    data_pagamento: hoje(),
                  },
                })
              }
            >
              Nova despesa
            </Button>
          ) : (
            <Button
              onClick={() =>
                setJanela({
                  tipo: "modelo",
                  form: {
                    descricao: "",
                    categoria: "aluguel",
                    valor: "",
                    dia: "5",
                    inicio: mesAtual().slice(0, 7),
                    fim: "",
                    ativa: true,
                  },
                })
              }
            >
              Nova despesa fixa
            </Button>
          )}
        </div>
      </header>

      <Abas
        label="Vista das despesas"
        options={[["mes", "Do mês"], ["modelos", "Despesas fixas"]]}
        value={vista}
        onChange={setVista}
      />

      <Alert message={erro} />

      {vista === "mes" && (
        <div className={`space-y-5 transition-opacity ${atualizando ? "opacity-60" : ""}`}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total do mês" value={reais(resumo.total)} description="Só despesas validadas" />
            <StatCard label="Pago" value={reais(resumo.pago)} />
            <StatCard label="A pagar" value={reais(resumo.a_pagar)} tone={resumo.a_pagar > 0 ? "highlight" : "default"} />
            <StatCard label="Aguardando validação" value={String(resumo.aguardando)}
              description={resumo.aguardando ? `${reais(resumo.aguardando_valor)} previstos` : "Tudo validado"}
              tone={resumo.aguardando > 0 ? "highlight" : "default"} />
          </dl>

          {aguardando.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-coliseu-text">
                Aguardando validação
              </h3>
              <p className="mt-2 text-xs text-coliseu-muted">
                Confira o valor de cada despesa fixa. Ela só entra no resultado depois de validada.
              </p>
              <ul className="mt-2">
                {aguardando.map((d) => (
                  <LinhaValidar key={`${d.id}-${d.valor}`} despesa={d} aoMudar={recarregar} />
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-base font-bold text-coliseu-text">
              Despesas do mês
            </h3>
            <ul className="mt-3 rounded-xl bg-coliseu-surface px-2">
              {validadas.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-coliseu-border py-1 last:border-0 sm:flex-nowrap">
                  <button type="button" aria-haspopup="dialog" onClick={() => abrir(d)}
                    className="flex min-w-0 flex-1 items-center gap-4 rounded-lg p-3 text-left transition hover:bg-coliseu-raised">
                    <span className="min-w-0 flex-1">
                      <span className="block wrap-break-word text-sm font-medium">{d.descricao}</span>
                      <span className="block text-xs text-coliseu-muted">
                        {d.tipo === "fixa" ? "Fixa" : "Pontual"} · {CATEGORIAS_DESPESA[d.categoria] ?? d.categoria} · {brCurta(d.data)}
                      </span>
                      {d.observacao && (
                        <span className="line-clamp-1 wrap-break-word text-xs text-coliseu-muted">{d.observacao}</span>
                      )}
                      <span className={`block text-xs ${d.pago ? "text-coliseu-muted" : "text-coliseu-red-bright"}`}>
                        {d.pago ? `Pago em ${br(d.data_pagamento!)}` : "A pagar"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold">{reais(d.valor)}</span>
                  </button>
                  {!d.pago && (
                    <button type="button" aria-label={`Marcar ${d.descricao} como paga`}
                      className="ml-auto shrink-0 rounded-lg border border-coliseu-border px-3 py-2 text-sm font-medium text-coliseu-text transition hover:border-coliseu-steel hover:bg-coliseu-raised hover:text-white disabled:opacity-50 sm:ml-0 sm:py-2"
                      onClick={() => pagar(d)}>
                      Marcar paga
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {validadas.length === 0 && (
              <p className="py-5 text-sm text-coliseu-muted">
                Nenhuma despesa validada neste mês. {plural(aguardando.length, "fixa aguardando", "fixas aguardando")}.
              </p>
            )}
          </div>
        </div>
      )}

      {vista === "modelos" && (
        <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-4 sm:p-5">
          <p className="mb-4 text-sm leading-relaxed text-coliseu-muted">
            Despesas que se repetem todo mês. O app prepara a previsão do mês com o valor padrão,
            e você valida antes de entrar no resultado.
          </p>
          <ul className="divide-y divide-coliseu-border border-t border-coliseu-border">
            {dados.fixas.map((f) => (
              <li key={f.id} className="py-1">
                <button type="button" aria-haspopup="dialog"
                  onClick={() => setJanela({
                    tipo: "modelo",
                    form: {
                      id: f.id, descricao: f.descricao, categoria: f.categoria,
                      valor: String(f.valor), dia: String(f.dia_vencimento),
                      inicio: f.inicio.slice(0, 7), fim: f.fim ? f.fim.slice(0, 7) : "", ativa: f.ativa,
                    },
                  })}
                  className={`flex w-full items-center gap-4 rounded-lg p-3 text-left transition hover:bg-coliseu-raised ${f.ativa ? "" : " text-coliseu-muted"
                    }`}>
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-sm font-medium">
                      {f.descricao}
                      {!f.ativa && (
                        <span className="ml-2 rounded-md border border-coliseu-border bg-coliseu-background px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Inativa</span>
                      )}
                    </span>
                    <span className="block text-xs text-coliseu-muted">
                      {CATEGORIAS_DESPESA[f.categoria] ?? f.categoria} · vence dia {f.dia_vencimento} · de {mesBr(f.inicio)}
                      {f.fim ? ` até ${mesBr(f.fim)}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold">{reais(f.valor)}</span>
                </button>
              </li>
            ))}
          </ul>
          {dados.fixas.length === 0 && (
            <p className="py-5 text-sm text-coliseu-muted">Nenhuma despesa fixa cadastrada.</p>
          )}
        </div>
      )}

      {janela?.tipo === "despesa" && (
        <JanelaDespesa inicial={janela.form} aoFechar={() => setJanela(null)}
          aoSalvar={() => { setJanela(null); recarregar(); }} />
      )}
      {janela?.tipo === "modelo" && (
        <JanelaModelo inicial={janela.form} aoFechar={() => setJanela(null)}
          aoSalvar={() => { setJanela(null); recarregar(); }} />
      )}
    </section>
  );
}
