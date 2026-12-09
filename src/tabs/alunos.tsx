
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  GraduationCap,
  LoaderCircle,
  Plus,
  Search,
  Users,
  UserRound,
  UserRoundX,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import PageHeader from "../components/ui/pageHeader";
import SectionCard from "../components/ui/sectionCard";

type Item = { id: string; nome: string };

type Aluno = {
  id: string;
  nome: string;
  apelido: string | null;
  observacao: string | null;
  data_nascimento: string;
  cpf_mascarado: string;
  telefone: string | null;
  responsavel_nome: string | null;
  menor: boolean;
  plano_id: string | null;
  plano: string | null;
  forma_pagamento: string;
  inadimplente: boolean;
  ativo: boolean;
  modalidades: Item[];
};

type Painel = {
  resumo: {
    ativos: number;
    inativos: number;
    inadimplentes: number;
    receita_mensal?: number;
  };
  modalidades: { nome: string; total: number }[];
  total: number;
  por_pagina: number;
  alunos: Aluno[];
};

type Plano = Item & {
  inclui_funcional: boolean;
  qtd_artes: number | null;
  ativo: boolean;
  parceiro: string | null;
  nivel: string | null;
};

type Opcoes = {
  planos: Plano[];
  modalidades: (Item & { ativo: boolean; grupo: string })[];
};

type Formulario = {
  id: string | null;
  nome: string;
  apelido: string;
  observacao: string;
  data_nascimento: string;
  cpf: string;
  telefone: string;
  responsavel_nome: string;
  plano_id: string;
  forma_pagamento: string;
  inadimplente: boolean;
  modalidades: string[];
};

const NOVO: Formulario = {
  id: null,
  nome: "",
  apelido: "",
  observacao: "",
  data_nascimento: "",
  cpf: "",
  telefone: "",
  responsavel_nome: "",
  plano_id: "",
  forma_pagamento: "pix",
  inadimplente: false,
  modalidades: [],
};

const FILTROS = [
  ["ativos", "Ativos"],
  ["inadimplentes", "Inadimplentes"],
  ["inativos", "Inativos"],
  ["todos", "Todos"],
];

const PAGAMENTOS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
  parceiro: "Parceiro",
};

const PARCEIROS: Record<string, string> = {
  wellhub: "Wellhub",
  totalpass: "TotalPass",
};

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-coliseu-border bg-white px-3 py-2.5 text-sm font-normal normal-case text-coliseu-text outline-none transition placeholder:text-neutral-400 focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark focus:outline-none focus:ring-2 focus:ring-coliseu-red/20 disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-white px-4 py-2.5 text-sm font-medium text-coliseu-text transition hover:border-neutral-300 hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-neutral-200 disabled:cursor-not-allowed disabled:opacity-50";

const LABEL =
  "block text-xs font-semibold uppercase tracking-wide text-coliseu-muted";

function SecaoFormulario({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="border-b border-coliseu-border pb-3">
        <h4 className="text-sm font-semibold text-coliseu-text">
          {titulo}
        </h4>

        {descricao && (
          <p className="mt-1 text-xs font-normal normal-case text-coliseu-muted">
            {descricao}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

function Indicador({
  titulo,
  valor,
  detalhe,
  icone,
  tipo = "normal",
}: {
  titulo: string;
  valor: string | number;
  detalhe?: string;
  icone: ReactNode;
  tipo?: "normal" | "alerta" | "destaque";
}) {
  const estilos = {
    normal: {
      icon: "bg-neutral-100 text-coliseu-muted",
      valor: "text-coliseu-text",
    },
    alerta: {
      icon: "bg-red-50 text-coliseu-red",
      valor: "text-coliseu-red",
    },
    destaque: {
      icon: "bg-red-50 text-coliseu-red",
      valor: "text-coliseu-red",
    },
  };

  return (
    <div className="min-w-0 rounded-xl border border-coliseu-border bg-coliseu-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-coliseu-muted">
          {titulo}
        </p>

        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${estilos[tipo].icon}`}
        >
          {icone}
        </div>
      </div>

      <p
        className={`mt-3 break-words text-2xl font-bold tracking-tight ${estilos[tipo].valor}`}
      >
        {valor}
      </p>

      {detalhe && (
        <p className="mt-1 text-xs text-coliseu-muted">{detalhe}</p>
      )}
    </div>
  );
}

function AlertaErro({ mensagem }: { mensagem: string }) {
  if (!mensagem) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" />

      <p className="min-w-0 break-words">{mensagem}</p>
    </div>
  );
}

const formatarCpf = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1-$2");

const formatarTelefone = (v: string) => {
  let d = v.replace(/\D/g, "");

  if (v.trim().startsWith("+55") || (d.length === 13 && d.startsWith("55"))) {
    d = d.slice(2);
  }

  d = d.slice(0, 11);

  if (d.length <= 2) return d;

  const numero = d.slice(2);

  if (numero.length <= 4) {
    return `(${d.slice(0, 2)}) ${numero}`;
  }

  const corte = d.length === 11 ? 5 : 4;

  return `(${d.slice(0, 2)}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
};

function ehMenor(nascimento: string) {
  if (!nascimento) return false;

  const hoje = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");

  const corte = `${hoje.getFullYear() - 18}-${dois(
    hoje.getMonth() + 1
  )}-${dois(hoje.getDate())}`;

  return nascimento > corte;
}

const reais = (v: number) =>
  v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function mensagem(m: string) {
  if (m.includes("alunos_cpf_key")) {
    return "Já existe um aluno com esse CPF.";
  }

  if (m.includes("alunos_cpf_check")) {
    return "O CPF precisa ter 11 números.";
  }

  if (m.includes("alunos_telefone_check")) {
    return "Informe o telefone com DDD.";
  }

  return m;
}

export default function AlunosTab() {
  const [busca, setBusca] = useState("");

  const [consulta, setConsulta] = useState({
    busca: "",
    filtro: "ativos",
    pagina: 1,
  });

  const [versao, setVersao] = useState(0);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [opcoes, setOpcoes] = useState<Opcoes | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  // Aguarda a digitação parar antes de realizar a busca.
  useEffect(() => {
    const espera = setTimeout(() => {
      setConsulta((c) =>
        c.busca === busca ? c : { ...c, busca, pagina: 1 }
      );
    }, 300);

    return () => clearTimeout(espera);
  }, [busca]);

  useEffect(() => {
    let ignorar = false;

    setAtualizando(true);

    supabase
      .rpc("painel_alunos", {
        p_busca: consulta.busca,
        p_filtro: consulta.filtro,
        p_pagina: consulta.pagina,
      })
      .then(({ data, error }) => {
        if (ignorar) return;

        setAtualizando(false);

        if (error) {
          setErro(error.message);
          return;
        }

        const novo = data as unknown as Painel;

        if (novo.alunos.length === 0 && consulta.pagina > 1) {
          setConsulta((c) => ({ ...c, pagina: c.pagina - 1 }));
        } else {
          setPainel(novo);
          setErro("");
        }
      });

    return () => {
      ignorar = true;
    };
  }, [consulta, versao]);

  async function abrir(dados: Formulario) {
    setErro("");
    setOpcoes(null);
    setForm(dados);

    const [p, m] = await Promise.all([
      supabase
        .from("planos")
        .select("id, nome, inclui_funcional, qtd_artes, ativo, parceiro, nivel")
        .order("nome"),

      supabase
        .from("modalidades")
        .select("id, nome, ativo, grupo")
        .order("nome"),
    ]);

    const falha = p.error ?? m.error;

    if (falha) {
      setErro(falha.message);
      return;
    }

    setOpcoes({
      planos: p.data as Plano[],
      modalidades: m.data as Opcoes["modalidades"],
    });
  }

  const editar = (a: Aluno) =>
    abrir({
      id: a.id,
      nome: a.nome,
      apelido: a.apelido ?? "",
      observacao: a.observacao ?? "",
      data_nascimento: a.data_nascimento,
      cpf: "",
      telefone: formatarTelefone(a.telefone ?? ""),
      responsavel_nome: a.responsavel_nome ?? "",
      plano_id: a.plano_id ?? "",
      forma_pagamento: a.forma_pagamento,
      inadimplente: a.inadimplente,
      modalidades: a.modalidades.map((m) => m.id),
    });

  async function salvar(e: FormEvent) {
    e.preventDefault();

    if (!form) return;

    const digitos = form.cpf.replace(/\D/g, "").length;

    if (digitos !== 11 && !(form.id && digitos === 0)) {
      return setErro("O CPF precisa ter 11 números.");
    }

    if (form.telefone.replace(/\D/g, "").length < 10) {
      return setErro("Informe o telefone com DDD.");
    }

    const menor = ehMenor(form.data_nascimento);

    if (menor && !form.responsavel_nome.trim()) {
      return setErro("Informe o nome do responsável.");
    }

    if (form.modalidades.length === 0) {
      return setErro("Escolha ao menos uma modalidade.");
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("salvar_aluno", {
      p_id: form.id ?? undefined,
      p_nome: form.nome,
      p_apelido: form.apelido.trim() || undefined,
      p_observacao: form.observacao.trim() || undefined,
      p_data_nascimento: form.data_nascimento,
      p_cpf: form.cpf,
      p_telefone: form.telefone,
      p_responsavel_nome: menor
        ? form.responsavel_nome
        : undefined,
      p_modalidades: form.modalidades,
      p_plano_id: form.plano_id,
      p_forma_pagamento: form.forma_pagamento,
      p_inadimplente: form.inadimplente,
    });

    setOcupado(false);

    if (error) {
      return setErro(mensagem(error.message));
    }

    setForm(null);
    setOpcoes(null);
    setVersao((v) => v + 1);
  }

  async function alternarAtivo(a: Aluno) {
    if (a.ativo && !window.confirm(`Desativar ${a.nome}?`)) {
      return;
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("definir_aluno_ativo", {
      p_id: a.id,
      p_ativo: !a.ativo,
    });

    setOcupado(false);

    if (error) {
      return setErro(mensagem(error.message));
    }

    setForm(null);
    setVersao((v) => v + 1);
  }

  if (!painel) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <AlertaErro mensagem={erro} />

        {erro ? (
          <button
            type="button"
            className="text-sm font-semibold text-coliseu-red hover:underline"
            onClick={() => {
              setErro("");
              setVersao((v) => v + 1);
            }}
          >
            Tentar novamente
          </button>
        ) : (
          <div className="flex items-center gap-2 text-sm text-coliseu-muted">
            <LoaderCircle size={17} className="animate-spin" />
            Carregando alunos...
          </div>
        )}
      </div>
    );
  }

  const { resumo } = painel;

  const paginas = Math.max(
    1,
    Math.ceil(painel.total / painel.por_pagina)
  );

  const maiorTurma = Math.max(
    1,
    ...painel.modalidades.map((m) => m.total)
  );

  const plano = opcoes?.planos.find(
    (p) => p.id === form?.plano_id
  );

  const menorNoFormulario =
    !!form && ehMenor(form.data_nascimento);

  const escolhidas =
    opcoes?.modalidades.filter((m) =>
      form?.modalidades.includes(m.id)
    ) ?? [];

  const artes = escolhidas.filter(
    (m) => m.grupo === "arte_marcial"
  ).length;

  const incompativel = !plano
    ? ""
    : !plano.inclui_funcional &&
      escolhidas.some((m) => m.grupo === "funcional")
      ? "Este plano não inclui Funcional."
      : plano.qtd_artes !== null && artes > plano.qtd_artes
        ? `Este plano permite ${plano.qtd_artes} arte(s) marcial(is).`
        : "";

  const alunoCpf = painel.alunos.find((a) => a.id === form?.id);

  return (
    <section className="w-full min-w-0 space-y-6 text-coliseu-text">
      <PageHeader
        title="Alunos"
        description="Cadastro e acompanhamento dos alunos da academia."
        icon={<Users size={21} />}
        action={
          <button
            type="button"
            disabled={ocupado}
            onClick={() => abrir(NOVO)}
            className={`${BOTAO_PRIMARIO} w-full sm:w-auto`}
          >
            <Plus size={17} />
            Novo aluno
          </button>
        }
      />

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Indicador
          titulo="Alunos ativos"
          valor={resumo.ativos}
          detalhe="Matriculados atualmente"
          icone={<Users size={18} />}
        />

        <Indicador
          titulo="Inadimplentes"
          valor={resumo.inadimplentes}
          detalhe="Precisam de acompanhamento"
          icone={<AlertCircle size={18} />}
          tipo={resumo.inadimplentes > 0 ? "alerta" : "normal"}
        />

        <Indicador
          titulo="Alunos inativos"
          valor={resumo.inativos}
          detalhe="Cadastros desativados"
          icone={<UserRoundX size={18} />}
        />

        {resumo.receita_mensal !== undefined && (
          <Indicador
            titulo="Receita mensal prevista"
            valor={reais(resumo.receita_mensal)}
            detalhe="Estimativa dos planos"
            icone={<CircleDollarSign size={18} />}
            tipo="destaque"
          />
        )}
      </div>

      {/* Distribuição por modalidade */}
      <SectionCard
        title="Alunos por modalidade"
        description="Distribuição dos alunos ativos nas modalidades."
        action={
          <span className="text-xs text-coliseu-muted">
            {painel.modalidades.length} modalidades
          </span>
        }
      >
        {painel.modalidades.length === 0 ? (
          <p className="py-5 text-center text-sm text-coliseu-muted">
            Nenhuma modalidade encontrada.
          </p>
        ) : (
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {painel.modalidades.map((m) => (
              <div key={m.nome}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-coliseu-text">
                    {m.nome}
                  </span>

                  <span className="font-semibold tabular-nums text-coliseu-muted">
                    {m.total}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-coliseu-red transition-all duration-300"
                    style={{
                      width: `${(m.total / maiorTurma) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <AlertaErro mensagem={erro} />

      {/* Formulário */}
      {form && (
        <form
          key={form.id ?? "novo"}
          onSubmit={salvar}
          className="overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface"
        >
          <div className="flex flex-col gap-3 border-b border-coliseu-border bg-neutral-50/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-coliseu-red-light text-coliseu-red">
                <UserRound size={19} />
              </div>

              <div>
                <h3 className="text-base font-semibold text-coliseu-text">
                  {form.id ? "Editar aluno" : "Novo aluno"}
                </h3>

                <p className="mt-0.5 text-xs text-coliseu-muted">
                  Dados cadastrais, plano e informações complementares.
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full bg-coliseu-red-light px-3 py-1 text-xs font-semibold text-coliseu-red">
              {form.id ? "Edição de cadastro" : "Novo cadastro"}
            </span>
          </div>

          <div className="space-y-7 p-4 sm:p-5">
            {/* Dados pessoais */}
            <SecaoFormulario
              titulo="Dados pessoais"
              descricao="Informações de identificação e contato do aluno."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={`${LABEL} sm:col-span-2 lg:col-span-3`}>
                  Nome completo
                  <input
                    autoFocus
                    required
                    pattern=".*\S.*"
                    value={form.nome}
                    className={CAMPO}
                    placeholder="Nome completo do aluno"
                    onChange={(e) =>
                      setForm({ ...form, nome: e.target.value })
                    }
                  />
                </label>

                <label className={LABEL}>
                  Apelido
                  <input
                    maxLength={40}
                    value={form.apelido}
                    className={CAMPO}
                    placeholder="Nome utilizado nas aulas"
                    onChange={(e) =>
                      setForm({ ...form, apelido: e.target.value })
                    }
                  />
                </label>

                <label className={LABEL}>
                  CPF
                  <input
                    required={!form.id}
                    inputMode="numeric"
                    value={form.cpf}
                    className={CAMPO}
                    placeholder={
                      alunoCpf?.cpf_mascarado ?? "000.000.000-00"
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cpf: formatarCpf(e.target.value),
                      })
                    }
                  />

                  {form.id && (
                    <span className="mt-1.5 block text-xs font-normal normal-case text-coliseu-muted">
                      Deixe vazio para manter o CPF atual.
                    </span>
                  )}
                </label>

                <label className={LABEL}>
                  Data de nascimento
                  <input
                    type="date"
                    required
                    value={form.data_nascimento}
                    className={CAMPO}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        data_nascimento: e.target.value,
                      })
                    }
                  />
                </label>

                <label className={LABEL}>
                  {menorNoFormulario
                    ? "Telefone do responsável"
                    : "Telefone de contato"}
                  <input
                    type="tel"
                    required
                    value={form.telefone}
                    className={CAMPO}
                    placeholder="(00) 00000-0000"
                    onChange={(e) =>
                      setForm({
                        ...form,
                        telefone: formatarTelefone(e.target.value),
                      })
                    }
                  />
                </label>

                {menorNoFormulario && (
                  <label className={LABEL}>
                    Nome do responsável
                    <input
                      required
                      pattern=".*\S.*"
                      value={form.responsavel_nome}
                      className={CAMPO}
                      placeholder="Nome completo do responsável"
                      onChange={(e) =>
                        setForm({
                          ...form,
                          responsavel_nome: e.target.value,
                        })
                      }
                    />

                    <span className="mt-1.5 block text-xs font-normal normal-case text-coliseu-red">
                      Aluno menor de idade.
                    </span>
                  </label>
                )}
              </div>
            </SecaoFormulario>

            {/* Plano e pagamento */}
            <SecaoFormulario
              titulo="Plano e pagamento"
              descricao="Defina o plano contratado e a forma de pagamento."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={LABEL}>
                  Plano
                  <select
                    required
                    value={opcoes ? form.plano_id : ""}
                    className={CAMPO}
                    disabled={!opcoes}
                    onChange={(e) => {
                      const novo = opcoes?.planos.find(
                        (p) => p.id === e.target.value
                      );

                      const forma = novo?.parceiro
                        ? "parceiro"
                        : form.forma_pagamento === "parceiro"
                          ? "pix"
                          : form.forma_pagamento;

                      setForm({
                        ...form,
                        plano_id: e.target.value,
                        forma_pagamento: forma,
                      });
                    }}
                  >
                    <option value="">
                      {opcoes ? "Selecione um plano" : "Carregando..."}
                    </option>

                    {[null, "wellhub", "totalpass"].map((grupo) => {
                      const lista = (opcoes?.planos ?? []).filter(
                        (p) =>
                          p.parceiro === grupo &&
                          (p.ativo || p.id === form.plano_id)
                      );

                      if (lista.length === 0) return null;

                      const itens = lista.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome}
                          {p.ativo ? "" : " (inativo)"}
                        </option>
                      ));

                      return grupo === null ? (
                        itens
                      ) : (
                        <optgroup
                          key={grupo}
                          label={`Parceiro ${PARCEIROS[grupo]}`}
                        >
                          {itens}
                        </optgroup>
                      );
                    })}
                  </select>
                </label>

                {plano?.parceiro ? (
                  <div className="flex items-center rounded-lg border border-blue-200 bg-blue-50 p-3">
                    <div className="flex items-start gap-3">
                      <CreditCard
                        size={18}
                        className="mt-0.5 shrink-0 text-blue-700"
                      />

                      <div>
                        <p className="text-xs font-semibold text-blue-800">
                          Plano parceiro · {PARCEIROS[plano.parceiro]}
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-blue-700">
                          O aluno não paga a mensalidade diretamente na
                          academia. Os check-ins são conferidos no painel
                          da plataforma.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className={LABEL}>
                    Forma de pagamento
                    <select
                      value={form.forma_pagamento}
                      className={CAMPO}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          forma_pagamento: e.target.value,
                        })
                      }
                    >
                      {Object.entries(PAGAMENTOS)
                        .filter(([valor]) => valor !== "parceiro")
                        .map(([valor, nome]) => (
                          <option key={valor} value={valor}>
                            {nome}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </div>
            </SecaoFormulario>

            {/* Modalidades */}
            <SecaoFormulario
              titulo="Modalidades"
              descricao="Selecione as modalidades em que o aluno está matriculado."
            >
              <div className="flex flex-wrap gap-2">
                {opcoes?.modalidades
                  .filter(
                    (m) => m.ativo || form.modalidades.includes(m.id)
                  )
                  .map((m) => {
                    const marcada = form.modalidades.includes(m.id);

                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={marcada}
                        onClick={() =>
                          setForm({
                            ...form,
                            modalidades: marcada
                              ? form.modalidades.filter(
                                (id) => id !== m.id
                              )
                              : [...form.modalidades, m.id],
                          })
                        }
                        className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${marcada
                          ? "border-coliseu-red bg-coliseu-red-light text-coliseu-red"
                          : "border-coliseu-border bg-white text-coliseu-muted hover:border-coliseu-red/40 hover:text-coliseu-red"
                          }`}
                      >
                        {marcada && <Check size={15} />}
                        {m.nome}
                      </button>
                    );
                  })}
              </div>

              {incompativel && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>
                    <strong>Atenção:</strong> {incompativel}
                  </p>
                </div>
              )}

              {form.modalidades.length === 0 && (
                <p className="text-xs text-coliseu-muted">
                  Selecione ao menos uma modalidade para continuar.
                </p>
              )}
            </SecaoFormulario>

            {/* Observações e situação */}
            <SecaoFormulario
              titulo="Observações e situação"
              descricao="Informações complementares e acompanhamento financeiro."
            >
              <label className={LABEL}>
                Observações
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.observacao}
                  className={`${CAMPO} resize-y`}
                  placeholder="Graduação, lesões, pontos de atenção..."
                  onChange={(e) =>
                    setForm({
                      ...form,
                      observacao: e.target.value,
                    })
                  }
                />

                <span className="mt-1 block text-right text-xs font-normal normal-case text-coliseu-muted">
                  {form.observacao.length}/1000 caracteres
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-coliseu-border p-3 transition hover:bg-neutral-50">
                <input
                  type="checkbox"
                  checked={form.inadimplente}
                  className="mt-0.5 size-4 shrink-0 accent-coliseu-red"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      inadimplente: e.target.checked,
                    })
                  }
                />

                <div>
                  <p className="text-sm font-medium text-coliseu-text">
                    Marcar como inadimplente
                  </p>

                  <p className="mt-0.5 text-xs text-coliseu-muted">
                    Indica que o aluno possui pendências financeiras.
                  </p>
                </div>
              </label>
            </SecaoFormulario>
          </div>

          {/* Ações do formulário */}
          <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-neutral-50/70 px-4 py-4 sm:flex-row sm:justify-end sm:px-5">
            <button
              type="button"
              disabled={ocupado}
              className={BOTAO_SECUNDARIO}
              onClick={() => {
                setForm(null);
                setOpcoes(null);
                setErro("");
              }}
            >
              <X size={16} />
              Cancelar
            </button>

            <button
              type="submit"
              disabled={ocupado || !opcoes || !!incompativel}
              className={BOTAO_PRIMARIO}
            >
              {ocupado ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Check size={16} />
                  Salvar aluno
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Lista de alunos */}
      <SectionCard
        title="Cadastro de alunos"
        description="Consulte, filtre e gerencie os alunos cadastrados."
        action={
          <span className="text-xs text-coliseu-muted">
            {painel.total} {painel.total === 1 ? "registro" : "registros"}
          </span>
        }
        className="!p-0"
      >
        {/* Filtros e busca */}
        <div className="border-b border-coliseu-border px-4 pb-4 sm:px-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {FILTROS.map(([id, nome]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={consulta.filtro === id}
                  onClick={() =>
                    setConsulta((c) => ({
                      ...c,
                      filtro: id,
                      pagina: 1,
                    }))
                  }
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${consulta.filtro === id
                    ? "border-coliseu-red bg-coliseu-red text-white"
                    : "border-coliseu-border bg-white text-coliseu-muted hover:border-neutral-300 hover:bg-neutral-50"
                    }`}
                >
                  {nome}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coliseu-muted"
              />

              <input
                type="search"
                aria-label="Buscar aluno"
                placeholder="Nome, apelido ou CPF completo"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full rounded-lg border border-coliseu-border bg-white py-2.5 pl-9 pr-3 text-sm text-coliseu-text outline-none transition placeholder:text-neutral-400 focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10"
              />
            </div>
          </div>
        </div>

        {/* Resultados */}
        <div
          className={`transition-opacity ${atualizando ? "opacity-50" : "opacity-100"
            }`}
          aria-busy={atualizando}
        >
          {painel.alunos.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-neutral-100 text-coliseu-muted">
                <Search size={21} />
              </div>

              <p className="text-sm font-semibold text-coliseu-text">
                Nenhum aluno encontrado
              </p>

              <p className="mt-1 text-xs text-coliseu-muted">
                Tente alterar os filtros ou o termo de busca.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-coliseu-border">
              {painel.alunos.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-col gap-4 p-4 transition hover:bg-neutral-50/60 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex min-w-0 flex-1 gap-3">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${a.ativo
                        ? "bg-coliseu-red-light text-coliseu-red"
                        : "bg-neutral-100 text-neutral-400"
                        }`}
                    >
                      {a.nome.trim().charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* Nome e situação */}
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`break-words text-sm font-semibold ${a.ativo
                            ? "text-coliseu-text"
                            : "text-neutral-400"
                            }`}
                        >
                          {a.nome}
                        </p>

                        {a.apelido && (
                          <span className="text-xs text-coliseu-muted">
                            “{a.apelido}”
                          </span>
                        )}

                        {!a.ativo && (
                          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-neutral-500">
                            Inativo
                          </span>
                        )}

                        {a.inadimplente && (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-600">
                            Inadimplente
                          </span>
                        )}
                      </div>

                      {/* Modalidades */}
                      <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-xs text-coliseu-muted">
                        <GraduationCap
                          size={14}
                          className="shrink-0"
                        />

                        <span>
                          {a.modalidades.map((m) => m.nome).join(" · ") ||
                            "Sem modalidade"}
                        </span>
                      </div>

                      {/* Contato e responsável */}
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-coliseu-muted">
                        <span>
                          {a.telefone ? (
                            formatarTelefone(a.telefone)
                          ) : (
                            <span className="text-coliseu-red">
                              Sem telefone
                            </span>
                          )}
                        </span>

                        {a.menor && (
                          <span>
                            {a.responsavel_nome ? (
                              `Responsável: ${a.responsavel_nome}`
                            ) : (
                              <span className="text-coliseu-red">
                                Sem responsável
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Plano e pagamento */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-neutral-100 px-2 py-1 font-medium text-neutral-600">
                          {a.plano ?? "Sem plano"}
                        </span>

                        <span className="text-coliseu-muted">
                          {PAGAMENTOS[a.forma_pagamento] ??
                            a.forma_pagamento}
                        </span>
                      </div>

                      {a.observacao && (
                        <p className="mt-2 line-clamp-2 break-words text-xs italic text-coliseu-muted">
                          {a.observacao}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex items-center gap-2 border-t border-coliseu-border pt-3 lg:shrink-0 lg:border-0 lg:pt-0">
                    <button
                      type="button"
                      disabled={ocupado}
                      className={`${BOTAO_SECUNDARIO} flex-1 py-2 text-xs sm:flex-none`}
                      onClick={() => editar(a)}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      disabled={ocupado}
                      className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none ${a.ativo
                        ? "border-red-200 bg-white text-red-600 hover:bg-red-50"
                        : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                        }`}
                      onClick={() => alternarAtivo(a)}
                    >
                      {a.ativo ? "Desativar" : "Reativar"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Paginação */}
        <footer className="flex flex-col gap-3 border-t border-coliseu-border bg-neutral-50/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span className="text-xs text-coliseu-muted">
            {painel.total === 0
              ? "Nenhum aluno encontrado."
              : `${painel.total} ${painel.total === 1
                ? "aluno encontrado"
                : "alunos encontrados"
              }`}
          </span>

          {paginas > 1 && (
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <button
                type="button"
                aria-label="Página anterior"
                className={BOTAO_SECUNDARIO}
                disabled={atualizando || consulta.pagina <= 1}
                onClick={() =>
                  setConsulta((c) => ({
                    ...c,
                    pagina: c.pagina - 1,
                  }))
                }
              >
                <ChevronLeft size={16} />
                Anterior
              </button>

              <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-coliseu-muted">
                {consulta.pagina} de {paginas}
              </span>

              <button
                type="button"
                aria-label="Próxima página"
                className={BOTAO_SECUNDARIO}
                disabled={atualizando || consulta.pagina >= paginas}
                onClick={() =>
                  setConsulta((c) => ({
                    ...c,
                    pagina: c.pagina + 1,
                  }))
                }
              >
                Próxima
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </footer>
      </SectionCard>
    </section>
  );
}
