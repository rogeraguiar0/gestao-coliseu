
import { useEffect, useRef, type Dispatch, type SetStateAction } from "react"
import Logo from "../assets/logo.png"
import { BotaoSair } from "./authGate"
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
} from "lucide-react"

const navButtons = [
  { key: "dash", text: "Dashboard", icon: <ChartLine className="size-5 shrink-0" /> },
  { key: "pagamentos", text: "Pagamentos", icon: <DollarSign className="size-5 shrink-0" /> },
  { key: "vendas", text: "Vendas", icon: <ShoppingCart className="size-5 shrink-0" /> },
  { key: "ocorrencias", text: "Ocorrências", icon: <ClipboardList className="size-5 shrink-0" /> },
  { key: "eventos", text: "Eventos", icon: <CalendarDays className="size-5 shrink-0" /> },
  { key: "alunos", text: "Alunos", icon: <Users className="size-5 shrink-0" /> },
  { key: "prof", text: "Professores", icon: <CircleUser className="size-5 shrink-0" /> },
  { key: "aulas", text: "Aulas", icon: <Dumbbell className="size-5 shrink-0" /> },
  { key: "planos", text: "Planos", icon: <SquareChartGantt className="size-5 shrink-0" /> },
]

type Props = {
  tab: string
  setTab: Dispatch<SetStateAction<string>>
}

function Aside({ tab, setTab }: Props) {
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
    setTab(texto)
    console.log("Escolhido:", texto)
    fechar()
    window.scrollTo(0, 0)
  }

  const conteudo = (
    <>
      {/* Identidade visual */}
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <img
          width={48}
          height={48}
          className="size-12 shrink-0 rounded-full object-cover"
          src={Logo}
          alt="Coliseu"
        />

        <div className="min-w-0">
          <h1 className="text-lg font-bold leading-tight tracking-tight text-white">
            Gestão <span className="text-red-500">Coliseu</span>
          </h1>
          <p className="mt-1 text-xs font-medium tracking-wide text-zinc-400">
            SISTEMA DE GESTÃO
          </p>
        </div>
      </div>

      {/* Navegação */}
      <nav
        aria-label="Navegação principal"
        className="flex flex-col gap-1"
      >
        <span className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-500">
          Menu principal
        </span>

        {navButtons.map((item) => {
          const ativo = item.text === tab

          return (
            <button
              key={item.key}
              type="button"
              aria-current={ativo ? "page" : undefined}
              onClick={() => escolher(item.text)}
              className={`
                group relative flex w-full cursor-pointer items-center gap-3
                rounded-lg px-3 py-3 text-left text-sm font-medium
                transition-all duration-200
                focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-red-500 focus-visible:ring-offset-2
                focus-visible:ring-offset-zinc-800
                ${ativo
                  ? "bg-red-600/15 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
                }
              `}
            >
              {ativo && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-red-500" />
              )}

              <span
                className={`
                  transition-colors duration-200
                  ${ativo
                    ? "text-red-500"
                    : "text-zinc-500 group-hover:text-zinc-300"
                  }
                `}
              >
                {item.icon}
              </span>

              <span>{item.text}</span>
            </button>
          )
        })}
      </nav>

      {/* Ação de sair */}
      <div className="mt-auto border-t border-white/10 pt-5">
        <BotaoSair />
      </div>
    </>
  )

  return (
    <>
      {/* Cabeçalho mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-zinc-800 px-4 py-3 shadow-sm md:hidden">
        <div className="flex items-center gap-3">
          <img
            className="size-10 rounded-full object-cover"
            src={Logo}
            alt="Coliseu"
          />

          <span className="font-bold tracking-tight text-white">
            Gestão <span className="text-red-500">Coliseu</span>
          </span>
        </div>

        <button
          type="button"
          aria-label="Abrir menu"
          aria-haspopup="dialog"
          aria-controls="menu-mobile"
          onClick={() => menu.current?.showModal()}
          className="cursor-pointer rounded-lg p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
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
        className="scrollbar-coliseu m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto border-r border-white/10 bg-zinc-800 p-0 text-white shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex min-h-full flex-col gap-6 p-5">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={fechar}
            className="flex size-9 cursor-pointer items-center justify-center self-end rounded-lg text-2xl leading-none text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            ×
          </button>

          {conteudo}
        </div>
      </dialog>

      {/* Aside desktop */}
      <aside className="scrollbar-coliseu sticky left-0 top-0 hidden h-screen w-70 shrink-0 flex-col gap-7 overflow-y-auto border-r border-white/10 bg-zinc-800 p-5 text-white md:flex">
        {conteudo}
      </aside>
    </>
  )
}

export default Aside
