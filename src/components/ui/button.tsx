import type { ButtonProps } from "../../types/ui"

const VARIANTS = {
  primary:
    "bg-coliseu-red font-semibold text-white hover:bg-coliseu-red-dark",
  secondary:
    "bg-coliseu-raised font-semibold text-coliseu-text hover:bg-coliseu-border",
  danger:
    "bg-coliseu-red-light font-semibold text-coliseu-red-bright hover:bg-coliseu-red hover:text-white"
}

const SIZES = {
  sm: "px-3 py-2",
  md: "px-4 py-2.5"
}

/* Sem type, vale o padrão do HTML: dentro de um <form>, o botão envia. */
export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg text-sm transition duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    />
  )
}
