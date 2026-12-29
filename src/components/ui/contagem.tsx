import { useEffect, useRef, useState } from "react"
import type { ContagemProps } from "../../types/ui"

const DURACAO = 700

const semMovimento = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Número que corre até o valor. Leitores de tela recebem só o valor final. */
export default function Contagem({ valor, formato }: ContagemProps) {
  const [exibido, setExibido] = useState(() => (semMovimento() ? valor : 0))
  const atual = useRef(exibido)

  useEffect(() => {
    const de = atual.current
    const inicio = performance.now()
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = semMovimento()
        ? 1
        : Math.min(1, Math.max(0, (agora - inicio) / DURACAO))

      atual.current = t === 1 ? valor : de + (valor - de) * (1 - (1 - t) ** 4)
      setExibido(atual.current)

      if (t < 1) quadro = requestAnimationFrame(passo)
    })

    return () => cancelAnimationFrame(quadro)
  }, [valor])

  return (
    <>
      <span aria-hidden="true">{formato(exibido)}</span>
      <span className="sr-only">{formato(valor)}</span>
    </>
  )
}
