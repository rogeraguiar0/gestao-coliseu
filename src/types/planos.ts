export type Plano = {
  id: string;
  nome: string;
  inclui_funcional: boolean;
  qtd_artes: number | null;
  duracao_meses: number;
  valor_credito: number;
  valor_a_vista: number;
  mensal_credito: number;
  ativo: boolean;
  vezes_semana: number | null;
  parceiro: string | null;
  nivel: string | null;
};

export type Formulario = {
  id: string | null;
  nome: string;
  funcional: boolean;
  artes: string;
  duracao: string;
  credito: string;
  vista: string;
  vezes: string;
  parceiro: string;
  nivel: string;
  ativo: boolean;
};
