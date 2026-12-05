import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type Modalidade = { id: string; nome: string; ativo: boolean };
type Professor = {
  id: string;
  nome: string;
  apelido: string | null;
  escala: string | null;
  ativo: boolean;
  modalidades: string[]; // ids
};
type Formulario = Omit<Professor, "id" | "escala" | "apelido"> & {
  id: string | null;
  apelido: string;
  escala: string;
};

const NOVO: Formulario = { id: null, nome: "", apelido: "", escala: "", ativo: true, modalidades: [] };
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";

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
      supabase.from("professores").select("id, nome, apelido, escala, ativo").order("nome"),
      supabase.from("modalidades").select("id, nome, ativo").order("nome"),
      supabase.from("professor_modalidades").select("professor_id, modalidade_id"),
    ]);
    const falha = p.error ?? m.error ?? v.error;

    if (falha) {
      setErro(falha.message);
    } else {
      setModalidades(m.data as Modalidade[]);
      setProfessores(
        (p.data as Omit<Professor, "modalidades">[]).map((prof) => ({
          ...prof,
          modalidades: v
            .data!.filter((x) => x.professor_id === prof.id)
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
      f && {
        ...f,
        modalidades: f.modalidades.includes(id)
          ? f.modalidades.filter((m) => m !== id)
          : [...f.modalidades, id],
      }
    );
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (form.modalidades.length === 0) return setErro("Escolha ao menos uma modalidade.");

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
      setAviso("Professor salvo.");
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
    const { data, error } = await supabase.rpc("excluir_professor", { p_id: p.id });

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

  const nomeDe = (id: string) => modalidades.find((m) => m.id === id)?.nome;

  if (carregando) {
    return <p className="p-6 text-sm text-neutral-500">Carregando professores...</p>;
  }

  return (
    <section className="w-full min-w-0">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Professores</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
        </div>
        <button disabled={ocupado} onClick={() => abrir(NOVO)}
          className="bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50">
          Novo professor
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
            {form.id ? "Editar professor" : "Novo professor"}
          </h3>

          <label className="block text-xs font-medium uppercase">
            Nome
            <input autoFocus required pattern=".*\S.*" value={form.nome} className={CAMPO}
              onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </label>

          <label className="block text-xs font-medium uppercase">
            Apelido (opcional)
            <input maxLength={40} value={form.apelido} className={CAMPO}
              onChange={(e) => setForm({ ...form, apelido: e.target.value })} />
          </label>

          <label className="block text-xs font-medium uppercase">
            Escala / rotina
            <textarea rows={2} value={form.escala} className={CAMPO}
              onChange={(e) => setForm({ ...form, escala: e.target.value })} />
          </label>

          <fieldset>
            <legend className="mb-2 text-xs font-medium uppercase">Modalidades</legend>
            <div className="flex flex-wrap gap-2">
              {modalidades
                .filter((m) => m.ativo || form.modalidades.includes(m.id))
                .map((m) => {
                  const marcada = form.modalidades.includes(m.id);
                  return (
                    <button key={m.id} type="button" aria-pressed={marcada}
                      onClick={() => alternar(m.id)}
                      className={`border px-3 py-1 text-xs ${marcada
                          ? "border-black bg-black text-white"
                          : "border-neutral-300 text-neutral-600 hover:border-red-600"
                        }`}>
                      {m.nome}
                    </button>
                  );
                })}
            </div>
          </fieldset>

          {form.id && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.ativo} className="accent-red-600"
                onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
              Ativo
            </label>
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

      {professores.length === 0 ? (
        <p className="text-sm text-neutral-500">Nenhum professor cadastrado.</p>
      ) : (
        <ul className="border-t border-black">
          {professores.map((p) => (
            <li key={p.id}
              className="flex items-center gap-4 border-b border-neutral-200 py-3">
              <div className={`min-w-0 flex-1 border-l-2 pl-3 ${p.ativo ? "border-red-600" : "border-neutral-300 text-neutral-400"
                }`}>
                <p className="text-sm font-medium">
                  {p.nome}
                  {p.apelido && (
                    <span className="ml-2 font-normal text-neutral-500">“{p.apelido}”</span>
                  )}
                  {!p.ativo && <span className="ml-2 text-xs uppercase">Inativo</span>}
                </p>
                <p className="text-xs text-neutral-500">
                  {p.modalidades.map(nomeDe).join(" · ") || "Sem modalidade"}
                </p>
                {p.escala && (
                  <p className="whitespace-pre-line text-xs text-neutral-400">{p.escala}</p>
                )}
              </div>
              <button disabled={ocupado} className="text-sm hover:underline"
                onClick={() => abrir({ ...p, apelido: p.apelido ?? "", escala: p.escala ?? "" })}>
                Editar
              </button>
              <button disabled={ocupado} className="text-sm text-red-600 hover:underline"
                onClick={() => excluir(p)}>
                Excluir
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}