export const PAGAMENTOS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
};

export const PERIODOS: Record<number, string> = {
  1: "Mensal",
  3: "Trimestral",
  6: "Semestral",
  12: "Anual",
};

export const PARCEIROS: Record<string, string> = {
  wellhub: "Wellhub",
  totalpass: "TotalPass",
};

export const CATEGORIAS_DESPESA: Record<string, string> = {
  aluguel: "Aluguel",
  energia_agua: "Energia e água",
  pessoal: "Pessoal",
  manutencao: "Manutenção",
  marketing: "Marketing",
  impostos: "Impostos",
  produtos: "Produtos para revenda",
  eventos: "Eventos",
  servicos: "Serviços",
  outros: "Outros",
};

/** dia_semana do banco: 1 é segunda. */
export const DIAS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
