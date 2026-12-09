
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertCircle,
  Save,
  Undo2,
  Dumbbell,
  XCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";

import PageHeader from "../components/ui/pageHeader";
import SectionCard from "../components/ui/sectionCard";

type Aula = {
  id: string;
  modalidade_id: string;
  dia_semana: number;
  horario: string;
  professor_id: string | null;
  modalidades: { nome: string };
};

type Professor = {
  id: string;
  nome: string;
  ativo: boolean;
};

type Vinculo = {
  professor_id: string;
  modalidade_id: string;
};

type Escala = {
  aula_id: string;
  professor_id: string | null;
  cancelada: boolean;
};

type Dados = {
  semana: string | null;
  aulas: Aula[];
  professores: Professor[];
  vinculos: Vinculo[];
  escala: Escala[];
};

const DIAS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

const CORES_MODALIDADE: Record<string, string> = {
  Funcional: "border-l-emerald-500 bg-emerald-50/50",
  "Muay Thai": "border-l-red-500 bg-red-50/50",
  "Jiu-Jitsu": "border-l-blue-500 bg-blue-50/50",
};

const DOT_MODALIDADE: Record<string, string> = {
  Funcional: "bg-emerald-500",
  "Muay Thai": "bg-red-500",
  "Jiu-Jitsu": "bg-blue-500",
};

const paraISO = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

const somarDias = (iso: string, n: number) => {
  const [a, m, d] = iso.split("-").map(Number);
  return paraISO(new Date(a, m - 1, d + n));
};

const diaMes = (iso: string) =>
  iso.split("-").reverse().slice(0, 2).join("/");

const segundaAtual = () => {
  const hoje = new Date();
  const dia = hoje.getDay();

  return somarDias(
    paraISO(hoje),
    dia === 0 ? 1 : 1 - dia
  );
};

async function buscarDados(semana: string | null): Promise<Dados> {
  const [aulas, professores, vinculos, escala] = await Promise.all([
    supabase
      .from("aulas")
      .select(
        `id, modalidade_id, dia_semana, horario, professor_id,
         modalidades!aulas_modalidade_id_fkey (nome)`
      )
      .eq("ativo", true)
      .order("horario"),

    supabase
      .from("professores")
      .select("id, nome, ativo")
      .order("nome"),

    supabase
      .from("professor_modalidades")
      .select("professor_id, modalidade_id"),

    semana
      ? supabase
        .from("escala_semanal")
        .select("aula_id, professor_id, cancelada")
        .gte("data", semana)
        .lte("data", somarDias(semana, 5))
      : Promise.resolve({ data: [], error: null }),
  ]);

  const erro =
    aulas.error ??
    professores.error ??
    vinculos.error ??
    escala.error;

  if (erro) throw erro;

  return {
    semana,
    aulas: aulas.data as unknown as Aula[],
    professores: professores.data as Professor[],
    vinculos: vinculos.data as Vinculo[],
    escala: escala.data as Escala[],
  };
}

const BOTAO_ABA =
  "rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-4 py-2.5 text-sm font-medium text-coliseu-muted transition hover:bg-neutral-50 hover:text-coliseu-text disabled:cursor-not-allowed disabled:opacity-50";

function FeedbackErro({ mensagem }: { mensagem: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <p className="min-w-0">{mensagem}</p>
    </div>
  );
}

function Legenda() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-coliseu-muted">
        Modalidades
      </span>

      {["Funcional", "Muay Thai", "Jiu-Jitsu"].map((nome) => (
        <span
          key={nome}
          className="flex items-center gap-1.5 text-xs text-coliseu-muted"
        >
          <span
            className={`size-2 rounded-full ${DOT_MODALIDADE[nome]
              }`}
          />
          {nome}
        </span>
      ))}
    </div>
  );
}

export default function AulaTab() {
  const [semana, setSemana] = useState<string | null>(null);
  const [dados, setDados] = useState<Dados | null>(null);

  const [alteracoes, setAlteracoes] = useState<
    Record<string, string | null>
  >({});

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState("");

  const [diaCelular, setDiaCelular] = useState(
    () => new Date().getDay() || 1
  );

  const total = Object.keys(alteracoes).length;
  const editando = total > 0;

  useEffect(() => {
    let ignorar = false;

    setErro("");

    buscarDados(semana)
      .then((d) => {
        if (!ignorar) setDados(d);
      })
      .catch((e) => {
        if (!ignorar) setErro(e.message);
      });

    return () => {
      ignorar = true;
    };
  }, [semana]);

  // Protege alterações pendentes contra fechamento ou recarga da página.
  useEffect(() => {
    if (!editando) return;

    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();

    window.addEventListener("beforeunload", avisar);

    return () => window.removeEventListener("beforeunload", avisar);
  }, [editando]);

  async function salvar() {
    setSalvando(true);
    setErro("");

    const { error } = await supabase.rpc("salvar_professores", {
      p_segunda: semana ?? undefined,
      p_mudancas: Object.entries(alteracoes).map(
        ([aula_id, professor_id]) => ({
          aula_id,
          professor_id,
        })
      ),
    });

    if (error) {
      setErro(
        /sem_conflito|dia_semana_horario/.test(error.message)
          ? "Um professor ficou com duas aulas no mesmo dia e horário."
          : error.message
      );
    } else {
      try {
        setDados(await buscarDados(semana));
        setAlteracoes({});
      } catch {
        setAlteracoes({});
        setDados(null);

        setErro(
          "Salvo, mas não foi possível recarregar. Atualize a página."
        );
      }
    }

    setSalvando(false);
  }

  const pronto = dados !== null && dados.semana === semana;

  function salvo(aula: Aula) {
    if (!semana) return aula.professor_id;

    const item = dados!.escala.find(
      (e) => e.aula_id === aula.id
    );

    if (item) return item.professor_id;

    const padrao = dados!.professores.find(
      (p) => p.id === aula.professor_id
    );

    return padrao?.ativo ? padrao.id : null;
  }

  const atual = (aula: Aula) =>
    aula.id in alteracoes
      ? alteracoes[aula.id]
      : salvo(aula);

  const cancelada = (aula: Aula) =>
    !!semana &&
    dados!.escala.some(
      (e) => e.aula_id === aula.id && e.cancelada
    );

  function alterar(aula: Aula, valor: string) {
    const novo = valor || null;

    setAlteracoes((antes) => {
      const depois = { ...antes };

      if (novo === salvo(aula)) {
        delete depois[aula.id];
      } else {
        depois[aula.id] = novo;
      }

      return depois;
    });

    setErro("");
  }

  function seletor(aula: Aula) {
    const valor = atual(aula);

    const aptos = dados!.professores.filter(
      (p) =>
        p.ativo &&
        dados!.vinculos.some(
          (v) =>
            v.professor_id === p.id &&
            v.modalidade_id === aula.modalidade_id
        )
    );

    const padrao = aptos.find(
      (p) => p.id === aula.professor_id
    );

    const opcoes = padrao
      ? [padrao, ...aptos.filter((p) => p !== padrao)]
      : aptos;

    // Mantém visível quem já está gravado, mesmo que não esteja mais apto.
    const fora = dados!.professores.find(
      (p) => p.id === valor && !opcoes.includes(p)
    );

    const ocupado = (id: string) =>
      dados!.aulas.some(
        (o) =>
          o.id !== aula.id &&
          o.dia_semana === aula.dia_semana &&
          o.horario === aula.horario &&
          !cancelada(o) &&
          atual(o) === id
      );

    return (
      <select
        aria-label={`Professor de ${aula.modalidades.nome}, ${DIAS[aula.dia_semana - 1]
          } ${aula.horario.slice(0, 5)}`}
        value={valor ?? ""}
        disabled={salvando}
        onChange={(e) => alterar(aula, e.target.value)}
        className={`mt-2 w-full min-w-0 rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-coliseu-red/10 ${aula.id in alteracoes
            ? "border-coliseu-red/40 bg-coliseu-red-light font-medium text-coliseu-red"
            : "border-coliseu-border bg-coliseu-surface text-coliseu-text hover:border-neutral-300"
          }`}
      >
        {!padrao && <option value="">A definir</option>}

        {opcoes.map((p) => (
          <option
            key={p.id}
            value={p.id}
            disabled={ocupado(p.id)}
          >
            {p.nome}
            {p === padrao ? " (padrão)" : ""}
            {ocupado(p.id) ? " (ocupado)" : ""}
          </option>
        ))}

        {fora && (
          <option value={fora.id}>
            {fora.nome} (indisponível)
          </option>
        )}

        {padrao && <option value="">A definir</option>}
      </select>
    );
  }

  // O filtro altera apenas a visualização.
  // Conflitos e salvamento continuam considerando todas as aulas.
  const visiveis = pronto
    ? dados.aulas.filter(
      (a) => !filtro || a.modalidade_id === filtro
    )
    : [];

  const horarios = [
    ...new Set(visiveis.map((a) => a.horario)),
  ].sort();

  const modalidades = pronto
    ? Array.from(
      new Map(
        dados.aulas.map((a) => [
          a.modalidade_id,
          a.modalidades.nome,
        ])
      ).entries()
    )
      .map(([id, nome]) => ({ id, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome))
    : [];

  const diasAlterados = new Set(
    pronto
      ? dados.aulas
        .filter((a) => a.id in alteracoes)
        .map((a) => a.dia_semana)
      : []
  );

  const temAulaNoDia = (horario?: string) =>
    visiveis.some(
      (a) =>
        a.dia_semana === diaCelular &&
        (!horario || a.horario === horario)
    );

  function renderAula(aula: Aula) {
    const cor =
      CORES_MODALIDADE[aula.modalidades.nome] ??
      "border-l-neutral-400 bg-neutral-50";

    const pendente = aula.id in alteracoes;

    return (
      <div
        key={aula.id}
        className={`min-w-0 rounded-lg border border-coliseu-border border-l-4 p-3 ${cor}`}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm font-semibold text-coliseu-text">
            {aula.modalidades.nome}
          </p>

          {pendente && (
            <span className="shrink-0 rounded-full bg-coliseu-red-light px-2 py-0.5 text-[10px] font-semibold text-coliseu-red">
              Alterado
            </span>
          )}
        </div>

        {cancelada(aula) ? (
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            <XCircle size={15} />
            Aula cancelada
          </div>
        ) : (
          seletor(aula)
        )}
      </div>
    );
  }

  return (
    <section className="w-full min-w-0 space-y-6">
      {/* Cabeçalho */}
      <PageHeader
        icon={<CalendarDays size={21} />}
        title="Aulas"
        description="Grade de horários e escala de professores."
        action={
          pronto ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-coliseu-border bg-coliseu-surface px-3 py-1.5 text-xs font-medium text-coliseu-muted">
                {visiveis.length}{" "}
                {visiveis.length === 1
                  ? "aula exibida"
                  : "aulas exibidas"}
              </span>

              {editando && (
                <span className="rounded-full bg-coliseu-red-light px-3 py-1.5 text-xs font-semibold text-coliseu-red">
                  {total} pendente(s)
                </span>
              )}
            </div>
          ) : undefined
        }
      />

      {/* Navegação de visualização */}
      <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Tipo de grade"
            className="grid grid-cols-2 gap-1 rounded-lg bg-neutral-100 p-1"
          >
            <button
              type="button"
              className={`${BOTAO_ABA} ${!semana
                  ? "bg-white text-coliseu-text shadow-sm"
                  : "text-coliseu-muted hover:text-coliseu-text"
                }`}
              disabled={editando}
              onClick={() => setSemana(null)}
            >
              Grade padrão
            </button>

            <button
              type="button"
              className={`${BOTAO_ABA} ${semana
                  ? "bg-white text-coliseu-text shadow-sm"
                  : "text-coliseu-muted hover:text-coliseu-text"
                }`}
              disabled={editando}
              onClick={() => setSemana(semana ?? segundaAtual())}
            >
              Semana
            </button>
          </div>

          {semana && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-coliseu-border px-2 py-1 sm:justify-center">
              <button
                type="button"
                aria-label="Semana anterior"
                disabled={editando}
                className="flex size-9 items-center justify-center rounded-md text-coliseu-muted transition hover:bg-neutral-100 disabled:opacity-30"
                onClick={() => setSemana(somarDias(semana, -7))}
              >
                <ChevronLeft size={19} />
              </button>

              <div className="min-w-32 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-coliseu-muted">
                  Semana
                </p>

                <p className="text-sm font-semibold text-coliseu-text">
                  {diaMes(semana)} a {diaMes(somarDias(semana, 5))}
                </p>
              </div>

              <button
                type="button"
                aria-label="Próxima semana"
                disabled={editando}
                className="flex size-9 items-center justify-center rounded-md text-coliseu-muted transition hover:bg-neutral-100 disabled:opacity-30"
                onClick={() => setSemana(somarDias(semana, 7))}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          )}
        </div>

        {editando && (
          <p className="mt-3 flex items-center gap-2 text-xs text-amber-700">
            <AlertCircle size={14} />
            Finalize ou descarte as alterações antes de trocar a visualização.
          </p>
        )}
      </div>

      {/* Erro */}
      {erro && <FeedbackErro mensagem={erro} />}

      {/* Carregamento */}
      {!pronto ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-coliseu-border bg-coliseu-surface">
          {erro ? (
            <>
              <AlertCircle size={24} className="text-red-500" />
              <p className="text-sm text-coliseu-muted">
                Não foi possível carregar a grade.
              </p>
            </>
          ) : (
            <>
              <div className="size-7 animate-spin rounded-full border-2 border-neutral-200 border-t-coliseu-red" />
              <p className="text-sm text-coliseu-muted">
                Carregando aulas...
              </p>
            </>
          )}
        </div>
      ) : (
        <SectionCard
          title="Grade de horários"
          description={
            semana
              ? "Visualizando a escala de professores da semana selecionada."
              : "Visualizando os professores definidos como padrão para cada aula."
          }
        >
          {/* Filtro de modalidades */}
          <div className="mb-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-coliseu-text">
                Filtrar modalidades
              </h3>

              {filtro && (
                <button
                  type="button"
                  onClick={() => setFiltro("")}
                  className="text-xs font-medium text-coliseu-red transition hover:underline"
                >
                  Limpar filtro
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filtrar por modalidade"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                aria-pressed={filtro === ""}
                onClick={() => setFiltro("")}
                className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${filtro === ""
                    ? "border-coliseu-dark bg-coliseu-dark text-white"
                    : "border-coliseu-border bg-coliseu-surface text-coliseu-muted hover:border-coliseu-red hover:text-coliseu-red"
                  }`}
              >
                Todas
              </button>

              {modalidades.map((modalidade) => (
                <button
                  key={modalidade.id}
                  type="button"
                  aria-pressed={filtro === modalidade.id}
                  onClick={() => setFiltro(modalidade.id)}
                  className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${filtro === modalidade.id
                      ? "border-coliseu-dark bg-coliseu-dark text-white"
                      : "border-coliseu-border bg-coliseu-surface text-coliseu-muted hover:border-coliseu-red hover:text-coliseu-red"
                    }`}
                >
                  {modalidade.nome}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4 border-t border-coliseu-border pt-4">
            <Legenda />
          </div>

          {/* Nenhuma aula */}
          {horarios.length === 0 ? (
            <div className="rounded-xl border border-dashed border-coliseu-border px-4 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-neutral-100 text-coliseu-muted">
                <Dumbbell size={22} />
              </div>

              <p className="mt-3 text-sm font-semibold text-coliseu-text">
                Nenhuma aula encontrada
              </p>

              <p className="mt-1 text-xs text-coliseu-muted">
                Não existem aulas para a modalidade selecionada.
              </p>
            </div>
          ) : (
            <>
              {/* Visualização mobile */}
              <div className="space-y-4 md:hidden">
                <div>
                  <h3 className="text-sm font-semibold text-coliseu-text">
                    Dia da semana
                  </h3>
                  <p className="mt-0.5 text-xs text-coliseu-muted">
                    Selecione um dia para visualizar os horários.
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Escolher o dia"
                  className="grid grid-cols-6 gap-1.5"
                >
                  {DIAS.map((dia, i) => (
                    <button
                      key={dia}
                      type="button"
                      aria-label={
                        diasAlterados.has(i + 1)
                          ? `${dia}, com alterações`
                          : dia
                      }
                      aria-pressed={diaCelular === i + 1}
                      onClick={() => setDiaCelular(i + 1)}
                      className={`relative flex min-w-0 flex-col items-center rounded-lg border py-2 transition ${diaCelular === i + 1
                          ? "border-coliseu-red bg-coliseu-red text-white"
                          : "border-coliseu-border bg-coliseu-surface text-coliseu-muted"
                        }`}
                    >
                      <span className="text-xs font-semibold">
                        {dia.slice(0, 3)}
                      </span>

                      {semana && (
                        <span className="mt-0.5 text-[10px] opacity-75">
                          {diaMes(somarDias(semana, i))}
                        </span>
                      )}

                      {diasAlterados.has(i + 1) && (
                        <span
                          className={`absolute right-1 top-1 size-1.5 rounded-full ${diaCelular === i + 1
                              ? "bg-white"
                              : "bg-coliseu-red"
                            }`}
                        />
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between border-b border-coliseu-border pb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-coliseu-text">
                      {DIAS[diaCelular - 1]}
                    </h4>

                    {semana && (
                      <p className="mt-0.5 text-xs text-coliseu-muted">
                        {diaMes(somarDias(semana, diaCelular - 1))}
                      </p>
                    )}
                  </div>

                  <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-coliseu-muted">
                    {
                      visiveis.filter(
                        (a) => a.dia_semana === diaCelular
                      ).length
                    }{" "}
                    aulas
                  </span>
                </div>

                {temAulaNoDia() ? (
                  <div className="space-y-4">
                    {horarios.map((horario) => {
                      const aulasDoHorario = visiveis.filter(
                        (a) =>
                          a.horario === horario &&
                          a.dia_semana === diaCelular
                      );

                      if (aulasDoHorario.length === 0) return null;

                      return (
                        <div
                          key={horario}
                          className="grid grid-cols-[60px_minmax(0,1fr)] gap-3"
                        >
                          <div className="flex items-start gap-1.5 pt-3 text-coliseu-muted">
                            <Clock size={14} className="mt-0.5 shrink-0" />
                            <span className="text-xs font-semibold tabular-nums">
                              {horario.slice(0, 5)}
                            </span>
                          </div>

                          <div className="min-w-0 space-y-2">
                            {aulasDoHorario.map(renderAula)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl bg-neutral-50 px-4 py-10 text-center">
                    <CalendarDays
                      size={24}
                      className="mx-auto text-neutral-300"
                    />

                    <p className="mt-2 text-sm font-medium text-coliseu-muted">
                      Sem aulas neste dia.
                    </p>
                  </div>
                )}
              </div>

              {/* Visualização desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
                  <thead>
                    <tr className="border-b border-coliseu-border bg-neutral-50">
                      <th className="sticky left-0 z-10 w-20 bg-neutral-50 px-3 py-4 text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
                        Hora
                      </th>

                      {DIAS.map((dia, i) => (
                        <th
                          key={dia}
                          className="px-2 py-4 text-center text-xs font-semibold uppercase tracking-wide text-coliseu-muted"
                        >
                          {dia}

                          {semana && (
                            <span className="mt-1 block text-[10px] font-normal normal-case text-neutral-400">
                              {diaMes(somarDias(semana, i))}
                            </span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {horarios.map((horario) => (
                      <tr
                        key={horario}
                        className="border-b border-coliseu-border align-top last:border-0"
                      >
                        <th className="sticky left-0 z-10 bg-coliseu-surface px-3 py-4 text-sm font-bold tabular-nums text-coliseu-text">
                          {horario.slice(0, 5)}
                        </th>

                        {DIAS.map((dia, i) => {
                          const aulasDoHorario = visiveis.filter(
                            (a) =>
                              a.horario === horario &&
                              a.dia_semana === i + 1
                          );

                          return (
                            <td
                              key={dia}
                              className="min-w-0 px-2 py-2"
                            >
                              <div className="space-y-2">
                                {aulasDoHorario.map(renderAula)}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </SectionCard>
      )}

      {/* Barra de alterações pendentes */}
      {editando && (
        <div className="sticky bottom-3 z-20 rounded-xl border border-coliseu-red/20 bg-coliseu-surface p-4 shadow-xl shadow-neutral-900/10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-coliseu-red-light text-coliseu-red">
                <AlertCircle size={19} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-coliseu-text">
                  Alterações pendentes
                </p>

                <p className="text-xs text-coliseu-muted">
                  {total} {total === 1 ? "alteração" : "alterações"}{" "}
                  {semana
                    ? "nesta semana"
                    : "na grade padrão"}
                </p>
              </div>
            </div>

            <div className="flex gap-2 sm:ml-auto">
              <button
                type="button"
                disabled={salvando}
                onClick={() => {
                  setAlteracoes({});
                  setErro("");
                }}
                className={`${BOTAO_SECUNDARIO} flex-1 sm:flex-none`}
              >
                <Undo2 size={15} />
                Descartar
              </button>

              <button
                type="button"
                disabled={salvando}
                onClick={salvar}
                className={`${BOTAO_PRIMARIO} flex-1 sm:flex-none`}
              >
                {salvando ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Salvar alterações
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
