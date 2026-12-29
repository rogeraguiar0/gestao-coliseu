export type Modalidade = {
  id: string;
  nome: string;
  ativo: boolean;
};

export type Professor = {
  id: string;
  nome: string;
  apelido: string | null;
  escala: string | null;
  ativo: boolean;
  modalidades: string[];
};

export type Formulario = Omit<Professor, "id" | "escala" | "apelido"> & {
  id: string | null;
  apelido: string;
  escala: string;
};
