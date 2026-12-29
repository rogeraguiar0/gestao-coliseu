import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CircleDollarSign,
  CreditCard,
  GraduationCap,
  LoaderCircle,
  Plus,
  Search,
  UserRound,
  UserRoundX,
  Users,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { CAMPO_ROTULADO } from "../styles/classes";
import { PAGAMENTOS, PARCEIROS } from "../utils/constants";
import { hoje } from "../utils/date";
import {
  mascararCpf,
  mascararTelefone,
  plural,
  reais,
  totalDePaginas,
} from "../utils/format";
import Alert from "../components/ui/alert";
import Button from "../components/ui/button";
import FormSection from "../components/ui/formSection";
import ListToolbar from "../components/ui/listToolbar";
import LoadState from "../components/ui/loadState";
import PageHeader from "../components/ui/pageHeader";
import Pagination from "../components/ui/pagination";
import SectionCard from "../components/ui/sectionCard";
import StatCard from "../components/ui/statCard";
import type { Aluno, Formulario, Opcoes, Painel, Plano } from "../types/alunos";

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

const FORMAS_PAGAMENTO: Record<string, string> = {
  ...PAGAMENTOS,
  parceiro: "Parceiro",
};

const FILTROS = [
  ["ativos", "Ativos"],
  ["inadimplentes", "Inadimplentes"],
  ["inativos", "Inativos"],
  ["todos", "Todos"],
];

const LABEL =
  "block text-xs font-semibold uppercase tracking-wide text-coliseu-muted";

function ehMenor(nascimento: string) {
  if (!nascimento) return false;

  const [ano, mes, dia] = hoje().split("-");
  const corte = `${Number(ano) - 18}-${mes}-${dia}`;

  return nascimento > corte;
}

function traduzirErro(m: string) {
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
      telefone: mascararTelefone(a.telefone ?? ""),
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
      return setErro(traduzirErro(error.message));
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
      return setErro(traduzirErro(error.message));
    }

    setForm(null);
    setVersao((v) => v + 1);
  }

  if (!painel) {
    return (
      <LoadState
        message="Carregando alunos..."
        error={erro}
        onRetry={() => {
          setErro("");
          setVersao((v) => v + 1);
        }}
      />
    );
  }

  const { resumo } = painel;

  const paginas = totalDePaginas(painel.total, painel.por_pagina);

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
        action={
          <Button
            type="button"
            disabled={ocupado}
            onClick={() => abrir(NOVO)}
            variant="primary"
            className="w-full sm:w-auto"
          >
            <Plus size={17} />
            Novo aluno
          </Button>
        }
      />

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Alunos ativos"
          value={resumo.ativos}
          description="Matriculados atualmente"
          icon={<Users size={18} />}
        />

        <StatCard
          label="Inadimplentes"
          value={resumo.inadimplentes}
          description="Precisam de acompanhamento"
          icon={<AlertCircle size={18} />}
          tone={resumo.inadimplentes > 0 ? "highlight" : "default"}
        />

        <StatCard
          label="Alunos inativos"
          value={resumo.inativos}
          description="Cadastros desativados"
          icon={<UserRoundX size={18} />}
        />

        {resumo.receita_mensal !== undefined && (
          <StatCard
            label="Receita mensal prevista"
            value={reais(resumo.receita_mensal)}
            description="Estimativa dos planos"
            icon={<CircleDollarSign size={18} />}
          />
        )}
      </div>

      {/* Distribuição por modalidade */}
      <SectionCard
        title="Alunos por modalidade"
        description="Distribuição dos alunos ativos nas modalidades."
        action={
          <span className="text-xs text-coliseu-muted">
            {plural(painel.modalidades.length, "modalidade", "modalidades")}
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

                <div className="h-2 overflow-hidden rounded-full bg-coliseu-raised">
                  <div
                    className="crescer-x h-full rounded-full bg-coliseu-info transition-[width] duration-500"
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

      <Alert message={erro} />

      {/* Formulário */}
      {form && (
        <form
          key={form.id ?? "novo"}
          onSubmit={salvar}
          className="overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface"
        >
          <div className="flex flex-col gap-3 border-b border-coliseu-border bg-coliseu-background/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-coliseu-red-light text-coliseu-red-bright">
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

            <span className="w-fit rounded-full bg-coliseu-red-light px-3 py-1 text-xs font-semibold text-coliseu-red-bright">
              {form.id ? "Edição de cadastro" : "Novo cadastro"}
            </span>
          </div>

          <div className="space-y-7 p-4 sm:p-5">
            {/* Dados pessoais */}
            <FormSection
              title="Dados pessoais"
              description="Informações de identificação e contato do aluno."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={`${LABEL} sm:col-span-2 lg:col-span-3`}>
                  Nome completo
                  <input
                    autoFocus
                    required
                    pattern=".*\S.*"
                    value={form.nome}
                    className={CAMPO_ROTULADO}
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
                    className={CAMPO_ROTULADO}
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
                    className={CAMPO_ROTULADO}
                    placeholder={
                      alunoCpf?.cpf_mascarado ?? "000.000.000-00"
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cpf: mascararCpf(e.target.value),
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
                    className={CAMPO_ROTULADO}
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
                    className={CAMPO_ROTULADO}
                    placeholder="(00) 00000-0000"
                    onChange={(e) =>
                      setForm({
                        ...form,
                        telefone: mascararTelefone(e.target.value),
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
                      className={CAMPO_ROTULADO}
                      placeholder="Nome completo do responsável"
                      onChange={(e) =>
                        setForm({
                          ...form,
                          responsavel_nome: e.target.value,
                        })
                      }
                    />

                    <span className="mt-1.5 block text-xs font-normal normal-case text-coliseu-red-bright">
                      Aluno menor de idade.
                    </span>
                  </label>
                )}
              </div>
            </FormSection>

            {/* Plano e pagamento */}
            <FormSection
              title="Plano e pagamento"
              description="Defina o plano contratado e a forma de pagamento."
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={LABEL}>
                  Plano
                  <select
                    required
                    value={opcoes ? form.plano_id : ""}
                    className={CAMPO_ROTULADO}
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
                  <div className="flex items-center rounded-lg border border-coliseu-info/30 bg-coliseu-info-light p-3">
                    <div className="flex items-start gap-3">
                      <CreditCard
                        size={18}
                        className="mt-0.5 shrink-0 text-coliseu-info"
                      />

                      <div>
                        <p className="text-xs font-semibold text-coliseu-info">
                          Plano parceiro · {PARCEIROS[plano.parceiro]}
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-coliseu-info">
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
                      className={CAMPO_ROTULADO}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          forma_pagamento: e.target.value,
                        })
                      }
                    >
                      {Object.entries(FORMAS_PAGAMENTO)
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
            </FormSection>

            {/* Modalidades */}
            <FormSection
              title="Modalidades"
              description="Selecione as modalidades em que o aluno está matriculado."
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
                          ? "border-coliseu-red bg-coliseu-red-light text-coliseu-red-bright"
                          : "border-coliseu-border bg-coliseu-surface text-coliseu-muted hover:border-coliseu-red hover:text-coliseu-red-bright"
                          }`}
                      >
                        {marcada && <Check size={15} />}
                        {m.nome}
                      </button>
                    );
                  })}
              </div>

              {incompativel && (
                <div className="flex items-start gap-2 rounded-lg border border-coliseu-red/40 bg-coliseu-red-light px-3 py-2.5 text-xs text-coliseu-red-bright">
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
            </FormSection>

            {/* Observações e situação */}
            <FormSection
              title="Observações e situação"
              description="Informações complementares e acompanhamento financeiro."
            >
              <label className={LABEL}>
                Observações
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.observacao}
                  className={`${CAMPO_ROTULADO} resize-y`}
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

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-coliseu-border p-3 transition hover:bg-coliseu-raised">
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
            </FormSection>
          </div>

          {/* Ações do formulário */}
          <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-coliseu-background/70 px-4 py-4 sm:flex-row sm:justify-end sm:px-5">
            <Button
              type="button"
              disabled={ocupado}
              variant="secondary"
              onClick={() => {
                setForm(null);
                setOpcoes(null);
                setErro("");
              }}
            >
              <X size={16} />
              Cancelar
            </Button>

            <Button
              type="submit"
              disabled={ocupado || !opcoes || !!incompativel}
              variant="primary"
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
            </Button>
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
      >
        {/* Filtros e busca */}
        <div className="border-b border-coliseu-border px-4 pb-4 sm:px-5">
          <ListToolbar
            searchValue={busca}
            onSearchChange={setBusca}
            searchLabel="Buscar aluno"
            searchPlaceholder="Nome, apelido ou CPF completo"
            filters={FILTROS.map(([id, nome]) => (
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
                  ? "border-coliseu-text bg-coliseu-text text-coliseu-background"
                  : "border-coliseu-border bg-coliseu-surface text-coliseu-muted hover:border-coliseu-steel hover:bg-coliseu-raised"
                  }`}
              >
                {nome}
              </button>
            ))}
          />
        </div>

        {/* Resultados */}
        <div
          className={`transition-opacity ${atualizando ? "opacity-50" : "opacity-100"
            }`}
          aria-busy={atualizando}
        >
          {painel.alunos.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-coliseu-raised text-coliseu-muted">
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
                  className="flex flex-col gap-4 p-4 transition hover:bg-coliseu-raised/60 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex min-w-0 flex-1 gap-3">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${a.ativo
                        ? "bg-coliseu-red-light text-coliseu-red-bright"
                        : "bg-coliseu-raised text-coliseu-muted"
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
                            : "text-coliseu-muted"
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
                          <span className="rounded-full bg-coliseu-raised px-2 py-0.5 text-[10px] font-semibold uppercase text-coliseu-muted">
                            Inativo
                          </span>
                        )}

                        {a.inadimplente && (
                          <span className="rounded-full bg-coliseu-red-light px-2 py-0.5 text-[10px] font-semibold uppercase text-coliseu-red-bright">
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
                            mascararTelefone(a.telefone)
                          ) : (
                            <span className="text-coliseu-red-bright">
                              Sem telefone
                            </span>
                          )}
                        </span>

                        {a.menor && (
                          <span>
                            {a.responsavel_nome ? (
                              `Responsável: ${a.responsavel_nome}`
                            ) : (
                              <span className="text-coliseu-red-bright">
                                Sem responsável
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Plano e pagamento */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-coliseu-raised px-2 py-1 font-medium text-coliseu-muted">
                          {a.plano ?? "Sem plano"}
                        </span>

                        <span className="text-coliseu-muted">
                          {FORMAS_PAGAMENTO[a.forma_pagamento] ??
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
                    <Button
                      type="button"
                      disabled={ocupado}
                      variant="secondary"
                      className="flex-1 sm:flex-none"
                      onClick={() => editar(a)}
                    >
                      Editar
                    </Button>

                    <button
                      type="button"
                      disabled={ocupado}
                      className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none ${a.ativo
                        ? "border-coliseu-red/40 bg-coliseu-surface text-coliseu-red-bright hover:bg-coliseu-red-light"
                        : "border-coliseu-ok/30 bg-coliseu-surface text-coliseu-ok hover:bg-coliseu-ok-light"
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
        <Pagination
          page={consulta.pagina}
          totalPages={paginas}
          onPageChange={(pagina) => setConsulta((c) => ({ ...c, pagina }))}
          disabled={atualizando}
          summary={
            painel.total === 0
              ? "Nenhum aluno encontrado."
              : plural(painel.total, "aluno encontrado", "alunos encontrados")
          }
        />
      </SectionCard>
    </section>
  );
}
