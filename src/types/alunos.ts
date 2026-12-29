export type Item = { id: string; nome: string };

export type Aluno = {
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

export type Painel = {
  resumo: {
    ativos: number;
    inativos: number;
    inadimplentes: number;
    receita_mensal?: number;
  };
  modalidades: { nome: string; total: number }[];
  total: number;
  por_pagina: number;
  alunos: Aluno[];
};

export type Plano = Item & {
  inclui_funcional: boolean;
  qtd_artes: number | null;
  ativo: boolean;
  parceiro: string | null;
  nivel: string | null;
};

export type Opcoes = {
  planos: Plano[];
  modalidades: (Item & { ativo: boolean; grupo: string })[];
};

export type Formulario = {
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
