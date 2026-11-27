import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Painel = {
  resumo: {
    ativos: number; inativos: number; novos_30_dias: number; inadimplentes: number;
    sem_plano: number; com_plano: number; receita: number; receita_em_risco: number;
  };
  modalidades: { nome: string; alunos: number; aulas: number }[];
  periodos: { meses: number; alunos: number; receita: number }[];
  pagamentos: { forma: string; alunos: number }[];
  professores: { nome: string; aulas: number }[];
  total_aulas: number;
  aulas_sem_professor: { dia: number; horario: string; modalidade: string }[];
  semana: {
    inicio: string; geradas: number; canceladas: number;
    sem_professor: number; substituicoes: number;
  };
  inadimplentes: { id: string; nome: string; plano: string | null; mensal: number | null }[];
  aniversariantes: { id: string; nome: string; dia: number }[];
};

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const PERIODOS: Record<number, string> = {
  1: "Mensal", 3: "Trimestral", 6: "Semestral", 12: "Anual",
};
const PAGAMENTOS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito",
};

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const porcento = (parte: number, todo: number) =>
  todo ? `${Math.round((parte / todo) * 100)}%` : "0%";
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

export default function Dashboard() {
  const [painel, setPainel] = useState<Painel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data, error } = await supabase.rpc("painel_gestao");
    if (error) setErro(error.message);
    else setPainel(data as unknown as Painel);
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  if (!painel) {
    return (
      <div className="p-6 text-sm">
        {erro ? (
          <>
            <p role="alert" className="mb-2 text-red-600">{erro}</p>
            <button className="underline" onClick={carregar}>Tentar de novo</button>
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
    <section aria-busy={carregando} className="w-full flex flex-col gap-4">
      <header className="flex items-end justify-between gap-4 pb-2">
        <div>
          <h2 className="text-xl font-semibold">Dados analíticos</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
        </div>
        <button disabled={carregando} onClick={carregar}
          className="border border-black px-4 py-2 text-sm hover:bg-black hover:text-white disabled:opacity-50">
          {carregando ? "Atualizando..." : "Atualizar"}
        </button>
      </header>

      {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
        <Indicador titulo="Alunos ativos" valor={String(resumo.ativos)}
          detalhe={`${resumo.novos_30_dias} cadastrados em 30 dias · ${plural(resumo.inativos, "inativo", "inativos")}`} />
        <Indicador titulo="Receita mensal prevista" valor={reais(resumo.receita)}
          detalhe={`Ticket médio: ${reais(resumo.com_plano ? resumo.receita / resumo.com_plano : 0)}`} />
        <Indicador titulo="Inadimplência" valor={porcento(resumo.inadimplentes, resumo.ativos)}
          detalhe={`${plural(resumo.inadimplentes, "aluno", "alunos")} · ${reais(resumo.receita_em_risco)}/mês em risco`}
          alerta={resumo.inadimplentes > 0} />
        <Indicador titulo="Grade com professor" valor={`${comProfessor}/${painel.total_aulas}`}
          detalhe={semProfessor ? `${plural(semProfessor, "aula", "aulas")} sem professor` : "Grade completa"}
          alerta={semProfessor > 0} />
      </div>

      <div className={colunas}>
        <Bloco titulo="Alunos por modalidade">
          <Barras itens={painel.modalidades.map((m) => ({
            rotulo: m.nome,
            valor: m.alunos,
            texto: `${plural(m.alunos, "aluno", "alunos")} · ${plural(m.aulas, "aula", "aulas")}/sem`,
          }))} />
        </Bloco>
        <Bloco titulo="Receita mensal por período do plano">
          <Barras itens={painel.periodos.map((p) => ({
            rotulo: PERIODOS[p.meses],
            valor: p.receita,
            texto: `${reais(p.receita)} · ${plural(p.alunos, "aluno", "alunos")}`,
          }))} />
        </Bloco>
        <Bloco titulo="Aulas por professor na grade padrão">
          <Barras itens={painel.professores.map((p) => ({
            rotulo: p.nome,
            valor: p.aulas,
            texto: `${plural(p.aulas, "aula", "aulas")}/sem`,
          }))} />
        </Bloco>
        <Bloco titulo="Forma de pagamento">
          <Barras itens={painel.pagamentos.map((p) => ({
            rotulo: PAGAMENTOS[p.forma] ?? p.forma,
            valor: p.alunos,
            texto: `${plural(p.alunos, "aluno", "alunos")} · ${porcento(p.alunos, resumo.ativos)}`,
          }))} />
        </Bloco>
      </div>

      <div className={colunas}>
        <Bloco titulo="Cobranças pendentes">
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
                  <span className="shrink-0">{a.mensal === null ? "-" : `${reais(a.mensal)}/mês`}</span>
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
              {plural(resumo.sem_plano, "aluno ativo", "alunos ativos")} sem plano, fora da receita.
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
    </section>
  );
}