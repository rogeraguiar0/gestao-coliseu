import type { ReactNode } from "react"

export type AsideProps = {
  tab: string
  irPara: (tela: string) => void
}

export type GrupoNavegacao = {
  titulo: string
  itens: { text: string; icon: ReactNode }[]
}
