import type { ReactNode } from "react";

export type Aba = "geral" | "resultado" | "despesas" | "parcerias";

export type Resultado = {
  mes: string;
  receitas: {
    mensalidades: number;
    eventos: number;
    vendas: number;
    parcerias: number;
    total: number;
  };
  despesas: {
    total: number;
    pago: number;
    a_pagar: number;
    fixas: number;
    pontuais: number;
    por_categoria: { categoria: string; valor: number }[];
  };
  saldo: number;
  saldo_caixa: number;
  alertas: {
    fixas_aguardando: number;
    parcerias_pendentes: string[];
  };
  serie: {
    mes: string;
    receitas: number;
    despesas: number;
    saldo: number;
  }[];
};

export type Parcerias = {
  mes: string;
  repasses: {
    id: string;
    plataforma: string;
    valor: number;
    observacao: string | null;
  }[];
  historico: {
    mes: string;
    wellhub: number | null;
    totalpass: number | null;
    total: number;
  }[];
};

export type CabecalhoProps = { children?: ReactNode };

export type ResultadoPainelProps = { ir: (a: Aba) => void };

export type CartaoPlataformaProps = {
  mes: string;
  plataforma: string;
  lancado: Parcerias["repasses"][number] | undefined;
  aoMudar: () => void;
};

export type PainelGestaoDados = {
  filtros: { id: string; nome: string }[];
  resumo: {
    ativos: number; inativos: number; novos_30_dias: number; inadimplentes: number;
    sem_plano: number; com_plano: number; sem_pagamento: number;
    parceiros?: number;
    receita?: number; receita_em_risco?: number; recebido_mes?: number;
    recebido_mes_anterior?: number; lancamentos_mes?: number;
  };
  modalidades: { nome: string; alunos: number; aulas: number }[];
  periodos: { meses: number; alunos: number; receita?: number }[];
  formas?: { forma: string; quantidade: number; valor: number }[];
  ultimos?: { id: string; aluno: string; data: string; valor: number; forma: string }[];
  pendentes: {
    id: string; nome: string; plano: string | null;
    coberto_ate: string | null; atrasado: number;
  }[];
  professores: { nome: string; aulas: number }[];
  total_aulas: number;
  aulas_sem_professor: { dia: number; horario: string; modalidade: string }[];
  semana: {
    inicio: string; geradas: number; canceladas: number;
    sem_professor: number; substituicoes: number;
  };
  inadimplentes: { id: string; nome: string; plano: string | null; mensal?: number | null }[];
  aniversariantes: { id: string; nome: string; dia: number }[];
};

export type Extras = {
  eventos: {
    recebido_mes: number; recebimentos_mes: number; a_receber: number;
    pendentes: number; proximos: number;
    lista: {
      id: string; titulo: string; data: string; participantes: number;
      esperado: number; recebido: number; pendentes: number;
    }[];
  } | null;
  vendas: {
    vendido_mes: number; vendas_mes: number; vendido_mes_anterior: number;
    formas: { forma: string; quantidade: number; valor: number }[];
    produtos: { nome: string; quantidade: number; valor: number }[];
  } | null;
};

export type ListaVaziaProps = { children: ReactNode };

export type IrPara = (tela: string) => void;

export type DashboardProps = { irPara: IrPara };

export type PainelGestaoProps = { financeiro: boolean; irPara: IrPara };

export type Pendencia = {
  quantidade: number;
  titulo: string;
  detalhe?: string;
  tela: string;
};

export type AtencaoProps = { pendencias: Pendencia[]; irPara: IrPara };

export type DestaqueProps = {
  titulo: string;
  valor: number;
  formato: (valor: number) => string;
  /** Parte preenchida da barra, de 0 a 1. */
  progresso: number;
  esquerda: string;
  direita: string;
  children?: ReactNode;
};
