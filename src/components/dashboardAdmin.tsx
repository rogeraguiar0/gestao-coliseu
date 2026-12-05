import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client
import PainelGestao from "./painelGestao";
import DespesasAdmin from "./despesasAdmin";

type Aba = "geral" | "resultado" | "despesas" | "parcerias";

type Resultado = {
  mes: string;
  receitas: { mensalidades: number; eventos: number; vendas: number; parcerias: number; total: number };
  despesas: {
    total: number; pago: number; a_pagar: number; fixas: number; pontuais: number;
    por_categoria: { categoria: string; valor: number }[];
  };
  saldo: number;
  saldo_caixa: number;
  alertas: { fixas_aguardando: number; parcerias_pendentes: string[] };
  serie: { mes: string; receitas: number; despesas: number; saldo: number }[];
};
type Parcerias = {
  mes: string;
  repasses: { id: string; plataforma: string; valor: number; observacao: string | null }[];
  historico: { mes: string; wellhub: number | null; totalpass: number | null; total: number }[];
};

const ABAS: [Aba, string][] = [
  ["geral", "Visão geral"], ["resultado", "Resultado"],
  ["despesas", "Despesas"], ["parcerias", "Parcerias"],
];
const CATEGORIAS: Record<string, string> = {
  aluguel: "Aluguel", energia_agua: "Energia e água", pessoal: "Pessoal",
  manutencao: "Manutenção", marketing: "Marketing", impostos: "Impostos",
  produtos: "Produtos para revenda", eventos: "Eventos", servicos: "Serviços",
  outros: "Outros",
};
const PLATAFORMAS: Record<string, string> = { wellhub: "Wellhub", totalpass: "TotalPass" };
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";
const BOTAO_PRETO =
  "bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50";

const reais = (v: number) =>
  v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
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
  const t = new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const mesCurto = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
};
const mesBr = (mes: string) => mes.slice(0, 7).split("-").reverse().join("/");
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function SeletorMes(props: { mes: string; aoMudar: (m: string) => void }) {
  return (
    <div className="flex items-center gap-1 text-sm">
      <button type="button" aria-label="Mês anterior" className="px-3 py-1"
        onClick={() => props.aoMudar(somarMeses(props.mes, -1))}>‹</button>
      <span className="min-w-32 text-center">{nomeMes(props.mes)}</span>
      <button type="button" aria-label="Próximo mês" className="px-3 py-1 disabled:opacity-30"
        disabled={props.mes >= mesAtual()} onClick={() => props.aoMudar(somarMeses(props.mes, 1))}>›</button>
    </div>
  );
}

function Cabecalho(props: { titulo: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold">{props.titulo}</h2>
        <div className="mt-2 h-0.5 w-8 bg-red-600" />
      </div>
      {props.children}
    </header>
  );
}

function Indicador(props: { titulo: string; valor: string; detalhe?: string; alerta?: boolean }) {
  return (
    <div className={`border border-t-2 border-neutral-200 p-4 ${props.alerta ? "border-t-red-600" : "border-t-black"}`}>
      <p className="text-xs uppercase text-neutral-500">{props.titulo}</p>
      <p className={`mt-1 text-2xl font-semibold ${props.alerta ? "text-red-600" : ""}`}>{props.valor}</p>
      {props.detalhe && (
        <p className={`mt-1 text-xs ${props.alerta ? "text-red-600" : "text-neutral-500"}`}>{props.detalhe}</p>
      )}
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border border-neutral-200 p-4">
      <h3 className="mb-3 border-b border-black pb-2 text-xs font-medium uppercase">{titulo}</h3>
      {children}
    </div>
  );
}

function Barras({ itens }: { itens: { rotulo: string; valor: number; texto: string }[] }) {
  if (itens.length === 0) return <p className="text-sm text-neutral-500">Sem dados ainda.</p>;
  const maior = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <ul className="space-y-3">
      {itens.map((i) => (
        <li key={i.rotulo} title={`${i.rotulo}: ${i.texto}`}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">{i.rotulo}</span>
            <span className="shrink-0 text-neutral-500">{i.texto}</span>
          </div>
          <div className="mt-1 h-1.5 bg-neutral-100">
            <div className="h-full rounded-r bg-neutral-900" style={{ width: `${(i.valor / maior) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="border-l-2 border-red-600 pl-3 text-sm text-red-600">{texto}</p>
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
    supabase.rpc("painel_resultado", { p_mes: mes }).then(({ data, error }) => {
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
      <div className="p-6 text-sm">
        {erro ? (
          <>
            <p role="alert" className="mb-2 text-red-600">{erro}</p>
            <button className="underline" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
          </>
        ) : (
          <p className="text-neutral-500">Carregando resultado...</p>
        )}
      </div>
    );
  }

  const { receitas, despesas, alertas } = dados;
  const maiorSerie = Math.max(1, ...dados.serie.flatMap((s) => [s.receitas, s.despesas]));
  const colunas = "grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4";

  return (
    <section aria-busy={atualizando} className="w-full min-w-0 space-y-4">
      <Cabecalho titulo="Resultado">
        <div className="flex items-center gap-3">
          <SeletorMes mes={mes} aoMudar={setMes} />
          <button disabled={atualizando} onClick={() => setVersao((v) => v + 1)}
            className="border border-black px-4 py-2 text-sm hover:bg-black hover:text-white disabled:opacity-50">
            {atualizando ? "Atualizando..." : "Atualizar"}
          </button>
        </div>
      </Cabecalho>

      <Erro texto={erro} />

      {(alertas.fixas_aguardando > 0 || alertas.parcerias_pendentes.length > 0) && (
        <ul className="space-y-2">
          {alertas.fixas_aguardando > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-red-600 bg-neutral-50 px-3 py-2 text-sm">
              <span>
                {plural(alertas.fixas_aguardando, "despesa fixa aguardando", "despesas fixas aguardando")} validação
                e ainda não {alertas.fixas_aguardando === 1 ? "entrou" : "entraram"} no resultado.
              </span>
              <button className="underline" onClick={() => props.ir("despesas")}>Validar agora</button>
            </li>
          )}
          {alertas.parcerias_pendentes.length > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-red-600 bg-neutral-50 px-3 py-2 text-sm">
              <span>
                Repasse {alertas.parcerias_pendentes.map((p) => PLATAFORMAS[p] ?? p).join(" e ")} ainda não lançado neste mês.
              </span>
              <button className="underline" onClick={() => props.ir("parcerias")}>Lançar</button>
            </li>
          )}
        </ul>
      )}

      <div className={`grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 ${atualizando ? "opacity-50" : ""}`}>
        <Indicador titulo="Receitas" valor={reais(receitas.total)}
          detalhe="Mensalidades, eventos, vendas e parcerias" />
        <Indicador titulo="Despesas" valor={reais(despesas.total)}
          detalhe={`${reais(despesas.a_pagar)} a pagar`} alerta={despesas.a_pagar > 0} />
        <Indicador titulo="Resultado do mês" valor={reais(dados.saldo)}
          detalhe={`Em caixa (só o que foi pago): ${reais(dados.saldo_caixa)}`}
          alerta={dados.saldo < 0} />
      </div>

      <div className={`${colunas} ${atualizando ? "opacity-50" : ""}`}>
        <Bloco titulo="Receitas por origem">
          <Barras itens={[
            { rotulo: "Mensalidades", valor: receitas.mensalidades, texto: reais(receitas.mensalidades) },
            { rotulo: "Eventos", valor: receitas.eventos, texto: reais(receitas.eventos) },
            { rotulo: "Vendas", valor: receitas.vendas, texto: reais(receitas.vendas) },
            { rotulo: "Parcerias", valor: receitas.parcerias, texto: reais(receitas.parcerias) },
          ]} />
          <p className="mt-3 text-xs text-neutral-500">
            Conta o que foi recebido no mês. Parcerias entram quando você lança o repasse.
          </p>
        </Bloco>

        <Bloco titulo="Despesas por categoria">
          <Barras itens={despesas.por_categoria.map((c) => ({
            rotulo: CATEGORIAS[c.categoria] ?? c.categoria,
            valor: c.valor,
            texto: reais(c.valor),
          }))} />
          {despesas.total > 0 && (
            <p className="mt-3 text-xs text-neutral-500">
              Fixas: {reais(despesas.fixas)} · Pontuais: {reais(despesas.pontuais)}
            </p>
          )}
        </Bloco>

        <Bloco titulo="Últimos 6 meses">
          <ul className="space-y-3">
            {dados.serie.map((s) => (
              <li key={s.mes} title={`${nomeMes(s.mes)}: receitas ${reais(s.receitas)}, despesas ${reais(s.despesas)}`}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="capitalize">{mesCurto(s.mes)}</span>
                  <span className={s.saldo < 0 ? "text-red-600" : "text-neutral-500"}>
                    {s.saldo < 0 ? "−" : ""}{reais(Math.abs(s.saldo))}
                  </span>
                </div>
                <div className="mt-1 space-y-0.5">
                  <div className="h-1.5 bg-neutral-100">
                    <div className="h-full rounded-r bg-neutral-900" style={{ width: `${(s.receitas / maiorSerie) * 100}%` }} />
                  </div>
                  <div className="h-1.5 bg-neutral-100">
                    <div className="h-full rounded-r bg-red-600" style={{ width: `${(s.despesas / maiorSerie) * 100}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex gap-4 text-xs text-neutral-500">
            <span><span className="mr-1 inline-block size-2 bg-neutral-900" />Receitas</span>
            <span><span className="mr-1 inline-block size-2 bg-red-600" />Despesas</span>
            <span>Número: resultado</span>
          </p>
        </Bloco>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Parcerias: repasse lançado a cada fim de mês                        */
/* ------------------------------------------------------------------ */
function CartaoPlataforma(props: {
  mes: string; plataforma: string;
  lancado: Parcerias["repasses"][number] | undefined; aoMudar: () => void;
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
      p_mes: props.mes, p_plataforma: props.plataforma,
      p_valor: Number(valor), p_observacao: obs || undefined,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    setEditando(false);
    props.aoMudar();
  }

  async function remover() {
    if (!lancado || !window.confirm(`Remover o lançamento de ${nome}?`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("excluir_repasse", { p_id: lancado.id });
    setOcupado(false);
    if (error) return setErro(error.message);
    setValor("");
    setObs("");
    setEditando(true);
    props.aoMudar();
  }

  return (
    <div className={`border border-t-2 border-neutral-200 p-4 ${lancado ? "border-t-black" : "border-t-red-600"}`}>
      <p className="text-xs uppercase text-neutral-500">{nome}</p>
      {!editando && lancado ? (
        <>
          <p className="mt-1 text-2xl font-semibold">{reais(lancado.valor)}</p>
          {lancado.observacao && <p className="mt-1 break-words text-xs text-neutral-500">{lancado.observacao}</p>}
          <div className="mt-3 flex gap-4 text-sm">
            <button className="underline" onClick={() => setEditando(true)}>Corrigir</button>
            <button className="text-red-600 hover:underline" disabled={ocupado} onClick={remover}>Remover</button>
          </div>
        </>
      ) : (
        <form onSubmit={salvar} className="mt-1 space-y-3">
          <label className="block text-xs font-medium uppercase">
            Valor recebido (R$)
            <input type="number" min="0" step="0.01" required value={valor} className={CAMPO}
              aria-label={`Valor de ${nome}`} onChange={(e) => setValor(e.target.value)} />
          </label>
          <label className="block text-xs font-medium uppercase">
            Observação
            <input maxLength={500} value={obs} className={`${CAMPO} normal-case`}
              placeholder="Ex.: conforme o portal da empresa"
              aria-label={`Observação de ${nome}`} onChange={(e) => setObs(e.target.value)} />
          </label>
          <div className="flex items-center gap-3">
            <button disabled={ocupado} className={BOTAO_PRETO} aria-label={`${lancado ? "Salvar" : "Lançar"} ${nome}`}>
              {ocupado ? "Salvando..." : lancado ? "Salvar" : "Lançar"}
            </button>
            {lancado && (
              <button type="button" className="text-sm" onClick={() => {
                setEditando(false); setValor(String(lancado.valor)); setObs(lancado.observacao ?? "");
              }}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      )}
      <div className="mt-2"><Erro texto={erro} /></div>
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
    supabase.rpc("painel_parcerias", { p_mes: mes }).then(({ data, error }) => {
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
    <section className="w-full min-w-0 space-y-4">
      <Cabecalho titulo="Parcerias">
        <SeletorMes mes={mes} aoMudar={setMes} />
      </Cabecalho>
      <p className="text-sm text-neutral-500">
        No fim do mês, lance quanto cada plataforma repassou, conforme o portal da empresa.
        Lançar de novo no mesmo mês corrige o valor. Entra no resultado do mês escolhido.
      </p>
      <Erro texto={erro} />

      {!dados ? (
        !erro && <p className="text-sm text-neutral-500">Carregando...</p>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
            {Object.keys(PLATAFORMAS).map((p) => (
              <CartaoPlataforma key={`${mes}-${p}-${dados.repasses.find((r) => r.plataforma === p)?.valor ?? "novo"}`}
                mes={mes} plataforma={p}
                lancado={dados.repasses.find((r) => r.plataforma === p)}
                aoMudar={() => setVersao((v) => v + 1)} />
            ))}
          </div>

          <div>
            <h3 className="border-b border-black pb-2 text-xs font-medium uppercase">Últimos lançamentos</h3>
            {dados.historico.length === 0 ? (
              <p className="py-3 text-sm text-neutral-500">Nenhum repasse lançado ainda.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-neutral-500">
                    <th className="py-2 font-medium">Mês</th>
                    <th className="py-2 text-right font-medium">Wellhub</th>
                    <th className="py-2 text-right font-medium">TotalPass</th>
                    <th className="py-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.historico.map((h) => (
                    <tr key={h.mes} className="border-t border-neutral-200">
                      <td className="py-2">{mesBr(h.mes)}</td>
                      <td className="py-2 text-right">{h.wellhub === null ? "-" : reais(h.wellhub)}</td>
                      <td className="py-2 text-right">{h.totalpass === null ? "-" : reais(h.totalpass)}</td>
                      <td className="py-2 text-right font-semibold">{reais(h.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

  return (
    <div className="w-full space-y-2">
      <nav aria-label="Seções do dashboard" className="flex flex-wrap gap-2">
        {ABAS.map(([k, rotulo]) => (
          <button key={k} aria-pressed={aba === k} onClick={() => setAba(k)}
            className={`border px-3 py-1 text-xs ${aba === k ? "border-black bg-black text-white" : "border-neutral-300 text-neutral-600 hover:border-red-600"
              }`}>
            {rotulo}
          </button>
        ))}
      </nav>
      {aba === "geral" && <PainelGestao financeiro />}
      {aba === "resultado" && <ResultadoPainel ir={setAba} />}
      {aba === "despesas" && <DespesasAdmin />}
      {aba === "parcerias" && <ParceriasPainel />}
    </div>
  );
}