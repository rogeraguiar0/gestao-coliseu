export type PessoaBusca = {
  id: string;
  nome: string;
  apelido?: string | null;
  telefone: string | null;
  tipo: "aluno" | "professor";
};
