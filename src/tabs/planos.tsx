import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Plano = {
  id: string;
  nome: string;
  inclui_funcional: boolean;
  qtd_artes: number | null; // 0 = nenhuma | null = todas
  duracao_meses: number;
  valor_credito: number;
  valor_a_vista: number;
  mensal_credito: number;
  ativo: boolean;
  vezes_semana: number | null; // 2, 3 ou 6 (só no mensal)
  parceiro: string | null; // wellhub | totalpass
  nivel: string | null;
};

// no formulário os números ficam como texto enquanto são digitados
type Formulario = {
  id: string | null;
  nome: string;
  funcional: boolean;
  artes: string; // "todas" ou a quantidade
  duracao: string;
  credito: string;
  vista: string;
  vezes: string; // "" = sem limite
  parceiro: string; // "" = plano normal
  nivel: string;
  ativo: boolean;
};

const NOVO: Formulario = {
  id: null, nome: "", funcional: false, artes: "1", duracao: "1", credito: "", vista: "", vezes: "", parceiro: "", nivel: "", ativo: true,
};
const PERIODOS: Record<number, string> = {
  1: "Mensal", 3: "Trimestral", 6: "Semestral", 12: "Anual",
};
const PARCEIROS: Record<string, string> = { wellhub: "Wellhub", totalpass: "TotalPass" };
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const artesTexto = (n: number) => `${n} ${n === 1 ? "arte marcial" : "artes marciais"}`;

// o que o plano inclui
function composicao(p: Plano) {
  if (p.parceiro) return `Parceiro ${PARCEIROS[p.parceiro]}`;
  if (p.inclui_funcional) {
    if (p.qtd_artes === null) return "Livre · todas as modalidades";
    return p.qtd_artes === 0 ? "Funcional" : `Funcional + ${artesTexto(p.qtd_artes)}`;
  }
  return p.qtd_artes === null ? "Todas as artes marciais" : artesTexto(p.qtd_artes);
}
const ordem = (p: Plano) =>
  (p.parceiro ? 1000 : 0) + (p.qtd_artes ?? 99) * 2 + (p.inclui_funcional ? 1 : 0);

function mensagem(m: string) {
  if (m.includes("planos_ativo_unico"))
    return "Já existe um plano ativo com essa composição, período e frequência.";
  if (m.includes("planos_composicao"))
    return "Inclua o Funcional ou ao menos uma arte marcial.";
  if (m.includes("planos_check"))
    return "O valor à vista não pode ser maior que o do crédito.";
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

    if (error) setErro(error.message);
    else setPlanos(data as Plano[]);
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
    if (!form.parceiro && Number(form.vista) > Number(form.credito))
      return setErro("O valor à vista não pode ser maior que o do crédito.");
    if (!form.funcional && form.artes === "0")
      return setErro("Inclua o Funcional ou ao menos uma arte marcial.");

    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("salvar_plano", {
      p_id: form.id ?? undefined,
      p_nome: form.nome,
      p_inclui_funcional: form.funcional,
      p_qtd_artes: form.artes === "todas" ? undefined : Number(form.artes),
      p_duracao_meses: Number(form.duracao),
      p_valor_credito: Number(form.credito || 0),
      p_valor_a_vista: Number(form.vista || 0),
      p_vezes_semana: form.parceiro || form.duracao !== "1" || !form.vezes ? undefined : Number(form.vezes),
      p_parceiro: form.parceiro || undefined,
      p_nivel: form.parceiro ? form.nivel.trim() || undefined : undefined,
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
    const { data, error } = await supabase.rpc("excluir_plano", { p_id: p.id });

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

  // um grupo por composição: Funcional primeiro, Livre no fim
  const inativos = planos.filter((p) => !p.ativo).length;
  const visiveis = planos.filter((p) => p.ativo || verInativos);
  const grupos = [...new Set([...visiveis].sort((a, b) => ordem(a) - ordem(b)).map(composicao))];
  const dentroDoGrupo = (grupo: string) =>
    visiveis
      .filter((p) => composicao(p) === grupo)
      .sort((a, b) =>
        Number(b.ativo) - Number(a.ativo) || a.duracao_meses - b.duracao_meses ||
        (b.vezes_semana ?? 99) - (a.vezes_semana ?? 99));

  if (carregando) {
    return <p className="p-6 text-sm text-neutral-500">Carregando planos...</p>;
  }

  return (
    <section className="w-full">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Planos</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
        </div>
        <button disabled={ocupado} onClick={() => abrir(NOVO)}
          className="bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50">
          Novo plano
        </button>
      </header>

      {erro && (
        <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="mb-4 border-l-2 border-black pl-3 text-sm">{aviso}</p>
      )}

      {form && (
        <form key={form.id ?? "novo"} onSubmit={salvar}
          className="mb-6 space-y-4 border border-black p-4">
          <h3 className="text-sm font-semibold">
            {form.id ? "Editar plano" : "Novo plano"}
          </h3>

          <label className="block text-xs font-medium uppercase">
            Nome
            <input autoFocus required pattern=".*\S.*" value={form.nome} className={CAMPO}
              onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.funcional} className="accent-red-600"
              onChange={(e) => setForm({ ...form, funcional: e.target.checked })} />
            Inclui Funcional
          </label>

          <label className="block text-xs font-medium uppercase">
            Plano de parceiro
            <select value={form.parceiro} className={CAMPO}
              onChange={(e) => setForm({ ...form, parceiro: e.target.value })}>
              <option value="">Não (plano pago pelo aluno)</option>
              <option value="wellhub">Wellhub</option>
              <option value="totalpass">TotalPass</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="text-xs font-medium uppercase">
              Artes marciais
              <select value={form.artes} className={CAMPO}
                onChange={(e) => setForm({ ...form, artes: e.target.value })}>
                <option value="0">Nenhuma</option>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
                {Number(form.artes) > 4 && <option value={form.artes}>{form.artes}</option>}
                <option value="todas">Todas</option>
              </select>
            </label>

            {form.parceiro ? (
              <label className="text-xs font-medium uppercase">
                Nível na plataforma
                <input value={form.nivel} className={CAMPO} placeholder="Ex.: Basic+, Silver"
                  onChange={(e) => setForm({ ...form, nivel: e.target.value })} />
              </label>
            ) : (
              <>
                <label className="text-xs font-medium uppercase">
                  Período
                  <select value={form.duracao} className={CAMPO}
                    onChange={(e) =>
                      setForm({
                        ...form, duracao: e.target.value,
                        vezes: e.target.value === "1" ? form.vezes : ""
                      })
                    }>
                    {Object.entries(PERIODOS).map(([meses, nome]) => (
                      <option key={meses} value={meses}>{nome}</option>
                    ))}
                  </select>
                </label>

                {form.duracao === "1" && (
                  <label className="text-xs font-medium uppercase">
                    Frequência por semana
                    <select value={form.vezes} className={CAMPO}
                      onChange={(e) => setForm({ ...form, vezes: e.target.value })}>
                      <option value="">Sem limite</option>
                      <option value="6">6x</option>
                      <option value="3">3x</option>
                      <option value="2">2x</option>
                    </select>
                  </label>
                )}

                <label className="text-xs font-medium uppercase">
                  Total no crédito (R$)
                  <input type="number" required min="0.01" step="0.01" value={form.credito}
                    className={CAMPO}
                    onChange={(e) => setForm({ ...form, credito: e.target.value })} />
                </label>

                <label className="text-xs font-medium uppercase">
                  Total à vista (R$)
                  <input type="number" required min="0.01" step="0.01" value={form.vista}
                    className={CAMPO}
                    onChange={(e) => setForm({ ...form, vista: e.target.value })} />
                </label>
              </>
            )}
          </div>

          {form.parceiro && (
            <p className="text-xs text-neutral-600">
              Plano de parceiro não tem valor: o aluno não paga a mensalidade direto na
              academia e nunca aparece como pendente.
            </p>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.ativo} className="accent-red-600"
              onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
            Ativo
          </label>

          {form.id && (
            <p className="text-xs text-red-600">
              Mudar os valores afeta os alunos que já estão neste plano. Para manter o preço
              deles, desative este plano e crie um novo.
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
              onClick={() => { setForm(null); setErro(""); }}>
              Cancelar
            </button>
            <button disabled={ocupado}
              className="bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
              {ocupado ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      )}

      {inativos > 0 && (
        <button type="button" onClick={() => setVerInativos(!verInativos)}
          className="mb-4 text-xs text-neutral-500 hover:text-black hover:underline">
          {verInativos ? "Ocultar planos desativados" : `Mostrar planos desativados (${inativos})`}
        </button>
      )}

      {visiveis.length === 0 ? (
        <p className="text-sm text-neutral-500">Nenhum plano cadastrado.</p>
      ) : (
        <div className="space-y-8">
          {grupos.map((grupo) => (
            <div key={grupo}>
              <h3 className="mb-3 border-b border-black pb-2 text-xs font-medium uppercase">
                {grupo}
              </h3>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                {dentroDoGrupo(grupo)
                  .map((p) => (
                    <li key={p.id}
                      className={`flex flex-col border border-t-2 p-4 ${p.ativo
                          ? "border-neutral-200 border-t-red-600"
                          : "border-neutral-200 border-t-neutral-300 text-neutral-400"
                        }`}>
                      <p className="text-xs uppercase text-neutral-500">
                        {p.parceiro
                          ? `Parceiro${p.nivel ? ` · ${p.nivel}` : ""}`
                          : `${PERIODOS[p.duracao_meses]}${p.vezes_semana ? ` · ${p.vezes_semana}x por semana` : ""}`}
                        {!p.ativo && " · Inativo"}
                      </p>
                      <h4 className="mt-1 text-sm font-semibold">{p.nome}</h4>

                      {p.parceiro ? (
                        <p className="mb-4 mt-4 text-sm text-neutral-500">
                          Sem mensalidade: o aluno não paga direto na academia.
                        </p>
                      ) : (
                        <>
                          <p className="mt-4 text-2xl font-semibold">
                            {reais(p.mensal_credito)}
                            <span className="text-xs font-normal text-neutral-500">/mês</span>
                          </p>

                          <dl className="mb-4 mt-3 space-y-1 text-sm">
                            <div className="flex justify-between gap-2">
                              <dt className="text-neutral-500">Total no crédito</dt>
                              <dd>{reais(p.valor_credito)}</dd>
                            </div>
                            {p.valor_a_vista !== p.valor_credito && (
                              <div className="flex justify-between gap-2">
                                <dt className="text-neutral-500">Total à vista</dt>
                                <dd>{reais(p.valor_a_vista)}</dd>
                              </div>
                            )}
                          </dl>
                        </>
                      )}

                      <div className="mt-auto flex justify-end gap-4 border-t border-neutral-200 pt-3 text-sm">
                        <button disabled={ocupado} className="text-black hover:underline"
                          onClick={() => editar(p)}>
                          Editar
                        </button>
                        <button disabled={ocupado} className="text-red-600 hover:underline"
                          onClick={() => excluir(p)}>
                          Excluir
                        </button>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}