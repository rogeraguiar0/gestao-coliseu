export type Ocorrencia = {
  id: string;
  data: string;
  descricao: string;
  conferida_em: string | null;
  anexos?: { count: number }[];
};

export type Janela =
  | { modo: "ver"; item: Ocorrencia }
  | {
    modo: "editar";
    original: Ocorrencia | null;
    data: string;
    descricao: string;
    arquivos: File[]; // fotos de uma ocorrência nova, enviadas depois de salvar
  };
