import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Painel = {
  filtros: { id: string; nome: string }[];
  resumo: {
    ativos: number; inativos: number; novos_30_dias: number; inadimplentes: number;
    sem_plano: number; com_plano: number; sem_pagamento: number;
    // só vêm para a administradora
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

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const PERIODOS: Record<number, string> = {
  1: "Mensal", 3: "Trimestral", 6: "Semestral", 12: "Anual",
};
const PAGAMENTOS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito",
};

const reais = (v: number) =>
  v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const porcento = (parte: number, todo: number) =>
  todo ? `${Math.round((parte / todo) * 100)}%` : "0%";
const br = (data: string) => data.split("-").reverse().join("/");
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Indicador(props: { titulo: string; valor: string; detalhe: string; alerta?: boolean }) {
  return (
    <div className={`border border-t-2 border-neutral-200 p-4 ${props.alerta ? "border-t-red-600" : "border-t-black"
      }`}>
      <p className="text-xs uppercase text-neutral-500">{props.titulo}</p>
      <p className="mt-1 text-2xl font-semibold">{props.valor}</p>
      <p className={`mt-1 text-xs ${props.alerta ? "text-red-600" : "text-neutral-500"}`}>
        {props.detalhe}
      </p>
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border border-neutral-200 p-4">
      <h3 className="mb-3 border-b border-black pb-2 text-xs font-medium uppercase">
        {titulo}
      </h3>
      {children}
    </div>
  );
}

function Barras({ itens }: { itens: { rotulo: string; valor: number; texto: string }[] }) {
  if (itens.length === 0) return <Vazio>Sem dados ainda.</Vazio>;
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
            <div className="h-full rounded-r bg-neutral-900"
              style={{ width: `${(i.valor / maior) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Vazio({ children }: { children: ReactNode }) {
  return <p className="text-sm text-neutral-500">{children}</p>;
}

export default function PainelGestao({ financeiro }: { financeiro: boolean }) {
  const [painel, setPainel] = useState<Painel | null>(null);
  const [modalidade, setModalidade] = useState<string | null>(null); // null = Todos
  const [extras, setExtras] = useState<Extras | null>(null);
  const [erroExtras, setErroExtras] = useState("");
  const [versao, setVersao] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  // modalidade a que os dados exibidos pertencem
  const [exibida, setExibida] = useState<string | null>(null);

  useEffect(() => {
    let ignorar = false; // descarta respostas antigas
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

  // eventos e vendas não pertencem a uma modalidade: só aparecem em "Todos"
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
      <div className="p-6 text-sm">
        {erro ? (
          <>
            <p role="alert" className="mb-2 text-red-600">{erro}</p>
            <button className="underline" onClick={atualizar}>Tentar de novo</button>
          </>
        ) : (
          <p className="text-neutral-500">Carregando dashboard...</p>
        )}
      </div>
    );
  }

  const { resumo, semana } = painel;
  const semProfessor = painel.aulas_sem_professor.length;
  const comProfessor = painel.total_aulas - semProfessor;
  const colunas = "grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4";

  return (
    <section aria-busy={carregando} className="w-full space-y-4">
      <header className="flex items-end justify-between gap-4 pb-2">
        <div>
          <h2 className="text-xl font-semibold">Dashboard</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
        </div>
        <button disabled={carregando} onClick={atualizar}
          className="border border-black px-4 py-2 text-sm hover:bg-black hover:text-white disabled:opacity-50">
          {carregando ? "Atualizando..." : "Atualizar"}
        </button>
      </header>

      <nav aria-label="Filtrar por modalidade" className="flex flex-wrap gap-2">
        {[{ id: null, nome: "Todos" }, ...painel.filtros].map((f) => (
          <button key={f.id ?? "todos"} aria-pressed={modalidade === f.id}
            onClick={() => setModalidade(f.id)}
            className={`border px-3 py-1 text-xs ${modalidade === f.id
              ? "border-black bg-black text-white"
              : "border-neutral-300 text-neutral-600 hover:border-red-600"
              }`}>
            {f.nome}
          </button>
        ))}
      </nav>

      {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}

      <div className={`space-y-4 ${carregando || modalidade !== exibida ? "opacity-50" : ""}`}>
        {exibida && financeiro && (
          <p className="text-xs text-neutral-500">
            Em planos com mais de uma modalidade, os valores mostram apenas a parte desta.
          </p>
        )}

        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          <Indicador titulo="Alunos ativos" valor={String(resumo.ativos)}
            detalhe={`${resumo.novos_30_dias} cadastrados em 30 dias · ${plural(resumo.inativos, "inativo", "inativos")}`} />
          {financeiro && (
            <Indicador titulo="Receita mensal prevista" valor={reais(resumo.receita ?? 0)}
              detalhe={`Ticket médio: ${reais(resumo.com_plano ? (resumo.receita ?? 0) / resumo.com_plano : 0)}`} />
          )}
          {financeiro && (
            <Indicador titulo="Recebido no mês" valor={reais(resumo.recebido_mes ?? 0)}
              detalhe={`${plural(resumo.lancamentos_mes ?? 0, "lançamento", "lançamentos")} · mês anterior: ${reais(resumo.recebido_mes_anterior ?? 0)}`} />
          )}
          <Indicador titulo="Pagamento pendente" valor={String(resumo.sem_pagamento)}
            detalhe={`de ${plural(resumo.ativos, "aluno ativo", "alunos ativos")}`}
            alerta={resumo.sem_pagamento > 0} />
          <Indicador titulo="Inadimplência" valor={porcento(resumo.inadimplentes, resumo.ativos)}
            detalhe={financeiro
              ? `${plural(resumo.inadimplentes, "aluno", "alunos")} · ${reais(resumo.receita_em_risco ?? 0)}/mês em risco`
              : plural(resumo.inadimplentes, "aluno", "alunos")}
            alerta={resumo.inadimplentes > 0} />
          <Indicador titulo="Grade com professor" valor={`${comProfessor}/${painel.total_aulas}`}
            detalhe={semProfessor ? `${plural(semProfessor, "aula", "aulas")} sem professor` : "Grade completa"}
            alerta={semProfessor > 0} />
        </div>

        <div className={colunas}>
          {!exibida && (
            <Bloco titulo="Alunos por modalidade">
              <Barras itens={painel.modalidades.map((m) => ({
                rotulo: m.nome,
                valor: m.alunos,
                texto: `${plural(m.alunos, "aluno", "alunos")} · ${plural(m.aulas, "aula", "aulas")}/sem`,
              }))} />
            </Bloco>
          )}
          <Bloco titulo={financeiro ? "Receita mensal prevista por período" : "Alunos por período do plano"}>
            <Barras itens={painel.periodos.map((p) => ({
              rotulo: PERIODOS[p.meses],
              valor: financeiro ? (p.receita ?? 0) : p.alunos,
              texto: financeiro
                ? `${reais(p.receita ?? 0)} · ${plural(p.alunos, "aluno", "alunos")}`
                : plural(p.alunos, "aluno", "alunos"),
            }))} />
          </Bloco>
          <Bloco titulo="Aulas por professor na grade padrão">
            <Barras itens={painel.professores.map((p) => ({
              rotulo: p.nome,
              valor: p.aulas,
              texto: `${plural(p.aulas, "aula", "aulas")}/sem`,
            }))} />
          </Bloco>
          {financeiro && (
            <Bloco titulo="Recebido no mês por forma">
              <Barras itens={(painel.formas ?? []).map((f) => ({
                rotulo: PAGAMENTOS[f.forma] ?? f.forma,
                valor: f.valor,
                texto: `${reais(f.valor)} · ${plural(f.quantidade, "lançamento", "lançamentos")}`,
              }))} />
            </Bloco>
          )}
        </div>

        <div className={colunas}>
          {financeiro && (
            <Bloco titulo="Últimos pagamentos">
              {(painel.ultimos ?? []).length === 0 ? (
                <Vazio>Nenhum pagamento registrado.</Vazio>
              ) : (
                <ul className="space-y-2">
                  {(painel.ultimos ?? []).map((p) => (
                    <li key={p.id} className="flex justify-between gap-3 text-sm">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{p.aluno}</span>
                        <span className="block text-xs text-neutral-500">
                          {br(p.data)} · {PAGAMENTOS[p.forma] ?? p.forma}
                        </span>
                      </span>
                      <span className="shrink-0">{reais(p.valor)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Bloco>
          )}

          <Bloco titulo="Pagamento pendente">
            {painel.pendentes.length === 0 ? (
              <Vazio>Nenhum pagamento pendente.</Vazio>
            ) : (
              <ul className="space-y-2">
                {painel.pendentes.map((a) => (
                  <li key={a.id} className="border-l-2 border-red-600 pl-2 text-sm">
                    <span className="block truncate font-medium">{a.nome}</span>
                    <span className="block truncate text-xs text-neutral-500">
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
              <p className="mt-3 text-xs text-neutral-500">
                Mostrando {painel.pendentes.length} de {resumo.sem_pagamento}.
              </p>
            )}
          </Bloco>

          <Bloco titulo="Marcados como inadimplentes">
            {painel.inadimplentes.length === 0 ? (
              <Vazio>Nenhum aluno inadimplente.</Vazio>
            ) : (
              <ul className="space-y-2">
                {painel.inadimplentes.map((a) => (
                  <li key={a.id} className="flex justify-between gap-3 border-l-2 border-red-600 pl-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{a.nome}</span>
                      <span className="block truncate text-xs text-neutral-500">{a.plano ?? "Sem plano"}</span>
                    </span>
                    {financeiro && (
                      <span className="shrink-0">{a.mensal == null ? "-" : `${reais(a.mensal)}/mês`}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {resumo.inadimplentes > painel.inadimplentes.length && (
              <p className="mt-3 text-xs text-neutral-500">
                Mostrando os {painel.inadimplentes.length} de maior valor, de {resumo.inadimplentes}.
              </p>
            )}
            {resumo.sem_plano > 0 && (
              <p className="mt-3 text-xs text-red-600">
                {plural(resumo.sem_plano, "aluno ativo", "alunos ativos")} sem plano{financeiro ? ", fora da receita" : ""}.
              </p>
            )}
          </Bloco>

          <Bloco titulo="Aulas sem professor">
            {semProfessor === 0 ? (
              <Vazio>Todas as aulas têm professor padrão.</Vazio>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto text-sm">
                {painel.aulas_sem_professor.map((a) => (
                  <li key={`${a.dia}-${a.horario}-${a.modalidade}`} className="flex justify-between gap-3">
                    <span>{DIAS[a.dia - 1]}, {a.horario.slice(0, 5)}</span>
                    <span className="text-neutral-500">{a.modalidade}</span>
                  </li>
                ))}
              </ul>
            )}
          </Bloco>

          <Bloco titulo={`Semana de ${semana.inicio.split("-").reverse().slice(0, 2).join("/")}`}>
            {semana.geradas === 0 ? (
              <Vazio>A escala desta semana ainda não foi gerada.</Vazio>
            ) : (
              <dl className="space-y-2 text-sm">
                {[
                  ["Substituições", semana.substituicoes],
                  ["Aulas canceladas", semana.canceladas],
                  ["Aulas sem professor", semana.sem_professor],
                ].map(([rotulo, valor]) => (
                  <div key={rotulo} className="flex justify-between">
                    <dt className="text-neutral-500">{rotulo}</dt>
                    <dd className="font-semibold">{valor}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Bloco>

          <Bloco titulo="Aniversariantes do mês">
            {painel.aniversariantes.length === 0 ? (
              <Vazio>Nenhum aniversariante neste mês.</Vazio>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto text-sm">
                {painel.aniversariantes.map((a) => (
                  <li key={a.id} className="flex justify-between gap-3">
                    <span className="truncate">{a.nome}</span>
                    <span className="text-neutral-500">dia {a.dia}</span>
                  </li>
                ))}
              </ul>
            )}
          </Bloco>
        </div>

        {financeiro && !exibida && (erroExtras || extras) && (
          <div className="space-y-4 border-t border-neutral-200 pt-4">
            <div>
              <h3 className="text-sm font-semibold">Eventos e vendas</h3>
              <p className="text-xs text-neutral-500">
                Separados das mensalidades: não entram na receita nem no recebido acima.
              </p>
            </div>
            {erroExtras && (
              <p role="alert" className="text-sm text-red-600">
                Não foi possível carregar eventos e vendas: {erroExtras}
              </p>
            )}
            {extras?.eventos && extras.vendas && (() => {
              const ev = extras.eventos;
              const vd = extras.vendas;
              return (
                <>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
                    <Indicador titulo="Vendido no mês" valor={reais(vd.vendido_mes)}
                      detalhe={`${plural(vd.vendas_mes, "venda", "vendas")} · mês anterior: ${reais(vd.vendido_mes_anterior)}`} />
                    <Indicador titulo="Ticket médio das vendas"
                      valor={reais(vd.vendas_mes ? vd.vendido_mes / vd.vendas_mes : 0)}
                      detalhe="Vendas do mês, sem estornos" />
                    <Indicador titulo="Recebido em eventos (mês)" valor={reais(ev.recebido_mes)}
                      detalhe={plural(ev.recebimentos_mes, "pagamento", "pagamentos")} />
                    <Indicador titulo="A receber em eventos" valor={reais(ev.a_receber)}
                      detalhe={`${plural(ev.pendentes, "participante", "participantes")} sem pagar`}
                      alerta={ev.pendentes > 0} />
                  </div>

                  <div className={colunas}>
                    <Bloco titulo="Próximos eventos">
                      {ev.lista.length === 0 ? (
                        <Vazio>Nenhum evento marcado.</Vazio>
                      ) : (
                        <ul className="space-y-2">
                          {ev.lista.map((e) => (
                            <li key={e.id} className="flex justify-between gap-3 text-sm">
                              <span className="min-w-0">
                                <span className="block truncate font-medium">{e.titulo}</span>
                                <span className="block text-xs text-neutral-500">
                                  {br(e.data)} · {plural(e.participantes, "participante", "participantes")}
                                </span>
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="block">{reais(e.recebido)}</span>
                                <span className={`block text-xs ${e.pendentes > 0 ? "text-red-600" : "text-neutral-500"}`}>
                                  de {reais(e.esperado)}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {ev.proximos > ev.lista.length && (
                        <p className="mt-3 text-xs text-neutral-500">
                          Mostrando {ev.lista.length} de {ev.proximos}.
                        </p>
                      )}
                    </Bloco>
                    <Bloco titulo="Mais vendidos no mês">
                      <Barras itens={vd.produtos.map((p) => ({
                        rotulo: p.nome,
                        valor: p.valor,
                        texto: `${reais(p.valor)} · ${p.quantidade} un.`,
                      }))} />
                    </Bloco>
                    <Bloco titulo="Vendas do mês por forma">
                      <Barras itens={vd.formas.map((f) => ({
                        rotulo: PAGAMENTOS[f.forma] ?? f.forma,
                        valor: f.valor,
                        texto: `${reais(f.valor)} · ${plural(f.quantidade, "venda", "vendas")}`,
                      }))} />
                    </Bloco>
                  </div>
                </>
              );
            })()}
          </div>
        )}
        {financeiro && exibida && (
          <p className="text-xs text-neutral-500">
            Eventos e vendas não são divididos por modalidade; veja em "Todos".
          </p>
        )}
      </div>
    </section>
  );
}
