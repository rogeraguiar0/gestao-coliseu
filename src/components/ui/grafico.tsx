import { useEffect, useRef, useState } from "react";

import { CINZA, COR, CORES } from "../../styles/cores";
import type {
  BarrasProps,
  ColunasProps,
  FaixaProps,
  Item,
  LegendaProps,
  RoscaProps,
} from "../../types/grafico";

/* Gráficos em SVG puro (sem biblioteca). */
const GRADE = "var(--color-coliseu-border)";
const EIXO = "var(--color-coliseu-steel)";
const TEXTO = "var(--color-coliseu-muted)";
const FUNDO = "var(--color-coliseu-surface)";


const pct = (parte: number, todo: number) => (todo ? Math.round((parte / todo) * 100) : 0);

/** Mantém as maiores fatias e junta o resto em "Outros". */
function agrupar(itens: Item[], max = CORES.length): Item[] {
  const ordenados = [...itens].filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor);
  if (ordenados.length <= max) return ordenados;
  const resto = ordenados.slice(max - 1);
  return [
    ...ordenados.slice(0, max - 1),
    { rotulo: "Outros", valor: resto.reduce((s, i) => s + i.valor, 0), texto: `${resto.length} itens` },
  ];
}

const corDe = (itens: Item[], i: number, cores: string[]) =>
  itens[i].cor ?? (itens[i].rotulo === "Outros" && itens.length > cores.length - 1 ? CINZA : cores[i % cores.length]);

function Legenda(props: LegendaProps) {
  const total = props.itens.reduce((s, i) => s + i.valor, 0);
  return (
    <ul className="min-w-0 flex-1 space-y-1.5 text-sm">
      {props.itens.map((i, n) => (
        <li key={i.rotulo}
          onMouseEnter={() => props.aoPassar(n)} onMouseLeave={() => props.aoPassar(null)}
          className={`flex flex-wrap items-baseline gap-x-2 ${props.ativo !== null && props.ativo !== n ? "opacity-40" : ""}`}>
          <span className="size-2.5 shrink-0 translate-y-px rounded-xs" style={{ background: corDe(props.itens, n, props.cores) }} />
          <span className="min-w-24 flex-1 break-words">{i.rotulo}</span>
          <span className="ml-4.5 shrink-0 text-coliseu-muted sm:ml-0">
            {i.texto ?? i.valor}
            {props.mostrarPct !== false && <span className="ml-1.5 text-coliseu-muted">{pct(i.valor, total)}%</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Rosca com o total no centro; passar o mouse destaca uma fatia. */
export function Rosca(props: RoscaProps) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const cores = props.cores ?? CORES;
  const itens = props.cores ? props.itens.filter((i) => i.valor > 0) : agrupar(props.itens, cores.length);
  const total = itens.reduce((s, i) => s + i.valor, 0);
  if (total === 0) return <p className="text-sm text-coliseu-muted">{props.vazio ?? "Sem dados ainda."}</p>;

  const R = 46, C = 2 * Math.PI * R, FOLGA = itens.length > 1 ? 2 : 0;
  const arcos = itens.map((i) => (i.valor / total) * C);
  const foco = ativo !== null ? itens[ativo] : null;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="surgir relative size-40 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" role="img"
          aria-label={`${props.legenda}: ${itens.map((i) => `${i.rotulo} ${i.texto ?? i.valor}`).join(", ")}`}>
          {itens.map((i, n) => {
            const arco = arcos[n];
            const inicio = arcos.slice(0, n).reduce((s, a) => s + a, 0);
            return (
              <circle key={i.rotulo} cx="60" cy="60" r={R} fill="none"
                stroke={corDe(itens, n, cores)} strokeWidth={ativo === n ? 20 : 16}
                strokeDasharray={`${Math.max(0, arco - FOLGA)} ${C - Math.max(0, arco - FOLGA)}`}
                strokeDashoffset={-inicio}
                opacity={ativo !== null && ativo !== n ? 0.35 : 1}
                className="transition-all duration-200"
                onMouseEnter={() => setAtivo(n)} onMouseLeave={() => setAtivo(null)}>
                <title>{`${i.rotulo}: ${i.texto ?? i.valor} (${pct(i.valor, total)}%)`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className={`letreiro ${!foco && props.centro.length > 6 ? "text-lg" : "text-3xl"}`}>
            {foco ? `${pct(foco.valor, total)}%` : props.centro}
          </span>
          <span className="mt-1 line-clamp-2 text-xs leading-tight text-coliseu-muted">
            {foco ? foco.rotulo : props.legenda}
          </span>
        </div>
      </div>
      <div className="min-w-48 flex-1">
        <Legenda itens={itens} cores={cores} ativo={ativo} aoPassar={setAtivo} />
      </div>
    </div>
  );
}

/** Uma barra única dividida em partes (composição de um total). */
export function Faixa(props: FaixaProps) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const cores = props.cores ?? CORES;
  const itens = agrupar(props.itens, cores.length);
  const total = itens.reduce((s, i) => s + i.valor, 0);
  if (total === 0) return <p className="text-sm text-coliseu-muted">{props.vazio ?? "Sem dados ainda."}</p>;
  return (
    <div className="space-y-4">
      <div className="crescer-x flex h-4 gap-0.5" role="img"
        aria-label={itens.map((i) => `${i.rotulo} ${i.texto ?? i.valor}`).join(", ")}>
        {itens.map((i, n) => (
          <div key={i.rotulo} title={`${i.rotulo}: ${i.texto ?? i.valor} (${pct(i.valor, total)}%)`}
            onMouseEnter={() => setAtivo(n)} onMouseLeave={() => setAtivo(null)}
            className={`transition-opacity first:rounded-l last:rounded-r ${ativo !== null && ativo !== n ? "opacity-35" : ""}`}
            style={{ width: `${(i.valor / total) * 100}%`, background: corDe(itens, n, cores) }} />
        ))}
      </div>
      <Legenda itens={itens} cores={cores} ativo={ativo} aoPassar={setAtivo} />
    </div>
  );
}

function passoBonito(maximo: number) {
  if (maximo <= 0) return 1;
  const bruto = maximo / 3;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / pot;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pot;
}

/** Largura real do gráfico, para o texto não encolher no celular. */
function useLargura() {
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(600);

  useEffect(() => {
    const observador = new ResizeObserver(([e]) => {
      if (e.contentRect.width > 0) setLargura(Math.max(260, e.contentRect.width));
    });
    if (ref.current) observador.observe(ref.current);
    return () => observador.disconnect();
  }, []);

  return [ref, largura] as const;
}

/** Colunas por categoria (mês, período...), com linha opcional; tooltip ao passar o mouse. */
export function Colunas(props: ColunasProps) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const [quadro, W] = useLargura();
  const { categorias, series, linha, formato } = props;
  const curto = props.curto ?? ((n: number) => String(n));
  const todos = [...series.flatMap((s) => s.valores), ...(linha?.valores ?? [])];
  const minimo = Math.min(0, ...todos);
  const passo = passoBonito(Math.max(...todos, 0) - minimo);
  const topo = Math.max(passo, Math.ceil(Math.max(...todos, 0) / passo) * passo);
  const base = minimo < 0 ? Math.floor(minimo / passo) * passo : 0;

  const H = 240, E = 40, D = 8, T = 10, B = 28;
  const area = W - E - D;
  const faixa = area / categorias.length;
  const largura = Math.min(28, (faixa - 10) / series.length - 2);
  const y = (v: number) => T + ((topo - v) / (topo - base)) * (H - T - B);
  const zero = y(0);
  const grades: number[] = [];
  for (let v = base; v <= topo + 1e-9; v += passo) grades.push(v);
  const cx = (i: number) => E + faixa * i + faixa / 2;

  // barra com a ponta arredondada (4px) e a base reta, partindo do zero
  const barra = (x: number, v: number) => {
    const alto = Math.abs(y(v) - zero);
    if (alto < 0.5) return "";
    const r = Math.min(4, alto, largura / 2);
    const topoY = v >= 0 ? y(v) : zero;
    return v >= 0
      ? `M${x},${zero}V${topoY + r}Q${x},${topoY} ${x + r},${topoY}H${x + largura - r}Q${x + largura},${topoY} ${x + largura},${topoY + r}V${zero}Z`
      : `M${x},${zero}V${zero + alto - r}Q${x},${zero + alto} ${x + r},${zero + alto}H${x + largura - r}Q${x + largura},${zero + alto} ${x + largura},${zero + alto - r}V${zero}Z`;
  };

  const caminho = linha
    ? linha.valores.map((v, i) => `${i === 0 ? "M" : "L"}${cx(i)},${y(v)}`).join("")
    : "";

  const legendas = [...series.map((s) => [s.nome, s.cor] as const), ...(linha ? [[linha.nome, linha.cor] as const] : [])];

  return (
    <div>
      {legendas.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-coliseu-muted">
          {legendas.map(([nome, cor]) => (
            <li key={nome} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs" style={{ background: cor }} />{nome}
            </li>
          ))}
        </ul>
      )}
      <div ref={quadro} className="relative" onMouseLeave={() => setAtivo(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-60 w-full" role="img" aria-label={props.titulo}>
          {grades.map((g) => (
            <g key={g}>
              <line x1={E} x2={W - D} y1={y(g)} y2={y(g)} stroke={g === 0 ? EIXO : GRADE} strokeWidth="1" />
              <text x={E - 6} y={y(g) + 3.5} textAnchor="end" fontSize="11" fill={TEXTO}>{curto(g)}</text>
            </g>
          ))}
          {categorias.map((c, i) => (
            <g key={c + i}>
              {ativo === i && <rect x={E + faixa * i} y={T} width={faixa} height={H - T - B} fill="#fff" opacity="0.06" />}
              {series.map((s, k) => {
                const x = cx(i) - (series.length * (largura + 2) - 2) / 2 + k * (largura + 2);
                return <path key={s.nome} d={barra(x, s.valores[i])} fill={s.cor}
                  className="crescer-y"
                  style={{ transformOrigin: `0 ${zero}px`, "--i": i } as React.CSSProperties}
                  opacity={props.destaqueUltimo && i !== categorias.length - 1 && ativo === null ? 0.65 : 1} />;
              })}
              <text x={cx(i)} y={H - 8} textAnchor="middle" fontSize="12" fill={TEXTO}
                fontWeight={ativo === i || (props.destaqueUltimo && i === categorias.length - 1) ? 600 : 400}>{c}</text>
              <rect x={E + faixa * i} y={T} width={faixa} height={H - T} fill="transparent"
                onMouseEnter={() => setAtivo(i)} onClick={() => setAtivo(ativo === i ? null : i)} />
            </g>
          ))}
          {linha && (
            <>
              <path d={caminho} fill="none" stroke={linha.cor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
                style={{ pointerEvents: "none" }} />
              {linha.valores.map((v, i) => (
                <circle key={i} cx={cx(i)} cy={y(v)} r={ativo === i ? 5 : 4} fill={linha.cor} stroke={FUNDO} strokeWidth="2"
                  style={{ pointerEvents: "none" }} />
              ))}
            </>
          )}
        </svg>
        {ativo !== null && (
          <div role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-lg bg-coliseu-raised px-3 py-2 text-xs text-coliseu-text shadow-xl shadow-black/50"
            style={{ left: `${Math.min(80, Math.max(20, (cx(ativo) / W) * 100))}%` }}>
            <p className="mb-1 font-semibold">{categorias[ativo]}</p>
            {series.map((s) => (
              <p key={s.nome} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5"><span className="size-2" style={{ background: s.cor }} />{s.nome}</span>
                <span>{formato(s.valores[ativo])}</span>
              </p>
            ))}
            {linha && (
              <p className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5"><span className="size-2" style={{ background: linha.cor }} />{linha.nome}</span>
                <span className={linha.valores[ativo] < 0 ? "text-coliseu-red-bright" : ""}>{formato(linha.valores[ativo])}</span>
              </p>
            )}
          </div>
        )}
      </div>
      <details className="mt-2 text-xs text-coliseu-muted">
        <summary className="cursor-pointer select-none">Ver como tabela</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b border-coliseu-border">
              <th className="py-1 font-medium" />
              {legendas.map(([nome]) => <th key={nome} className="py-1 text-right font-medium">{nome}</th>)}
            </tr>
          </thead>
          <tbody>
            {categorias.map((c, i) => (
              <tr key={c + i} className="border-b border-coliseu-border">
                <td className="py-1">{c}</td>
                {series.map((s) => <td key={s.nome} className="py-1 text-right">{formato(s.valores[i])}</td>)}
                {linha && <td className="py-1 text-right">{formato(linha.valores[i])}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** Comparação simples: uma barra por item, na ordem recebida. */
export function Barras({ itens, vazio = "Sem dados ainda." }: BarrasProps) {
  if (itens.length === 0) return <p className="text-sm text-coliseu-muted">{vazio}</p>;

  const maior = Math.max(1, ...itens.map((i) => i.valor));

  return (
    <ul className="space-y-4">
      {itens.map((i, n) => (
        <li key={i.rotulo}>
          <div className="flex flex-wrap justify-between gap-x-3 text-sm">
            <span className="min-w-0 wrap-break-word font-medium text-coliseu-text">{i.rotulo}</span>
            <span className="tabular-nums text-coliseu-muted">{i.texto ?? i.valor}</span>
          </div>
          <div className="mt-1.5 h-2.5">
            <div className="crescer-x h-full rounded-r transition-[width] duration-500"
              style={{ width: `${(i.valor / maior) * 100}%`, background: COR.unica, animationDelay: `${n * 50}ms` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
