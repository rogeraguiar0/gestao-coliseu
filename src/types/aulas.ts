export type Aula = {
  id: string;
  modalidade_id: string;
  dia_semana: number;
  horario: string;
  professor_id: string | null;
  modalidades: { nome: string };
};

export type Professor = {
  id: string;
  nome: string;
  ativo: boolean;
};

export type Vinculo = {
  professor_id: string;
  modalidade_id: string;
};

export type Escala = {
  aula_id: string;
  professor_id: string | null;
  cancelada: boolean;
};

export type Dados = {
  semana: string | null;
  aulas: Aula[];
  professores: Professor[];
  vinculos: Vinculo[];
  escala: Escala[];
};
