/* As datas do banco são textos AAAA-MM-DD. Aqui elas são sempre lidas no
   fuso local: new Date("AAAA-MM-DD") usaria UTC e voltaria um dia no Brasil. */

const dois = (n: number) => String(n).padStart(2, "0");

export const paraISO = (d: Date) =>
  `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

export const paraData = (data: string) => {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
};

export const hoje = () => paraISO(new Date());

export const somarDias = (data: string, n: number) => {
  const d = paraData(data);
  d.setDate(d.getDate() + n);
  return paraISO(d);
};

/** Segunda-feira da semana atual; no domingo, a da semana que começa. */
export const segundaAtual = () => {
  const dia = new Date().getDay();
  return somarDias(hoje(), 1 - dia);
};

/** 2026-03-05 -> 05/03/2026 */
export const br = (data: string) => data.split("-").reverse().join("/");

/** 2026-03-05 -> 05/03 */
export const brCurta = (data: string) =>
  data.split("-").reverse().slice(0, 2).join("/");

/** 5 de março de 2026 */
export const dataExtensa = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const diaDaSemana = (data: string) =>
  paraData(data).toLocaleDateString("pt-BR", { weekday: "long" });

/** Recebe data e hora completas (timestamp do banco). */
export const dataHora = (iso: string) => {
  const d = new Date(iso);

  return `${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

/* Meses são representados pelo primeiro dia: AAAA-MM-01 */

export const mesAtual = () => `${hoje().slice(0, 7)}-01`;

export const somarMeses = (mes: string, n: number) => {
  const d = paraData(mes);
  return paraISO(new Date(d.getFullYear(), d.getMonth() + n, 1));
};

/** Março de 2026 */
export const nomeMes = (mes: string) => {
  const texto = paraData(mes).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** mar */
export const mesCurto = (mes: string) =>
  paraData(mes).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");

/** 03/2026 */
export const mesBr = (mes: string) => br(mes.slice(0, 7));

/** Terça-feira, 29 de dezembro */
export const hojePorExtenso = () => {
  const texto = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
