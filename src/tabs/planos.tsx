import { useEffect, useState, type FormEvent } from "react";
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
import { CAMPO } from "../styles/classes";
import { PARCEIROS, PERIODOS } from "../utils/constants";
import { reais } from "../utils/format";
import Alert from "../components/ui/alert";
import Button from "../components/ui/button";
import FormField from "../components/ui/formField";
import FormSection from "../components/ui/formSection";
import LoadState from "../components/ui/loadState";
import PageHeader from "../components/ui/pageHeader";
import SectionCard from "../components/ui/sectionCard";
import StatCard from "../components/ui/statCard";
import type { Formulario, Plano } from "../types/planos";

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

function traduzirErro(m: string) {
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
      setErro(traduzirErro(error.message));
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

  if (carregando) return <LoadState message="Carregando planos..." />;

  return (
    <section className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Planos"
        description="Gerencie preços, modalidades e condições comerciais."
        action={
          <Button
            type="button"
            disabled={ocupado}
            onClick={() => abrir(NOVO)}
            variant="primary"
          >
            <Plus size={17} />
            Novo plano
          </Button>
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
      <Alert message={erro} onClose={() => setErro("")} />

      <Alert type="success" message={aviso} onClose={() => setAviso("")} />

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
            <FormSection
              title="Identificação"
              description="Nome e situação do plano."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nome do plano" required>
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
                </FormField>

                <div className="flex items-end">
                  <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-coliseu-border px-3 py-2.5 text-sm text-coliseu-text transition hover:bg-coliseu-raised">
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
            </FormSection>

            <div className="border-t border-coliseu-border" />

            <FormSection
              title="Modalidades incluídas"
              description="Defina quais atividades fazem parte do plano."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Quantidade de artes marciais">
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
                </FormField>

                <div className="flex items-end">
                  <label className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-coliseu-border px-3 py-2.5 text-sm text-coliseu-text transition hover:bg-coliseu-raised">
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
            </FormSection>

            <div className="border-t border-coliseu-border" />

            <FormSection
              title="Tipo de contratação"
              description="Escolha entre plano convencional e parceria."
            >
              <FormField label="Plano de parceiro">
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
              </FormField>

              {form.parceiro ? (
                <div className="rounded-xl border border-coliseu-info/30 bg-coliseu-info-light p-4">
                  <FormField label="Nível na plataforma">
                    <input
                      value={form.nivel}
                      className={CAMPO}
                      placeholder="Ex.: Basic+, Silver"
                      onChange={(e) =>
                        setForm({ ...form, nivel: e.target.value })
                      }
                    />
                  </FormField>

                  <p className="mt-3 text-xs leading-relaxed text-coliseu-info">
                    Plano de parceiro não tem valor: o aluno não paga a
                    mensalidade diretamente na academia e nunca aparece
                    como pendente.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Período de contratação">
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
                    </FormField>

                    {form.duracao === "1" && (
                      <FormField label="Frequência semanal">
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
                      </FormField>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Total no crédito (R$)" required>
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
                    </FormField>

                    <FormField label="Total à vista (R$)" required>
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
                    </FormField>
                  </div>

                  {form.credito && form.duracao && (
                    <div className="rounded-xl border border-coliseu-border bg-coliseu-background p-4">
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
            </FormSection>

            {form.id && (
              <div className="rounded-xl border border-coliseu-warn/30 bg-coliseu-warn-light p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-coliseu-warn">
                    <Tag size={18} />
                  </span>

                  <div>
                    <p className="text-sm font-semibold text-coliseu-warn">
                      Atenção ao editar um plano existente
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-coliseu-warn">
                      Mudar os valores afeta os alunos que já estão
                      neste plano. Para manter o preço deles, desative
                      este plano e crie um novo.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-coliseu-border pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                disabled={ocupado}
                variant="secondary"
                onClick={() => {
                  setForm(null);
                  setErro("");
                }}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                disabled={ocupado}
                variant="primary"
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
              </Button>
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
            <Button
              type="button"
              onClick={() => setVerInativos(!verInativos)}
              variant="secondary"
              size="sm"
            >
              {verInativos
                ? "Ocultar desativados"
                : `Mostrar desativados (${inativos})`}
            </Button>
          ) : undefined
        }
      >
        {visiveis.length === 0 ? (
          <div className="rounded-xl border border-dashed border-coliseu-border px-4 py-14 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-coliseu-raised text-coliseu-muted">
              <CalendarDays size={23} />
            </div>

            <p className="mt-3 text-sm font-semibold text-coliseu-text">
              Nenhum plano cadastrado
            </p>

            <p className="mt-1 text-xs text-coliseu-muted">
              Cadastre um plano para começar a organizar as opções comerciais.
            </p>

            <Button
              type="button"
              onClick={() => abrir(NOVO)}
              variant="primary"
              className="mt-4"
            >
              <Plus size={16} />
              Cadastrar primeiro plano
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            {grupos.map((grupo) => (
              <section key={grupo}>
                <div className="mb-4 flex items-center gap-3 border-b border-coliseu-border pb-3">
                  <h4 className="text-sm font-bold text-coliseu-text">
                    {grupo}
                  </h4>

                  <span className="rounded-full bg-coliseu-raised px-2 py-0.5 text-[10px] font-semibold text-coliseu-muted">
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
                                    ? "bg-coliseu-ok-light text-coliseu-ok"
                                    : "bg-coliseu-raised text-coliseu-muted"
                                    }`}
                                >
                                  {p.ativo ? "Ativo" : "Inativo"}
                                </span>
                              </div>

                              {p.parceiro ? (
                                <div className="my-5 rounded-lg border border-coliseu-info/30 bg-coliseu-info-light p-3">
                                  <div className="flex items-center gap-2 text-coliseu-info">
                                    <Users size={16} />
                                    <p className="text-sm font-semibold">
                                      {PARCEIROS[p.parceiro]}
                                    </p>
                                  </div>

                                  <p className="mt-1 text-xs leading-relaxed text-coliseu-info">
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

                                  <dl className="mt-4 space-y-2 rounded-lg bg-coliseu-background p-3 text-sm">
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

                                        <dd className="font-semibold tabular-nums text-coliseu-ok">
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
                                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-coliseu-muted transition hover:bg-coliseu-raised hover:text-coliseu-text disabled:opacity-40"
                                  onClick={() => editar(p)}
                                >
                                  <Tag size={14} />
                                  Editar
                                </button>

                                <button
                                  type="button"
                                  disabled={ocupado}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-coliseu-red-bright transition hover:bg-coliseu-red-light disabled:opacity-40"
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
