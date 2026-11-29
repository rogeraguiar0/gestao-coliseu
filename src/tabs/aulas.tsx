import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Aula = {
  id: string;
  modalidade_id: string;
  dia_semana: number; // 1 = segunda ... 6 = sábado
  horario: string; // "07:00:00"
  professor_id: string | null; // professor padrão
  modalidades: { nome: string };
};
type Professor = { id: string; nome: string; ativo: boolean };
type Vinculo = { professor_id: string; modalidade_id: string };
type Escala = { aula_id: string; professor_id: string | null; cancelada: boolean };

type Dados = {
  semana: string | null; // null = grade padrão
  aulas: Aula[];
  professores: Professor[];
  vinculos: Vinculo[];
  escala: Escala[];
};

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const bordaModalidade: Record<string, string> = {
  Funcional: "border-green-600",
  "Muay Thai": "border-red-600",
  "Jiu-Jitsu": "border-blue-600"
}

// Datas no fuso local (toISOString usa UTC e pode trocar o dia)
const paraISO = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

const somarDias = (iso: string, n: number) => {
  const [a, m, d] = iso.split("-").map(Number);
  return paraISO(new Date(a, m - 1, d + n));
};

const diaMes = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");

// Segunda-feira desta semana (no domingo, a próxima)
const segundaAtual = () => {
  const hoje = new Date();
  const dia = hoje.getDay();
  return somarDias(paraISO(hoje), dia === 0 ? 1 : 1 - dia);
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
    supabase.from("professores").select("id, nome, ativo").order("nome"),
    supabase.from("professor_modalidades").select("professor_id, modalidade_id"),
    semana
      ? supabase
        .from("escala_semanal")
        .select("aula_id, professor_id, cancelada")
        .gte("data", semana)
        .lte("data", somarDias(semana, 5))
      : Promise.resolve({ data: [], error: null }),
  ]);

  const erro = aulas.error ?? professores.error ?? vinculos.error ?? escala.error;
  if (erro) throw erro;

  return {
    semana,
    aulas: aulas.data as unknown as Aula[],
    professores: professores.data as Professor[],
    vinculos: vinculos.data as Vinculo[],
    escala: escala.data as Escala[],
  };
}

export default function AulaTab() {
  const [semana, setSemana] = useState<string | null>(null);
  const [dados, setDados] = useState<Dados | null>(null);
  const [alteracoes, setAlteracoes] = useState<Record<string, string | null>>({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState(""); // id da modalidade; vazio = todas
  // no celular aparece um dia por vez; começa em hoje (domingo mostra segunda)
  const [diaCelular, setDiaCelular] = useState(() => new Date().getDay() || 1);

  const total = Object.keys(alteracoes).length;
  const editando = total > 0;

  useEffect(() => {
    let ignorar = false; // descarta respostas de uma semana que já saiu da tela
    setErro("");
    buscarDados(semana)
      .then((d) => !ignorar && setDados(d))
      .catch((e) => !ignorar && setErro(e.message));
    return () => {
      ignorar = true;
    };
  }, [semana]);

  // avisa antes de fechar ou recarregar a página com alterações pendentes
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
      p_mudancas: Object.entries(alteracoes).map(([aula_id, professor_id]) => ({
        aula_id,
        professor_id,
      })),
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
        setErro("Salvo, mas não foi possível recarregar. Atualize a página.");
      }
    }
    setSalvando(false);
  }

  const pronto = dados !== null && dados.semana === semana;

  // professor gravado no banco para a visão atual
  function salvo(aula: Aula) {
    if (!semana) return aula.professor_id;
    const item = dados!.escala.find((e) => e.aula_id === aula.id);
    if (item) return item.professor_id;
    // semana ainda não gerada: mostra o padrão
    const padrao = dados!.professores.find((p) => p.id === aula.professor_id);
    return padrao?.ativo ? padrao.id : null;
  }

  // o que aparece no select (alteração pendente tem prioridade)
  const atual = (aula: Aula) =>
    aula.id in alteracoes ? alteracoes[aula.id] : salvo(aula);

  const cancelada = (aula: Aula) =>
    !!semana && dados!.escala.some((e) => e.aula_id === aula.id && e.cancelada);

  function alterar(aula: Aula, valor: string) {
    const novo = valor || null;
    setAlteracoes((antes) => {
      const depois = { ...antes };
      // voltar ao valor original remove a alteração
      if (novo === salvo(aula)) delete depois[aula.id];
      else depois[aula.id] = novo;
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
          (v) => v.professor_id === p.id && v.modalidade_id === aula.modalidade_id
        )
    );
    const padrao = aptos.find((p) => p.id === aula.professor_id);
    const opcoes = padrao ? [padrao, ...aptos.filter((p) => p !== padrao)] : aptos;
    // mantém visível quem já está gravado, mesmo que não esteja mais apto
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

    const semProfessor = <option value="">A definir</option>;

    return (
      <select
        aria-label={`Professor de ${aula.modalidades.nome}, ${DIAS[aula.dia_semana - 1]
          } ${aula.horario.slice(0, 5)}`}
        value={valor ?? ""}
        disabled={salvando}
        onChange={(e) => alterar(aula, e.target.value)}
        className={`mt-1 w-full cursor-pointer border bg-white py-1 text-xs outline-none focus:border-black ${aula.id in alteracoes
          ? "border-red-600 font-semibold text-red-600"
          : "border-neutral-200 text-neutral-600"
          }`}
      >
        {!padrao && semProfessor}
        {opcoes.map((p) => (
          <option key={p.id} value={p.id} disabled={ocupado(p.id)}>
            {p.nome}
            {p === padrao ? " (padrão)" : ""}
            {ocupado(p.id) ? " (ocupado)" : ""}
          </option>
        ))}
        {fora && <option value={fora.id}>{fora.nome} (indisponível)</option>}
        {padrao && semProfessor}
      </select>
    );
  }

  // o filtro só muda o que aparece; conflitos e salvamento usam todas as aulas
  const visiveis = pronto
    ? dados.aulas.filter((a) => !filtro || a.modalidade_id === filtro)
    : [];
  const horarios = [...new Set(visiveis.map((a) => a.horario))].sort();
  const modalidades = pronto
    ? [...new Map(dados.aulas.map((a) => [a.modalidade_id, a.modalidades.nome]))].sort(
      (a, b) => a[1].localeCompare(b[1])
    )
    : [];
  // dias com alteração ainda não salva (marcados no seletor do celular)
  const diasAlterados = new Set(
    pronto
      ? dados.aulas.filter((a) => a.id in alteracoes).map((a) => a.dia_semana)
      : []
  );
  const temAulaNoDia = (horario?: string) =>
    visiveis.some(
      (a) => a.dia_semana === diaCelular && (!horario || a.horario === horario)
    );
  const outroDia = (i: number) => (i + 1 === diaCelular ? "" : "max-md:hidden");
  const botaoAba = (ativa: boolean) =>
    `whitespace-nowrap border-b-2 pb-1 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${ativa ? "border-red-600 font-semibold" : "border-transparent text-neutral-500"
    }`;

  return (
    <section className="w-full min-w-0">
      <header className="mb-6">
        <h2 className="text-xl font-semibold">Aulas</h2>
        <nav className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button className={botaoAba(!semana)} disabled={editando}
            onClick={() => setSemana(null)}>
            Grade padrão
          </button>
          <button className={botaoAba(!!semana)} disabled={editando}
            onClick={() => setSemana(semana ?? segundaAtual())}>
            Semana
          </button>
          {semana && (
            <div className="flex w-full items-center justify-between gap-3 text-sm sm:ml-auto sm:w-auto">
              <button aria-label="Semana anterior" disabled={editando}
                className="px-3 py-1 disabled:opacity-30"
                onClick={() => setSemana(somarDias(semana, -7))}>
                ‹
              </button>
              <span>{diaMes(semana)} a {diaMes(somarDias(semana, 5))}</span>
              <button aria-label="Próxima semana" disabled={editando}
                className="px-3 py-1 disabled:opacity-30"
                onClick={() => setSemana(somarDias(semana, 7))}>
                ›
              </button>
            </div>
          )}
        </nav>
      </header>

      {erro && (
        <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">
          {erro}
        </p>
      )}

      {pronto && (
        <div role="group" aria-label="Filtrar por modalidade" className="mb-4 flex flex-wrap gap-2">
          {[["", "Todas"], ...modalidades].map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filtro === id}
              onClick={() => setFiltro(id)}
              className={`border px-3 py-1 text-xs ${filtro === id
                ? "border-black bg-black text-white"
                : "border-neutral-300 text-neutral-600 hover:border-red-600 hover:text-red-600"
                }`}
            >
              {nome}
            </button>
          ))}
        </div>
      )}

      {!pronto ? (
        !erro && <p className="text-sm text-neutral-500">Carregando aulas...</p>
      ) : (
        <div className="overflow-x-auto">
          {/* Celular: escolha do dia */}
          <div role="group" aria-label="Escolher o dia" className="mb-3 grid grid-cols-6 gap-1 md:hidden">
            {DIAS.map((dia, i) => (
              <button
                key={dia}
                type="button"
                aria-label={diasAlterados.has(i + 1) ? `${dia}, com alterações` : dia}
                aria-pressed={diaCelular === i + 1}
                onClick={() => setDiaCelular(i + 1)}
                className={`relative border py-2 text-xs ${diaCelular === i + 1
                  ? "border-black bg-black text-white"
                  : "border-neutral-300 text-neutral-600"
                  }`}
              >
                {dia.slice(0, 3)}
                {semana && (
                  <span className="block text-[10px] opacity-70">
                    {diaMes(somarDias(semana, i))}
                  </span>
                )}
                {diasAlterados.has(i + 1) && (
                  <span className="absolute right-1 top-1 size-1.5 rounded-full bg-red-600" />
                )}
              </button>
            ))}
          </div>

          <table className="w-full table-fixed border-collapse text-left md:min-w-190">
            <thead>
              <tr className="border-b border-black">
                <th className="w-16 py-2 text-xs font-medium uppercase">Hora</th>
                {DIAS.map((dia, i) => (
                  <th key={dia} className={`px-1 py-2 text-xs font-medium uppercase ${outroDia(i)}`}>
                    {dia}
                    {semana && (
                      <span className="block font-normal text-neutral-400">
                        {diaMes(somarDias(semana, i))}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {horarios.map((horario) => (
                <tr key={horario} className={`border-b border-neutral-200 align-top ${temAulaNoDia(horario) ? "" : "max-md:hidden"
                  }`}>
                  <th className="py-3 text-sm font-semibold">{horario.slice(0, 5)}</th>
                  {DIAS.map((dia, i) => (
                    <td key={dia} className={`space-y-3 px-1 py-2 ${outroDia(i)}`}>
                      {visiveis
                        .filter((a) => a.horario === horario && a.dia_semana === i + 1)
                        .map((a) => (
                          <div key={a.id} className={`border-l-2 ${bordaModalidade[a.modalidades.nome]} pl-2`}>
                            <p className="text-sm font-medium">{a.modalidades.nome}</p>
                            {cancelada(a) ? (
                              <p className="text-xs text-red-600">Cancelada</p>
                            ) : (
                              seletor(a)
                            )}
                          </div>
                        ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!temAulaNoDia() && (
            <p className="py-4 text-sm text-neutral-500 md:hidden">Sem aulas neste dia.</p>
          )}
        </div>
      )}

      {editando && (
        <div className="sticky bottom-4 mt-4 flex flex-wrap items-center gap-3 border border-black bg-white p-3 shadow-lg">
          <p className="w-full text-sm sm:w-auto">
            <strong className="text-red-600">Modo de edição</strong> · {total}{" "}
            {total === 1 ? "alteração" : "alterações"}
            {semana ? " nesta semana" : " na grade padrão"}
          </p>
          <button disabled={salvando} className="ml-auto px-4 py-2 text-sm"
            onClick={() => { setAlteracoes({}); setErro(""); }}>
            Descartar
          </button>
          <button disabled={salvando} onClick={salvar}
            className="bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      )}
    </section>
  );
}