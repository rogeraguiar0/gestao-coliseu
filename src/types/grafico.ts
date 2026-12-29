export type Item = { rotulo: string; valor: number; texto?: string; cor?: string };

export type LegendaProps = {
  itens: Item[]; cores: string[]; ativo: number | null; aoPassar: (i: number | null) => void;
  mostrarPct?: boolean;
};

export type RoscaProps = {
  itens: Item[]; centro: string; legenda: string; cores?: string[]; vazio?: string;
};

export type FaixaProps = { itens: Item[]; cores?: string[]; vazio?: string };

export type Serie = { nome: string; cor: string; valores: number[] };

export type ColunasProps = {
  categorias: string[];
  series: Serie[];
  linha?: Serie;
  formato: (n: number) => string;
  curto?: (n: number) => string; // rótulo do eixo
  titulo: string;
  destaqueUltimo?: boolean;
};

export type BarrasProps = { itens: Item[]; vazio?: string };
