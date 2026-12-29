export const reais = (valor: number | null | undefined) =>
  (valor ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const porcento = (parte: number, todo: number) =>
  todo ? `${Math.round((parte / todo) * 100)}%` : "0%";

export const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

export const totalDePaginas = (total: number, porPagina: number) =>
  Math.max(1, Math.ceil(total / porPagina));

/** Exibe um telefone salvo só com números; outros textos ficam como estão. */
export const formatarContato = (texto: string) =>
  texto.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

/** Máscara de telefone para usar enquanto a pessoa digita. */
export const mascararTelefone = (texto: string) => {
  let d = texto.replace(/\D/g, "");

  if (texto.trim().startsWith("+55") || (d.length === 13 && d.startsWith("55"))) {
    d = d.slice(2);
  }

  d = d.slice(0, 11);

  if (d.length <= 2) return d;

  const numero = d.slice(2);

  if (numero.length <= 4) return `(${d.slice(0, 2)}) ${numero}`;

  const corte = d.length === 11 ? 5 : 4;

  return `(${d.slice(0, 2)}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
};

/** Máscara de CPF para usar enquanto a pessoa digita. */
export const mascararCpf = (texto: string) =>
  texto
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1-$2");
