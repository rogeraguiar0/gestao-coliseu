export type AnexosProps = {
  ocorrenciaId: string;
  aoMudar?: () => void;
};

export type AnexosPendentesProps = {
  arquivos: File[];
  aoMudar: (arquivos: File[]) => void;
  desabilitado?: boolean;
};

export type Anexo = {
  id: string;
  caminho: string;
  nome: string;
  tipo: string;
  tamanho: number;
  criado_em: string;
};
