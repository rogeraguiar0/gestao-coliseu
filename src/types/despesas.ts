export type Despesa = {
  id: string; descricao: string; categoria: string; valor: number; data: string;
  tipo: "fixa" | "pontual"; validada: boolean; pago: boolean;
  data_pagamento: string | null; observacao: string | null;
};

export type Modelo = {
  id: string; descricao: string; categoria: string; valor: number;
  dia_vencimento: number; inicio: string; fim: string | null; ativa: boolean;
};

export type Painel = {
  mes: string;
  resumo: { total: number; pago: number; a_pagar: number; aguardando: number; aguardando_valor: number };
  despesas: Despesa[];
  fixas: Modelo[];
};

export type FormDespesa = {
  id?: string; tipo: "fixa" | "pontual"; descricao: string; categoria: string; valor: string;
  data: string; observacao: string; pago: boolean; data_pagamento: string; pagoAntes: boolean;
};

export type FormModelo = {
  id?: string; descricao: string; categoria: string; valor: string; dia: string;
  inicio: string; fim: string; ativa: boolean;
};

export type Janela =
  | { tipo: "despesa"; form: FormDespesa }
  | { tipo: "modelo"; form: FormModelo };

export type LinhaValidarProps = { despesa: Despesa; aoMudar: () => void };

export type JanelaDespesaProps = {
  inicial: FormDespesa; aoFechar: () => void; aoSalvar: () => void;
};

export type JanelaModeloProps = {
  inicial: FormModelo; aoFechar: () => void; aoSalvar: () => void;
};
