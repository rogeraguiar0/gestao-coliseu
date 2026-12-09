
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  CalendarDays,
  Check,
  CreditCard,
  Plus,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";

import PageHeader from "../components/ui/pageHeader";
import StatCard from "../components/ui/statCard";
import SectionCard from "../components/ui/sectionCard";
import FormField from "../components/ui/formField";

type Plano = {
  id: string;
  nome: string;
  inclui_funcional: boolean;
  qtd_artes: number | null;
  duracao_meses: number;
  valor_credito: number;
  valor_a_vista: number;
  mensal_credito: number;
  ativo: boolean;
  vezes_semana: number | null;
  parceiro: string | null;
  nivel: string | null;
};

type Formulario = {
  id: string | null;
  nome: string;
  funcional: boolean;
  artes: string;
  duracao: string;
  credito: string;
  vista: string;
  vezes: string;
  parceiro: string;
  nivel: string;
  ativo: boolean;
};

const NOVO: Formulario = {
  id: null,
  nome: "",
  funcional: false,
  artes: "1",
  duracao: "1",
  credito: "",
  vista: "",
  vezes: "",
  parceiro: "",
  nivel: "",
  ativo: true,
};

const PERIODOS: Record<number, string> = {
  1: "Mensal",
  3: "Trimestral",
  6: "Semestral",
  12: "Anual",
};

const PARCEIROS: Record<string, string> = {
  wellhub: "Wellhub",
  totalpass: "TotalPass",
};

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-coliseu-border bg-coliseu-surface px-3 py-2.5 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10 disabled:bg-neutral-100";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-coliseu-border bg-coliseu-surface px-4 py-2.5 text-sm font-medium text-coliseu-muted transition hover:bg-neutral-50 hover:text-coliseu-text disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coliseu-red-dark disabled:cursor-not-allowed disabled:opacity-50";

const reais = (v: number) =>
  v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const artesTexto = (n: number) =>
  `${n} ${n === 1 ? "arte marcial" : "artes marciais"}`;

function composicao(p: Plano) {
  if (p.parceiro) return `Parceiro ${PARCEIROS[p.parceiro]}`;

  if (p.inclui_funcional) {
    if (p.qtd_artes === null) return "Livre · todas as modalidades";

    return p.qtd_artes === 0
      ? "Funcional"
      : `Funcional + ${artesTexto(p.qtd_artes)}`;
  }

  return p.qtd_artes === null
    ? "Todas as artes marciais"
    : artesTexto(p.qtd_artes);
}

const ordem = (p: Plano) =>
  (p.parceiro ? 1000 : 0) +
  (p.qtd_artes ?? 99) * 2 +
  (p.inclui_funcional ? 1 : 0);

function mensagem(m: string) {
  if (m.includes("planos_ativo_unico")) {
    return "Já existe um plano ativo com essa composição, período e frequência.";
  }

  if (m.includes("planos_composicao")) {
    return "Inclua o Funcional ou ao menos uma arte marcial.";
  }

  if (m.includes("planos_check")) {
    return "O valor à vista não pode ser maior que o do crédito.";
  }

  return m;
}

function Campo({
  label,
  children,
  required = false,
  hint,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <FormField label={label} required={required} hint={hint}>
      {children}
    </FormField>
  );
}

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
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-coliseu-text">
          {titulo}
        </h4>

        {descricao && (
          <p className="mt-1 text-xs text-coliseu-muted">
            {descricao}
          </p>
        )}
      </div>

      {children}
    </div>
  );
}

function Feedback({
  tipo,
  mensagem,
  onClose,
}: {
  tipo: "erro" | "sucesso";
  mensagem: string;
  onClose?: () => void;
}) {
  const sucesso = tipo === "sucesso";

  return (
    <div
      role={sucesso ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${sucesso
        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
        : "border-red-200 bg-red-50 text-red-700"
        }`}
    >
      {sucesso ? (
        <Check size={18} className="mt-0.5 shrink-0" />
      ) : (
        <X size={18} className="mt-0.5 shrink-0" />
      )}

      <p className="min-w-0 flex-1">{mensagem}</p>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar mensagem"
          className="shrink-0 rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export default function PlanosTab() {
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [form, setForm] = useState<Formulario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [verInativos, setVerInativos] = useState(false);

  async function carregar() {
    const { data, error } = await supabase
      .from("planos")
      .select(
        "id, nome, inclui_funcional, qtd_artes, duracao_meses, valor_credito, valor_a_vista, mensal_credito, ativo, vezes_semana, parceiro, nivel"
      )
      .order("ativo", { ascending: false })
      .order("duracao_meses");

    if (error) {
      setErro(error.message);
    } else {
      setPlanos(data as Plano[]);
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

  const editar = (p: Plano) =>
    abrir({
      id: p.id,
      nome: p.nome,
      funcional: p.inclui_funcional,
      artes: p.qtd_artes?.toString() ?? "todas",
      duracao: String(p.duracao_meses),
      credito: String(p.valor_credito),
      vista: String(p.valor_a_vista),
      vezes: p.vezes_semana?.toString() ?? "",
      parceiro: p.parceiro ?? "",
      nivel: p.nivel ?? "",
      ativo: p.ativo,
    });

  async function salvar(e: FormEvent) {
    e.preventDefault();

    if (!form) return;

    if (!form.parceiro && Number(form.vista) > Number(form.credito)) {
      return setErro(
        "O valor à vista não pode ser maior que o do crédito."
      );
    }

    if (!form.funcional && form.artes === "0") {
      return setErro(
        "Inclua o Funcional ou ao menos uma arte marcial."
      );
    }

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("salvar_plano", {
      p_id: form.id ?? undefined,
      p_nome: form.nome,
      p_inclui_funcional: form.funcional,
      p_qtd_artes:
        form.artes === "todas" ? undefined : Number(form.artes),
      p_duracao_meses: Number(form.duracao),
      p_valor_credito: Number(form.credito || 0),
      p_valor_a_vista: Number(form.vista || 0),
      p_vezes_semana:
        form.parceiro || form.duracao !== "1" || !form.vezes
          ? undefined
          : Number(form.vezes),
      p_parceiro: form.parceiro || undefined,
      p_nivel: form.parceiro
        ? form.nivel.trim() || undefined
        : undefined,
      p_ativo: form.ativo,
    });

    if (error) {
      setErro(mensagem(error.message));
    } else {
      setForm(null);
      setAviso("Plano salvo.");
      await carregar();
    }

    setOcupado(false);
  }

  async function excluir(p: Plano) {
    const confirmado = window.confirm(
      `Excluir o plano "${p.nome}"?\n\nSe houver alunos nele, será apenas desativado.`
    );

    if (!confirmado) return;

    setOcupado(true);
    setErro("");
    setAviso("");

    const { data, error } = await supabase.rpc("excluir_plano", {
      p_id: p.id,
    });

    if (error) {
      setErro(error.message);
    } else {
      setForm(null);

      setAviso(
        data === "excluido"
          ? `Plano "${p.nome}" excluído.`
          : `O plano "${p.nome}" tem alunos e foi desativado.`
      );

      await carregar();
    }

    setOcupado(false);
  }

  const inativos = planos.filter((p) => !p.ativo).length;
  const ativos = planos.filter((p) => p.ativo).length;

  const visiveis = planos.filter(
    (p) => p.ativo || verInativos
  );

  const grupos = [
    ...new Set(
      [...visiveis]
        .sort((a, b) => ordem(a) - ordem(b))
        .map(composicao)
    ),
  ];

  const dentroDoGrupo = (grupo: string) =>
    visiveis
      .filter((p) => composicao(p) === grupo)
      .sort(
        (a, b) =>
          Number(b.ativo) - Number(a.ativo) ||
          a.duracao_meses - b.duracao_meses ||
          (b.vezes_semana ?? 99) - (a.vezes_semana ?? 99)
      );

  const porPeriodo = (grupo: string) => {
    const lista = dentroDoGrupo(grupo);

    const meses = [
      ...new Set(
        lista.map((p) => (p.parceiro ? 0 : p.duracao_meses))
      ),
    ].sort((a, b) => a - b);

    return meses.map((m) => ({
      meses: m,
      planos: lista.filter(
        (p) => (p.parceiro ? 0 : p.duracao_meses) === m
      ),
    }));
  };

  if (carregando) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-coliseu-muted">
        <span className="size-5 animate-spin rounded-full border-2 border-neutral-200 border-t-coliseu-red" />
        Carregando planos...
      </div>
    );
  }

  return (
    <section className="w-full min-w-0 space-y-6">
      <PageHeader
        icon={<CalendarDays size={21} />}
        title="Planos"
        description="Gerencie preços, modalidades e condições comerciais."
        action={
          <button
            type="button"
            disabled={ocupado}
            onClick={() => abrir(NOVO)}
            className={BOTAO_PRIMARIO}
          >
            <Plus size={17} />
            Novo plano
          </button>
        }
      />

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Planos cadastrados"
          value={planos.length}
          icon={<Tag size={20} />}
          description="Total de planos registrados"
        />

        <StatCard
          label="Planos ativos"
          value={ativos}
          icon={<Check size={20} />}
          description="Disponíveis para utilização"
        />

        <StatCard
          label="Planos inativos"
          value={inativos}
          icon={<X size={20} />}
          description="Desativados ou indisponíveis"
        />
      </div>

      {/* Feedback */}
      {erro && (
        <Feedback
          tipo="erro"
          mensagem={erro}
          onClose={() => setErro("")}
        />
      )}

      {aviso && (
        <Feedback
          tipo="sucesso"
          mensagem={aviso}
          onClose={() => setAviso("")}
        />
      )}

      {/* Formulário */}
      {form && (
        <SectionCard
          title={form.id ? "Editar plano" : "Cadastrar plano"}
          description="Configure as condições comerciais e modalidades incluídas."
        >
          <form
            key={form.id ?? "novo"}
            onSubmit={salvar}
            className="space-y-6"
          >
            <SecaoFormulario
              titulo="Identificação"
              descricao="Nome e situação do plano."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome do plano" required>
                  <input
                    autoFocus
                    required
                    pattern=".*\S.*"
                    value={form.nome}
                    className={CAMPO}
                    placeholder="Ex.: Plano Premium"
                    onChange={(e) =>
                      setForm({ ...form, nome: e.target.value })
                    }
                  />
                </Campo>

                <div className="flex items-end">
                  <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-coliseu-border px-3 py-2.5 text-sm text-coliseu-text transition hover:bg-neutral-50">
                    <input
                      type="checkbox"
                      checked={form.ativo}
                      className="size-4 accent-coliseu-red"
                      onChange={(e) =>
                        setForm({
                          ...form,
                          ativo: e.target.checked,
                        })
                      }
                    />

                    <span>
                      <span className="block font-medium">
                        Plano ativo
                      </span>
                      <span className="block text-xs text-coliseu-muted">
                        Disponível para utilização
                      </span>
                    </span>
                  </label>
                </div>
              </div>
            </SecaoFormulario>

            <div className="border-t border-coliseu-border" />

            <SecaoFormulario
              titulo="Modalidades incluídas"
              descricao="Defina quais atividades fazem parte do plano."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Quantidade de artes marciais">
                  <select
                    value={form.artes}
                    className={CAMPO}
                    onChange={(e) =>
                      setForm({ ...form, artes: e.target.value })
                    }
                  >
                    <option value="0">Nenhuma</option>

                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {artesTexto(n)}
                      </option>
                    ))}

                    {Number(form.artes) > 4 && (
                      <option value={form.artes}>
                        {form.artes} artes marciais
                      </option>
                    )}

                    <option value="todas">Todas</option>
                  </select>
                </Campo>

                <div className="flex items-end">
                  <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-coliseu-border px-3 py-2.5 text-sm text-coliseu-text transition hover:bg-neutral-50">
                    <input
                      type="checkbox"
                      checked={form.funcional}
                      className="size-4 accent-coliseu-red"
                      onChange={(e) =>
                        setForm({
                          ...form,
                          funcional: e.target.checked,
                        })
                      }
                    />

                    <span>
                      <span className="block font-medium">
                        Inclui Funcional
                      </span>
                      <span className="block text-xs text-coliseu-muted">
                        Adiciona a modalidade ao plano
                      </span>
                    </span>
                  </label>
                </div>
              </div>
            </SecaoFormulario>

            <div className="border-t border-coliseu-border" />

            <SecaoFormulario
              titulo="Tipo de contratação"
              descricao="Escolha entre plano convencional e parceria."
            >
              <Campo label="Plano de parceiro">
                <select
                  value={form.parceiro}
                  className={CAMPO}
                  onChange={(e) =>
                    setForm({ ...form, parceiro: e.target.value })
                  }
                >
                  <option value="">
                    Não — pago diretamente pelo aluno
                  </option>
                  <option value="wellhub">Wellhub</option>
                  <option value="totalpass">TotalPass</option>
                </select>
              </Campo>

              {form.parceiro ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <Campo label="Nível na plataforma">
                    <input
                      value={form.nivel}
                      className={CAMPO}
                      placeholder="Ex.: Basic+, Silver"
                      onChange={(e) =>
                        setForm({ ...form, nivel: e.target.value })
                      }
                    />
                  </Campo>

                  <p className="mt-3 text-xs leading-relaxed text-blue-800">
                    Plano de parceiro não tem valor: o aluno não paga a
                    mensalidade diretamente na academia e nunca aparece
                    como pendente.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo label="Período de contratação">
                      <select
                        value={form.duracao}
                        className={CAMPO}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            duracao: e.target.value,
                            vezes:
                              e.target.value === "1"
                                ? form.vezes
                                : "",
                          })
                        }
                      >
                        {Object.entries(PERIODOS).map(
                          ([meses, nome]) => (
                            <option key={meses} value={meses}>
                              {nome}
                            </option>
                          )
                        )}
                      </select>
                    </Campo>

                    {form.duracao === "1" && (
                      <Campo label="Frequência semanal">
                        <select
                          value={form.vezes}
                          className={CAMPO}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              vezes: e.target.value,
                            })
                          }
                        >
                          <option value="">Sem limite</option>
                          <option value="6">6 vezes por semana</option>
                          <option value="3">3 vezes por semana</option>
                          <option value="2">2 vezes por semana</option>
                        </select>
                      </Campo>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo label="Total no crédito (R$)" required>
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={form.credito}
                        className={CAMPO}
                        placeholder="0,00"
                        onChange={(e) =>
                          setForm({
                            ...form,
                            credito: e.target.value,
                          })
                        }
                      />
                    </Campo>

                    <Campo label="Total à vista (R$)" required>
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={form.vista}
                        className={CAMPO}
                        placeholder="0,00"
                        onChange={(e) =>
                          setForm({
                            ...form,
                            vista: e.target.value,
                          })
                        }
                      />
                    </Campo>
                  </div>

                  {form.credito && form.duracao && (
                    <div className="rounded-xl border border-coliseu-border bg-neutral-50 p-4">
                      <div className="flex items-center gap-2 text-coliseu-muted">
                        <CreditCard size={16} />
                        <p className="text-xs font-medium">
                          Valor mensal aproximado no crédito
                        </p>
                      </div>

                      <p className="mt-2 text-xl font-bold tabular-nums text-coliseu-text">
                        {reais(
                          Number(form.credito || 0) /
                          Number(form.duracao)
                        )}

                        <span className="ml-1 text-xs font-normal text-coliseu-muted">
                          /mês
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              )}
            </SecaoFormulario>

            {form.id && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-amber-700">
                    <Tag size={18} />
                  </span>

                  <div>
                    <p className="text-sm font-semibold text-amber-900">
                      Atenção ao editar um plano existente
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-amber-800">
                      Mudar os valores afeta os alunos que já estão
                      neste plano. Para manter o preço deles, desative
                      este plano e crie um novo.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={ocupado}
                className={BOTAO_SECUNDARIO}
                onClick={() => {
                  setForm(null);
                  setErro("");
                }}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={ocupado}
                className={BOTAO_PRIMARIO}
              >
                {ocupado ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    Salvar plano
                  </>
                )}
              </button>
            </div>
          </form>
        </SectionCard>
      )}

      {/* Listagem */}
      <SectionCard
        title="Planos disponíveis"
        description="Organizados por composição e período de contratação."
        action={
          inativos > 0 ? (
            <button
              type="button"
              onClick={() => setVerInativos(!verInativos)}
              className={
                verInativos
                  ? "inline-flex items-center justify-center gap-2 rounded-lg bg-coliseu-dark px-3 py-2 text-xs font-medium text-white transition hover:bg-neutral-700"
                  : BOTAO_SECUNDARIO
              }
            >
              <span
                className={`size-2 rounded-full ${verInativos ? "bg-white" : "bg-neutral-400"
                  }`}
              />

              {verInativos
                ? "Ocultar desativados"
                : `Mostrar desativados (${inativos})`}
            </button>
          ) : undefined
        }
      >
        {visiveis.length === 0 ? (
          <div className="rounded-xl border border-dashed border-coliseu-border px-4 py-14 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-neutral-100 text-coliseu-muted">
              <CalendarDays size={23} />
            </div>

            <p className="mt-3 text-sm font-semibold text-coliseu-text">
              Nenhum plano cadastrado
            </p>

            <p className="mt-1 text-xs text-coliseu-muted">
              Cadastre um plano para começar a organizar as opções comerciais.
            </p>

            <button
              type="button"
              onClick={() => abrir(NOVO)}
              className={`${BOTAO_PRIMARIO} mt-4`}
            >
              <Plus size={16} />
              Cadastrar primeiro plano
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {grupos.map((grupo) => (
              <section key={grupo}>
                <div className="mb-4 flex items-center gap-3 border-b border-coliseu-border pb-3">
                  <span className="h-5 w-1 rounded-full bg-coliseu-red" />

                  <h4 className="text-sm font-bold text-coliseu-text">
                    {grupo}
                  </h4>

                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-coliseu-muted">
                    {dentroDoGrupo(grupo).length}
                  </span>
                </div>

                <div className="space-y-5">
                  {porPeriodo(grupo).map((sub) => (
                    <div key={sub.meses}>
                      {sub.meses > 0 && (
                        <div className="mb-3 flex items-center gap-2">
                          <span className="size-1.5 rounded-full bg-coliseu-red" />

                          <h5 className="text-xs font-semibold uppercase tracking-wide text-coliseu-muted">
                            {PERIODOS[sub.meses]}
                          </h5>
                        </div>
                      )}

                      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {sub.planos.map((p) => (
                          <li
                            key={p.id}
                            className={`flex min-w-0 flex-col overflow-hidden rounded-xl border bg-coliseu-surface transition hover:shadow-sm ${p.ativo
                              ? "border-coliseu-border"
                              : "border-coliseu-border opacity-70"
                              }`}
                          >
                            <div
                              className={`h-1 ${p.ativo
                                ? "bg-coliseu-red"
                                : "bg-neutral-300"
                                }`}
                            />

                            <div className="flex flex-1 flex-col p-4">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-coliseu-muted">
                                    {p.parceiro
                                      ? `Parceiro${p.nivel ? ` · ${p.nivel}` : ""}`
                                      : p.vezes_semana
                                        ? `${p.vezes_semana}x por semana`
                                        : PERIODOS[p.duracao_meses]}
                                  </p>

                                  <h6 className="mt-1 break-words text-base font-bold text-coliseu-text">
                                    {p.nome}
                                  </h6>
                                </div>

                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${p.ativo
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-neutral-100 text-coliseu-muted"
                                    }`}
                                >
                                  {p.ativo ? "Ativo" : "Inativo"}
                                </span>
                              </div>

                              {p.parceiro ? (
                                <div className="my-5 rounded-lg border border-blue-100 bg-blue-50 p-3">
                                  <div className="flex items-center gap-2 text-blue-900">
                                    <Users size={16} />
                                    <p className="text-sm font-semibold">
                                      {PARCEIROS[p.parceiro]}
                                    </p>
                                  </div>

                                  <p className="mt-1 text-xs leading-relaxed text-blue-700">
                                    Sem mensalidade direta para o aluno na academia.
                                  </p>
                                </div>
                              ) : (
                                <>
                                  <div className="mt-5">
                                    <p className="text-xs text-coliseu-muted">
                                      Mensalidade equivalente
                                    </p>

                                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-coliseu-text">
                                      {reais(p.mensal_credito)}

                                      <span className="ml-1 text-xs font-normal text-coliseu-muted">
                                        /mês
                                      </span>
                                    </p>
                                  </div>

                                  <dl className="mt-4 space-y-2 rounded-lg bg-neutral-50 p-3 text-sm">
                                    <div className="flex items-center justify-between gap-2">
                                      <dt className="text-xs text-coliseu-muted">
                                        Total no crédito
                                      </dt>

                                      <dd className="font-semibold tabular-nums text-coliseu-text">
                                        {reais(p.valor_credito)}
                                      </dd>
                                    </div>

                                    {p.valor_a_vista !== p.valor_credito && (
                                      <div className="flex items-center justify-between gap-2">
                                        <dt className="text-xs text-coliseu-muted">
                                          Total à vista
                                        </dt>

                                        <dd className="font-semibold tabular-nums text-emerald-700">
                                          {reais(p.valor_a_vista)}
                                        </dd>
                                      </div>
                                    )}
                                  </dl>
                                </>
                              )}

                              <div className="mt-auto flex items-center justify-end gap-2 border-t border-coliseu-border pt-3">
                                <button
                                  type="button"
                                  disabled={ocupado}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-coliseu-muted transition hover:bg-neutral-100 hover:text-coliseu-text disabled:opacity-40"
                                  onClick={() => editar(p)}
                                >
                                  <Tag size={14} />
                                  Editar
                                </button>

                                <button
                                  type="button"
                                  disabled={ocupado}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-40"
                                  onClick={() => excluir(p)}
                                >
                                  <Trash2 size={14} />
                                  Excluir
                                </button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </SectionCard>
    </section>
  );
}
