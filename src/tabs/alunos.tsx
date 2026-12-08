import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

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
  resumo: { ativos: number; inativos: number; inadimplentes: number; receita_mensal?: number };
  modalidades: { nome: string; total: number }[];
  total: number;
  por_pagina: number;
  alunos: Aluno[];
};
type Plano = Item & {
  inclui_funcional: boolean; qtd_artes: number | null; ativo: boolean;
  parceiro: string | null; nivel: string | null;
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
  id: null, nome: "", apelido: "", observacao: "", data_nascimento: "", cpf: "", telefone: "",
  responsavel_nome: "", plano_id: "",
  forma_pagamento: "pix", inadimplente: false, modalidades: [],
};
const FILTROS = [
  ["ativos", "Ativos"], ["inadimplentes", "Inadimplentes"],
  ["inativos", "Inativos"], ["todos", "Todos"],
];
const PAGAMENTOS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito",
  parceiro: "Parceiro",
};
const PARCEIROS: Record<string, string> = { wellhub: "Wellhub", totalpass: "TotalPass" };
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";

const formatarCpf = (v: string) =>
  v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1-$2");

const formatarTelefone = (v: string) => {
  let d = v.replace(/\D/g, "");
  // número colado com o código do país
  if (v.trim().startsWith("+55") || (d.length === 13 && d.startsWith("55"))) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d;
  const numero = d.slice(2);
  if (numero.length <= 4) return `(${d.slice(0, 2)}) ${numero}`;
  const corte = d.length === 11 ? 5 : 4;
  return `(${d.slice(0, 2)}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
};

// datas no formato AAAA-MM-DD podem ser comparadas como texto
function ehMenor(nascimento: string) {
  if (!nascimento) return false;
  const hoje = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");
  const corte = `${hoje.getFullYear() - 18}-${dois(hoje.getMonth() + 1)}-${dois(hoje.getDate())}`;
  return nascimento > corte;
}

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function mensagem(m: string) {
  if (m.includes("alunos_cpf_key")) return "Já existe um aluno com esse CPF.";
  if (m.includes("alunos_cpf_check")) return "O CPF precisa ter 11 números.";
  if (m.includes("alunos_telefone_check")) return "Informe o telefone com DDD.";
  return m;
}

export default function AlunosTab() {
  const [busca, setBusca] = useState("");
  const [consulta, setConsulta] = useState({ busca: "", filtro: "ativos", pagina: 1 });
  const [versao, setVersao] = useState(0);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [opcoes, setOpcoes] = useState<Opcoes | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  // espera a digitação parar antes de buscar
  useEffect(() => {
    const espera = setTimeout(() => {
      setConsulta((c) => (c.busca === busca ? c : { ...c, busca, pagina: 1 }));
    }, 300);
    return () => clearTimeout(espera);
  }, [busca]);

  useEffect(() => {
    let ignorar = false; // descarta respostas antigas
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
        if (error) return setErro(error.message);
        const novo = data as unknown as Painel;
        // a página ficou vazia (ex.: último aluno desativado): volta uma
        if (novo.alunos.length === 0 && consulta.pagina > 1) {
          setConsulta((c) => ({ ...c, pagina: c.pagina - 1 }));
        } else {
          setPainel(novo);
        }
      });
    return () => {
      ignorar = true;
    };
  }, [consulta, versao]);

  async function abrir(dados: Formulario) {
    setErro("");
    setForm(dados);
    // planos e modalidades só são buscados quando o formulário abre
    const [p, m] = await Promise.all([
      supabase.from("planos").select("id, nome, inclui_funcional, qtd_artes, ativo, parceiro, nivel").order("nome"),
      supabase.from("modalidades").select("id, nome, ativo, grupo").order("nome"),
    ]);
    const falha = p.error ?? m.error;
    if (falha) return setErro(falha.message);
    setOpcoes({ planos: p.data as Plano[], modalidades: m.data as Opcoes["modalidades"] });
  }

  const editar = (a: Aluno) =>
    abrir({
      id: a.id,
      nome: a.nome,
      apelido: a.apelido ?? "",
      observacao: a.observacao ?? "",
      data_nascimento: a.data_nascimento,
      cpf: "", // vazio mantém o CPF atual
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
    if (digitos !== 11 && !(form.id && digitos === 0))
      return setErro("O CPF precisa ter 11 números.");
    if (form.telefone.replace(/\D/g, "").length < 10)
      return setErro("Informe o telefone com DDD.");
    const menor = ehMenor(form.data_nascimento);
    if (menor && !form.responsavel_nome.trim())
      return setErro("Informe o nome do responsável.");
    if (form.modalidades.length === 0) return setErro("Escolha ao menos uma modalidade.");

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
      p_responsavel_nome: menor ? form.responsavel_nome : undefined,
      p_modalidades: form.modalidades,
      p_plano_id: form.plano_id,
      p_forma_pagamento: form.forma_pagamento,
      p_inadimplente: form.inadimplente,
    });
    setOcupado(false);
    if (error) return setErro(mensagem(error.message));
    setForm(null);
    setVersao((v) => v + 1);
  }

  async function alternarAtivo(a: Aluno) {
    if (a.ativo && !window.confirm(`Desativar ${a.nome}?`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("definir_aluno_ativo", {
      p_id: a.id,
      p_ativo: !a.ativo,
    });
    setOcupado(false);
    if (error) return setErro(mensagem(error.message));
    setForm(null);
    setVersao((v) => v + 1);
  }

  const alertaErro = erro && (
    <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">
      {erro}
    </p>
  );

  if (!painel) {
    return (
      <div className="p-6">
        {alertaErro || <p className="text-sm text-neutral-500">Carregando alunos...</p>}
        {erro && (
          <button className="text-sm underline"
            onClick={() => { setErro(""); setVersao((v) => v + 1); }}>
            Tentar de novo
          </button>
        )}
      </div>
    );
  }

  const { resumo } = painel;
  const paginas = Math.max(1, Math.ceil(painel.total / painel.por_pagina));
  const maiorTurma = Math.max(1, ...painel.modalidades.map((m) => m.total));
  const plano = opcoes?.planos.find((p) => p.id === form?.plano_id);
  const menorNoFormulario = !!form && ehMenor(form.data_nascimento);
  const escolhidas =
    opcoes?.modalidades.filter((m) => form?.modalidades.includes(m.id)) ?? [];
  const artes = escolhidas.filter((m) => m.grupo === "arte_marcial").length;
  // vazio quando as modalidades cabem no plano
  const incompativel = !plano
    ? ""
    : !plano.inclui_funcional && escolhidas.some((m) => m.grupo === "funcional")
      ? "Este plano não inclui Funcional."
      : plano.qtd_artes !== null && artes > plano.qtd_artes
        ? `Este plano permite ${plano.qtd_artes} arte(s) marcial(is).`
        : "";

  return (
    <section className="w-full min-w-0 bg-white p-6 text-black">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Alunos</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
        </div>
        <button disabled={ocupado} onClick={() => abrir(NOVO)}
          className="bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50">
          Novo aluno
        </button>
      </header>

      {/* Resumo */}
      <dl className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
        {[
          ["Ativos", resumo.ativos],
          ["Inadimplentes", resumo.inadimplentes],
          ["Inativos", resumo.inativos],
          ...(resumo.receita_mensal === undefined
            ? []
            : [["Receita mensal prevista", reais(resumo.receita_mensal)]]),
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="border border-t-2 border-neutral-200 border-t-black p-3">
            <dt className="text-xs uppercase text-neutral-500">{rotulo}</dt>
            <dd className={`mt-1 text-lg font-semibold sm:text-2xl ${rotulo === "Inadimplentes" && resumo.inadimplentes > 0 ? "text-red-600" : ""
              }`}>
              {valor}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mb-6 space-y-2 border border-neutral-200 p-3">
        <h3 className="text-xs uppercase text-neutral-500">Alunos ativos por modalidade</h3>
        {painel.modalidades.map((m) => (
          <div key={m.nome} className="flex items-center gap-3 text-sm">
            <span className="w-28 truncate">{m.nome}</span>
            <div className="h-1.5 flex-1 bg-neutral-100">
              <div className="h-full bg-red-600"
                style={{ width: `${(m.total / maiorTurma) * 100}%` }} />
            </div>
            <span className="w-8 text-right font-medium">{m.total}</span>
          </div>
        ))}
      </div>

      {alertaErro}

      {form && (
        <form key={form.id ?? "novo"} onSubmit={salvar}
          className="mb-6 space-y-4 border border-black p-4">
          <h3 className="text-sm font-semibold">
            {form.id ? "Editar aluno" : "Novo aluno"}
          </h3>

          <label className="block text-xs font-medium uppercase">
            Nome
            <input autoFocus required pattern=".*\S.*" value={form.nome} className={CAMPO}
              onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </label>

          <label className="block text-xs font-medium uppercase">
            Apelido (opcional)
            <input maxLength={40} value={form.apelido} className={CAMPO}
              placeholder="Como o aluno é chamado nas aulas"
              onChange={(e) => setForm({ ...form, apelido: e.target.value })} />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-xs font-medium uppercase">
              CPF
              <input required={!form.id} inputMode="numeric" value={form.cpf} className={CAMPO}
                placeholder={
                  painel.alunos.find((a) => a.id === form.id)?.cpf_mascarado ??
                  "000.000.000-00"
                }
                onChange={(e) => setForm({ ...form, cpf: formatarCpf(e.target.value) })} />
              {form.id && (
                <span className="mt-1 block normal-case text-neutral-500">
                  Deixe vazio para manter o atual.
                </span>
              )}
            </label>
            <label className="text-xs font-medium uppercase">
              Nascimento
              <input type="date" required value={form.data_nascimento} className={CAMPO}
                onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })} />
            </label>
            <label className="text-xs font-medium uppercase">
              {menorNoFormulario ? "Telefone do responsável" : "Telefone de contato"}
              <input type="tel" required value={form.telefone} className={CAMPO}
                placeholder="(00) 00000-0000"
                onChange={(e) =>
                  setForm({ ...form, telefone: formatarTelefone(e.target.value) })
                } />
            </label>
            {menorNoFormulario && (
              <label className="text-xs font-medium uppercase">
                Nome do responsável
                <input required pattern=".*\S.*" value={form.responsavel_nome} className={CAMPO}
                  onChange={(e) => setForm({ ...form, responsavel_nome: e.target.value })} />
                <span className="mt-1 block normal-case text-red-600">Aluno menor de idade.</span>
              </label>
            )}
            <label className="text-xs font-medium uppercase">
              Plano
              <select required value={opcoes ? form.plano_id : ""} className={CAMPO}
                disabled={!opcoes}
                onChange={(e) => {
                  const novo = opcoes?.planos.find((p) => p.id === e.target.value);
                  // aluno parceiro não paga direto; ao sair do parceiro, volta ao Pix
                  const forma = novo?.parceiro
                    ? "parceiro"
                    : form.forma_pagamento === "parceiro" ? "pix" : form.forma_pagamento;
                  setForm({ ...form, plano_id: e.target.value, forma_pagamento: forma });
                }}>
                <option value="">{opcoes ? "Selecione" : "Carregando..."}</option>
                {[null, "wellhub", "totalpass"].map((grupo) => {
                  const lista = (opcoes?.planos ?? []).filter(
                    (p) => p.parceiro === grupo && (p.ativo || p.id === form.plano_id)
                  );
                  if (lista.length === 0) return null;
                  const itens = lista.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}{p.ativo ? "" : " (inativo)"}
                    </option>
                  ));
                  return grupo === null ? itens : (
                    <optgroup key={grupo} label={`Parceiro ${PARCEIROS[grupo]}`}>{itens}</optgroup>
                  );
                })}
              </select>
            </label>
            {plano?.parceiro ? (
              <p className="self-end border-l-2 border-black pl-3 text-xs text-neutral-600">
                Aluno parceiro {PARCEIROS[plano.parceiro]}: não paga a mensalidade direto
                na academia. Os check-ins são conferidos no painel da plataforma.
              </p>
            ) : (
              <label className="text-xs font-medium uppercase">
                Forma de pagamento
                <select value={form.forma_pagamento} className={CAMPO}
                  onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })}>
                  {Object.entries(PAGAMENTOS)
                    .filter(([valor]) => valor !== "parceiro")
                    .map(([valor, nome]) => (
                      <option key={valor} value={valor}>{nome}</option>
                    ))}
                </select>
              </label>
            )}
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-medium uppercase">Modalidades</legend>
            <div className="flex flex-wrap gap-2">
              {opcoes?.modalidades
                .filter((m) => m.ativo || form.modalidades.includes(m.id))
                .map((m) => {
                  const marcada = form.modalidades.includes(m.id);
                  return (
                    <button key={m.id} type="button" aria-pressed={marcada}
                      onClick={() =>
                        setForm({
                          ...form,
                          modalidades: marcada
                            ? form.modalidades.filter((id) => id !== m.id)
                            : [...form.modalidades, m.id],
                        })
                      }
                      className={`border px-3 py-1 text-xs ${marcada
                          ? "border-black bg-black text-white"
                          : "border-neutral-300 text-neutral-600 hover:border-red-600"
                        }`}>
                      {m.nome}
                    </button>
                  );
                })}
            </div>
            {incompativel && (
              <p className="mt-2 text-xs text-red-600">{incompativel}</p>
            )}
          </fieldset>

          <label className="block text-xs font-medium uppercase">
            Observação (opcional)
            <textarea rows={3} maxLength={1000} value={form.observacao}
              className={`${CAMPO} resize-y normal-case`}
              placeholder="Graduação, lesões, pontos de atenção..."
              onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
            <span className="mt-1 block text-right normal-case text-neutral-400">
              {form.observacao.length}/1000
            </span>
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.inadimplente} className="accent-red-600"
              onChange={(e) => setForm({ ...form, inadimplente: e.target.checked })} />
            Inadimplente
          </label>

          <div className="flex justify-end gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
              onClick={() => { setForm(null); setErro(""); }}>
              Cancelar
            </button>
            <button disabled={ocupado || !opcoes || !!incompativel}
              className="bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
              {ocupado ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      )}

      {/* Lista */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTROS.map(([id, nome]) => (
          <button key={id} aria-pressed={consulta.filtro === id}
            onClick={() => setConsulta((c) => ({ ...c, filtro: id, pagina: 1 }))}
            className={`border px-3 py-1 text-xs ${consulta.filtro === id
                ? "border-black bg-black text-white"
                : "border-neutral-300 text-neutral-600 hover:border-red-600"
              }`}>
            {nome}
          </button>
        ))}
        <input type="search" aria-label="Buscar aluno" placeholder="Nome, apelido ou CPF completo"
          value={busca} onChange={(e) => setBusca(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-1 text-sm sm:ml-auto sm:w-72 outline-none focus:border-black" />
      </div>

      <ul aria-busy={atualizando}
        className={`border-t border-black ${atualizando ? "opacity-50" : ""}`}>
        {painel.alunos.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-neutral-200 py-3 sm:flex-nowrap">
            <div className={`w-full min-w-0 border-l-2 pl-3 sm:w-auto sm:flex-1 ${a.ativo ? "border-red-600" : "border-neutral-300 text-neutral-400"
              }`}>
              <p className="break-words text-sm font-medium sm:truncate">
                {a.nome}
                {a.apelido && (
                  <span className="ml-2 font-normal text-neutral-500">“{a.apelido}”</span>
                )}
                {a.inadimplente && (
                  <span className="ml-2 bg-red-600 px-1.5 py-0.5 text-[10px] uppercase text-white">
                    Inadimplente
                  </span>
                )}
              </p>
              <p className="text-xs text-neutral-500">
                {a.modalidades.map((m) => m.nome).join(" · ") || "Sem modalidade"}
              </p>
              <p className="break-words text-xs text-neutral-500 sm:truncate">
                {a.telefone ? formatarTelefone(a.telefone) : (
                  <span className="text-red-600">Sem telefone</span>
                )}
                {a.menor && (
                  a.responsavel_nome ? ` · Responsável: ${a.responsavel_nome}` : (
                    <span className="text-red-600"> · Sem responsável</span>
                  )
                )}
              </p>
              <p className="text-xs text-neutral-400">
                {a.plano ?? "Sem plano"} · {PAGAMENTOS[a.forma_pagamento]}
              </p>
              {a.observacao && (
                <p className="mt-1 line-clamp-2 break-words text-xs italic text-neutral-600">
                  {a.observacao}
                </p>
              )}
            </div>
            <button disabled={ocupado} className="py-2 pl-3.5 text-sm hover:underline sm:py-0 sm:pl-0"
              onClick={() => editar(a)}>
              Editar
            </button>
            <button disabled={ocupado} className="py-2 text-sm text-red-600 hover:underline sm:w-20 sm:py-0 sm:text-right"
              onClick={() => alternarAtivo(a)}>
              {a.ativo ? "Desativar" : "Reativar"}
            </button>
          </li>
        ))}
      </ul>

      <footer className="mt-3 flex items-center justify-between text-sm text-neutral-500">
        <span>
          {painel.total === 0
            ? "Nenhum aluno encontrado."
            : `${painel.total} ${painel.total === 1 ? "aluno" : "alunos"}`}
        </span>
        {paginas > 1 && (
          <div className="flex items-center gap-3">
            <button aria-label="Página anterior" className="px-2 disabled:opacity-30"
              disabled={atualizando || consulta.pagina <= 1}
              onClick={() => setConsulta((c) => ({ ...c, pagina: c.pagina - 1 }))}>
              ‹
            </button>
            <span>{consulta.pagina} de {paginas}</span>
            <button aria-label="Próxima página" className="px-2 disabled:opacity-30"
              disabled={atualizando || consulta.pagina >= paginas}
              onClick={() => setConsulta((c) => ({ ...c, pagina: c.pagina + 1 }))}>
              ›
            </button>
          </div>
        )}
      </footer>
    </section>
  );
}