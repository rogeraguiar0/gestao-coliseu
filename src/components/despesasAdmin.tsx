import {
  useEffect, useRef, useState, type FormEvent, type ReactNode,
} from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Despesa = {
  id: string; descricao: string; categoria: string; valor: number; data: string;
  tipo: "fixa" | "pontual"; validada: boolean; pago: boolean;
  data_pagamento: string | null; observacao: string | null;
};
type Modelo = {
  id: string; descricao: string; categoria: string; valor: number;
  dia_vencimento: number; inicio: string; fim: string | null; ativa: boolean;
};
type Painel = {
  mes: string;
  resumo: { total: number; pago: number; a_pagar: number; aguardando: number; aguardando_valor: number };
  despesas: Despesa[];
  fixas: Modelo[];
};
type FormDespesa = {
  id?: string; tipo: "fixa" | "pontual"; descricao: string; categoria: string; valor: string;
  data: string; observacao: string; pago: boolean; data_pagamento: string; pagoAntes: boolean;
};
type FormModelo = {
  id?: string; descricao: string; categoria: string; valor: string; dia: string;
  inicio: string; fim: string; ativa: boolean;
};
type Janela =
  | { tipo: "despesa"; form: FormDespesa }
  | { tipo: "modelo"; form: FormModelo };

const CATEGORIAS: Record<string, string> = {
  aluguel: "Aluguel", energia_agua: "Energia e água", pessoal: "Pessoal",
  manutencao: "Manutenção", marketing: "Marketing", impostos: "Impostos",
  produtos: "Produtos para revenda", eventos: "Eventos", servicos: "Serviços",
  outros: "Outros",
};
const CAMPO =
  "mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/10";
const BOTAO_PRETO =
  "inline-flex items-center justify-center rounded-lg bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50";

const reais = (v: number) =>
  v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dois = (n: number) => String(n).padStart(2, "0");
const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
};
const mesAtual = () => `${hoje().slice(0, 7)}-01`;
const somarMeses = (mes: string, n: number) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-01`;
};
const nomeMes = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  const t = new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const br = (data: string) => data.split("-").reverse().join("/");
const brCurta = (data: string) => data.split("-").reverse().slice(0, 2).join("/");
const mesBr = (mes: string) => mes.slice(0, 7).split("-").reverse().join("/");
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Modal(props: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current!;
    if (!dialogo.open) dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={props.titulo}
      className="m-auto w-[min(600px,calc(100%-2rem))] rounded-2xl border border-neutral-200 border-t-4 border-t-red-600 bg-white p-0 text-neutral-950 shadow-2xl backdrop:bg-black/50"
      onCancel={(e) => { e.preventDefault(); props.aoFechar(); }}>
      <div className="flex max-h-[88vh] flex-col p-5 sm:p-6">{props.children}</div>
    </dialog>
  );
}

function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{texto}</p>
  ) : null;
}

function SeletorMes(props: { mes: string; aoMudar: (m: string) => void; adiante?: number }) {
  const limite = somarMeses(mesAtual(), props.adiante ?? 0);
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white p-1 text-sm shadow-sm">
      <button type="button" aria-label="Mês anterior" className="grid h-9 w-9 place-items-center rounded-lg text-lg text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
        onClick={() => props.aoMudar(somarMeses(props.mes, -1))}>‹</button>
      <span className="min-w-36 px-2 text-center text-sm font-semibold capitalize text-neutral-800">{nomeMes(props.mes)}</span>
      <button type="button" aria-label="Próximo mês" className="grid h-9 w-9 place-items-center rounded-lg text-lg text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-30"
        disabled={props.mes >= limite} onClick={() => props.aoMudar(somarMeses(props.mes, 1))}>›</button>
    </div>
  );
}

function Indicador(props: { titulo: string; valor: string; detalhe?: string; alerta?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm ${props.alerta ? "border-l-4 border-l-red-500" : "border-l-4 border-l-neutral-900"}`}>
      <p className="text-xs uppercase text-neutral-500">{props.titulo}</p>
      <p className={`mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.7rem] ${props.alerta ? "text-red-600" : "text-neutral-950"}`}>{props.valor}</p>
      {props.detalhe && <p className="mt-1 text-xs text-neutral-500">{props.detalhe}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Despesa fixa do mês aguardando validação                            */
/* ------------------------------------------------------------------ */
function LinhaValidar(props: { despesa: Despesa; aoMudar: () => void }) {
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
    <li className="rounded-xl border border-neutral-200 border-l-4 border-l-red-500 bg-white p-4 shadow-sm">
      <form onSubmit={validar} className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-40">
          <p className="wrap-break-word text-sm font-medium">{d.descricao}</p>
          <p className="text-xs text-neutral-500">
            {CATEGORIAS[d.categoria] ?? d.categoria} · vence {brCurta(d.data)} · previsto {reais(d.valor)}
          </p>
        </div>
        <label className="text-xs uppercase text-neutral-500">
          <span className="sr-only">Valor de {d.descricao}</span>
          <input type="number" min="0" step="0.01" required value={valor}
            aria-label={`Valor de ${d.descricao}`}
            onChange={(e) => setValor(e.target.value)}
            className="w-32 rounded-lg border border-neutral-200 px-3 py-2.5 text-sm text-black outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10" />
        </label>
        <button disabled={ocupado} className={BOTAO_PRETO} aria-label={`Validar ${d.descricao}`}>
          {ocupado ? "Validando..." : "Validar"}
        </button>
      </form>
      {erro && <p role="alert" className="mt-2 text-xs text-red-600">{erro}</p>}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Janela da despesa (pontual: tudo; fixa: valor, observação e pago)   */
/* ------------------------------------------------------------------ */
function JanelaDespesa(props: {
  inicial: FormDespesa; aoFechar: () => void; aoSalvar: () => void;
}) {
  const [form, setForm] = useState(props.inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const novo = !form.id;
  const fixa = form.tipo === "fixa";

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    let falha = "";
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
    <Modal titulo={titulo} aoFechar={props.aoFechar}>
      <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto pr-1">
        <h3 className="wrap-break-word border-b border-neutral-200 pb-4 text-xl font-semibold tracking-tight">{titulo}</h3>

        {fixa ? (
          <p className="text-sm text-neutral-500">
            Despesa fixa · {CATEGORIAS[form.categoria] ?? form.categoria} · vence {br(form.data)}
          </p>
        ) : (
          <>
            <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Descrição
              <input autoFocus={novo} required maxLength={120} value={form.descricao} className={CAMPO}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Categoria
              <select value={form.categoria} className={CAMPO}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            Valor (R$)
            <input type="number" min="0" step="0.01" required value={form.valor} className={CAMPO}
              onChange={(e) => setForm({ ...form, valor: e.target.value })} />
          </label>
          {!fixa && (
            <label className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Data
              <input type="date" required value={form.data} className={CAMPO}
                onChange={(e) => setForm({ ...form, data: e.target.value })} />
            </label>
          )}
        </div>

        <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
          Observação
          <textarea rows={2} maxLength={500} value={form.observacao}
            className={`${CAMPO} resize-y normal-case`}
            onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
        </label>

        <div className="space-y-3 border-t border-neutral-200 pt-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 rounded border-neutral-300 accent-red-600" checked={form.pago}
              onChange={(e) => setForm({ ...form, pago: e.target.checked })} />
            Já foi paga
          </label>
          {form.pago && (
            <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600 sm:w-1/2">
              Data do pagamento
              <input type="date" required max={hoje()} value={form.data_pagamento} className={CAMPO}
                onChange={(e) => setForm({ ...form, data_pagamento: e.target.value })} />
            </label>
          )}
        </div>

        <Erro texto={erro} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!novo && !fixa ? (
            <button type="button" disabled={ocupado} onClick={excluir}
              className="px-4 py-2 text-sm text-red-600 hover:underline">
              Excluir
            </button>
          ) : <span />}
          <div className="flex gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm" onClick={props.aoFechar}>
              Cancelar
            </button>
            <button disabled={ocupado} className={BOTAO_PRETO}>
              {ocupado ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Modelo de despesa fixa                                              */
/* ------------------------------------------------------------------ */
function JanelaModelo(props: {
  inicial: FormModelo; aoFechar: () => void; aoSalvar: () => void;
}) {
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
    <Modal titulo={titulo} aoFechar={props.aoFechar}>
      <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto pr-1">
        <h3 className="border-b border-neutral-200 pb-4 text-xl font-semibold tracking-tight">{titulo}</h3>
        <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
          Descrição
          <input autoFocus={novo} required maxLength={120} value={form.descricao} className={CAMPO}
            placeholder="Ex.: Aluguel, internet, contador"
            onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
          Categoria
          <select value={form.categoria} className={CAMPO}
            onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            Valor previsto (R$)
            <input type="number" min="0" step="0.01" required value={form.valor} className={CAMPO}
              onChange={(e) => setForm({ ...form, valor: e.target.value })} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            Dia do vencimento
            <input type="number" min="1" max="28" step="1" required value={form.dia} className={CAMPO}
              onChange={(e) => setForm({ ...form, dia: e.target.value })} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            Vale a partir de
            <input type="month" required value={form.inicio} className={CAMPO}
              onChange={(e) => setForm({ ...form, inicio: e.target.value })} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
            Vale até (opcional)
            <input type="month" value={form.fim} className={CAMPO}
              onChange={(e) => setForm({ ...form, fim: e.target.value })} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 rounded border-neutral-300 accent-red-600" checked={form.ativa}
            onChange={(e) => setForm({ ...form, ativa: e.target.checked })} />
          Ativa (gera uma previsão por mês)
        </label>
        <p className="text-xs text-neutral-500">
          Todo mês o valor previsto aparece em "Aguardando validação". Mudar o valor aqui
          não altera o que você já validou.
        </p>
        <Erro texto={erro} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!novo ? (
            <button type="button" disabled={ocupado} onClick={excluir}
              className="px-4 py-2 text-sm text-red-600 hover:underline">
              Excluir
            </button>
          ) : <span />}
          <div className="flex gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm" onClick={props.aoFechar}>
              Cancelar
            </button>
            <button disabled={ocupado} className={BOTAO_PRETO}>
              {ocupado ? "Salvando..." : "Salvar"}
            </button>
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
      <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm shadow-sm">
        {erro ? (
          <>
            <p role="alert" className="mb-2 text-red-600">{erro}</p>
            <button className="underline" onClick={recarregar}>Tentar de novo</button>
          </>
        ) : (
          <p className="text-neutral-500">Carregando despesas...</p>
        )}
      </div>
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
            <SeletorMes
              mes={mes}
              adiante={2}
              aoMudar={setMes}
            />
          )}

          {vista === "mes" ? (
            <button
              className={BOTAO_PRETO}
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
            </button>
          ) : (
            <button
              className={BOTAO_PRETO}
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
            </button>
          )}
        </div>
      </header>

      <nav aria-label="Vista das despesas" className="flex w-full gap-1 rounded-xl border border-neutral-200 bg-neutral-100/80 p-1 sm:w-fit">
        {([["mes", "Do mês"], ["modelos", "Despesas fixas"]] as const).map(([k, rotulo]) => (
          <button key={k} aria-pressed={vista === k} onClick={() => setVista(k)}
            className={`rounded-lg px-4 py-2.5 text-xs font-semibold transition ${vista === k ? "bg-neutral-950 text-white shadow-sm" : "text-neutral-600 hover:bg-white hover:text-neutral-950"
              }`}>
            {rotulo}
          </button>
        ))}
      </nav>

      <Erro texto={erro} />

      {vista === "mes" && (
        <div className={`space-y-5 transition-opacity ${atualizando ? "opacity-60" : ""}`}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Indicador titulo="Total do mês" valor={reais(resumo.total)} detalhe="Só despesas validadas" />
            <Indicador titulo="Pago" valor={reais(resumo.pago)} />
            <Indicador titulo="A pagar" valor={reais(resumo.a_pagar)} alerta={resumo.a_pagar > 0} />
            <Indicador titulo="Aguardando validação" valor={String(resumo.aguardando)}
              detalhe={resumo.aguardando ? `${reais(resumo.aguardando_valor)} previstos` : "Tudo validado"}
              alerta={resumo.aguardando > 0} />
          </dl>

          {aguardando.length > 0 && (
            <div>
              <h3 className="border-b border-black pb-2 text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Aguardando validação
              </h3>
              <p className="mt-2 text-xs text-neutral-500">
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
            <h3 className="border-b border-black pb-2 text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Despesas do mês
            </h3>
            <ul>
              {validadas.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-100 py-1 last:border-0 sm:flex-nowrap">
                  <button type="button" aria-haspopup="dialog" onClick={() => abrir(d)}
                    className={`flex min-w-0 flex-1 items-center gap-4 rounded-lg border-l-4 py-3 pl-3 text-left transition hover:bg-neutral-50 ${d.pago ? "border-neutral-900" : "border-red-500"
                      }`}>
                    <span className="min-w-0 flex-1">
                      <span className="block wrap-break-word text-sm font-medium">{d.descricao}</span>
                      <span className="block text-xs text-neutral-500">
                        {d.tipo === "fixa" ? "Fixa" : "Pontual"} · {CATEGORIAS[d.categoria] ?? d.categoria} · {brCurta(d.data)}
                      </span>
                      {d.observacao && (
                        <span className="line-clamp-1 wrap-break-word text-xs text-neutral-500">{d.observacao}</span>
                      )}
                      <span className={`block text-xs ${d.pago ? "text-neutral-400" : "text-red-600"}`}>
                        {d.pago ? `Pago em ${br(d.data_pagamento!)}` : "A pagar"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold">{reais(d.valor)}</span>
                  </button>
                  {!d.pago && (
                    <button type="button" aria-label={`Marcar ${d.descricao} como paga`}
                      className="ml-auto shrink-0 rounded-lg border border-neutral-200 px-3 py-2 text-sm font-medium text-neutral-700 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-white disabled:opacity-50 sm:ml-0 sm:py-2"
                      onClick={() => pagar(d)}>
                      Marcar paga
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {validadas.length === 0 && (
              <p className="py-5 text-sm text-neutral-500">
                Nenhuma despesa validada neste mês. {plural(aguardando.length, "fixa aguardando", "fixas aguardando")}.
              </p>
            )}
          </div>
        </div>
      )}

      {vista === "modelos" && (
        <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
          <p className="mb-4 text-sm leading-relaxed text-neutral-500">
            Despesas que se repetem todo mês. O app prepara a previsão do mês com o valor padrão,
            e você valida antes de entrar no resultado.
          </p>
          <ul className="divide-y divide-neutral-100 border-t border-neutral-200">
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
                  className={`flex w-full items-center gap-4 rounded-lg border-l-4 py-3 pl-3 text-left transition hover:bg-neutral-50 ${f.ativa ? "border-neutral-900" : "border-neutral-200 text-neutral-400"
                    }`}>
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-sm font-medium">
                      {f.descricao}
                      {!f.ativa && (
                        <span className="ml-2 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Inativa</span>
                      )}
                    </span>
                    <span className="block text-xs text-neutral-500">
                      {CATEGORIAS[f.categoria] ?? f.categoria} · vence dia {f.dia_vencimento} · de {mesBr(f.inicio)}
                      {f.fim ? ` até ${mesBr(f.fim)}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold">{reais(f.valor)}</span>
                </button>
              </li>
            ))}
          </ul>
          {dados.fixas.length === 0 && (
            <p className="py-5 text-sm text-neutral-500">Nenhuma despesa fixa cadastrada.</p>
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
