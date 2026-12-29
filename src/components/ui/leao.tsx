import Logo from "../../assets/logo.png"
import type { LeaoProps } from "../../types/ui"

/** Só o leão do logo, sem o anel com o nome. Decorativo. */
export default function Leao({ className = "" }: LeaoProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none aspect-square overflow-hidden rounded-full ${className}`}
    >
      <img src={Logo} alt="" className="size-full scale-[2.04] object-cover" />
    </div>
  )
}
