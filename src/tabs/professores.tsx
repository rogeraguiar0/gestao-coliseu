
import { useEffect, useState, type FormEvent } from "react";
import {
  Users,
  UserRoundCheck,
  UserRound,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  AlertCircle,
  Save,
  GraduationCap,
} from "lucide-react";

import { supabase } from "../lib/supabase";

import PageHeader from "../components/ui/pageHeader";
import StatCard from "../components/ui/statCard";
import SectionCard from "../components/ui/sectionCard";
import FormField from "../components/ui/formField";

type Modalidade = {
  id: string;
  nome: string;
  ativo: boolean;
};

type Professor = {
  id: string;
  nome: string;
  apelido: string | null;
  escala: string | null;
  ativo: boolean;
  modalidades: string[];
};

type Formulario = Omit<Professor, "id" | "escala" | "apelido"> & {
  id: string | null;
  apelido: string;
  escala: string;
};

const NOVO: Formulario = {
  id: null,
  nome: "",
  apelido: "",
  escala: "",
  ativo: true,
  modalidades: [],
};

const CAMPO =
  "w-full rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2.5 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10";

const BOTAO_PRIMARIO =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_SECUNDARIO =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-4 text-sm font-medium text-coliseu-text transition hover:bg-coliseu-background disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_PERIGO =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 text-sm font-medium text-red-600 transition hover:bg-coliseu-red-light disabled:cursor-not-allowed disabled:opacity-50";

export default function ProfessoresTab() {
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [modalidades, setModalidades] = useState<Modalidade[]>([]);
  const [form, setForm] = useState<Formulario | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  async function carregar() {
    const [p, m, v] = await Promise.all([
      supabase
        .from("professores")
        .select("id, nome, apelido, escala, ativo")
        .order("nome"),

      supabase
        .from("modalidades")
        .select("id, nome, ativo")
        .order("nome"),

      supabase
        .from("professor_modalidades")
        .select("professor_id, modalidade_id"),
    ]);

    const falha = p.error ?? m.error ?? v.error;

    if (falha) {
      setErro(falha.message);
    } else {
      setModalidades(m.data as Modalidade[]);

      setProfessores(
        (p.data as Omit<Professor, "modalidades">[]).map((prof) => ({
          ...prof,
          modalidades: v.data!
            .filter((x) => x.professor_id === prof.id)
            .map((x) => x.modalidade_id),
        }))
      );
    }

    setCarregando(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrir(dados: Formulario) {
    setForm(dados);
    setErro("");
    setAviso("");
  }

  function alternar(id: string) {
    setForm((f) =>
      f
        ? {
          ...f,
          modalidades: f.modalidades.includes(id)
            ? f.modalidades.filter((m) => m !== id)
            : [...f.modalidades, id],
        }
        : null
    );
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();

    if (!form) return;

    if (form.modalidades.length === 0) {
      return setErro("Escolha ao menos uma modalidade.");
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("salvar_professor", {
      p_id: form.id ?? undefined,
      p_nome: form.nome,
      p_apelido: form.apelido.trim() || undefined,
      p_escala: form.escala,
      p_ativo: form.ativo,
      p_modalidades: form.modalidades,
    });

    if (error) {
      setErro(error.message);
    } else {
      setForm(null);
      setAviso("Professor salvo com sucesso.");
      await carregar();
    }

    setOcupado(false);
  }

  async function excluir(p: Professor) {
    const confirmado = window.confirm(
      `Excluir ${p.nome}?\n\nAs aulas dele de hoje em diante ficarão "A definir". ` +
      "Se houver histórico de aulas, ele será apenas desativado."
    );

    if (!confirmado) return;

    setOcupado(true);
    setErro("");
    setAviso("");

    const { data, error } = await supabase.rpc("excluir_professor", {
      p_id: p.id,
    });

    if (error) {
      setErro(error.message);
    } else {
      setForm(null);
      setAviso(
        data === "excluido"
          ? `${p.nome} foi excluído.`
          : `${p.nome} tem histórico de aulas e foi desativado.`
      );

      await carregar();
    }

    setOcupado(false);
  }

  const nomeDe = (id: string) =>
    modalidades.find((m) => m.id === id)?.nome;

  const ativos = professores.filter((p) => p.ativo).length;

  const modalidadesDisponiveis = modalidades.filter(
    (m) => m.ativo || form?.modalidades.includes(m.id)
  );

  function fecharFormulario() {
    setForm(null);
    setErro("");
  }

  if (carregando) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-coliseu-muted">
          <span className="size-5 animate-spin rounded-full border-2 border-coliseu-border border-t-coliseu-red" />
          Carregando professores...
        </div>
      </div>
    );
  }

  return (
    <section className="w-full min-w-0 space-y-6">
      {/* Cabeçalho */}
      <PageHeader
        title="Professores"
        description="Gerencie os professores e suas modalidades."
        icon={<GraduationCap size={22} />}
        action={
          <button
            type="button"
            disabled={ocupado}
            onClick={() => abrir(NOVO)}
            className={BOTAO_PRIMARIO}
          >
            <Plus size={18} />
            Novo professor
          </button>
        }
      />

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard
          label="Total de professores"
          value={professores.length}
          icon={<Users size={20} />}
          description="Professores cadastrados no sistema."
        />

        <StatCard
          label="Professores ativos"
          value={ativos}
          icon={<UserRoundCheck size={20} />}
          description="Professores atualmente ativos."
        />
      </div>

      {/* Feedback */}
      {erro && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-coliseu-red-light px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <p className="min-w-0 flex-1">{erro}</p>

          <button
            type="button"
            onClick={() => setErro("")}
            aria-label="Fechar mensagem de erro"
            className="shrink-0 text-red-600 transition hover:text-red-800"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {aviso && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          <Check size={18} className="mt-0.5 shrink-0" />

          <p className="flex-1">{aviso}</p>

          <button
            type="button"
            onClick={() => setAviso("")}
            aria-label="Fechar mensagem de sucesso"
            className="shrink-0 transition hover:text-green-900"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Formulário */}
      {form && (
        <form
          key={form.id ?? "novo"}
          onSubmit={salvar}
          className="overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface"
        >
          <SectionCard
            title={form.id ? "Editar professor" : "Novo professor"}
            description="Preencha os dados e selecione as modalidades."
            action={
              <span className="rounded-lg bg-coliseu-red-light px-3 py-1.5 text-xs font-semibold text-coliseu-red">
                {form.id ? "Edição" : "Cadastro"}
              </span>
            }
            className="!rounded-none !border-0 !p-0"
          >
            <div className="space-y-5 px-4 pb-5 sm:px-5">
              {/* Dados principais */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  label="Nome completo"
                  htmlFor="professor-nome"
                  required
                >
                  <input
                    id="professor-nome"
                    autoFocus
                    required
                    pattern=".*\S.*"
                    value={form.nome}
                    placeholder="Nome do professor"
                    className={CAMPO}
                    onChange={(e) =>
                      setForm({ ...form, nome: e.target.value })
                    }
                  />
                </FormField>

                <FormField
                  label="Apelido"
                  htmlFor="professor-apelido"
                  hint="Opcional. Como o professor é conhecido."
                >
                  <input
                    id="professor-apelido"
                    maxLength={40}
                    value={form.apelido}
                    placeholder="Apelido do professor"
                    className={CAMPO}
                    onChange={(e) =>
                      setForm({ ...form, apelido: e.target.value })
                    }
                  />
                </FormField>
              </div>

              <FormField
                label="Escala / rotina"
                htmlFor="professor-escala"
                hint="Informe horários, dias de trabalho ou outras observações."
              >
                <textarea
                  id="professor-escala"
                  rows={3}
                  value={form.escala}
                  placeholder="Descreva os horários, dias de trabalho ou observações..."
                  className={`${CAMPO} resize-y`}
                  onChange={(e) =>
                    setForm({ ...form, escala: e.target.value })
                  }
                />
              </FormField>

              {/* Modalidades */}
              <fieldset className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <legend className="text-sm font-semibold text-coliseu-text">
                    Modalidades
                    <span className="ml-1 text-coliseu-red">*</span>
                  </legend>

                  <span className="text-xs text-coliseu-muted">
                    {form.modalidades.length} selecionada(s)
                  </span>
                </div>

                {modalidadesDisponiveis.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-coliseu-border bg-coliseu-background p-4 text-sm text-coliseu-muted">
                    Nenhuma modalidade disponível para seleção.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {modalidadesDisponiveis.map((m) => {
                      const marcada = form.modalidades.includes(m.id);

                      return (
                        <button
                          key={m.id}
                          type="button"
                          aria-pressed={marcada}
                          onClick={() => alternar(m.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${marcada
                            ? "border-coliseu-red bg-coliseu-red-light text-coliseu-red"
                            : "border-coliseu-border bg-coliseu-surface text-coliseu-muted hover:border-coliseu-red hover:text-coliseu-red"
                            }`}
                        >
                          {marcada && <Check size={15} />}
                          {m.nome}
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-2 text-xs text-coliseu-muted">
                  Selecione pelo menos uma modalidade.
                </p>
              </fieldset>

              {/* Status */}
              {form.id && (
                <div className="rounded-lg border border-coliseu-border bg-coliseu-background p-4">
                  <label className="flex cursor-pointer items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-coliseu-text">
                        Professor ativo
                      </p>

                      <p className="mt-1 text-xs text-coliseu-muted">
                        Define se o professor permanece ativo no sistema.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={form.ativo}
                      className="size-4 cursor-pointer accent-coliseu-red"
                      onChange={(e) =>
                        setForm({ ...form, ativo: e.target.checked })
                      }
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Ações do formulário */}
            <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border bg-coliseu-background px-4 py-4 sm:flex-row sm:justify-end sm:px-5">
              <button
                type="button"
                disabled={ocupado}
                className={BOTAO_SECUNDARIO}
                onClick={fecharFormulario}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={ocupado}
                className={BOTAO_PRIMARIO}
              >
                <Save size={17} />
                {ocupado ? "Salvando..." : "Salvar professor"}
              </button>
            </div>
          </SectionCard>
        </form>
      )}

      {/* Lista de professores */}
      <SectionCard
        title="Equipe de professores"
        description="Professores cadastrados no sistema."
        action={
          <span className="text-xs font-medium text-coliseu-muted">
            {professores.length} registro(s)
          </span>
        }
      >
        {professores.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-coliseu-background text-coliseu-muted">
              <UserRound size={23} />
            </div>

            <p className="font-semibold text-coliseu-text">
              Nenhum professor cadastrado
            </p>

            <p className="mt-1 max-w-xs text-sm text-coliseu-muted">
              Cadastre o primeiro professor para começar a organizar sua equipe.
            </p>

            <button
              type="button"
              disabled={ocupado}
              onClick={() => abrir(NOVO)}
              className={`${BOTAO_PRIMARIO} mt-4`}
            >
              <Plus size={17} />
              Novo professor
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-coliseu-border">
            {professores.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                {/* Informações */}
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${p.ativo
                      ? "bg-coliseu-red-light text-coliseu-red"
                      : "bg-coliseu-background text-coliseu-muted"
                      }`}
                  >
                    {p.nome.trim().charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-coliseu-text">
                        {p.nome}
                      </p>

                      {p.apelido && (
                        <span className="text-xs text-coliseu-muted">
                          “{p.apelido}”
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${p.ativo
                          ? "bg-green-50 text-green-700"
                          : "bg-coliseu-background text-coliseu-muted"
                          }`}
                      >
                        {p.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </div>

                    {/* Modalidades */}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.modalidades.length > 0 ? (
                        p.modalidades.map((id) => (
                          <span
                            key={id}
                            className="rounded-md border border-coliseu-border bg-coliseu-background px-2 py-1 text-xs text-coliseu-muted"
                          >
                            {nomeDe(id) ?? "Modalidade"}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-coliseu-muted">
                          Sem modalidade
                        </span>
                      )}
                    </div>

                    {/* Escala */}
                    {p.escala && (
                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-coliseu-muted">
                        {p.escala}
                      </p>
                    )}
                  </div>
                </div>

                {/* Ações */}
                <div className="flex shrink-0 items-center gap-2 border-t border-coliseu-border pt-3 sm:border-0 sm:pt-0">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() =>
                      abrir({
                        ...p,
                        apelido: p.apelido ?? "",
                        escala: p.escala ?? "",
                      })
                    }
                    className={BOTAO_SECUNDARIO}
                  >
                    <Pencil size={15} />
                    Editar
                  </button>

                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => excluir(p)}
                    className={BOTAO_PERIGO}
                  >
                    <Trash2 size={15} />
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </section>
  );
}
