/* Cores dos gráficos, validadas para daltonismo e contraste sobre o fundo dos
   painéis (#1b181a), nesta ordem. Ao trocar uma delas, valide de novo. */
export const CORES = ["#c98500", "#3987e5", "#199e70", "#9085e9", "#d55181"];
export const CINZA = "#766c70";

/** Cores com significado fixo, iguais em todas as telas. */
export const COR = {
  receita: "#3987e5",
  despesa: "#d9364a",
  resultado: "#f5f2f3",
  unica: "#3987e5",
};

/** Cor da posição na lista fixa, para um item não mudar de cor com o valor. */
export const corFixa = (posicao: number) => CORES[posicao] ?? CINZA;
