
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { supabase } from "../lib/supabase";

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

type EventoLinha = {
  id: string;
  titulo: string;
  data: string;
  local: string | null;
  descricao: string | null;
  valor_padrao: number;
  participantes: number;
  esperado: number;
  recebido: number;
  pendentes: number;
};

type Lista = {
  total: number;
  por_pagina: number;
  proximos: number;
  eventos: EventoLinha[];
};

type Participante = {
  id: string;
  aluno_id: string | null;
  professor_id: string | null;
  tipo: "aluno" | "professor" | "convidado";
  convidado: boolean;
  nome: string;
  contato: string | null;
  valor: number;
  pago: boolean;
  forma: string | null;
  data_pagamento: string | null;
  observacao: string | null;
};

type Detalhe = {
  evento: {
    id: string;
    titulo: string;
    data: string;
    local: string | null;
    descricao: string | null;
    valor_padrao: number;
  };
  resumo: {
    participantes: number;
    esperado: number;
    recebido: number;
    pendentes: number;
  };
  participantes: Participante[];
};

type PessoaBusca = {
  id: string;
  nome: string;
  apelido?: string | null;
  telefone: string | null;
  tipo: "aluno" | "professor";
};

type FormEvento = {
  id?: string;
  titulo: string;
  data: string;
  local: string;
  descricao: string;
  valor: string;
};

type FormParticipante = {
  id?: string;
  aluno_id: string | null;
  professor_id: string | null;
  tipo: "aluno" | "professor" | "convidado";
  nome: string;
  contato: string;
  valor: string;
  observacao: string;
  pago: boolean;
  forma: string;
  data: string;
  convidado: boolean;
};

type Janela =
  | { tipo: "evento"; form: FormEvento }
  | { tipo: "alunos" }
  | { tipo: "participante"; form: FormParticipante };

/* -------------------------------------------------------------------------- */
/* Constantes e utilitários                                                   */
/* -------------------------------------------------------------------------- */

const PAGAMENTOS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
};

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800 outline-none transition placeholder:text-zinc-400 hover:border-zinc-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:bg-zinc-100";

const BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/30 disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50";

const BOTAO_PERIGO =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50";

const reais = (v: number) =>
  (v ?? 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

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
  paraData(data).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const diaDaSemana = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", {
    weekday: "long",
  });

const br = (data: string) => data.split("-").reverse().join("/");

const chave = (tipo: string, id: string) => `${tipo}:${id}`;

const formatarContato = (t: string) =>
  t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

/* -------------------------------------------------------------------------- */
/* Componentes visuais compartilhados                                         */
/* -------------------------------------------------------------------------- */

function Modal(props: {
  titulo: string;
  fecharNoFundo?: boolean;
  aoFechar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;

    if (!dialogo.open) dialogo.showModal();

    return () => dialogo.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={props.titulo}
      className="m-auto max-h-[90vh] w-[min(680px,calc(100%-1.5rem))] overflow-hidden rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-800 shadow-2xl backdrop:bg-black/50"
      onCancel={(e) => {
        e.preventDefault();
        props.aoFechar();
      }}
      onClick={(e) => {
        if (e.target === ref.current && props.fecharNoFundo) {
          props.aoFechar();
        }
      }}
    >
      <div className="flex max-h-[90vh] flex-col">{props.children}</div>
    </dialog>
  );
}

function CabecalhoModal(props: {
  titulo: string;
  descricao?: string;
  aoFechar: () => void;
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h3 className="text-lg font-bold text-zinc-900">{props.titulo}</h3>
        {props.descricao && (
          <p className="mt-1 text-sm text-zinc-500">{props.descricao}</p>
        )}
      </div>

      <button
        type="button"
        aria-label="Fechar janela"
        onClick={props.aoFechar}
        className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
          <path d="m18 6-12 12M6 6l12 12" strokeLinecap="round" />
        </svg>
      </button>
    </header>
  );
}

function Erro({ texto }: { texto: string }) {
  if (!texto) return null;

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-700"
    >
      <span className="mt-0.5 font-bold">!</span>
      <span>{texto}</span>
    </div>
  );
}

function Cabecalho(props: {
  titulo: string;
  descricao?: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-900">
          {props.titulo}
        </h2>
        {props.descricao && (
          <p className="mt-1 text-sm text-zinc-500">{props.descricao}</p>
        )}
      </div>
      {props.children}
    </header>
  );
}

function Indicador(props: {
  titulo: string;
  valor: string | number;
  detalhe?: string;
  alerta?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {props.titulo}
      </p>
      <p
        className={`mt-2 text-xl font-bold tracking-tight sm:text-2xl ${props.alerta ? "text-red-600" : "text-zinc-900"
          }`}
      >
        {props.valor}
      </p>
      {props.detalhe && (
        <p className="mt-1 text-xs text-zinc-400">{props.detalhe}</p>
      )}
    </div>
  );
}

function Indicadores({ itens }: {
  itens: [string, string | number, boolean?][];
}) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {itens.map(([rotulo, valor, alerta]) => (
        <Indicador
          key={rotulo}
          titulo={rotulo}
          valor={valor}
          alerta={alerta}
        />
      ))}
    </div>
  );
}

function Secao(props: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold text-zinc-800">{props.titulo}</h4>
        {props.descricao && (
          <p className="mt-0.5 text-xs text-zinc-500">{props.descricao}</p>
        )}
      </div>
      {props.children}
    </section>
  );
}

function RodapeModal(props: {
  children: ReactNode;
}) {
  return (
    <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-100 bg-zinc-50 px-5 py-4 sm:px-6">
      {props.children}
    </footer>
  );
}

function CampoTexto(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  type?: string;
  min?: string;
  step?: string;
  max?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-zinc-700">
      {props.label}
      <input
        type={props.type ?? "text"}
        value={props.value}
        required={props.required}
        maxLength={props.maxLength}
        min={props.min}
        max={props.max}
        step={props.step}
        autoFocus={props.autoFocus}
        disabled={props.disabled}
        placeholder={props.placeholder}
        className={CAMPO}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* Formulário do evento                                                       */
/* -------------------------------------------------------------------------- */

function JanelaEvento(props: {
  inicial: FormEvento;
  aoFechar: () => void;
  aoSalvar: (id: string) => void;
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
      <form onSubmit={salvar} className="flex min-h-0 flex-col">
        <CabecalhoModal
          titulo={form.id ? "Editar evento" : "Novo evento"}
          descricao="Configure as informações e os valores do evento."
          aoFechar={props.aoFechar}
        />

        <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <Secao titulo="Informações gerais" descricao="Identificação e programação do evento.">
            <CampoTexto
              label="Título do evento"
              value={form.titulo}
              required
              maxLength={120}
              autoFocus
              placeholder="Ex.: Troca de faixas de dezembro"
              onChange={(titulo) => setForm({ ...form, titulo })}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoTexto
                label="Data"
                type="date"
                value={form.data}
                required
                onChange={(data) => setForm({ ...form, data })}
              />

              <CampoTexto
                label="Valor por participante (R$)"
                type="number"
                min="0"
                step="0.01"
                value={form.valor}
                onChange={(valor) => setForm({ ...form, valor })}
              />
            </div>

            <CampoTexto
              label="Local"
              value={form.local}
              maxLength={120}
              placeholder="Local de realização"
              onChange={(local) => setForm({ ...form, local })}
            />
          </Secao>

          <Secao titulo="Descrição" descricao="Informações adicionais para consulta.">
            <textarea
              rows={4}
              maxLength={2000}
              value={form.descricao}
              placeholder="Detalhes sobre o evento..."
              className={`${CAMPO} resize-y`}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            />
          </Secao>

          {form.id && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
              Alterar o valor padrão não modifica os valores dos participantes já cadastrados. O novo valor será aplicado apenas às próximas inclusões.
            </div>
          )}

          <Erro texto={erro} />
        </div>

        <RodapeModal>
          <button
            type="button"
            disabled={ocupado}
            className={BOTAO_SECUNDARIO}
            onClick={props.aoFechar}
          >
            Cancelar
          </button>
          <button disabled={ocupado} className={BOTAO_PRIMARIO}>
            {ocupado ? "Salvando..." : "Salvar evento"}
          </button>
        </RodapeModal>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Inclusão de alunos e professores                                           */
/* -------------------------------------------------------------------------- */

function JanelaPessoas(props: {
  eventoId: string;
  jaNoEvento: Set<string>;
  aoFechar: () => void;
  aoSalvar: (qtd: number) => void;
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

  function alternar(pessoa: PessoaBusca) {
    const novo = new Map(escolhidos);
    const k = chave(pessoa.tipo, pessoa.id);

    if (novo.has(k)) novo.delete(k);
    else novo.set(k, pessoa);

    setEscolhidos(novo);
  }

  async function adicionar() {
    setOcupado(true);
    setErro("");

    const pessoas = [...escolhidos.values()];

    const { error } = await supabase.rpc("adicionar_participantes", {
      p_evento_id: props.eventoId,
      p_alunos: pessoas.filter((p) => p.tipo === "aluno").map((p) => p.id),
      p_professores: pessoas.filter((p) => p.tipo === "professor").map((p) => p.id),
    });

    setOcupado(false);

    if (error) return setErro(error.message);
    props.aoSalvar(escolhidos.size);
  }

  return (
    <Modal titulo="Adicionar pessoas" aoFechar={props.aoFechar}>
      <CabecalhoModal
        titulo="Adicionar pessoas"
        descricao="Selecione alunos e professores para incluir no evento."
        aoFechar={props.aoFechar}
      />

      <div className="flex min-h-0 flex-1 flex-col px-5 py-4 sm:px-6">
        <div className="relative mb-3">
          <input
            type="search"
            autoFocus
            aria-label="Buscar pessoa"
            placeholder="Buscar pelo nome..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className={`${CAMPO} pl-10`}
          />
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 4 4" strokeLinecap="round" />
          </svg>
        </div>

        <div className="min-h-40 flex-1 overflow-y-auto rounded-xl border border-zinc-200">
          {resultado?.map((pessoa) => {
            const k = chave(pessoa.tipo, pessoa.id);
            const jaEsta = props.jaNoEvento.has(k);

            return (
              <label
                key={k}
                className={`flex items-center gap-3 border-b border-zinc-100 px-3 py-3 last:border-0 ${jaEsta
                    ? "cursor-not-allowed bg-zinc-50 text-zinc-400"
                    : "cursor-pointer transition hover:bg-zinc-50"
                  }`}
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 shrink-0 accent-red-600"
                  disabled={jaEsta}
                  checked={jaEsta || escolhidos.has(k)}
                  onChange={() => alternar(pessoa)}
                />

                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-medium text-zinc-800">
                    {pessoa.nome}
                    {pessoa.apelido && (
                      <span className="ml-1 font-normal text-zinc-400">
                        “{pessoa.apelido}”
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    {pessoa.tipo === "professor" ? "Professor" : "Aluno"}
                  </span>
                </span>

                {jaEsta && (
                  <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-1 text-[10px] font-medium text-zinc-500">
                    Já incluído
                  </span>
                )}
              </label>
            );
          })}

          {resultado && resultado.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-zinc-500">
              Nenhum aluno ou professor ativo encontrado.
            </p>
          )}

          {!resultado && (
            <p className="px-4 py-8 text-center text-sm text-zinc-500">
              Carregando pessoas...
            </p>
          )}
        </div>

        {resultado?.length === 30 && (
          <p className="mt-2 text-xs text-zinc-400">
            Exibindo os 30 primeiros resultados. Refine a busca para localizar outras pessoas.
          </p>
        )}

        <Erro texto={erro} />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-zinc-500">
            <strong className="text-zinc-800">{escolhidos.size}</strong>{" "}
            {escolhidos.size === 1 ? "pessoa selecionada" : "pessoas selecionadas"}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={ocupado}
              className={BOTAO_SECUNDARIO}
              onClick={props.aoFechar}
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={ocupado || escolhidos.size === 0}
              className={BOTAO_PRIMARIO}
              onClick={adicionar}
            >
              {ocupado ? "Adicionando..." : "Adicionar"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Cadastro e edição de participante                                          */
/* -------------------------------------------------------------------------- */

function JanelaParticipante(props: {
  eventoId: string;
  inicial: FormParticipante;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [form, setForm] = useState(props.inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const novo = !form.id;
  const titulo = novo ? "Adicionar convidado" : form.nome;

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

    const { error } = await supabase.rpc("remover_participante", {
      p_id: form.id!,
    });

    setOcupado(false);

    if (error) return setErro(error.message);
    props.aoSalvar();
  }

  return (
    <Modal titulo={titulo} aoFechar={props.aoFechar}>
      <form onSubmit={salvar} className="flex min-h-0 flex-col">
        <CabecalhoModal
          titulo={novo ? "Adicionar convidado" : "Participante"}
          descricao={novo ? "Cadastre uma pessoa externa ao sistema." : form.nome}
          aoFechar={props.aoFechar}
        />

        <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {form.convidado ? (
            <Secao titulo="Dados do convidado">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <CampoTexto
                  label="Nome"
                  value={form.nome}
                  required
                  maxLength={120}
                  autoFocus={novo}
                  onChange={(nome) => setForm({ ...form, nome })}
                />
                <CampoTexto
                  label="Contato / responsável"
                  value={form.contato}
                  maxLength={120}
                  placeholder="Telefone ou responsável"
                  onChange={(contato) => setForm({ ...form, contato })}
                />
              </div>
            </Secao>
          ) : (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <p className="font-semibold text-zinc-800">{form.nome}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {form.tipo === "professor" ? "Professor" : "Aluno"}
                {form.contato ? ` · ${formatarContato(form.contato)}` : ""}
              </p>
            </div>
          )}

          <Secao titulo="Valor e observações">
            <div className="sm:w-1/2">
              <CampoTexto
                label="Valor (R$)"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.valor}
                onChange={(valor) => setForm({ ...form, valor })}
              />
              <p className="mt-1.5 text-xs text-zinc-400">
                Utilize 0 para isentar o participante. Valores zerados não ficam como pendentes.
              </p>
            </div>

            <label className="block text-sm font-medium text-zinc-700">
              Observação
              <textarea
                rows={3}
                maxLength={500}
                value={form.observacao}
                placeholder="Ex.: pediu camisa tamanho M"
                className={`${CAMPO} resize-y`}
                onChange={(e) =>
                  setForm({ ...form, observacao: e.target.value })
                }
              />
            </label>
          </Secao>

          <Secao titulo="Pagamento">
            <div className="rounded-xl border border-zinc-200 p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.pago}
                  className="h-4 w-4 accent-red-600"
                  onChange={(e) =>
                    setForm({ ...form, pago: e.target.checked })
                  }
                />
                <span>
                  <span className="block text-sm font-semibold text-zinc-800">
                    Pagamento recebido
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    Marque esta opção caso o participante já tenha pago.
                  </span>
                </span>
              </label>

              {form.pago && (
                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-zinc-700">
                    Forma de pagamento
                    <select
                      value={form.forma}
                      className={CAMPO}
                      onChange={(e) =>
                        setForm({ ...form, forma: e.target.value })
                      }
                    >
                      {Object.entries(PAGAMENTOS).map(([valor, nome]) => (
                        <option key={valor} value={valor}>
                          {nome}
                        </option>
                      ))}
                    </select>
                  </label>

                  <CampoTexto
                    label="Data do pagamento"
                    type="date"
                    required
                    max={hoje()}
                    value={form.data}
                    onChange={(data) => setForm({ ...form, data })}
                  />
                </div>
              )}
            </div>
          </Secao>

          <Erro texto={erro} />
        </div>

        <RodapeModal>
          {!novo && (
            <button
              type="button"
              disabled={ocupado}
              className={`${BOTAO_PERIGO} mr-auto`}
              onClick={remover}
            >
              Remover participante
            </button>
          )}

          <button
            type="button"
            disabled={ocupado}
            className={BOTAO_SECUNDARIO}
            onClick={props.aoFechar}
          >
            Cancelar
          </button>

          <button disabled={ocupado} className={BOTAO_PRIMARIO}>
            {ocupado ? "Salvando..." : "Salvar"}
          </button>
        </RodapeModal>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Detalhes do evento                                                         */
/* -------------------------------------------------------------------------- */

function EventoDetalhe(props: {
  id: string;
  aoVoltar: () => void;
}) {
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

      setErro("");
      setDados(data as unknown as Detalhe);
    });

    return () => {
      ignorar = true;
    };
  }, [props.id, versao]);

  const recarregar = () => setVersao((v) => v + 1);

  function pagamentoPadrao(p: Participante): FormParticipante {
    return {
      id: p.id,
      aluno_id: p.aluno_id,
      professor_id: p.professor_id,
      tipo: p.tipo,
      convidado: p.convidado,
      nome: p.nome,
      contato: p.contato ?? "",
      valor: String(p.valor),
      observacao: p.observacao ?? "",
      pago: p.pago,
      forma: p.forma ?? "pix",
      data: p.data_pagamento ?? hoje(),
    };
  }

  async function excluir() {
    if (!dados) return;

    const { titulo } = dados.evento;
    const qtd = dados.resumo.participantes;

    const confirmado = window.confirm(
      `Excluir o evento "${titulo}"?\n\n` +
      (qtd
        ? `Os ${qtd} participantes e seus pagamentos também serão apagados. `
        : "") +
      "Essa ação não pode ser desfeita."
    );

    if (!confirmado) return;

    setOcupado(true);
    setErro("");

    const { error } = await supabase.rpc("excluir_evento", {
      p_id: props.id,
    });

    setOcupado(false);

    if (error) return setErro(error.message);
    props.aoVoltar();
  }

  if (!dados) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <button
          type="button"
          className="mb-4 text-sm font-medium text-zinc-500 transition hover:text-red-600"
          onClick={props.aoVoltar}
        >
          ← Voltar para eventos
        </button>

        {erro ? (
          <>
            <Erro texto={erro} />
            <button
              className={BOTAO_SECUNDARIO}
              onClick={() => {
                setErro("");
                recarregar();
              }}
            >
              Tentar novamente
            </button>
          </>
        ) : (
          <p className="text-sm text-zinc-500">Carregando evento...</p>
        )}
      </div>
    );
  }

  const { evento, resumo, participantes } = dados;
  const falta = resumo.esperado - resumo.recebido;

  const jaNoEvento = new Set(
    participantes.flatMap((p) =>
      p.aluno_id
        ? [chave("aluno", p.aluno_id)]
        : p.professor_id
          ? [chave("professor", p.professor_id)]
          : []
    )
  );

  return (
    <section className="w-full space-y-5">
      <button
        type="button"
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-red-600"
        onClick={props.aoVoltar}
      >
        <span>←</span> Voltar para eventos
      </button>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-red-700">
                Evento
              </span>
              <span className="text-xs text-zinc-400">
                {diaDaSemana(evento.data)}
              </span>
            </div>

            <h2 className="break-words text-2xl font-bold tracking-tight text-zinc-900">
              {evento.titulo}
            </h2>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <span>◷</span>
                {dataExtensa(evento.data)}
              </span>
              {evento.local && (
                <span className="inline-flex items-center gap-1.5">
                  <span>⌖</span>
                  {evento.local}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              disabled={ocupado}
              className={BOTAO_SECUNDARIO}
              onClick={() =>
                setJanela({
                  tipo: "evento",
                  form: {
                    id: evento.id,
                    titulo: evento.titulo,
                    data: evento.data,
                    local: evento.local ?? "",
                    descricao: evento.descricao ?? "",
                    valor: String(evento.valor_padrao),
                  },
                })
              }
            >
              Editar
            </button>

            <button
              type="button"
              disabled={ocupado}
              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              onClick={excluir}
            >
              Excluir
            </button>
          </div>
        </header>

        {evento.descricao && (
          <div className="mt-5 border-t border-zinc-100 pt-4">
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-zinc-600">
              {evento.descricao}
            </p>
          </div>
        )}
      </div>

      <Indicadores
        itens={[
          ["Participantes", resumo.participantes],
          ["Valor esperado", reais(resumo.esperado)],
          ["Valor recebido", reais(resumo.recebido)],
          ["Falta receber", reais(falta), falta > 0],
        ]}
      />

      {aviso && (
        <div
          role="status"
          className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {aviso}
        </div>
      )}

      {!janela && <Erro texto={erro} />}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <header className="flex flex-col justify-between gap-3 border-b border-zinc-100 p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <h3 className="font-bold text-zinc-900">Participantes</h3>
            <p className="mt-1 text-xs text-zinc-500">
              Valor padrão por participante: {reais(evento.valor_padrao)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={BOTAO_SECUNDARIO}
              onClick={() => {
                setAviso("");
                setJanela({ tipo: "alunos" });
              }}
            >
              + Alunos e professores
            </button>

            <button
              type="button"
              className={BOTAO_PRIMARIO}
              onClick={() => {
                setAviso("");
                setJanela({
                  tipo: "participante",
                  form: {
                    aluno_id: null,
                    professor_id: null,
                    tipo: "convidado",
                    convidado: true,
                    nome: "",
                    contato: "",
                    valor: String(evento.valor_padrao),
                    observacao: "",
                    pago: false,
                    forma: "pix",
                    data: hoje(),
                  },
                });
              }}
            >
              + Convidado
            </button>
          </div>
        </header>

        {participantes.length > 0 ? (
          <div className="divide-y divide-zinc-100">
            {participantes.map((p) => {
              const isento = !p.pago && p.valor === 0;

              const status = p.pago
                ? "Pago"
                : isento
                  ? "Isento"
                  : "Pendente";

              return (
                <div
                  key={p.id}
                  className="flex flex-col gap-3 px-4 py-4 transition hover:bg-zinc-50/70 sm:flex-row sm:items-center sm:px-5"
                >
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() =>
                      setJanela({
                        tipo: "participante",
                        form: pagamentoPadrao(p),
                      })
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${p.pago
                          ? "bg-emerald-50 text-emerald-700"
                          : isento
                            ? "bg-zinc-100 text-zinc-500"
                            : "bg-red-50 text-red-600"
                        }`}
                    >
                      {p.nome.trim().charAt(0).toUpperCase() || "?"}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="break-words text-sm font-semibold text-zinc-800">
                          {p.nome}
                        </span>

                        {p.tipo !== "aluno" && (
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-500">
                            {p.tipo === "professor" ? "Professor" : "Convidado"}
                          </span>
                        )}
                      </span>

                      {p.convidado && p.contato && (
                        <span className="mt-0.5 block break-words text-xs text-zinc-500">
                          {p.contato}
                        </span>
                      )}

                      {p.observacao && (
                        <span className="mt-0.5 block line-clamp-1 break-words text-xs text-zinc-400">
                          {p.observacao}
                        </span>
                      )}

                      <span className="mt-1 block text-xs text-zinc-500">
                        {p.pago
                          ? `Pago em ${br(p.data_pagamento!)} · ${PAGAMENTOS[p.forma ?? ""] ?? p.forma
                          }`
                          : isento
                            ? "Participação isenta"
                            : "Aguardando pagamento"}
                      </span>
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <p
                        className={`text-sm font-bold ${isento ? "text-zinc-400" : "text-zinc-900"
                          }`}
                      >
                        {isento ? "Isento" : reais(p.valor)}
                      </p>
                      <span
                        className={`text-[11px] font-semibold ${p.pago
                            ? "text-emerald-600"
                            : isento
                              ? "text-zinc-400"
                              : "text-red-600"
                          }`}
                      >
                        {status}
                      </span>
                    </div>

                    {!p.pago && !isento && (
                      <button
                        type="button"
                        className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        onClick={() =>
                          setJanela({
                            tipo: "participante",
                            form: {
                              ...pagamentoPadrao(p),
                              pago: true,
                            },
                          })
                        }
                      >
                        Receber
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label={`Editar ${p.nome}`}
                      className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
                      onClick={() =>
                        setJanela({
                          tipo: "participante",
                          form: pagamentoPadrao(p),
                        })
                      }
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-4 w-4"
                      >
                        <path d="m14 5 5 5M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-xl text-zinc-400">
              +
            </div>
            <p className="mt-3 font-semibold text-zinc-800">
              Nenhum participante cadastrado
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Adicione alunos, professores ou convidados para começar.
            </p>
          </div>
        )}
      </div>

      {janela?.tipo === "evento" && (
        <JanelaEvento
          inicial={janela.form}
          aoFechar={() => setJanela(null)}
          aoSalvar={() => {
            setJanela(null);
            recarregar();
          }}
        />
      )}

      {janela?.tipo === "alunos" && (
        <JanelaPessoas
          eventoId={props.id}
          jaNoEvento={jaNoEvento}
          aoFechar={() => setJanela(null)}
          aoSalvar={(qtd) => {
            setJanela(null);
            setAviso(
              `${qtd} ${qtd === 1 ? "pessoa adicionada" : "pessoas adicionadas"}.`
            );
            recarregar();
          }}
        />
      )}

      {janela?.tipo === "participante" && (
        <JanelaParticipante
          eventoId={props.id}
          inicial={janela.form}
          aoFechar={() => setJanela(null)}
          aoSalvar={() => {
            setJanela(null);
            recarregar();
          }}
        />
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Lista de eventos                                                           */
/* -------------------------------------------------------------------------- */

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
      <EventoDetalhe
        id={aberto}
        aoVoltar={() => {
          setAberto(null);
          setVersao((v) => v + 1);
        }}
      />
    );
  }

  if (!lista) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        {erro ? (
          <>
            <Erro texto={erro} />
            <button
              className={BOTAO_SECUNDARIO}
              onClick={() => {
                setErro("");
                setVersao((v) => v + 1);
              }}
            >
              Tentar novamente
            </button>
          </>
        ) : (
          <p className="text-sm text-zinc-500">Carregando eventos...</p>
        )}
      </div>
    );
  }

  const paginas = Math.max(1, Math.ceil(lista.total / lista.por_pagina));

  return (
    <section className="w-full">
      <Cabecalho
        titulo="Eventos"
        descricao="Gerencie eventos, participantes e recebimentos."
      >
        <button
          type="button"
          className={BOTAO_PRIMARIO}
          onClick={() =>
            setJanela({
              titulo: "",
              data: hoje(),
              local: "",
              descricao: "",
              valor: "",
            })
          }
        >
          <span className="text-lg leading-none">+</span>
          Novo evento
        </button>
      </Cabecalho>

      <Erro texto={erro} />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Indicador titulo="Eventos cadastrados" valor={lista.total} />
        <Indicador titulo="Próximos eventos" valor={lista.proximos} />
        <div className="col-span-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Exibição
          </p>
          <p className="mt-2 text-xl font-bold text-zinc-900">
            {lista.eventos.length}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Eventos nesta página
          </p>
        </div>
      </div>

      <div
        className={`overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-opacity ${atualizando ? "opacity-60" : "opacity-100"
          }`}
        aria-busy={atualizando}
      >
        <header className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 sm:px-5">
          <h3 className="text-sm font-bold text-zinc-800">
            Eventos cadastrados
          </h3>
          <span className="text-xs text-zinc-400">
            Página {pagina} de {paginas}
          </span>
        </header>

        {lista.eventos.length > 0 ? (
          <div className="divide-y divide-zinc-100">
            {lista.eventos.map((evento) => {
              const falta = evento.esperado - evento.recebido;

              return (
                <button
                  key={evento.id}
                  type="button"
                  onClick={() => setAberto(evento.id)}
                  className="group flex w-full flex-col gap-4 p-4 text-left transition hover:bg-zinc-50 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-red-50 text-red-700">
                      <span className="text-lg font-bold leading-none">
                        {dois(paraData(evento.data).getDate()).replace(/^0/, "")}
                      </span>
                      <span className="mt-1 text-[9px] font-bold uppercase tracking-wide">
                        {paraData(evento.data).toLocaleDateString("pt-BR", {
                          month: "short",
                        }).replace(".", "")}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="break-words font-bold text-zinc-900 transition group-hover:text-red-600">
                        {evento.titulo}
                      </h4>

                      <p className="mt-1 break-words text-xs text-zinc-500">
                        {dataExtensa(evento.data)}
                        {evento.local ? ` · ${evento.local}` : ""}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-zinc-100 px-2 py-1 text-[10px] font-semibold text-zinc-600">
                          {evento.participantes}{" "}
                          {evento.participantes === 1 ? "participante" : "participantes"}
                        </span>

                        {evento.pendentes > 0 ? (
                          <span className="rounded-full bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-600">
                            {evento.pendentes} pendente{evento.pendentes === 1 ? "" : "s"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                            Sem pendências
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-zinc-100 pt-3 sm:min-w-36 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                        Recebido
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-zinc-900">
                        {reais(evento.recebido)}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        de {reais(evento.esperado)}
                      </p>
                    </div>

                    <span className="text-lg text-zinc-300 transition group-hover:translate-x-1 group-hover:text-red-600">
                      →
                    </span>
                  </div>

                  {falta < 0 && (
                    <span className="sr-only">Recebimento acima do esperado</span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-2xl text-zinc-400">
              ◷
            </div>
            <h3 className="mt-4 font-bold text-zinc-800">
              Nenhum evento cadastrado
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              Crie um evento para começar a gerenciar participantes e pagamentos.
            </p>
            <button
              type="button"
              className={`${BOTAO_PRIMARIO} mt-4`}
              onClick={() =>
                setJanela({
                  titulo: "",
                  data: hoje(),
                  local: "",
                  descricao: "",
                  valor: "",
                })
              }
            >
              + Criar primeiro evento
            </button>
          </div>
        )}
      </div>

      <footer className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-zinc-500">
          {lista.total === 0
            ? "Nenhum evento cadastrado."
            : `Exibindo ${lista.eventos.length} de ${lista.total} ${lista.total === 1 ? "evento" : "eventos"
            }`}
        </p>

        {paginas > 1 && (
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <button
              type="button"
              aria-label="Página anterior"
              className={BOTAO_SECUNDARIO}
              disabled={atualizando || pagina <= 1}
              onClick={() => setPagina((p) => p - 1)}
            >
              ← Anterior
            </button>

            <span className="whitespace-nowrap text-xs font-medium text-zinc-500">
              {pagina} / {paginas}
            </span>

            <button
              type="button"
              aria-label="Próxima página"
              className={BOTAO_SECUNDARIO}
              disabled={atualizando || pagina >= paginas}
              onClick={() => setPagina((p) => p + 1)}
            >
              Próxima →
            </button>
          </div>
        )}
      </footer>

      {janela && (
        <JanelaEvento
          inicial={janela}
          aoFechar={() => setJanela(null)}
          aoSalvar={(id) => {
            setJanela(null);
            setAberto(id);
          }}
        />
      )}
    </section>
  );
}
