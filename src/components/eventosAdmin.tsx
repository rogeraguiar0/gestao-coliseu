import {
  useEffect, useRef, useState, type FormEvent, type ReactNode,
} from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

type EventoLinha = {
  id: string; titulo: string; data: string; local: string | null;
  descricao: string | null; valor_padrao: number;
  participantes: number; esperado: number; recebido: number; pendentes: number;
};
type Lista = { total: number; por_pagina: number; proximos: number; eventos: EventoLinha[] };

type Participante = {
  id: string; aluno_id: string | null; professor_id: string | null;
  tipo: "aluno" | "professor" | "convidado"; convidado: boolean; nome: string;
  contato: string | null; valor: number; pago: boolean; forma: string | null;
  data_pagamento: string | null; observacao: string | null;
};
type Detalhe = {
  evento: {
    id: string; titulo: string; data: string; local: string | null;
    descricao: string | null; valor_padrao: number;
  };
  resumo: { participantes: number; esperado: number; recebido: number; pendentes: number };
  participantes: Participante[];
};
type PessoaBusca = { id: string; nome: string; apelido?: string | null; telefone: string | null; tipo: "aluno" | "professor" };
const chave = (tipo: string, id: string) => `${tipo}:${id}`;

type FormEvento = {
  id?: string; titulo: string; data: string; local: string; descricao: string; valor: string;
};
type FormParticipante = {
  id?: string; aluno_id: string | null; professor_id: string | null;
  tipo: "aluno" | "professor" | "convidado"; nome: string; contato: string;
  valor: string; observacao: string; pago: boolean; forma: string; data: string;
  convidado: boolean;
};
type Janela =
  | { tipo: "evento"; form: FormEvento }
  | { tipo: "alunos" }
  | { tipo: "participante"; form: FormParticipante };

const PAGAMENTOS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito",
};
const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black";
const BOTAO_PRETO =
  "bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50";

const reais = (v: number) =>
  v?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dois = (n: number) => String(n).padStart(2, "0");
const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
};
const paraData = (data: string) => {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(a, m - 1, d);
};
const dataExtensa = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const diaDaSemana = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", { weekday: "long" });
const br = (data: string) => data.split("-").reverse().join("/");
const formatarContato = (t: string) =>
  t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

function Modal(props: {
  titulo: string; fecharNoFundo?: boolean; aoFechar: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current!;
    if (!dialogo.open) dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={props.titulo}
      className="m-auto w-[min(640px,calc(100%-2rem))] border border-t-2 border-black border-t-red-600 bg-white p-0 text-black backdrop:bg-black/40"
      onCancel={(e) => { e.preventDefault(); props.aoFechar(); }}
      onClick={(e) => {
        if (e.target === ref.current && props.fecharNoFundo) props.aoFechar();
      }}>
      <div className="flex max-h-[85vh] flex-col p-4">{props.children}</div>
    </dialog>
  );
}

function Erro({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="mb-4 border-l-2 border-red-600 pl-3 text-sm text-red-600">
      {texto}
    </p>
  ) : null;
}

function Cabecalho(props: { titulo: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold">{props.titulo}</h2>
        <div className="mt-2 h-0.5 w-8 bg-red-600" />
      </div>
      {props.children}
    </header>
  );
}

function Indicadores({ itens }: { itens: [string, string | number, boolean?][] }) {
  return (
    <dl className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
      {itens.map(([rotulo, valor, alerta]) => (
        <div key={rotulo} className="border border-t-2 border-neutral-200 border-t-black p-3">
          <dt className="text-xs uppercase text-neutral-500">{rotulo}</dt>
          <dd className={`mt-1 text-lg font-semibold sm:text-2xl ${alerta ? "text-red-600" : ""}`}>
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------ */
/* Formulário do evento (novo e edição)                                */
/* ------------------------------------------------------------------ */
function JanelaEvento(props: {
  inicial: FormEvento; aoFechar: () => void; aoSalvar: (id: string) => void;
}) {
  const [form, setForm] = useState(props.inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    const { data, error } = await supabase.rpc("salvar_evento", {
      p_id: form.id,
      p_titulo: form.titulo,
      p_data: form.data,
      p_local: form.local || undefined,
      p_descricao: form.descricao || undefined,
      p_valor_padrao: Number(form.valor || 0),
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar(data as unknown as string);
  }

  return (
    <Modal titulo={form.id ? "Editar evento" : "Novo evento"} aoFechar={props.aoFechar}>
      <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto">
        <h3 className="border-b border-black pb-3 text-xl font-semibold">
          {form.id ? "Editar evento" : "Novo evento"}
        </h3>
        <label className="block text-xs font-medium uppercase">
          Título
          <input autoFocus required maxLength={120} value={form.titulo} className={CAMPO}
            placeholder="Ex.: Troca de faixas de dezembro"
            onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium uppercase">
            Data
            <input type="date" required value={form.data} className={CAMPO}
              onChange={(e) => setForm({ ...form, data: e.target.value })} />
          </label>
          <label className="text-xs font-medium uppercase">
            Valor por participante (R$)
            <input type="number" min="0" step="0.01" value={form.valor} className={CAMPO}
              onChange={(e) => setForm({ ...form, valor: e.target.value })} />
          </label>
        </div>
        <label className="block text-xs font-medium uppercase">
          Local
          <input maxLength={120} value={form.local} className={CAMPO}
            onChange={(e) => setForm({ ...form, local: e.target.value })} />
        </label>
        <label className="block text-xs font-medium uppercase">
          Descrição
          <textarea rows={5} maxLength={2000} value={form.descricao}
            className={`${CAMPO} resize-y normal-case`}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
        </label>
        {form.id && (
          <p className="text-xs text-neutral-500">
            Mudar o valor não altera quem já está no evento. Só vale para os próximos
            participantes.
          </p>
        )}
        <Erro texto={erro} />
        <div className="flex justify-end gap-3">
          <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
            onClick={props.aoFechar}>
            Cancelar
          </button>
          <button disabled={ocupado} className={BOTAO_PRETO}>
            {ocupado ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Escolher alunos e professores (vários de uma vez)                   */
/* ------------------------------------------------------------------ */
function JanelaPessoas(props: {
  eventoId: string; jaNoEvento: Set<string>;
  aoFechar: () => void; aoSalvar: (qtd: number) => void;
}) {
  const [busca, setBusca] = useState("");
  const [resultado, setResultado] = useState<PessoaBusca[] | null>(null);
  const [escolhidos, setEscolhidos] = useState<Map<string, PessoaBusca>>(new Map());
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;
    const espera = setTimeout(() => {
      supabase.rpc("buscar_pessoas", { p_busca: busca }).then(({ data, error }) => {
        if (ignorar) return;
        if (error) return setErro(error.message);
        setErro("");
        setResultado(data as unknown as PessoaBusca[]);
      });
    }, 250);
    return () => {
      ignorar = true;
      clearTimeout(espera);
    };
  }, [busca]);

  function alternar(a: PessoaBusca) {
    const novo = new Map(escolhidos);
    const k = chave(a.tipo, a.id);
    if (novo.has(k)) novo.delete(k);
    else novo.set(k, a);
    setEscolhidos(novo);
  }

  async function adicionar() {
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("adicionar_participantes", {
      p_evento_id: props.eventoId,
      p_alunos: [...escolhidos.values()].filter((x) => x.tipo === "aluno").map((x) => x.id),
      p_professores: [...escolhidos.values()].filter((x) => x.tipo === "professor").map((x) => x.id),
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar(escolhidos.size);
  }

  return (
    <Modal titulo="Adicionar pessoas" aoFechar={props.aoFechar}>
      <h3 className="border-b border-black pb-3 text-xl font-semibold">Adicionar alunos e professores</h3>
      <input type="search" autoFocus aria-label="Buscar pessoa" placeholder="Buscar pelo nome"
        value={busca} onChange={(e) => setBusca(e.target.value)} className={`${CAMPO} mb-3`} />

      <ul className="min-h-40 flex-1 overflow-y-auto border-t border-neutral-200">
        {resultado?.map((a) => {
          const k = chave(a.tipo, a.id);
          const jaEsta = props.jaNoEvento.has(k);
          return (
            <li key={k} className="border-b border-neutral-200">
              <label className={`flex items-center gap-3 py-2 text-sm ${jaEsta ? "text-neutral-400" : "cursor-pointer"
                }`}>
                <input type="checkbox" className="accent-red-600" disabled={jaEsta}
                  checked={jaEsta || escolhidos.has(k)} onChange={() => alternar(a)} />
                <span className="min-w-0 flex-1 wrap-break-word">
                  {a.nome}
                  {a.apelido && <span className="ml-1 text-neutral-500">“{a.apelido}”</span>}
                  {a.tipo === "professor" && (
                    <span className="ml-2 border border-neutral-300 px-1.5 py-0.5 text-[10px] uppercase text-neutral-500">
                      Professor
                    </span>
                  )}
                </span>
                {jaEsta && <span className="text-xs">já no evento</span>}
              </label>
            </li>
          );
        })}
        {resultado && resultado.length === 0 && (
          <li className="py-4 text-sm text-neutral-500">Nenhum aluno ou professor ativo encontrado.</li>
        )}
        {!resultado && <li className="py-4 text-sm text-neutral-500">Carregando...</li>}
      </ul>
      {resultado?.length === 30 && (
        <p className="mt-2 text-xs text-neutral-500">Mostrando os 30 primeiros. Refine a busca.</p>
      )}

      <div className="mt-4"><Erro texto={erro} /></div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-neutral-500">
          {escolhidos.size} {escolhidos.size === 1 ? "escolhido" : "escolhidos"}
        </span>
        <div className="flex gap-3">
          <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
            onClick={props.aoFechar}>
            Cancelar
          </button>
          <button type="button" disabled={ocupado || escolhidos.size === 0}
            className={BOTAO_PRETO} onClick={adicionar}>
            {ocupado ? "Adicionando..." : `Adicionar${escolhidos.size ? ` (${escolhidos.size})` : ""}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Participante: convidado novo, ou edição/pagamento                   */
/* ------------------------------------------------------------------ */
function JanelaParticipante(props: {
  eventoId: string; inicial: FormParticipante;
  aoFechar: () => void; aoSalvar: () => void;
}) {
  const [form, setForm] = useState(props.inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const novo = !form.id;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("salvar_participante", {
      p_evento_id: props.eventoId,
      p_id: form.id,
      p_aluno_id: form.aluno_id ?? undefined,
      p_professor_id: form.professor_id ?? undefined,
      p_convidado_nome: form.convidado ? form.nome : undefined,
      p_convidado_contato: form.convidado ? form.contato || undefined : undefined,
      p_valor: form.valor === "" ? undefined : Number(form.valor),
      p_observacao: form.observacao || undefined,
      p_pago: form.pago,
      p_forma: form.pago ? form.forma : undefined,
      p_data_pagamento: form.pago ? form.data : undefined,
    });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar();
  }

  async function remover() {
    if (!window.confirm(`Remover ${form.nome} do evento?`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.rpc("remover_participante", { p_id: form.id! });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoSalvar();
  }

  const titulo = novo ? "Adicionar convidado" : form.nome;

  return (
    <Modal titulo={titulo} aoFechar={props.aoFechar}>
      <form onSubmit={salvar} className="min-h-0 space-y-4 overflow-y-auto">
        <h3 className="wrap-break-word border-b border-black pb-3 text-xl font-semibold">{titulo}</h3>

        {form.convidado ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-xs font-medium uppercase">
              Nome
              <input autoFocus={novo} required maxLength={120} value={form.nome} className={CAMPO}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </label>
            <label className="text-xs font-medium uppercase">
              Contato / responsável
              <input maxLength={120} value={form.contato} className={CAMPO}
                placeholder="Telefone ou quem é"
                onChange={(e) => setForm({ ...form, contato: e.target.value })} />
            </label>
          </div>
        ) : (
          <p className="text-sm text-neutral-500">
            {form.tipo === "professor" ? "Professor" : "Aluno"}{form.contato ? ` · ${formatarContato(form.contato)}` : ""}
          </p>
        )}

        <label className="block text-xs font-medium uppercase sm:w-1/2">
          Valor (R$)
          <input type="number" min="0" step="0.01" required value={form.valor} className={CAMPO}
            onChange={(e) => setForm({ ...form, valor: e.target.value })} />
          <span className="mt-1 block text-xs font-normal normal-case text-neutral-500">
            Use 0 para isentar (não fica como pendente).
          </span>
        </label>

        <label className="block text-xs font-medium uppercase">
          Observação
          <textarea rows={3} maxLength={500} value={form.observacao}
            className={`${CAMPO} resize-y normal-case`}
            placeholder="Ex.: pediu camisa tamanho M"
            onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
        </label>

        <div className="space-y-3 border border-neutral-200 bg-neutral-50 p-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={form.pago} className="accent-red-600"
              onChange={(e) => setForm({ ...form, pago: e.target.checked })} />
            Já pagou
          </label>
          {form.pago && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium uppercase">
                Forma de pagamento
                <select value={form.forma} className={CAMPO}
                  onChange={(e) => setForm({ ...form, forma: e.target.value })}>
                  {Object.entries(PAGAMENTOS).map(([v, nome]) => (
                    <option key={v} value={v}>{nome}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium uppercase">
                Data do pagamento
                <input type="date" required max={hoje()} value={form.data} className={CAMPO}
                  onChange={(e) => setForm({ ...form, data: e.target.value })} />
              </label>
            </div>
          )}
        </div>

        <Erro texto={erro} />
        <div className="flex items-center justify-between gap-3">
          {novo ? <span /> : (
            <button type="button" disabled={ocupado}
              className="py-2 text-sm text-red-600 hover:underline disabled:opacity-50"
              onClick={remover}>
              Remover do evento
            </button>
          )}
          <div className="flex gap-3">
            <button type="button" disabled={ocupado} className="px-4 py-2 text-sm"
              onClick={props.aoFechar}>
              Cancelar
            </button>
            <button disabled={ocupado} className={BOTAO_PRETO}>
              {ocupado ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Detalhe de um evento                                                */
/* ------------------------------------------------------------------ */
function EventoDetalhe(props: { id: string; aoVoltar: () => void }) {
  const [dados, setDados] = useState<Detalhe | null>(null);
  const [versao, setVersao] = useState(0);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;
    supabase.rpc("detalhe_evento", { p_id: props.id }).then(({ data, error }) => {
      if (ignorar) return;
      if (error) return setErro(error.message);
      setDados(data as unknown as Detalhe);
    });
    return () => {
      ignorar = true;
    };
  }, [props.id, versao]);

  const recarregar = () => setVersao((v) => v + 1);

  function pagamentoPadrao(p: Participante): FormParticipante {
    return {
      id: p.id, aluno_id: p.aluno_id, professor_id: p.professor_id, tipo: p.tipo,
      convidado: p.convidado, nome: p.nome,
      contato: p.contato ?? "", valor: String(p.valor), observacao: p.observacao ?? "",
      pago: p.pago, forma: p.forma ?? "pix", data: p.data_pagamento ?? hoje(),
    };
  }

  async function excluir() {
    if (!dados) return;
    const { titulo } = dados.evento;
    const qtd = dados.resumo.participantes;
    const confirmado = window.confirm(
      `Excluir o evento "${titulo}"?\n\n` +
      (qtd ? `Os ${qtd} participantes e seus pagamentos também serão apagados. ` : "") +
      "Essa ação não pode ser desfeita."
    );
    if (!confirmado) return;
    setOcupado(true);
    const { error } = await supabase.rpc("excluir_evento", { p_id: props.id });
    setOcupado(false);
    if (error) return setErro(error.message);
    props.aoVoltar();
  }

  if (!dados) {
    return (
      <div className="">
        <button className="mb-4 text-sm underline" onClick={props.aoVoltar}>← Eventos</button>
        {erro ? <Erro texto={erro} /> : <p className="text-sm text-neutral-500">Carregando evento...</p>}
      </div>
    );
  }

  const { evento, resumo, participantes } = dados;
  const falta = resumo.esperado - resumo.recebido;

  return (
    <section className="w-full">
      <button type="button" className="mb-4 py-1 text-sm text-neutral-500 hover:text-red-600"
        onClick={props.aoVoltar}>
        ← Eventos
      </button>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="wrap-break-word text-xl font-semibold">{evento.titulo}</h2>
          <div className="mt-2 h-0.5 w-8 bg-red-600" />
          <p className="mt-3 text-sm">
            {dataExtensa(evento.data)}
            <span className="text-xs uppercase text-neutral-400"> · {diaDaSemana(evento.data)}</span>
          </p>
          {evento.local && <p className="text-sm text-neutral-600">{evento.local}</p>}
        </div>
        <div className="flex gap-4 text-sm">
          <button disabled={ocupado} className="py-1 hover:underline"
            onClick={() => setJanela({
              tipo: "evento",
              form: {
                id: evento.id, titulo: evento.titulo, data: evento.data,
                local: evento.local ?? "", descricao: evento.descricao ?? "",
                valor: String(evento.valor_padrao),
              },
            })}>
            Editar
          </button>
          <button disabled={ocupado} className="py-1 text-red-600 hover:underline" onClick={excluir}>
            Excluir
          </button>
        </div>
      </header>

      {evento.descricao && (
        <p className="mb-6 whitespace-pre-wrap wrap-break-word border-l-2 border-neutral-200 pl-4 text-sm leading-6 text-neutral-600">
          {evento.descricao}
        </p>
      )}

      <Indicadores itens={[
        ["Participantes", resumo.participantes],
        ["Esperado", reais(resumo.esperado)],
        ["Recebido", reais(resumo.recebido)],
        ["Falta receber", reais(falta), falta > 0],
      ]} />

      {aviso && <p role="status" className="mb-4 border-l-2 border-black pl-3 text-sm">{aviso}</p>}
      {!janela && <Erro texto={erro} />}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-medium uppercase text-neutral-500">
          Participantes · valor padrão {reais(evento.valor_padrao)}
        </h3>
        <div className="flex gap-2">
          <button className="border border-black px-3 py-2 text-sm hover:bg-black hover:text-white"
            onClick={() => { setAviso(""); setJanela({ tipo: "alunos" }); }}>
            Adicionar pessoas
          </button>
          <button className="border border-neutral-300 px-3 py-2 text-sm hover:border-black"
            onClick={() => {
              setAviso("");
              setJanela({
                tipo: "participante",
                form: {
                  aluno_id: null, professor_id: null, tipo: "convidado",
                  convidado: true, nome: "", contato: "",
                  valor: String(evento.valor_padrao), observacao: "", pago: false,
                  forma: "pix", data: hoje(),
                },
              });
            }}>
            Adicionar convidado
          </button>
        </div>
      </div>

      <ul className="border-t border-black">
        {participantes.map((p) => {
          // valor 0 e sem pagamento = isento (ex.: professor), não fica pendente
          const isento = !p.pago && p.valor === 0;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-200 sm:flex-nowrap">
              <button type="button" aria-haspopup="dialog"
                onClick={() => setJanela({ tipo: "participante", form: pagamentoPadrao(p) })}
                className={`flex min-w-0 flex-1 items-center gap-4 border-l-2 py-3 pl-3 text-left hover:bg-neutral-50 ${p.pago ? "border-black" : isento ? "border-neutral-300" : "border-red-600"
                  }`}>
                <span className="min-w-0 flex-1">
                  <span className="block wrap-break-word text-sm font-medium">
                    {p.nome}
                    {p.tipo !== "aluno" && (
                      <span className="ml-2 border border-neutral-300 px-1.5 py-0.5 text-[10px] uppercase text-neutral-500">
                        {p.tipo === "professor" ? "Professor" : "Convidado"}
                      </span>
                    )}
                  </span>
                  {p.convidado && p.contato && (
                    <span className="block wrap-break-word text-xs text-neutral-500">{p.contato}</span>
                  )}
                  {p.observacao && (
                    <span className="line-clamp-1 wrap-break-word text-xs text-neutral-500">{p.observacao}</span>
                  )}
                  <span className={`block text-xs ${p.pago || isento ? "text-neutral-400" : "text-red-600"}`}>
                    {p.pago
                      ? `Pago em ${br(p.data_pagamento!)} · ${PAGAMENTOS[p.forma ?? ""] ?? p.forma}`
                      : isento ? "Isento" : "Pendente"}
                  </span>
                </span>
                <span className={`shrink-0 text-sm font-semibold ${isento ? "text-neutral-400" : ""}`}>
                  {isento ? "Isento" : reais(p.valor)}
                </span>
              </button>
              {!p.pago && !isento && (
                <button type="button" aria-label={`Receber de ${p.nome}`}
                  className="ml-auto shrink-0 border border-black px-3 py-2 text-sm hover:bg-black hover:text-white sm:ml-0 sm:py-1"
                  onClick={() => setJanela({
                    tipo: "participante",
                    form: { ...pagamentoPadrao(p), pago: true },
                  })}>
                  Receber
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {participantes.length === 0 && (
        <p className="py-4 text-sm text-neutral-500">Ninguém adicionado ainda.</p>
      )}

      {janela?.tipo === "evento" && (
        <JanelaEvento inicial={janela.form} aoFechar={() => setJanela(null)}
          aoSalvar={() => { setJanela(null); recarregar(); }} />
      )}
      {janela?.tipo === "alunos" && (
        <JanelaPessoas eventoId={props.id}
          jaNoEvento={new Set(participantes.flatMap((p) =>
            p.aluno_id ? [chave("aluno", p.aluno_id)]
              : p.professor_id ? [chave("professor", p.professor_id)] : []))}
          aoFechar={() => setJanela(null)}
          aoSalvar={(qtd) => {
            setJanela(null);
            setAviso(`${qtd} ${qtd === 1 ? "pessoa adicionada" : "pessoas adicionadas"}.`);
            recarregar();
          }} />
      )}
      {janela?.tipo === "participante" && (
        <JanelaParticipante eventoId={props.id} inicial={janela.form}
          aoFechar={() => setJanela(null)}
          aoSalvar={() => { setJanela(null); recarregar(); }} />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Lista de eventos                                                    */
/* ------------------------------------------------------------------ */
export default function EventosAdmin() {
  const [aberto, setAberto] = useState<string | null>(null);
  const [lista, setLista] = useState<Lista | null>(null);
  const [pagina, setPagina] = useState(1);
  const [versao, setVersao] = useState(0);
  const [janela, setJanela] = useState<FormEvento | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (aberto) return;
    let ignorar = false;
    setAtualizando(true);
    supabase.rpc("painel_eventos", { p_pagina: pagina }).then(({ data, error }) => {
      if (ignorar) return;
      setAtualizando(false);
      if (error) return setErro(error.message);
      setErro("");
      setLista(data as unknown as Lista);
    });
    return () => {
      ignorar = true;
    };
  }, [pagina, versao, aberto]);

  if (aberto) {
    return (
      <EventoDetalhe id={aberto}
        aoVoltar={() => { setAberto(null); setVersao((v) => v + 1); }} />
    );
  }

  if (!lista) {
    return (
      <div className="">
        {erro ? <Erro texto={erro} /> : <p className="text-sm text-neutral-500">Carregando eventos...</p>}
        {erro && (
          <button className="text-sm underline" onClick={() => { setErro(""); setVersao((v) => v + 1); }}>
            Tentar de novo
          </button>
        )}
      </div>
    );
  }

  const paginas = Math.max(1, Math.ceil(lista.total / lista.por_pagina));

  return (
    <section className="w-full">
      <Cabecalho titulo="Eventos">
        <button className={BOTAO_PRETO}
          onClick={() => setJanela({
            titulo: "", data: hoje(), local: "", descricao: "", valor: "",
          })}>
          Novo evento
        </button>
      </Cabecalho>

      <Erro texto={erro} />

      <ul aria-busy={atualizando}
        className={`border-t border-black ${atualizando ? "opacity-50" : ""}`}>
        {lista.eventos.map((e) => (
          <li key={e.id} className="border-b border-neutral-200">
            <button type="button" onClick={() => setAberto(e.id)}
              className="group flex w-full flex-wrap items-center gap-x-4 gap-y-1 border-l-2 border-red-600 py-4 pl-4 text-left">
              <span className="min-w-0 flex-1">
                <span className="block wrap-break-word text-lg font-semibold group-hover:text-red-600">
                  {e.titulo}
                </span>
                <span className="block text-sm text-neutral-600">
                  {dataExtensa(e.data)}{e.local ? ` · ${e.local}` : ""}
                </span>
                <span className="mt-1 block text-xs text-neutral-500">
                  {e.participantes} {e.participantes === 1 ? "participante" : "participantes"}
                  {e.pendentes > 0 && (
                    <span className="text-red-600"> · {e.pendentes} sem pagar</span>
                  )}
                </span>
              </span>
              <span className="shrink-0 text-right text-xs text-neutral-500">
                <span className="block text-sm font-semibold text-black">{reais(e.recebido)}</span>
                de {reais(e.esperado)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <footer className="mt-3 flex items-center justify-between text-sm text-neutral-500">
        <span>
          {lista.total === 0
            ? "Nenhum evento cadastrado."
            : `${lista.total} ${lista.total === 1 ? "evento" : "eventos"}`}
        </span>
        {paginas > 1 && (
          <div className="flex items-center gap-3">
            <button aria-label="Página anterior" className="px-3 py-1 disabled:opacity-30"
              disabled={atualizando || pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
              ‹
            </button>
            <span>{pagina} de {paginas}</span>
            <button aria-label="Próxima página" className="px-3 py-1 disabled:opacity-30"
              disabled={atualizando || pagina >= paginas} onClick={() => setPagina((p) => p + 1)}>
              ›
            </button>
          </div>
        )}
      </footer>

      {janela && (
        <JanelaEvento inicial={janela} aoFechar={() => setJanela(null)}
          aoSalvar={(id) => { setJanela(null); setAberto(id); }} />
      )}
    </section>
  );
}