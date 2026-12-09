
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { Colunas, Faixa, Rosca } from "./ui/grafico";

type Painel = {
  filtros: { id: string; nome: string }[];
  resumo: {
    ativos: number; inativos: number; novos_30_dias: number; inadimplentes: number;
    sem_plano: number; com_plano: number; sem_pagamento: number;
    parceiros?: number;
    receita?: number; receita_em_risco?: number; recebido_mes?: number;
    recebido_mes_anterior?: number; lancamentos_mes?: number;
  };
  modalidades: { nome: string; alunos: number; aulas: number }[];
  periodos: { meses: number; alunos: number; receita?: number }[];
  formas?: { forma: string; quantidade: number; valor: number }[];
  ultimos?: { id: string; aluno: string; data: string; valor: number; forma: string }[];
  pendentes: {
    id: string; nome: string; plano: string | null;
    coberto_ate: string | null; atrasado: number;
  }[];
  professores: { nome: string; aulas: number }[];
  total_aulas: number;
  aulas_sem_professor: { dia: number; horario: string; modalidade: string }[];
  semana: {
    inicio: string; geradas: number; canceladas: number;
    sem_professor: number; substituicoes: number;
  };
  inadimplentes: { id: string; nome: string; plano: string | null; mensal?: number | null }[];
  aniversariantes: { id: string; nome: string; dia: number }[];
};

type Extras = {
  eventos: {
    recebido_mes: number; recebimentos_mes: number; a_receber: number;
    pendentes: number; proximos: number;
    lista: {
      id: string; titulo: string; data: string; participantes: number;
      esperado: number; recebido: number; pendentes: number;
    }[];
  } | null;
  vendas: {
    vendido_mes: number; vendas_mes: number; vendido_mes_anterior: number;
    formas: { forma: string; quantidade: number; valor: number }[];
    produtos: { nome: string; quantidade: number; valor: number }[];
  } | null;
};

const PERIODOS: Record<number, string> = {
  1: "Mensal",
  3: "Trimestral",
  6: "Semestral",
  12: "Anual",
};

const PAGAMENTOS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
};

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const porcento = (parte: number, todo: number) =>
  todo ? `${Math.round((parte / todo) * 100)}%` : "0%";

const br = (data: string) => data.split("-").reverse().join("/");

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

function Indicador(props: {
  titulo: string;
  valor: string;
  detalhe: string;
  alerta?: boolean;
}) {
  return (
    <div className={`min-w-0 rounded-xl border bg-coliseu-surface p-4 transition ${props.alerta ? "border-red-200" : "border-coliseu-border"
      }`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
        {props.titulo}
      </p>

      <p className={`mt-2 break-words text-2xl font-bold tracking-tight tabular-nums ${props.alerta ? "text-coliseu-red" : "text-coliseu-text"
        }`}>
        {props.valor}
      </p>

      <p className={`mt-1.5 text-xs leading-relaxed ${props.alerta ? "text-coliseu-red" : "text-coliseu-muted"
        }`}>
        {props.detalhe}
      </p>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-coliseu-border bg-coliseu-surface p-4 sm:p-5">
      <h3 className="mb-4 flex items-center gap-2 border-b border-coliseu-border pb-3 text-xs font-bold uppercase tracking-[0.1em] text-coliseu-text">
        <span className="h-4 w-1 shrink-0 rounded-full bg-coliseu-red" />
        {titulo}
      </h3>

      {children}
    </div>
  );
}

function Barras({
  itens,
}: {
  itens: { rotulo: string; valor: number; texto: string }[];
}) {
  if (itens.length === 0) return <Vazio>Sem dados ainda.</Vazio>;

  const maior = Math.max(1, ...itens.map((i) => i.valor));

  return (
    <ul className="space-y-4">
      {itens.map((i) => (
        <li key={i.rotulo} title={`${i.rotulo}: ${i.texto}`}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-coliseu-text">
              {i.rotulo}
            </span>
            <span className="shrink-0 tabular-nums text-coliseu-muted">
              {i.texto}
            </span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-coliseu-background">
            <div
              className="h-full rounded-full bg-coliseu-dark transition-all"
              style={{ width: `${(i.valor / maior) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Vazio({ children }: { children: ReactNode }) {
  return (
    <p className="py-2 text-sm text-coliseu-muted">
      {children}
    </p>
  );
}

function ListaVazia({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg bg-coliseu-background px-3 py-4 text-center">
      <p className="text-sm text-coliseu-muted">{children}</p>
    </div>
  );
}

export default function PainelGestao({ financeiro }: { financeiro: boolean }) {
  const [painel, setPainel] = useState<Painel | null>(null);
  const [modalidade, setModalidade] = useState<string | null>(null);
  const [extras, setExtras] = useState<Extras | null>(null);
  const [erroExtras, setErroExtras] = useState("");
  const [versao, setVersao] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [exibida, setExibida] = useState<string | null>(null);

  useEffect(() => {
    let ignorar = false;

    setCarregando(true);
    setErro("");

    supabase
      .rpc("painel_gestao", { p_modalidade: modalidade ?? undefined })
      .then(({ data, error }) => {
        if (ignorar) return;

        setCarregando(false);

        if (error) return setErro(error.message);

        setPainel(data as unknown as Painel);
        setExibida(modalidade);
      });

    return () => {
      ignorar = true;
    };
  }, [modalidade, versao]);

  // Eventos e vendas não pertencem a uma modalidade.
  // Por isso, só aparecem na visão geral de todas as modalidades.
  useEffect(() => {
    if (!financeiro || modalidade !== null) return;

    let ignorar = false;
    setErroExtras("");

    supabase.rpc("painel_extras").then(({ data, error }) => {
      if (ignorar) return;

      if (error) return setErroExtras(error.message);

      setExtras(data as unknown as Extras);
    });

    return () => {
      ignorar = true;
    };
  }, [financeiro, modalidade, versao]);

  const atualizar = () => setVersao((v) => v + 1);

  if (!painel) {
    return (

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-coliseu-text">
            Modalidade
          </h2>

          <p className="text-xs text-coliseu-muted">
            Filtre os indicadores por modalidade ou visualize a academia inteira.
          </p>
        </div>

        <button
          disabled={carregando}
          onClick={atualizar}
          className="inline-flex items-center justify-center rounded-lg bg-coliseu-dark px-4 py-2.5 text-sm font-medium text-white transition hover:bg-coliseu-red disabled:cursor-not-allowed disabled:opacity-50"
        >
          {carregando ? "Atualizando..." : "Atualizar dados"}
        </button>
      </div>

    );
  }

  const { resumo } = painel;
  const parceiros = resumo.parceiros ?? 0;
  const pagantes = Math.max(0, resumo.ativos - parceiros);
  const emDia = Math.max(0, pagantes - resumo.sem_pagamento);
  const semProfessor = painel.aulas_sem_professor.length;
  const comProfessor = painel.total_aulas - semProfessor;

  const colunas = "grid grid-cols-1 gap-4 xl:grid-cols-2";

  const dadosDesatualizados = carregando || modalidade !== exibida;

  return (
    <section
      aria-busy={carregando}
      className="w-full min-w-0 space-y-5"
    >
      {/* Cabeçalho */}
      <header className="flex flex-col gap-4 border-b border-coliseu-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-coliseu-red">
            Gestão administrativa
          </p>
          <h2 className="text-xl font-bold tracking-tight text-coliseu-text sm:text-2xl">
            Visão geral
          </h2>
          <p className="mt-1 text-sm text-coliseu-muted">
            Acompanhe os indicadores e a operação da academia.
          </p>
        </div>

        <button
          type="button"
          disabled={carregando}
          onClick={atualizar}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-dark px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">↻</span>
          {carregando ? "Atualizando..." : "Atualizar dados"}
        </button>
      </header>

      {/* Filtros */}
      <div className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-coliseu-text">
            Modalidade
          </h3>
          <p className="mt-0.5 text-xs text-coliseu-muted">
            Filtre os indicadores por modalidade ou visualize a academia inteira.
          </p>
        </div>

        <nav
          aria-label="Filtrar por modalidade"
          className="flex flex-wrap gap-2"
        >
          {[{ id: null, nome: "Todos" }, ...painel.filtros].map((f) => {
            const ativa = modalidade === f.id;

            return (
              <button
                key={f.id ?? "todos"}
                type="button"
                aria-pressed={ativa}
                onClick={() => setModalidade(f.id)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${ativa
                  ? "border-coliseu-dark bg-coliseu-dark text-white"
                  : "border-coliseu-border bg-coliseu-surface text-coliseu-muted hover:border-coliseu-red hover:text-coliseu-red"
                  }`}
              >
                {f.nome}
              </button>
            );
          })}
        </nav>
      </div>

      {erro && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {erro}
        </p>
      )}

      <div className={`space-y-5 transition-opacity ${dadosDesatualizados ? "opacity-50" : "opacity-100"
        }`}>
        {exibida && financeiro && (
          <p className="rounded-lg bg-coliseu-background px-3 py-2 text-xs leading-relaxed text-coliseu-muted">
            Em planos com mais de uma modalidade, os valores mostram apenas a parte desta modalidade.
          </p>
        )}

        {/* Indicadores principais */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Indicador
            titulo="Alunos ativos"
            valor={String(resumo.ativos)}
            detalhe={`${resumo.novos_30_dias} cadastrados em 30 dias · ${plural(resumo.inativos, "inativo", "inativos")}`}
          />

          {financeiro && (
            <Indicador
              titulo="Receita mensal prevista"
              valor={reais(resumo.receita ?? 0)}
              detalhe={`Ticket médio: ${reais(
                resumo.com_plano
                  ? (resumo.receita ?? 0) / resumo.com_plano
                  : 0
              )}`}
            />
          )}

          {financeiro && (
            <Indicador
              titulo="Recebido no mês"
              valor={reais(resumo.recebido_mes ?? 0)}
              detalhe={`${plural(
                resumo.lancamentos_mes ?? 0,
                "lançamento",
                "lançamentos"
              )} · mês anterior: ${reais(resumo.recebido_mes_anterior ?? 0)}`}
            />
          )}

          <Indicador
            titulo="Pagamento pendente"
            valor={String(resumo.sem_pagamento)}
            detalhe={`de ${plural(pagantes, "aluno pagante", "alunos pagantes")}`}
            alerta={resumo.sem_pagamento > 0}
          />

          <Indicador
            titulo="Inadimplência"
            valor={porcento(resumo.inadimplentes, resumo.ativos)}
            detalhe={
              financeiro
                ? `${plural(resumo.inadimplentes, "aluno", "alunos")} · ${reais(resumo.receita_em_risco ?? 0)}/mês em risco`
                : plural(resumo.inadimplentes, "aluno", "alunos")
            }
            alerta={resumo.inadimplentes > 0}
          />

          {!financeiro && (
            <Indicador
              titulo="Grade com professor"
              valor={`${comProfessor}/${painel.total_aulas}`}
              detalhe={
                semProfessor
                  ? `${plural(semProfessor, "aula", "aulas")} sem professor`
                  : "Grade completa"
              }
              alerta={semProfessor > 0}
            />
          )}
        </div>

        {/* Gráficos */}
        <div className={colunas}>
          {!exibida && (
            <Bloco titulo="Alunos por modalidade">
              <Rosca
                centro={String(
                  painel.modalidades.reduce((t, m) => t + m.alunos, 0)
                )}
                legenda="matrículas"
                itens={painel.modalidades.map((m) => ({
                  rotulo: m.nome,
                  valor: m.alunos,
                  texto: `${plural(m.alunos, "aluno", "alunos")} · ${m.aulas} aulas/sem`,
                }))}
              />
            </Bloco>
          )}

          <Bloco titulo="Situação dos pagamentos">
            <Rosca
              cores={["#171717", "#dc2626", "#2563eb"]}
              vazio="Nenhum aluno ativo."
              centro={porcento(emDia, pagantes)}
              legenda="em dia"
              itens={[
                {
                  rotulo: "Em dia",
                  valor: emDia,
                  texto: plural(emDia, "aluno", "alunos"),
                },
                {
                  rotulo: "Pagamento pendente",
                  valor: resumo.sem_pagamento,
                  texto: plural(resumo.sem_pagamento, "aluno", "alunos"),
                },
                {
                  rotulo: "Parceiros (Wellhub e TotalPass)",
                  valor: parceiros,
                  texto: plural(parceiros, "aluno", "alunos"),
                },
              ]}
            />
          </Bloco>

          <Bloco
            titulo={
              financeiro
                ? "Receita mensal prevista por período"
                : "Alunos por período do plano"
            }
          >
            <Colunas
              titulo="Período do plano"
              categorias={painel.periodos.map((p) => PERIODOS[p.meses] ?? `${p.meses} meses`)}
              series={[
                {
                  nome: financeiro ? "Receita prevista" : "Alunos",
                  cor: "#171717",
                  valores: painel.periodos.map((p) =>
                    financeiro ? p.receita ?? 0 : p.alunos
                  ),
                },
              ]}
              formato={(n: number) =>
                financeiro ? reais(n) : plural(n, "aluno", "alunos")
              }
              curto={(n: number) =>
                financeiro
                  ? n >= 1000
                    ? `${n / 1000}k`
                    : String(n)
                  : String(n)
              }
            />
          </Bloco>

          <Bloco titulo="Aulas por professor na grade padrão">
            <Barras
              itens={painel.professores.map((p) => ({
                rotulo: p.nome,
                valor: p.aulas,
                texto: `${plural(p.aulas, "aula", "aulas")}/sem`,
              }))}
            />
          </Bloco>

          {financeiro && (
            <Bloco titulo="Recebido no mês por forma">
              <Faixa
                itens={(painel.formas ?? []).map((f) => ({
                  rotulo: PAGAMENTOS[f.forma] ?? f.forma,
                  valor: f.valor,
                  texto: `${reais(f.valor)} · ${plural(f.quantidade, "lançamento", "lançamentos")}`,
                }))}
              />
            </Bloco>
          )}
        </div>

        {/* Listas operacionais */}
        <div className={colunas}>
          {financeiro && (
            <Bloco titulo="Últimos pagamentos">
              {(painel.ultimos ?? []).length === 0 ? (
                <ListaVazia>Nenhum pagamento registrado.</ListaVazia>
              ) : (
                <ul className="divide-y divide-coliseu-border">
                  {(painel.ultimos ?? []).map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-coliseu-text">
                          {p.aluno}
                        </span>
                        <span className="mt-0.5 block text-xs text-coliseu-muted">
                          {br(p.data)} · {PAGAMENTOS[p.forma] ?? p.forma}
                        </span>
                      </span>

                      <span className="shrink-0 text-sm font-semibold tabular-nums text-coliseu-text">
                        {reais(p.valor)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Bloco>
          )}

          <Bloco titulo="Pagamento pendente">
            {painel.pendentes.length === 0 ? (
              <ListaVazia>Nenhum pagamento pendente.</ListaVazia>
            ) : (
              <ul className="divide-y divide-coliseu-border">
                {painel.pendentes.map((a) => (
                  <li key={a.id} className="border-l-2 border-coliseu-red py-3 pl-3 first:pt-0 last:pb-0">
                    <span className="block truncate text-sm font-semibold text-coliseu-text">
                      {a.nome}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-coliseu-muted">
                      {a.atrasado > 0
                        ? `Em atraso: ${reais(a.atrasado)}`
                        : a.coberto_ate
                          ? `Período encerrado em ${br(a.coberto_ate)}`
                          : "Nenhum pagamento"}
                      {" · "}{a.plano ?? "Sem plano"}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {resumo.sem_pagamento > painel.pendentes.length && (
              <p className="mt-3 border-t border-coliseu-border pt-3 text-xs text-coliseu-muted">
                Mostrando {painel.pendentes.length} de {resumo.sem_pagamento}.
              </p>
            )}
          </Bloco>

          <Bloco titulo="Marcados como inadimplentes">
            {painel.inadimplentes.length === 0 ? (
              <ListaVazia>Nenhum aluno inadimplente.</ListaVazia>
            ) : (
              <ul className="divide-y divide-coliseu-border">
                {painel.inadimplentes.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 border-l-2 border-coliseu-red py-3 pl-3 first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-coliseu-text">
                        {a.nome}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-coliseu-muted">
                        {a.plano ?? "Sem plano"}
                      </span>
                    </span>

                    {financeiro && (
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-coliseu-text">
                        {a.mensal == null ? "-" : `${reais(a.mensal)}/mês`}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {resumo.inadimplentes > painel.inadimplentes.length && (
              <p className="mt-3 border-t border-coliseu-border pt-3 text-xs text-coliseu-muted">
                Mostrando os {painel.inadimplentes.length} de maior valor, de {resumo.inadimplentes}.
              </p>
            )}

            {resumo.sem_plano > 0 && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-coliseu-red">
                {plural(resumo.sem_plano, "aluno ativo", "alunos ativos")} sem plano
                {financeiro ? ", fora da receita" : ""}.
              </p>
            )}
          </Bloco>

          <Bloco titulo="Aniversariantes do mês">
            {painel.aniversariantes.length === 0 ? (
              <ListaVazia>Nenhum aniversariante neste mês.</ListaVazia>
            ) : (
              <ul className="max-h-64 divide-y divide-coliseu-border overflow-y-auto">
                {painel.aniversariantes.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="truncate text-sm font-medium text-coliseu-text">
                      {a.nome}
                    </span>
                    <span className="shrink-0 rounded-md bg-coliseu-background px-2 py-1 text-xs font-semibold tabular-nums text-coliseu-muted">
                      dia {a.dia}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
        </div>

        {/* Eventos e vendas */}
        {financeiro && !exibida && (erroExtras || extras) && (
          <div className="space-y-5 border-t border-coliseu-border pt-5">
            <div>
              <h3 className="text-base font-bold text-coliseu-text">
                Eventos e vendas
              </h3>
              <p className="mt-1 text-sm text-coliseu-muted">
                Separados das mensalidades: não entram na receita nem no recebido acima.
              </p>
            </div>

            {erroExtras && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível carregar eventos e vendas: {erroExtras}
              </p>
            )}

            {extras?.eventos && extras.vendas && (() => {
              const ev = extras.eventos;
              const vd = extras.vendas;

              return (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Indicador
                      titulo="Vendido no mês"
                      valor={reais(vd.vendido_mes)}
                      detalhe={`${plural(vd.vendas_mes, "venda", "vendas")} · mês anterior: ${reais(vd.vendido_mes_anterior)}`}
                    />

                    <Indicador
                      titulo="Ticket médio das vendas"
                      valor={reais(vd.vendas_mes ? vd.vendido_mes / vd.vendas_mes : 0)}
                      detalhe="Vendas do mês, sem estornos"
                    />

                    <Indicador
                      titulo="Recebido em eventos"
                      valor={reais(ev.recebido_mes)}
                      detalhe={plural(ev.recebimentos_mes, "pagamento", "pagamentos")}
                    />

                    <Indicador
                      titulo="A receber em eventos"
                      valor={reais(ev.a_receber)}
                      detalhe={`${plural(ev.pendentes, "participante", "participantes")} sem pagar`}
                      alerta={ev.pendentes > 0}
                    />
                  </div>

                  <div className={colunas}>
                    <Bloco titulo="Próximos eventos">
                      {ev.lista.length === 0 ? (
                        <ListaVazia>Nenhum evento marcado.</ListaVazia>
                      ) : (
                        <ul className="divide-y divide-coliseu-border">
                          {ev.lista.map((e) => (
                            <li
                              key={e.id}
                              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-coliseu-text">
                                  {e.titulo}
                                </span>
                                <span className="mt-0.5 block text-xs text-coliseu-muted">
                                  {br(e.data)} · {plural(e.participantes, "participante", "participantes")}
                                </span>
                              </span>

                              <span className="shrink-0 text-right">
                                <span className="block text-sm font-semibold tabular-nums text-coliseu-text">
                                  {reais(e.recebido)}
                                </span>
                                <span className={`block text-xs tabular-nums ${e.pendentes > 0 ? "text-coliseu-red" : "text-coliseu-muted"
                                  }`}>
                                  de {reais(e.esperado)}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {ev.proximos > ev.lista.length && (
                        <p className="mt-3 border-t border-coliseu-border pt-3 text-xs text-coliseu-muted">
                          Mostrando {ev.lista.length} de {ev.proximos}.
                        </p>
                      )}
                    </Bloco>

                    <Bloco titulo="Mais vendidos no mês">
                      <Barras
                        itens={vd.produtos.map((p) => ({
                          rotulo: p.nome,
                          valor: p.valor,
                          texto: `${reais(p.valor)} · ${p.quantidade} un.`,
                        }))}
                      />
                    </Bloco>

                    <Bloco titulo="Vendas do mês por forma">
                      <Faixa
                        itens={vd.formas.map((f) => ({
                          rotulo: PAGAMENTOS[f.forma] ?? f.forma,
                          valor: f.valor,
                          texto: `${reais(f.valor)} · ${plural(f.quantidade, "venda", "vendas")}`,
                        }))}
                      />
                    </Bloco>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {financeiro && exibida && (
          <p className="rounded-lg bg-coliseu-background px-3 py-2 text-xs text-coliseu-muted">
            Eventos e vendas não são divididos por modalidade; veja em "Todos".
          </p>
        )}
      </div>
    </section>
  );
}
