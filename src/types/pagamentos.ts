import type { ReactNode } from "react";

export type Plano = {
  nome: string;
  duracao_meses: number;
  valor_credito: number;
  valor_a_vista: number;
  parceiro?: string | null;
  nivel?: string | null;
};

export type Periodo = {
  inicio: string;
  fim: string;
  plano: string;
  meses: number;
  total: number;
  pago: number;
  falta: number;
  atrasado: number;
};

export type Aluno = {
  id: string;
  nome: string;
  data_nascimento: string;
  cpf_mascarado: string;
  telefone: string | null;
  responsavel_nome: string | null;
  forma_pagamento: string;
  inadimplente: boolean;
  vigente: boolean;
  atrasado: number;
  coberto_ate: string | null;
  modalidades: string[];
  plano: Plano | null;
  periodos: Periodo[];
  ultimos: {
    id: string;
    data_pagamento: string;
    periodo_inicio: string;
    periodo_fim: string;
    valor: number;
    estornado: boolean;
  }[];
};

export type Lancamento = {
  id: string;
  aluno: string;
  plano: string;
  data_pagamento: string;
  periodo_inicio: string;
  periodo_fim: string;
  valor: number;
  forma: string;
  parcelas: number;
  observacao: string | null;
  estornado: boolean;
  estorno_motivo: string | null;
  modalidades: { nome: string; valor: number }[];
  total_periodo: number;
  falta_periodo: number | null;
};

export type Painel = {
  resumo: {
    recebido_mes: number;
    lancamentos_mes: number;
    a_receber: number;
  };
  total: number;
  por_pagina: number;
  alunos: Aluno[];
  lancamentos: Lancamento[];
};

export type Formulario = {
  data: string;
  periodo: string;
  inicio: string;
  aVista: boolean;
  ajuste: string | null;
  valor: string | null;
  forma: string;
  parcelas: number;
  observacao: string;
};

export type Janela =
  | { tipo: "receber"; aluno: Aluno; form: Formulario }
  | { tipo: "lancamento"; item: Lancamento; motivo: string | null };

export type DadoProps = {
  rotulo: string;
  children: ReactNode;
};

export type EstadoVazioProps = {
  titulo: string;
  descricao: string;
};
