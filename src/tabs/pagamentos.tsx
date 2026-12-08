import {
  useEffect, useRef, useState, type FormEvent, type ReactNode,
} from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Plano = {
  nome: string; duracao_meses: number; valor_credito: number; valor_a_vista: number;
  parceiro?: string | null; nivel?: string | null;
};
type Periodo = {
  inicio: string; fim: string; plano: string; meses: number;
  total: number; pago: number; falta: number; atrasado: number;
};
type Aluno = {
  id: string; nome: string; data_nascimento: string; cpf_mascarado: string;
  telefone: string | null; responsavel_nome: string | null;
  forma_pagamento: string; inadimplente: boolean; vigente: boolean;
  atrasado: number; coberto_ate: string | null; modalidades: string[];
  plano: Plano | null;
  periodos: Periodo[]; // só os que ainda têm saldo
  ultimos: {
    id: string; data_pagamento: string; periodo_inicio: string;
    periodo_fim: string; valor: number; estornado: boolean;
  }[];
};
type Lancamento = {
  id: string; aluno: string; plano: string; data_pagamento: string;
  periodo_inicio: string; periodo_fim: string; valor: number; forma: string;
  parcelas: number; observacao: string | null; estornado: boolean;
  estorno_motivo: string | null; modalidades: { nome: string; valor: number }[];
  total_periodo: number; falta_periodo: number | null;
};
type Painel = {
  resumo: { recebido_mes: number; lancamentos_mes: number; a_receber: number };
  total: number; por_pagina: number; alunos: Aluno[]; lancamentos: Lancamento[];
};
type Formulario = {
  data: string;
  periodo: string; // "novo" ou o início de um período em aberto
  inicio: string;  // usado quando o período é novo
  aVista: boolean;
  ajuste: string | null; // total ajustado (null = o do plano)
  valor: string | null;  // null = valor sugerido
  forma: string; parcelas: number; observacao: string;
};
type Janela =
  | { tipo: "receber"; aluno: Aluno; form: Formulario }
  | { tipo: "lancamento"; item: Lancamento; motivo: string | null }; // null = não estornando

const VISOES = [
  ["a_receber", "A receber"], ["todos", "Todos os alunos"], ["lancamentos", "Lançamentos"],
];
const PAGAMENTOS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito",
};
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const br = (data: string) => data.split("-").reverse().join("/");
const dois = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const hoje = () => iso(new Date());

function diaSeguinte(data: string) {
  const [a, m, d] = data.split("-").map(Number);
  return iso(new Date(a, m - 1, d + 1));
}

// mesma conta do banco: início + N meses - 1 dia
function fimDoPeriodo(inicio: string, meses: number) {
  if (!inicio) return "";
  const [a, m, d] = inicio.split("-").map(Number);
  const ultimoDia = new Date(a, m - 1 + meses + 1, 0).getDate();
  return iso(new Date(a, m - 1 + meses, Math.min(d, ultimoDia) - 1));
}

const centavos = (v: number) => Math.round(v * 100) / 100;

// contas do período escolhido no formulário
function calcular(aluno: Aluno, form: Formulario) {
  const aberto = aluno.periodos.find((p) => p.inicio === form.periodo);
  const plano = aluno.plano;
  if (!aberto && !plano) return null;

  const tabela = aberto
    ? aberto.total
    : form.aVista ? plano!.valor_a_vista : plano!.valor_credito;
  const total = !aberto && form.ajuste !== null ? Number(form.ajuste) : tabela;
  const meses = aberto?.meses ?? plano!.duracao_meses;
  const pago = aberto?.pago ?? 0;
  const falta = centavos(total - pago);
  const mensal = centavos(total / meses);
  // a última parcela leva a sobra do arredondamento
  const sugerido = form.aVista || falta - mensal < 1 ? falta : mensal;
  const valor = Number(form.valor ?? sugerido);

  return { aberto, tabela, total, meses, pago, falta, mensal, sugerido, valor };
}

const formatarTelefone = (t: string) =>
  t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

function Modal(props: {
  titulo: string; fecharNoFundo: boolean; aoFechar: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current!;
    if (!dialogo.open) dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={props.titulo}
      className="m-auto w-[min(640px,calc(100%-2rem))] border border-t-2 border-black border-t-red-600 bg-white p-0 text-black backdrop:bg-black/40"
      onCancel={(e) => { e.preventDefault(); props.aoFechar(); }}
      onKeyDown={(e) => {
        if (e.key === "Escape") { e.preventDefault(); props.aoFechar(); }
      }}
      onClick={(e) => {
        if (e.target === ref.current && props.fecharNoFundo) props.aoFechar();
      }}>
      <div className="max-h-[85vh] overflow-y-auto p-6">{props.children}</div>
    </dialog>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase text-neutral-500">{rotulo}</dt>
      <dd className="break-words text-sm">{children}</dd>
    </div>
  );
}

export default function PagamentosTab() {
  const [busca, setBusca] = useState("");
  const [consulta, setConsulta] = useState({ visao: "a_receber", busca: "", pagina: 1 });
  const [versao, setVersao] = useState(0);
  // guarda junto a visão a que os dados pertencem
  const [dados, setDados] = useState<{ visao: string; painel: Painel } | null>(null);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  // espera a digitação parar antes de buscar
  useEffect(() => {
    const espera = setTimeout(() => {
      setConsulta((c) => (c.busca === busca ? c : { ...c, busca, pagina: 1 }));
    }, 300);
    return () => clearTimeout(espera);
  }, [busca]);

  useEffect(() => {
    let ignorar = false; // descarta respostas antigas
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
        if (error) return setErro(error.message);
        const painel = data as unknown as Painel;
        const itens = consulta.visao === "lancamentos" ? painel.lancamentos : painel.alunos;
        if (itens.length === 0 && consulta.pagina > 1) {
          setConsulta((c) => ({ ...c, pagina: c.pagina - 1 }));
        } else {
          setDados({ visao: consulta.visao, painel });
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
        // primeiro quita o período mais antigo em aberto
        periodo: aluno.periodos[0]?.inicio ?? "novo",
        // um período novo continua o anterior
        inicio: aluno.coberto_ate ? diaSeguinte(aluno.coberto_ate) : hoje(),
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
    if (!(c.total > 0)) return setErro("Informe o total do período.");
    if (!(c.valor > 0)) return setErro("Informe um valor maior que zero.");
    if (c.valor > c.falta)
      return setErro(`O valor passa do que falta receber (${reais(c.falta)}).`);
    const ajustado = !c.aberto && c.total !== c.tabela;
    if (ajustado && !form.observacao.trim())
      return setErro("O total é diferente do plano: explique na observação.");

    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("registrar_pagamento", {
      p_aluno_id: aluno.id,
      p_data_pagamento: form.data,
      p_periodo_inicio: c.aberto?.inicio ?? form.inicio,
      p_valor: c.valor,
      p_forma: form.forma,
      p_parcelas: form.forma === "credito" && c.valor > c.mensal ? form.parcelas : 1,
      p_observacao: form.observacao,
      p_a_vista: !c.aberto && form.aVista,
      p_total: ajustado ? c.total : undefined,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    const resta = centavos(c.falta - c.valor);
    concluir(
      `Recebido ${reais(c.valor)} de ${aluno.nome}. ` +
      (resta > 0 ? `Faltam ${reais(resta)} no período.` : "Período quitado.")
    );
  }

  async function estornar(e: FormEvent) {
    e.preventDefault();
    if (janela?.tipo !== "lancamento" || janela.motivo === null) return;
    if (!janela.motivo.trim()) return setErro("Informe o motivo do estorno.");

    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("estornar_pagamento", {
      p_id: janela.item.id,
      p_motivo: janela.motivo,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    concluir(`Pagamento de ${janela.item.aluno} estornado.`);
  }

  const alertaErro = erro && (
    <p role="alert" className="my-3 border-l-2 border-red-600 pl-3 text-sm text-red-600">
      {erro}
    </p>
  );

  if (!dados) {
    return (
      <div className="p-6">
        {alertaErro || <p className="text-sm text-neutral-500">Carregando pagamentos...</p>}
        {erro && (
          <button className="text-sm underline"
            onClick={() => { setErro(""); setVersao((v) => v + 1); }}>
            Tentar de novo
          </button>
        )}
      </div>
    );
  }

  const { painel } = dados;
  const emLancamentos = dados.visao === "lancamentos";
  const paginas = Math.max(1, Math.ceil(painel.total / painel.por_pagina));

  function formularioDePagamento(aluno: Aluno, form: Formulario) {
    const plano = aluno.plano;
    const c = calcular(aluno, form);
    const mudar = (parte: Partial<Formulario>) =>
      setJanela({ tipo: "receber", aluno, form: { ...form, ...parte } });
    const temDesconto = !!plano && plano.valor_a_vista < plano.valor_credito;

    return (
      <>
        <header className="flex items-start justify-between gap-4 border-b border-black pb-3">
          <div className="min-w-0">
            <p className="text-xs uppercase text-neutral-500">Receber pagamento</p>
            <h3 className="break-words text-xl font-semibold">{aluno.nome}</h3>
          </div>
          <button type="button" aria-label="Fechar" disabled={ocupado} onClick={fechar}
            className="px-2 text-2xl leading-none hover:text-red-600">
            ×
          </button>
        </header>

        <dl className="grid grid-cols-2 gap-3 py-4">
          <Dado rotulo="Plano atual">{plano?.nome ?? "Sem plano"}</Dado>
          <Dado rotulo="Modalidades">{aluno.modalidades.join(" · ") || "-"}</Dado>
          <Dado rotulo="Nascimento">{br(aluno.data_nascimento)}</Dado>
          <Dado rotulo="CPF">{aluno.cpf_mascarado}</Dado>
          <Dado rotulo="Telefone">
            {aluno.telefone ? formatarTelefone(aluno.telefone) : "-"}
          </Dado>
          {aluno.responsavel_nome && (
            <Dado rotulo="Responsável">{aluno.responsavel_nome}</Dado>
          )}
          <Dado rotulo="Último período vai até">
            {aluno.coberto_ate ? br(aluno.coberto_ate) : "Nenhum pagamento"}
          </Dado>
          <Dado rotulo="Situação">
            <span className={aluno.inadimplente ? "text-red-600" : ""}>
              {aluno.inadimplente ? "Marcado como inadimplente" : "Sem marcação"}
            </span>
          </Dado>
        </dl>

        {aluno.ultimos.length > 0 && (
          <div className="mb-4 border-t border-neutral-200 pt-3">
            <p className="mb-1 text-xs uppercase text-neutral-500">Últimos pagamentos</p>
            <ul className="text-sm">
              {aluno.ultimos.map((u) => (
                <li key={u.id}
                  className={`flex justify-between gap-3 ${u.estornado ? "text-neutral-400 line-through" : ""}`}>
                  <span>
                    {br(u.data_pagamento)} · período de {br(u.periodo_inicio)}
                  </span>
                  <span>{reais(u.valor)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!c ? (
          <p className="text-sm text-red-600">
            Defina o plano deste aluno na aba Alunos para registrar o pagamento.
          </p>
        ) : (
          <form onSubmit={registrar} className="space-y-4 border-t border-black pt-4">
            {aluno.periodos.length > 0 && (
              <label className="block text-xs font-medium uppercase">
                Período
                <select value={form.periodo} className={CAMPO}
                  onChange={(e) =>
                    mudar({
                      periodo: e.target.value,
                      aVista: false, ajuste: null, valor: null,
                    })
                  }>
                  {aluno.periodos.map((p) => (
                    <option key={p.inicio} value={p.inicio}>
                      {br(p.inicio)} a {br(p.fim)} · {p.plano}
                    </option>
                  ))}
                  {plano && <option value="novo">Novo período</option>}
                </select>
              </label>
            )}

            {!c.aberto && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="text-xs font-medium uppercase">
                    Início do período
                    <input type="date" required value={form.inicio} className={CAMPO}
                      onChange={(e) => mudar({ inicio: e.target.value })} />
                  </label>
                  <label className="text-xs font-medium uppercase">
                    Válido até
                    <input readOnly tabIndex={-1} className={`${CAMPO} bg-neutral-50`}
                      value={form.inicio ? br(fimDoPeriodo(form.inicio, c.meses)) : "-"} />
                  </label>
                </div>

                {temDesconto && form.forma !== "credito" && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.aVista} className="accent-red-600"
                      onChange={(e) =>
                        mudar({ aVista: e.target.checked, ajuste: null, valor: null })
                      } />
                    Pagar o período inteiro à vista ({reais(plano!.valor_a_vista)})
                  </label>
                )}
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.ajuste !== null}
                    className="accent-red-600"
                    onChange={(e) =>
                      mudar({
                        ajuste: e.target.checked ? c.tabela.toFixed(2) : null,
                        valor: null,
                      })
                    } />
                  Ajustar o total (desconto ou acréscimo)
                </label>
              </>
            )}

            {/* Resumo do período */}
            <div className="grid grid-cols-1 gap-4 border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-3">
              <label className="text-xs font-medium uppercase">
                Valor mensal
                <input readOnly tabIndex={-1} className={`${CAMPO} bg-white`}
                  value={reais(c.mensal)} />
              </label>
              <label className="text-xs font-medium uppercase">
                Total do período
                {!c.aberto && form.ajuste !== null ? (
                  <input type="number" required min="0.01" step="0.01" value={form.ajuste}
                    className={CAMPO}
                    onChange={(e) => mudar({ ajuste: e.target.value, valor: null })} />
                ) : (
                  <input readOnly tabIndex={-1} className={`${CAMPO} bg-white`}
                    value={reais(c.total)} />
                )}
              </label>
              <label className="text-xs font-medium uppercase">
                Falta receber
                <input readOnly tabIndex={-1} className={`${CAMPO} bg-white font-semibold`}
                  value={reais(c.falta)} />
              </label>
              <p className="text-xs text-neutral-500 sm:col-span-3">
                {c.meses} {c.meses === 1 ? "mês" : "meses"} · já recebido: {reais(c.pago)}
                {c.aberto && c.aberto.atrasado > 0 && (
                  <span className="text-red-600">
                    {" "}· em atraso: {reais(c.aberto.atrasado)}
                  </span>
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium uppercase">
                Receber agora (R$)
                <input type="number" required min="0.01" step="0.01" className={CAMPO}
                  readOnly={form.aVista}
                  value={form.valor ?? c.sugerido.toFixed(2)}
                  onChange={(e) => mudar({ valor: e.target.value })} />
              </label>
              <label className="text-xs font-medium uppercase">
                Forma de pagamento
                <select value={form.forma} className={CAMPO}
                  onChange={(e) =>
                    mudar(
                      // o preço à vista não vale no crédito
                      e.target.value === "credito" && form.aVista
                        ? { forma: e.target.value, aVista: false, ajuste: null, valor: null }
                        : { forma: e.target.value }
                    )
                  }>
                  {Object.entries(PAGAMENTOS).map(([valor, nome]) => (
                    <option key={valor} value={valor}>{nome}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium uppercase">
                Data do pagamento
                <input type="date" required max={hoje()} value={form.data} className={CAMPO}
                  onChange={(e) => mudar({ data: e.target.value })} />
              </label>
              {form.forma === "credito" && c.valor > c.mensal && (
                <label className="text-xs font-medium uppercase">
                  Parcelas no cartão
                  <select value={form.parcelas} className={CAMPO}
                    onChange={(e) => mudar({ parcelas: Number(e.target.value) })}>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{n}x</option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <p className="text-sm">
              Depois deste pagamento faltam{" "}
              <strong>{reais(Math.max(0, centavos(c.falta - (c.valor || 0))))}</strong>.
            </p>

            <label className="block text-xs font-medium uppercase">
              Observação {form.ajuste !== null && !c.aberto ? "" : "(opcional)"}
              <input required={!c.aberto && c.total !== c.tabela} maxLength={500}
                value={form.observacao} className={CAMPO}
                onChange={(e) => mudar({ observacao: e.target.value })} />
            </label>

            {alertaErro}

            <div className="flex justify-end gap-3">
              <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
                onClick={fechar}>
                Cancelar
              </button>
              <button disabled={ocupado}
                className="bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50">
                {ocupado ? "Registrando..." : "Confirmar pagamento"}
              </button>
            </div>
          </form>
        )}
      </>
    );
  }

  function detalheDoLancamento(item: Lancamento, motivo: string | null) {
    return (
      <>
        <header className="flex items-start justify-between gap-4 border-b border-black pb-3">
          <div className="min-w-0">
            <p className="text-xs uppercase text-neutral-500">
              Pagamento{item.estornado ? " estornado" : ""}
            </p>
            <h3 className="break-words text-xl font-semibold">{item.aluno}</h3>
          </div>
          <button type="button" aria-label="Fechar" disabled={ocupado} onClick={fechar}
            className="px-2 text-2xl leading-none hover:text-red-600">
            ×
          </button>
        </header>

        <dl className="grid grid-cols-2 gap-3 py-4">
          <Dado rotulo="Valor">{reais(item.valor)}</Dado>
          <Dado rotulo="Data">{br(item.data_pagamento)}</Dado>
          <Dado rotulo="Plano">{item.plano}</Dado>
          <Dado rotulo="Forma">
            {PAGAMENTOS[item.forma]}{item.parcelas > 1 ? ` em ${item.parcelas}x` : ""}
          </Dado>
          <Dado rotulo="Período">
            {br(item.periodo_inicio)} a {br(item.periodo_fim)}
          </Dado>
          <Dado rotulo="Total do período">{reais(item.total_periodo)}</Dado>
          {item.falta_periodo !== null && (
            <Dado rotulo="Falta receber no período">{reais(item.falta_periodo)}</Dado>
          )}
          <Dado rotulo="Divisão por modalidade">
            {item.modalidades.map((m) => (
              <span key={m.nome} className="block">{m.nome}: {reais(m.valor)}</span>
            ))}
          </Dado>
          {item.observacao && <Dado rotulo="Observação">{item.observacao}</Dado>}
          {item.estorno_motivo && (
            <Dado rotulo="Motivo do estorno">{item.estorno_motivo}</Dado>
          )}
        </dl>

        {!item.estornado && motivo === null && (
          <div className="border-t border-neutral-200 pt-4">
            <button type="button" className="text-sm text-red-600 hover:underline"
              onClick={() => abrir({ tipo: "lancamento", item, motivo: "" })}>
              Estornar pagamento
            </button>
          </div>
        )}

        {!item.estornado && motivo !== null && (
          <form onSubmit={estornar} className="space-y-3 border-t border-black pt-4">
            <label className="block text-xs font-medium uppercase">
              Motivo do estorno
              <input autoFocus required maxLength={500} value={motivo} className={CAMPO}
                onChange={(e) =>
                  setJanela({ tipo: "lancamento", item, motivo: e.target.value })
                } />
            </label>
            {alertaErro}
            <div className="flex justify-end gap-3">
              <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
                onClick={() => abrir({ tipo: "lancamento", item, motivo: null })}>
                Voltar
              </button>
              <button disabled={ocupado}
                className="bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50">
                {ocupado ? "Estornando..." : "Confirmar estorno"}
              </button>
            </div>
          </form>
        )}
      </>
    );
  }

  return (
    <section className="w-full min-w-0 bg-white p-6 text-black">
      <header className="mb-6">
        <h2 className="text-xl font-semibold">Pagamentos</h2>
        <div className="mt-2 h-0.5 w-8 bg-red-600" />
      </header>

      <dl className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        {[
          ["Recebido no mês", reais(painel.resumo.recebido_mes)],
          ["Lançamentos no mês", painel.resumo.lancamentos_mes],
          ["Com pagamento pendente", painel.resumo.a_receber],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="border border-t-2 border-neutral-200 border-t-black p-3">
            <dt className="text-xs uppercase text-neutral-500">{rotulo}</dt>
            <dd className="mt-1 text-2xl font-semibold">{valor}</dd>
          </div>
        ))}
      </dl>

      {aviso && (
        <p role="status" className="mb-4 border-l-2 border-black pl-3 text-sm">{aviso}</p>
      )}
      {!janela && alertaErro}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {VISOES.map(([id, nome]) => (
          <button key={id} aria-pressed={consulta.visao === id}
            onClick={() => setConsulta((c) => ({ ...c, visao: id, pagina: 1 }))}
            className={`border px-3 py-1 text-xs ${consulta.visao === id
                ? "border-black bg-black text-white"
                : "border-neutral-300 text-neutral-600 hover:border-red-600"
              }`}>
            {nome}
          </button>
        ))}
        <input type="search" aria-label="Buscar aluno" placeholder="Buscar aluno"
          value={busca} onChange={(e) => setBusca(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-1 text-sm sm:ml-auto sm:w-56 outline-none focus:border-black" />
      </div>

      <ul aria-busy={atualizando}
        className={`border-t border-black ${atualizando ? "opacity-50" : ""}`}>
        {!emLancamentos && painel.alunos.map((a) => {
          const aberto = a.periodos[0];
          const parceiro = !aberto && !!a.plano?.parceiro;
          const quitado = !aberto && a.vigente && !parceiro;
          // sem período em aberto, mostra a prévia do próximo pelo plano atual
          const total = aberto?.total ?? a.plano?.valor_credito;
          const meses = aberto?.meses ?? a.plano?.duracao_meses;
          const pendente = !a.vigente || a.atrasado > 0;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-200 py-3 sm:flex-nowrap">
              <div className={`w-full min-w-0 border-l-2 pl-3 sm:w-auto sm:flex-1 ${pendente ? "border-red-600" : "border-black"
                }`}>
                <p className="break-words text-sm font-medium sm:truncate">{a.nome}</p>
                <p className="truncate text-xs text-neutral-500">
                  {aberto?.plano ?? a.plano?.nome ?? "Sem plano"}
                </p>
                <p className="text-xs text-neutral-400">
                  {a.atrasado > 0 ? (
                    <span className="text-red-600">Em atraso: {reais(a.atrasado)}</span>
                  ) : parceiro ? (
                    `Aluno parceiro${a.plano?.nivel ? ` · ${a.plano.nivel}` : ""} · não paga direto`
                  ) : aberto ? (
                    `Período até ${br(aberto.fim)}`
                  ) : a.coberto_ate ? (
                    `${quitado ? "Quitado" : "Encerrado"} até ${br(a.coberto_ate)}`
                  ) : (
                    "Nenhum pagamento"
                  )}
                </p>
              </div>
              {!parceiro && total !== undefined && meses !== undefined && (
                <div className="shrink-0 pl-3.5 sm:pl-0 sm:text-right">
                  <p className="text-sm font-semibold">
                    {reais(centavos(total / meses))}
                    <span className="text-xs font-normal text-neutral-500">/mês</span>
                  </p>
                  {quitado ? (
                    <p className="text-xs text-neutral-500">Falta {reais(0)}</p>
                  ) : (
                    <>
                      <p className="text-xs text-neutral-500">Total {reais(total)}</p>
                      <p className="text-xs">Falta {reais(aberto?.falta ?? total)}</p>
                    </>
                  )}
                </div>
              )}
              {parceiro ? (
                <span className="ml-auto shrink-0 border border-neutral-300 px-3 py-1 text-xs text-neutral-500 sm:ml-0">
                  Parceiro
                </span>
              ) : (
                <button disabled={ocupado} onClick={() => receber(a)}
                  className="ml-auto shrink-0 border border-black px-4 py-2 text-sm hover:bg-black hover:text-white sm:ml-0 sm:px-3 sm:py-1">
                  Receber
                </button>
              )}
            </li>
          );
        })}

        {emLancamentos && painel.lancamentos.map((l) => (
          <li key={l.id} className="border-b border-neutral-200">
            <button aria-haspopup="dialog"
              onClick={() => abrir({ tipo: "lancamento", item: l, motivo: null })}
              className={`flex w-full items-center gap-4 py-3 text-left hover:bg-neutral-50 ${l.estornado ? "text-neutral-400" : ""
                }`}>
              <span className="min-w-0 flex-1 border-l-2 border-black pl-3">
                <span className="block truncate text-sm font-medium">{l.aluno}</span>
                <span className="block truncate text-xs text-neutral-500">
                  {br(l.data_pagamento)} · {PAGAMENTOS[l.forma]}
                  {l.parcelas > 1 ? ` ${l.parcelas}x` : ""} · {l.plano}
                </span>
              </span>
              {l.estornado && (
                <span className="shrink-0 text-xs uppercase text-red-600">Estornado</span>
              )}
              <span className={`shrink-0 text-sm ${l.estornado ? "line-through" : "font-semibold"}`}>
                {reais(l.valor)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <footer className="mt-3 flex items-center justify-between text-sm text-neutral-500">
        <span>
          {painel.total === 0
            ? dados.visao === "a_receber" && !consulta.busca
              ? "Nenhum aluno com pagamento pendente."
              : "Nada encontrado."
            : `${painel.total} ${emLancamentos
              ? painel.total === 1 ? "lançamento" : "lançamentos"
              : painel.total === 1 ? "aluno" : "alunos"
            }`}
        </span>
        {paginas > 1 && (
          <div className="flex items-center gap-3">
            <button aria-label="Página anterior" className="px-2 disabled:opacity-30"
              disabled={atualizando || consulta.pagina <= 1}
              onClick={() => setConsulta((c) => ({ ...c, pagina: c.pagina - 1 }))}>
              ‹
            </button>
            <span>{consulta.pagina} de {paginas}</span>
            <button aria-label="Próxima página" className="px-2 disabled:opacity-30"
              disabled={atualizando || consulta.pagina >= paginas}
              onClick={() => setConsulta((c) => ({ ...c, pagina: c.pagina + 1 }))}>
              ›
            </button>
          </div>
        )}
      </footer>

      {janela && (
        <Modal aoFechar={fechar}
          fecharNoFundo={janela.tipo === "lancamento" && janela.motivo === null}
          titulo={janela.tipo === "receber" ? "Receber pagamento" : "Detalhe do pagamento"}>
          {janela.tipo === "receber"
            ? formularioDePagamento(janela.aluno, janela.form)
            : detalheDoLancamento(janela.item, janela.motivo)}
        </Modal>
      )}
    </section>
  );
}