import { useEffect, useRef } from "react";
import {
  CalendarDays,
  ChartLine,
  CircleUser,
  ClipboardList,
  DollarSign,
  Dumbbell,
  ShoppingCart,
  SquareChartGantt,
  Users,
} from "lucide-react";

import Leao from "./ui/leao";
import { BotaoSair } from "./authGate";
import type { AsideProps, GrupoNavegacao } from "../types/navegacao";

const icone = "size-5 shrink-0"

const GRUPOS: GrupoNavegacao[] = [
  {
    titulo: "Dia a dia",
    itens: [
      { text: "Dashboard", icon: <ChartLine className={icone} /> },
      { text: "Pagamentos", icon: <DollarSign className={icone} /> },
      { text: "Vendas", icon: <ShoppingCart className={icone} /> },
      { text: "Ocorrências", icon: <ClipboardList className={icone} /> },
      { text: "Eventos", icon: <CalendarDays className={icone} /> },
    ],
  },
  {
    titulo: "Cadastros",
    itens: [
      { text: "Alunos", icon: <Users className={icone} /> },
      { text: "Professores", icon: <CircleUser className={icone} /> },
      { text: "Aulas", icon: <Dumbbell className={icone} /> },
      { text: "Planos", icon: <SquareChartGantt className={icone} /> },
    ],
  },
]

function Marca({ className }: { className: string }) {
  return (
    <div className="flex items-center gap-3">
      <Leao className={`shrink-0 ${className}`} />
      <span className="letreiro text-3xl uppercase text-white">Coliseu</span>
    </div>
  )
}

function Aside({ tab, irPara }: AsideProps) {
  const menu = useRef<HTMLDialogElement>(null)
  const fechar = () => menu.current?.close()

  useEffect(() => {
    const telaGrande = window.matchMedia("(min-width: 48rem)")

    const aoMudar = () => {
      if (telaGrande.matches) menu.current?.close()
    }

    telaGrande.addEventListener("change", aoMudar)

    return () => telaGrande.removeEventListener("change", aoMudar)
  }, [])

  function escolher(texto: string) {
    irPara(texto)
    fechar()
  }

  const conteudo = (
    <>
      <Marca className="size-12" />

      <nav aria-label="Navegação principal" className="flex flex-col gap-6">
        {GRUPOS.map((grupo) => (
          <div key={grupo.titulo} className="flex flex-col gap-0.5">
            <span className="mb-1.5 px-3 text-xs font-medium text-coliseu-muted">
              {grupo.titulo}
            </span>

            {grupo.itens.map((item) => {
              const ativo = item.text === tab

              return (
                <button
                  key={item.text}
                  type="button"
                  aria-current={ativo ? "page" : undefined}
                  onClick={() => escolher(item.text)}
                  className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors duration-200 ${ativo
                    ? "bg-coliseu-red text-white"
                    : "text-coliseu-muted hover:bg-coliseu-surface hover:text-coliseu-text"
                    }`}
                >
                  <span className="transition-transform duration-200 group-hover:scale-110">
                    {item.icon}
                  </span>
                  {item.text}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="mt-auto px-3">
        <BotaoSair />
      </div>
    </>
  )

  return (
    <>
      {/* Cabeçalho mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-coliseu-deep px-4 py-3 md:hidden">
        <Marca className="size-9" />

        <button
          type="button"
          aria-label="Abrir menu"
          aria-haspopup="dialog"
          aria-controls="menu-mobile"
          onClick={() => menu.current?.showModal()}
          className="cursor-pointer rounded-lg p-2 text-coliseu-text transition-colors hover:bg-white/10 hover:text-white"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </header>

      {/* Gaveta mobile */}
      <dialog
        ref={menu}
        id="menu-mobile"
        aria-label="Menu de navegação"
        onClick={(e) => {
          if (e.target === e.currentTarget) fechar()
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-coliseu-deep p-0 text-white shadow-2xl backdrop:bg-black/75"
      >
        <div className="flex min-h-full flex-col gap-6 p-5">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={fechar}
            className="flex size-9 cursor-pointer items-center justify-center self-end rounded-lg text-2xl leading-none text-coliseu-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            ×
          </button>

          {conteudo}
        </div>
      </dialog>

      {/* Aside desktop */}
      <aside className="sticky left-0 top-0 hidden h-screen w-60 shrink-0 flex-col gap-8 overflow-y-auto bg-coliseu-deep p-4 pt-6 text-white md:flex">
        {conteudo}
      </aside>
    </>
  )
}

export default Aside
