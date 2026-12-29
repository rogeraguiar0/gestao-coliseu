import type { ReactNode } from "react";

export type EventoLinha = {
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

export type Lista = {
  total: number;
  por_pagina: number;
  proximos: number;
  eventos: EventoLinha[];
};

export type Participante = {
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

export type Detalhe = {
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

export type FormEvento = {
  id?: string;
  titulo: string;
  data: string;
  local: string;
  descricao: string;
  valor: string;
};

export type FormParticipante = {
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

export type Janela =
  | { tipo: "evento"; form: FormEvento }
  | { tipo: "alunos" }
  | { tipo: "participante"; form: FormParticipante };

export type IndicadoresProps = {
  itens: [string, string | number, boolean?][];
};

export type RodapeModalProps = {
  children: ReactNode;
};

export type CampoTextoProps = {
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
};

export type JanelaEventoProps = {
  inicial: FormEvento;
  aoFechar: () => void;
  aoSalvar: (id: string) => void;
};

export type JanelaPessoasProps = {
  eventoId: string;
  jaNoEvento: Set<string>;
  aoFechar: () => void;
  aoSalvar: (qtd: number) => void;
};

export type JanelaParticipanteProps = {
  eventoId: string;
  inicial: FormParticipante;
  aoFechar: () => void;
  aoSalvar: () => void;
};

export type EventoDetalheProps = {
  id: string;
  aoVoltar: () => void;
};

export type EventoResumo = {
  id: string;
  titulo: string;
  data: string;
  local: string | null;
  valor_padrao: number;
  participantes: number;
};

export type ListaEventos = {
  total: number;
  por_pagina: number;
  eventos: EventoResumo[];
};
