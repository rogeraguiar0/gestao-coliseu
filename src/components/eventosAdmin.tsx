import { useEffect, useState, type FormEvent } from "react";

import { supabase } from "../lib/supabase";
import { CAMPO_ROTULADO } from "../styles/classes";
import { PAGAMENTOS } from "../utils/constants";
import { br, dataExtensa, diaDaSemana, hoje, paraData } from "../utils/date";
import { formatarContato, plural, reais, totalDePaginas } from "../utils/format";
import Alert from "./ui/alert";
import Button from "./ui/button";
import FormSection from "./ui/formSection";
import LoadState from "./ui/loadState";
import Modal, { ModalHeader } from "./ui/modal";
import PageHeader from "./ui/pageHeader";
import Pagination from "./ui/pagination";
import SearchInput from "./ui/searchInput";
import StatCard from "./ui/statCard";
import type {
  CampoTextoProps,
  Detalhe,
  EventoDetalheProps,
  FormEvento,
  FormParticipante,
  IndicadoresProps,
  Janela,
  JanelaEventoProps,
  JanelaParticipanteProps,
  JanelaPessoasProps,
  Lista,
  Participante,
  RodapeModalProps,
} from "../types/eventos";
import type { PessoaBusca } from "../types/pessoas";

/* -------------------------------------------------------------------------- */
/* Constantes e utilitários                                                   */
/* -------------------------------------------------------------------------- */

const chave = (tipo: string, id: string) => `${tipo}:${id}`;

/* -------------------------------------------------------------------------- */
/* Componentes visuais compartilhados                                         */
/* -------------------------------------------------------------------------- */

function Indicadores({ itens }: IndicadoresProps) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {itens.map(([rotulo, valor, alerta]) => (
        <StatCard
          key={rotulo}
          label={rotulo}
          value={valor}
          tone={alerta ? "highlight" : "default"}
        />
      ))}
    </div>
  );
}

function RodapeModal(props: RodapeModalProps) {
  return (
    <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-coliseu-border bg-coliseu-background px-5 py-4 sm:px-6">
      {props.children}
    </footer>
  );
}

function CampoTexto(props: CampoTextoProps) {
  return (
    <label className="block text-sm font-medium text-coliseu-text">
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
        className={CAMPO_ROTULADO}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* Formulário do evento                                                       */
/* -------------------------------------------------------------------------- */

function JanelaEvento(props: JanelaEventoProps) {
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
    <Modal title={form.id ? "Editar evento" : "Novo evento"} onClose={props.aoFechar} size="lg">
      <form onSubmit={salvar} className="flex min-h-0 flex-col">
        <ModalHeader
          title={form.id ? "Editar evento" : "Novo evento"}
          description="Configure as informações e os valores do evento."
          onClose={props.aoFechar}
        />

        <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <FormSection title="Informações gerais" description="Identificação e programação do evento.">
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
          </FormSection>

          <FormSection title="Descrição" description="Informações adicionais para consulta.">
            <textarea
              rows={4}
              maxLength={2000}
              value={form.descricao}
              placeholder="Detalhes sobre o evento..."
              className={`${CAMPO_ROTULADO} resize-y`}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            />
          </FormSection>

          {form.id && (
            <div className="rounded-lg border border-coliseu-warn/30 bg-coliseu-warn-light px-3 py-2.5 text-xs leading-5 text-coliseu-warn">
              Alterar o valor padrão não modifica os valores dos participantes já cadastrados. O novo valor será aplicado apenas às próximas inclusões.
            </div>
          )}

          <Alert message={erro} />
        </div>

        <RodapeModal>
          <Button
            type="button"
            disabled={ocupado}
            variant="secondary"
            onClick={props.aoFechar}
          >
            Cancelar
          </Button>
          <Button disabled={ocupado} variant="primary">
            {ocupado ? "Salvando..." : "Salvar evento"}
          </Button>
        </RodapeModal>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Inclusão de alunos e professores                                           */
/* -------------------------------------------------------------------------- */

function JanelaPessoas(props: JanelaPessoasProps) {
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
    <Modal title="Adicionar pessoas" onClose={props.aoFechar} size="lg">
      <ModalHeader
        title="Adicionar pessoas"
        description="Selecione alunos e professores para incluir no evento."
        onClose={props.aoFechar}
      />

      <div className="flex min-h-0 flex-1 flex-col px-5 py-4 sm:px-6">
        <SearchInput
          autoFocus
          label="Buscar pessoa"
          placeholder="Buscar pelo nome..."
          value={busca}
          onChange={setBusca}
          className="mb-3"
        />

        <div className="min-h-40 flex-1 overflow-y-auto rounded-xl border border-coliseu-border">
          {resultado?.map((pessoa) => {
            const k = chave(pessoa.tipo, pessoa.id);
            const jaEsta = props.jaNoEvento.has(k);

            return (
              <label
                key={k}
                className={`flex items-center gap-3 border-b border-coliseu-border px-3 py-3 last:border-0 ${jaEsta
                    ? "cursor-not-allowed bg-coliseu-background text-coliseu-muted"
                    : "cursor-pointer transition hover:bg-coliseu-raised"
                  }`}
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 shrink-0 accent-coliseu-red"
                  disabled={jaEsta}
                  checked={jaEsta || escolhidos.has(k)}
                  onChange={() => alternar(pessoa)}
                />

                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-medium text-coliseu-text">
                    {pessoa.nome}
                    {pessoa.apelido && (
                      <span className="ml-1 font-normal text-coliseu-muted">
                        “{pessoa.apelido}”
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-coliseu-muted">
                    {pessoa.tipo === "professor" ? "Professor" : "Aluno"}
                  </span>
                </span>

                {jaEsta && (
                  <span className="shrink-0 rounded-full bg-coliseu-raised px-2 py-1 text-[10px] font-medium text-coliseu-muted">
                    Já incluído
                  </span>
                )}
              </label>
            );
          })}

          {resultado && resultado.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-coliseu-muted">
              Nenhum aluno ou professor ativo encontrado.
            </p>
          )}

          {!resultado && (
            <p className="px-4 py-8 text-center text-sm text-coliseu-muted">
              Carregando pessoas...
            </p>
          )}
        </div>

        {resultado?.length === 30 && (
          <p className="mt-2 text-xs text-coliseu-muted">
            Exibindo os 30 primeiros resultados. Refine a busca para localizar outras pessoas.
          </p>
        )}

        <Alert message={erro} className="mt-3" />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-coliseu-muted">
            <strong className="text-coliseu-text">{escolhidos.size}</strong>{" "}
            {escolhidos.size === 1 ? "pessoa selecionada" : "pessoas selecionadas"}
          </span>

          <div className="flex gap-2">
            <Button
              type="button"
              disabled={ocupado}
              variant="secondary"
              onClick={props.aoFechar}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={ocupado || escolhidos.size === 0}
              variant="primary"
              onClick={adicionar}
            >
              {ocupado ? "Adicionando..." : "Adicionar"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Cadastro e edição de participante                                          */
/* -------------------------------------------------------------------------- */

function JanelaParticipante(props: JanelaParticipanteProps) {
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
    <Modal title={titulo} onClose={props.aoFechar} size="lg">
      <form onSubmit={salvar} className="flex min-h-0 flex-col">
        <ModalHeader
          title={novo ? "Adicionar convidado" : "Participante"}
          description={novo ? "Cadastre uma pessoa externa ao sistema." : form.nome}
          onClose={props.aoFechar}
        />

        <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {form.convidado ? (
            <FormSection title="Dados do convidado">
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
            </FormSection>
          ) : (
            <div className="rounded-lg border border-coliseu-border bg-coliseu-background p-3">
              <p className="font-semibold text-coliseu-text">{form.nome}</p>
              <p className="mt-1 text-xs text-coliseu-muted">
                {form.tipo === "professor" ? "Professor" : "Aluno"}
                {form.contato ? ` · ${formatarContato(form.contato)}` : ""}
              </p>
            </div>
          )}

          <FormSection title="Valor e observações">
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
              <p className="mt-1.5 text-xs text-coliseu-muted">
                Utilize 0 para isentar o participante. Valores zerados não ficam como pendentes.
              </p>
            </div>

            <label className="block text-sm font-medium text-coliseu-text">
              Observação
              <textarea
                rows={3}
                maxLength={500}
                value={form.observacao}
                placeholder="Ex.: pediu camisa tamanho M"
                className={`${CAMPO_ROTULADO} resize-y`}
                onChange={(e) =>
                  setForm({ ...form, observacao: e.target.value })
                }
              />
            </label>
          </FormSection>

          <FormSection title="Pagamento">
            <div className="rounded-xl border border-coliseu-border p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.pago}
                  className="h-4 w-4 accent-coliseu-red"
                  onChange={(e) =>
                    setForm({ ...form, pago: e.target.checked })
                  }
                />
                <span>
                  <span className="block text-sm font-semibold text-coliseu-text">
                    Pagamento recebido
                  </span>
                  <span className="mt-0.5 block text-xs text-coliseu-muted">
                    Marque esta opção caso o participante já tenha pago.
                  </span>
                </span>
              </label>

              {form.pago && (
                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-coliseu-border pt-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-coliseu-text">
                    Forma de pagamento
                    <select
                      value={form.forma}
                      className={CAMPO_ROTULADO}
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
          </FormSection>

          <Alert message={erro} />
        </div>

        <RodapeModal>
          {!novo && (
            <Button
              type="button"
              disabled={ocupado}
              variant="danger"
              className="mr-auto"
              onClick={remover}
            >
              Remover participante
            </Button>
          )}

          <Button
            type="button"
            disabled={ocupado}
            variant="secondary"
            onClick={props.aoFechar}
          >
            Cancelar
          </Button>

          <Button disabled={ocupado} variant="primary">
            {ocupado ? "Salvando..." : "Salvar"}
          </Button>
        </RodapeModal>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Detalhes do evento                                                         */
/* -------------------------------------------------------------------------- */

function EventoDetalhe(props: EventoDetalheProps) {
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
      <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-5">
        <button
          type="button"
          className="mb-4 text-sm font-medium text-coliseu-muted transition hover:text-coliseu-red-bright"
          onClick={props.aoVoltar}
        >
          ← Voltar para eventos
        </button>

        <LoadState
          message="Carregando evento..."
          error={erro}
          onRetry={() => {
            setErro("");
            recarregar();
          }}
        />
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
        className="inline-flex items-center gap-2 text-sm font-medium text-coliseu-muted transition hover:text-coliseu-red-bright"
        onClick={props.aoVoltar}
      >
        <span>←</span> Voltar para eventos
      </button>

      <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-5 sm:p-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-coliseu-red-light px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-coliseu-red-bright">
                Evento
              </span>
              <span className="text-xs text-coliseu-muted">
                {diaDaSemana(evento.data)}
              </span>
            </div>

            <h2 className="break-words text-2xl font-bold tracking-tight text-coliseu-text">
              {evento.titulo}
            </h2>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-coliseu-muted">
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
            <Button
              type="button"
              disabled={ocupado}
              variant="secondary"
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
            </Button>

            <button
              type="button"
              disabled={ocupado}
              className="rounded-lg border border-coliseu-red/40 px-3 py-2 text-sm font-medium text-coliseu-red-bright transition hover:bg-coliseu-red-light disabled:opacity-50"
              onClick={excluir}
            >
              Excluir
            </button>
          </div>
        </header>

        {evento.descricao && (
          <div className="mt-5 border-t border-coliseu-border pt-4">
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-coliseu-muted">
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

      <Alert type="success" message={aviso} />

      {!janela && <Alert message={erro} />}

      <div className="overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface">
        <header className="flex flex-col justify-between gap-3 border-b border-coliseu-border p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <h3 className="font-bold text-coliseu-text">Participantes</h3>
            <p className="mt-1 text-xs text-coliseu-muted">
              Valor padrão por participante: {reais(evento.valor_padrao)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setAviso("");
                setJanela({ tipo: "alunos" });
              }}
            >
              + Alunos e professores
            </Button>

            <Button
              type="button"
              variant="primary"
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
            </Button>
          </div>
        </header>

        {participantes.length > 0 ? (
          <div className="divide-y divide-coliseu-border">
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
                  className="flex flex-col gap-3 px-4 py-4 transition hover:bg-coliseu-raised/70 sm:flex-row sm:items-center sm:px-5"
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
                          ? "bg-coliseu-ok-light text-coliseu-ok"
                          : isento
                            ? "bg-coliseu-raised text-coliseu-muted"
                            : "bg-coliseu-red-light text-coliseu-red-bright"
                        }`}
                    >
                      {p.nome.trim().charAt(0).toUpperCase() || "?"}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="break-words text-sm font-semibold text-coliseu-text">
                          {p.nome}
                        </span>

                        {p.tipo !== "aluno" && (
                          <span className="rounded-full bg-coliseu-raised px-2 py-0.5 text-[10px] font-semibold uppercase text-coliseu-muted">
                            {p.tipo === "professor" ? "Professor" : "Convidado"}
                          </span>
                        )}
                      </span>

                      {p.convidado && p.contato && (
                        <span className="mt-0.5 block break-words text-xs text-coliseu-muted">
                          {p.contato}
                        </span>
                      )}

                      {p.observacao && (
                        <span className="mt-0.5 block line-clamp-1 break-words text-xs text-coliseu-muted">
                          {p.observacao}
                        </span>
                      )}

                      <span className="mt-1 block text-xs text-coliseu-muted">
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
                        className={`text-sm font-bold ${isento ? "text-coliseu-muted" : "text-coliseu-text"
                          }`}
                      >
                        {isento ? "Isento" : reais(p.valor)}
                      </p>
                      <span
                        className={`text-[11px] font-semibold ${p.pago
                            ? "text-coliseu-ok"
                            : isento
                              ? "text-coliseu-muted"
                              : "text-coliseu-red-bright"
                          }`}
                      >
                        {status}
                      </span>
                    </div>

                    {!p.pago && !isento && (
                      <button
                        type="button"
                        className="rounded-lg bg-coliseu-ok-light px-3 py-2 text-xs font-semibold text-coliseu-ok transition hover:bg-coliseu-ok-light"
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
                      className="rounded-lg p-2 text-coliseu-muted transition hover:bg-coliseu-raised hover:text-coliseu-text"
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
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-coliseu-raised text-xl text-coliseu-muted">
              +
            </div>
            <p className="mt-3 font-semibold text-coliseu-text">
              Nenhum participante cadastrado
            </p>
            <p className="mt-1 text-sm text-coliseu-muted">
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
      <LoadState
        message="Carregando eventos..."
        error={erro}
        onRetry={() => {
          setErro("");
          setVersao((v) => v + 1);
        }}
      />
    );
  }

  const paginas = totalDePaginas(lista.total, lista.por_pagina);

  return (
    <section className="w-full">
      <PageHeader
        title="Eventos"
        description="Gerencie eventos, participantes e recebimentos."
        action={
          <Button
            type="button"
            variant="primary"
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
          </Button>
        }
      />

      <Alert message={erro} className="mb-4" />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Eventos cadastrados" value={lista.total} />
        <StatCard label="Próximos eventos" value={lista.proximos} />
        <div className="col-span-2 sm:col-span-1">
          <StatCard
            label="Exibição"
            value={lista.eventos.length}
            description="Eventos nesta página"
          />
        </div>
      </div>

      <div
        className={`overflow-hidden rounded-xl border border-coliseu-border bg-coliseu-surface transition-opacity ${atualizando ? "opacity-60" : "opacity-100"
          }`}
        aria-busy={atualizando}
      >
        <header className="flex items-center justify-between border-b border-coliseu-border px-4 py-3 sm:px-5">
          <h3 className="text-sm font-bold text-coliseu-text">
            Eventos cadastrados
          </h3>
          <span className="text-xs text-coliseu-muted">
            Página {pagina} de {paginas}
          </span>
        </header>

        {lista.eventos.length > 0 ? (
          <div className="divide-y divide-coliseu-border">
            {lista.eventos.map((evento) => {
              const falta = evento.esperado - evento.recebido;

              return (
                <button
                  key={evento.id}
                  type="button"
                  onClick={() => setAberto(evento.id)}
                  className="group flex w-full flex-col gap-4 p-4 text-left transition hover:bg-coliseu-raised sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-coliseu-red-light text-coliseu-red-bright">
                      <span className="text-lg font-bold leading-none">
                        {paraData(evento.data).getDate()}
                      </span>
                      <span className="mt-1 text-[9px] font-bold uppercase tracking-wide">
                        {paraData(evento.data).toLocaleDateString("pt-BR", {
                          month: "short",
                        }).replace(".", "")}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="break-words font-bold text-coliseu-text transition group-hover:text-coliseu-red-bright">
                        {evento.titulo}
                      </h4>

                      <p className="mt-1 break-words text-xs text-coliseu-muted">
                        {dataExtensa(evento.data)}
                        {evento.local ? ` · ${evento.local}` : ""}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-coliseu-raised px-2 py-1 text-[10px] font-semibold text-coliseu-muted">
                          {evento.participantes}{" "}
                          {evento.participantes === 1 ? "participante" : "participantes"}
                        </span>

                        {evento.pendentes > 0 ? (
                          <span className="rounded-full bg-coliseu-red-light px-2 py-1 text-[10px] font-semibold text-coliseu-red-bright">
                            {evento.pendentes} pendente{evento.pendentes === 1 ? "" : "s"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-coliseu-ok-light px-2 py-1 text-[10px] font-semibold text-coliseu-ok">
                            Sem pendências
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-coliseu-border pt-3 sm:min-w-36 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-coliseu-muted">
                        Recebido
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-coliseu-text">
                        {reais(evento.recebido)}
                      </p>
                      <p className="mt-0.5 text-xs text-coliseu-muted">
                        de {reais(evento.esperado)}
                      </p>
                    </div>

                    <span className="text-lg text-coliseu-muted transition group-hover:translate-x-1 group-hover:text-coliseu-red-bright">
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
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-coliseu-raised text-2xl text-coliseu-muted">
              ◷
            </div>
            <h3 className="mt-4 font-bold text-coliseu-text">
              Nenhum evento cadastrado
            </h3>
            <p className="mt-1 text-sm text-coliseu-muted">
              Crie um evento para começar a gerenciar participantes e pagamentos.
            </p>
            <Button
              type="button"
              variant="primary"
              className="mt-4"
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
            </Button>
          </div>
        )}
      </div>

      <Pagination
        page={pagina}
        totalPages={paginas}
        onPageChange={setPagina}
        disabled={atualizando}
        summary={
          lista.total === 0
            ? "Nenhum evento cadastrado."
            : `Exibindo ${lista.eventos.length} de ${plural(lista.total, "evento", "eventos")}`
        }
        className="mt-4 rounded-xl border"
      />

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
