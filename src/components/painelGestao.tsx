import { useEffect, useState } from "react";
import { ArrowRight, Check, RefreshCw } from "lucide-react";

import { supabase } from "../lib/supabase";
import { COR, corFixa } from "../styles/cores";
import { DIAS, PAGAMENTOS, PERIODOS } from "../utils/constants";
import { br, brCurta, hoje, mesAtual, nomeMes, somarMeses } from "../utils/date";
import { plural, porcento, reais } from "../utils/format";
import Alert from "./ui/alert";
import Button from "./ui/button";
import Contagem from "./ui/contagem";
import { Barras, Colunas, Faixa, Rosca } from "./ui/grafico";
import Leao from "./ui/leao";
import LoadState from "./ui/loadState";
import Panel from "./ui/panel";
import StatCard from "./ui/statCard";
import type {
  AtencaoProps,
  DestaqueProps,
  Extras,
  ListaVaziaProps,
  PainelGestaoDados,
  PainelGestaoProps,
  Pendencia,
} from "../types/dashboard";

const FORMAS = Object.keys(PAGAMENTOS);

const nomeDoMes = (mes: string) => nomeMes(mes).split(" ")[0].toLowerCase();

const milhares = (n: number) =>
  Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString("pt-BR")} mil` : String(n);

function ListaVazia({ children }: ListaVaziaProps) {
  return (
    <p className="flex items-center gap-2 py-2 text-sm text-coliseu-muted">
      <Check size={16} className="shrink-0 text-coliseu-ok" />
      {children}
    </p>
  );
}

/** O número do dia: o único bloco vermelho da tela. */
function Destaque(props: DestaqueProps) {
  const cheio = Math.min(1, Math.max(0, props.progresso));

  return (
    <section className="surgir relative isolate flex min-h-72 flex-col justify-between overflow-hidden rounded-xl bg-coliseu-red-dark p-5 text-white sm:p-7 xl:col-span-2">
      <Leao className="absolute -right-24 top-1/2 -z-10 w-96 -translate-y-1/2 opacity-60 mix-blend-multiply sm:-right-24 sm:w-[30rem] sm:opacity-100" />

      <div>
        <h2 className="text-base font-semibold">{props.titulo}</h2>
        <p className="letreiro mt-3 text-6xl tabular-nums sm:text-8xl">
          <Contagem valor={props.valor} formato={props.formato} />
        </p>
        {props.children}
      </div>

      <div className="mt-8 sm:max-w-sm">
        <div className="h-2.5 overflow-hidden rounded-full bg-black/35">
          <div
            className="crescer-x h-full rounded-full bg-white transition-[width] duration-500"
            style={{ width: `${cheio * 100}%` }}
          />
        </div>
        <div className="mt-2.5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm font-medium">
          <span>{props.esquerda}</span>
          <span>{props.direita}</span>
        </div>
      </div>
    </section>
  );
}

/** O que pede ação agora, com atalho para a tela que resolve. */
function Atencao({ pendencias, irPara }: AtencaoProps) {
  return (
    <section
      className="surgir flex min-w-0 flex-col rounded-xl bg-coliseu-surface p-4 sm:p-5"
      style={{ "--i": 1 } as React.CSSProperties}
    >
      <h2 className="text-base font-bold">Precisa de atenção</h2>

      {pendencias.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
          <Check size={36} className="text-coliseu-ok" />
          <p className="text-sm text-coliseu-muted">Tudo em ordem por aqui.</p>
        </div>
      ) : (
        <ul className="mt-2 flex-1 divide-y divide-coliseu-border">
          {pendencias.map((p) => (
            <li key={p.titulo}>
              <button
                type="button"
                onClick={() => irPara(p.tela)}
                className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-lg px-2 py-3 text-left transition-colors hover:bg-coliseu-raised"
              >
                <span className="letreiro min-w-8 text-4xl tabular-nums text-coliseu-red-bright">
                  {p.quantidade}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{p.titulo}</span>
                  <span className="mt-0.5 block text-xs text-coliseu-muted">
                    {p.detalhe ?? `Abrir ${p.tela}`}
                  </span>
                </span>
                <ArrowRight
                  size={18}
                  className="shrink-0 text-coliseu-steel transition group-hover:translate-x-1 group-hover:text-coliseu-text"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function PainelGestao({ financeiro, irPara }: PainelGestaoProps) {
  const [painel, setPainel] = useState<PainelGestaoDados | null>(null);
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

        setPainel(data as unknown as PainelGestaoDados);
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
      <LoadState
        message="Carregando indicadores..."
        error={erro}
        onRetry={atualizar}
      />
    );
  }

  const { resumo, semana } = painel;
  const parceiros = resumo.parceiros ?? 0;
  const pagantes = Math.max(0, resumo.ativos - parceiros);
  const emDia = Math.max(0, pagantes - resumo.sem_pagamento);
  const semProfessor = painel.aulas_sem_professor.length;

  const receita = resumo.receita ?? 0;
  const recebido = resumo.recebido_mes ?? 0;
  const anterior = resumo.recebido_mes_anterior ?? 0;
  const mes = mesAtual();

  const diaHoje = Number(hoje().slice(8));
  // Quem ainda faz aniversário vem primeiro; os que já passaram ficam no fim.
  const aniversariantes = [...painel.aniversariantes].sort(
    (a, b) =>
      Number(a.dia < diaHoje) - Number(b.dia < diaHoje) || a.dia - b.dia,
  );

  const pendencias: Pendencia[] = [
    {
      quantidade: resumo.sem_pagamento,
      titulo: resumo.sem_pagamento === 1 ? "Aluno com pagamento pendente" : "Alunos com pagamento pendente",
      tela: "Pagamentos",
    },
    {
      quantidade: resumo.inadimplentes,
      titulo: resumo.inadimplentes === 1 ? "Aluno inadimplente" : "Alunos inadimplentes",
      detalhe: financeiro
        ? `${reais(resumo.receita_em_risco)} por mês em risco`
        : undefined,
      tela: "Alunos",
    },
    {
      quantidade: semana.sem_professor,
      titulo: semana.sem_professor === 1 ? "Aula da semana sem professor" : "Aulas da semana sem professor",
      detalhe: `Semana de ${brCurta(semana.inicio)}`,
      tela: "Aulas",
    },
    {
      quantidade: resumo.sem_plano,
      titulo: resumo.sem_plano === 1 ? "Aluno ativo sem plano" : "Alunos ativos sem plano",
      detalhe: financeiro ? "Fora da receita prevista" : undefined,
      tela: "Alunos",
    },
    {
      quantidade: (financeiro && !exibida && extras?.eventos?.pendentes) || 0,
      titulo: "A receber em eventos",
      detalhe: `${reais(extras?.eventos?.a_receber)} de participantes`,
      tela: "Eventos",
    },
  ].filter((p) => p.quantidade > 0);

  const colunas = "grid grid-cols-1 gap-4 xl:grid-cols-2 xl:*:last:odd:col-span-2";

  const dadosDesatualizados = carregando || modalidade !== exibida;

  return (
    <section aria-busy={carregando} className="w-full min-w-0 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <nav aria-label="Filtrar por modalidade" className="flex flex-wrap gap-2">
          {[{ id: null, nome: "Todas" }, ...painel.filtros].map((f) => {
            const ativa = modalidade === f.id;

            return (
              <button
                key={f.id ?? "todas"}
                type="button"
                aria-pressed={ativa}
                onClick={() => setModalidade(f.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${ativa
                  ? "bg-coliseu-text text-coliseu-background"
                  : "bg-coliseu-surface text-coliseu-muted hover:bg-coliseu-raised hover:text-coliseu-text"
                  }`}
              >
                {f.nome}
              </button>
            );
          })}
        </nav>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label="Atualizar dados"
          title="Atualizar dados"
          disabled={carregando}
          onClick={atualizar}
        >
          <RefreshCw size={16} className={carregando ? "animate-spin" : ""} />
        </Button>
      </div>

      <Alert message={erro} />

      <div className={`space-y-4 transition-opacity ${dadosDesatualizados ? "opacity-50" : "opacity-100"}`}>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {financeiro ? (
            <Destaque
              titulo={`Recebido em ${nomeDoMes(mes)}`}
              valor={recebido}
              formato={(n) => reais(Math.round(n * 100) / 100)}
              progresso={receita ? recebido / receita : 0}
              esquerda={`${porcento(recebido, receita)} da receita mensal prevista`}
              direita={`Previsto: ${reais(receita)}`}
            >
              <p className="mt-3 text-sm font-medium">
                {plural(resumo.lancamentos_mes ?? 0, "pagamento", "pagamentos")}
                {" · "}
                {nomeDoMes(somarMeses(mes, -1))} inteiro: {reais(anterior)}
              </p>
            </Destaque>
          ) : (
            <Destaque
              titulo="Alunos com pagamento em dia"
              valor={emDia}
              formato={(n) => String(Math.round(n))}
              progresso={pagantes ? emDia / pagantes : 0}
              esquerda={`${porcento(emDia, pagantes)} de ${plural(pagantes, "aluno pagante", "alunos pagantes")}`}
              direita={plural(parceiros, "aluno de parceiro", "alunos de parceiros")}
            />
          )}

          <Atencao pendencias={pendencias} irPara={irPara} />
        </div>

        {exibida && financeiro && (
          <p className="text-xs text-coliseu-muted">
            Em planos com mais de uma modalidade, os valores mostram apenas a parte desta modalidade.
            Eventos e vendas não são divididos; veja em "Todas".
          </p>
        )}

        {/* Com quem falar hoje */}
        <div
          className="surgir grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <Panel title="Pagamento pendente">
            {painel.pendentes.length === 0 ? (
              <ListaVazia>Nenhum pagamento pendente.</ListaVazia>
            ) : (
              <ul className="max-h-72 divide-y divide-coliseu-border overflow-y-auto">
                {painel.pendentes.map((a) => (
                  <li key={a.id} className="py-2.5 first:pt-0 last:pb-0">
                    <span className="block truncate text-sm font-semibold">{a.nome}</span>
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
              <p className="mt-3 text-xs text-coliseu-muted">
                Mostrando {painel.pendentes.length} de {resumo.sem_pagamento}.
              </p>
            )}
          </Panel>

          <Panel title="Inadimplentes">
            {painel.inadimplentes.length === 0 ? (
              <ListaVazia>Nenhum aluno inadimplente.</ListaVazia>
            ) : (
              <ul className="max-h-72 divide-y divide-coliseu-border overflow-y-auto">
                {painel.inadimplentes.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{a.nome}</span>
                      <span className="mt-0.5 block truncate text-xs text-coliseu-muted">
                        {a.plano ?? "Sem plano"}
                      </span>
                    </span>

                    {financeiro && (
                      <span className="shrink-0 text-xs font-semibold tabular-nums">
                        {a.mensal == null ? "-" : `${reais(a.mensal)}/mês`}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {resumo.inadimplentes > painel.inadimplentes.length && (
              <p className="mt-3 text-xs text-coliseu-muted">
                Mostrando {painel.inadimplentes.length} de {resumo.inadimplentes}.
              </p>
            )}
          </Panel>

          <Panel title="Aniversariantes do mês">
            {aniversariantes.length === 0 ? (
              <p className="py-2 text-sm text-coliseu-muted">Nenhum aniversariante neste mês.</p>
            ) : (
              <ul className="max-h-72 divide-y divide-coliseu-border overflow-y-auto">
                {aniversariantes.map((a) => (
                  <li
                    key={a.id}
                    className={`flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 ${a.dia < diaHoje ? "text-coliseu-muted" : ""}`}
                  >
                    <span className="truncate text-sm font-semibold">{a.nome}</span>
                    {a.dia === diaHoje ? (
                      <span className="shrink-0 rounded-md bg-coliseu-warn-light px-2 py-1 text-xs font-bold text-coliseu-warn">
                        É hoje
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs tabular-nums text-coliseu-muted">
                        dia {a.dia}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Alunos e aulas */}
        <h2 className="letreiro pt-6 text-3xl uppercase">Alunos e aulas</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Alunos ativos"
            value={<Contagem valor={resumo.ativos} formato={(n) => String(Math.round(n))} />}
            description={plural(resumo.inativos, "inativo", "inativos")}
          />
          <StatCard
            label="Novos em 30 dias"
            value={<Contagem valor={resumo.novos_30_dias} formato={(n) => String(Math.round(n))} />}
            description="Cadastros recentes"
          />
          <StatCard
            label="Aulas desta semana"
            value={<Contagem valor={semana.geradas} formato={(n) => String(Math.round(n))} />}
            description={`${plural(semana.canceladas, "cancelada", "canceladas")} · ${plural(semana.substituicoes, "substituição", "substituições")}`}
          />
        </div>

        <div className={colunas}>
          {!exibida && (
            <Panel title="Alunos por modalidade">
              <Barras
                itens={[...painel.modalidades]
                  .sort((a, b) => b.alunos - a.alunos)
                  .map((m) => ({
                    rotulo: m.nome,
                    valor: m.alunos,
                    texto: `${plural(m.alunos, "aluno", "alunos")} · ${plural(m.aulas, "aula", "aulas")}/sem`,
                  }))}
              />
            </Panel>
          )}

          <Panel title="Aulas por professor na grade">
            <Barras
              itens={painel.professores.map((p) => ({
                rotulo: p.nome,
                valor: p.aulas,
                texto: `${plural(p.aulas, "aula", "aulas")}/sem`,
              }))}
            />

            {semProfessor > 0 && (
              <div className="mt-5 rounded-lg bg-coliseu-warn-light p-3">
                <p className="text-sm font-semibold text-coliseu-warn">
                  {semProfessor} de {plural(painel.total_aulas, "horário", "horários")} sem professor fixo
                </p>
                <ul className="mt-1.5 max-h-32 space-y-1 overflow-y-auto text-xs">
                  {painel.aulas_sem_professor.map((a) => (
                    <li key={`${a.dia}-${a.horario}-${a.modalidade}`}>
                      {DIAS[a.dia - 1]}, {a.horario.slice(0, 5)} · {a.modalidade}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>

          {financeiro && (
            <Panel title="Situação dos pagamentos">
              <Rosca
                vazio="Nenhum aluno ativo."
                centro={porcento(emDia, pagantes)}
                legenda="em dia"
                itens={[
                  { rotulo: "Em dia", valor: emDia, texto: plural(emDia, "aluno", "alunos"), cor: "#3987e5" },
                  { rotulo: "Pagamento pendente", valor: resumo.sem_pagamento, texto: plural(resumo.sem_pagamento, "aluno", "alunos"), cor: "#d9364a" },
                  { rotulo: "Wellhub e TotalPass", valor: parceiros, texto: plural(parceiros, "aluno", "alunos"), cor: "#c98500" },
                ]}
              />
            </Panel>
          )}

          <Panel title={financeiro ? "Receita mensal prevista por período do plano" : "Alunos por período do plano"}>
            <Colunas
              titulo="Período do plano"
              categorias={painel.periodos.map((p) => PERIODOS[p.meses] ?? `${p.meses} meses`)}
              series={[
                {
                  nome: financeiro ? "Receita prevista" : "Alunos",
                  cor: COR.unica,
                  valores: painel.periodos.map((p) => (financeiro ? p.receita ?? 0 : p.alunos)),
                },
              ]}
              formato={(n) => (financeiro ? reais(n) : plural(n, "aluno", "alunos"))}
              curto={financeiro ? milhares : String}
            />
          </Panel>
        </div>

        {/* Caixa */}
        {financeiro && (
          <>
            <h2 className="letreiro pt-6 text-3xl uppercase">Entradas</h2>

            <div className={colunas}>
              <Panel title="Recebido no mês por forma">
                <Faixa
                  itens={(painel.formas ?? []).map((f) => ({
                    rotulo: PAGAMENTOS[f.forma] ?? f.forma,
                    valor: f.valor,
                    texto: `${reais(f.valor)} · ${plural(f.quantidade, "lançamento", "lançamentos")}`,
                    cor: corFixa(FORMAS.indexOf(f.forma)),
                  }))}
                />
                <p className="mt-5 text-sm text-coliseu-muted">
                  Ticket médio previsto:{" "}
                  <strong className="text-coliseu-text">
                    {reais(resumo.com_plano ? receita / resumo.com_plano : 0)}
                  </strong>{" "}
                  por aluno
                </p>
              </Panel>

              <Panel title="Últimos pagamentos">
                {(painel.ultimos ?? []).length === 0 ? (
                  <p className="py-2 text-sm text-coliseu-muted">Nenhum pagamento registrado.</p>
                ) : (
                  <ul className="divide-y divide-coliseu-border">
                    {(painel.ultimos ?? []).map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{p.aluno}</span>
                          <span className="mt-0.5 block text-xs text-coliseu-muted">
                            {br(p.data)} · {PAGAMENTOS[p.forma] ?? p.forma}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold tabular-nums">{reais(p.valor)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </>
        )}

        {/* Eventos e vendas */}
        {financeiro && !exibida && (erroExtras || extras) && (
          <>
            <div className="pt-6">
              <h2 className="letreiro text-3xl uppercase">Vendas e eventos</h2>
              <p className="mt-1.5 text-sm text-coliseu-muted">
                Separados das mensalidades: não entram na receita nem no recebido acima.
              </p>
            </div>

            {erroExtras && (
              <Alert message={`Não foi possível carregar eventos e vendas: ${erroExtras}`} />
            )}

            {extras?.eventos && extras.vendas && (() => {
              const ev = extras.eventos;
              const vd = extras.vendas;

              return (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      label="Vendido no mês"
                      value={reais(vd.vendido_mes)}
                      description={`${plural(vd.vendas_mes, "venda", "vendas")} · mês anterior: ${reais(vd.vendido_mes_anterior)}`}
                    />

                    <StatCard
                      label="Ticket médio das vendas"
                      value={reais(vd.vendas_mes ? vd.vendido_mes / vd.vendas_mes : 0)}
                      description="Vendas do mês, sem estornos"
                    />

                    <StatCard
                      label="Recebido em eventos"
                      value={reais(ev.recebido_mes)}
                      description={plural(ev.recebimentos_mes, "pagamento", "pagamentos")}
                    />

                    <StatCard
                      label="A receber em eventos"
                      value={reais(ev.a_receber)}
                      description={`${plural(ev.pendentes, "participante", "participantes")} sem pagar`}
                      tone={ev.pendentes > 0 ? "highlight" : "default"}
                    />
                  </div>

                  <div className={colunas}>
                    <Panel title="Próximos eventos">
                      {ev.lista.length === 0 ? (
                        <p className="py-2 text-sm text-coliseu-muted">Nenhum evento marcado.</p>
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
                                <span className={`block text-xs tabular-nums ${e.pendentes > 0 ? "text-coliseu-red-bright" : "text-coliseu-muted"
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
                    </Panel>

                    <Panel title="Mais vendidos no mês">
                      <Barras
                        itens={vd.produtos.map((p) => ({
                          rotulo: p.nome,
                          valor: p.valor,
                          texto: `${reais(p.valor)} · ${p.quantidade} un.`,
                        }))}
                      />
                    </Panel>

                    <Panel title="Vendas do mês por forma">
                      <Faixa
                        itens={vd.formas.map((f) => ({
                          rotulo: PAGAMENTOS[f.forma] ?? f.forma,
                          valor: f.valor,
                          texto: `${reais(f.valor)} · ${plural(f.quantidade, "venda", "vendas")}`,
                          cor: corFixa(FORMAS.indexOf(f.forma)),
                        }))}
                      />
                    </Panel>
                  </div>
                </>
              );
            })()}
          </>
        )}
      </div>
    </section>
  );
}
