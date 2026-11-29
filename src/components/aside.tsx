import { useEffect, useRef, type Dispatch, type SetStateAction } from "react"
import Logo from "../assets/logo.png"
import { BotaoSair } from "./authGate"

const navButtons = [
  { key: "dash", text: "Dashboard" },
  { key: "pagamentos", text: "Pagamentos" },
  { key: "ocorrencias", text: "Ocorrencias" },
  { key: "alunos", text: "Alunos" },
  { key: "prof", text: "Professores" },
  { key: "aulas", text: "Aulas" },
  { key: "planos", text: "Planos" },
]

type Props = { tab: string, setTab: Dispatch<SetStateAction<string>> }

function Aside({ tab, setTab }: Props) {
  const menu = useRef<HTMLDialogElement>(null)
  const fechar = () => menu.current?.close()

  // se a tela alargar com o menu aberto (ex.: girar o tablet), fecha o menu
  useEffect(() => {
    const telaGrande = window.matchMedia("(min-width: 48rem)")
    const aoMudar = () => { if (telaGrande.matches) menu.current?.close() }
    telaGrande.addEventListener("change", aoMudar)
    return () => telaGrande.removeEventListener("change", aoMudar)
  }, [])

  function escolher(texto: string) {
    setTab(texto)
    fechar()
    window.scrollTo(0, 0)
  }

  // o mesmo conteúdo serve ao aside (computador) e à gaveta (celular)
  const conteudo = (
    <>
      <div className="flex items-center flex-col gap-4">
        <img width={100} height={100} className="rounded-full" src={Logo} alt="" />
        <h1 className="font-bold text-xl text-center">Gestão <span className="text-red-500">Coliseu</span></h1>
      </div>

      <nav className="flex flex-col items-start md:gap-4">
        {navButtons.map((i) => (
          <button
            key={i.key}
            type="button"
            aria-current={i.text === tab ? "page" : undefined}
            onClick={() => escolher(i.text)}
            className={`${i.text === tab ? "font-bold text-black max-md:border-red-500" : "text-zinc-700 max-md:border-transparent"} cursor-pointer max-md:w-full max-md:border-l-2 max-md:py-3 max-md:pl-3 max-md:text-left`}
          >
            {i.text}
          </button>
        ))}
      </nav>

      <BotaoSair />
    </>
  )

  return (
    <>
      {/* Celular: barra no topo com o botão do menu */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-300 bg-white px-4 py-2 md:hidden">
        <div className="flex items-center gap-3">
          <img width={40} height={40} className="rounded-full" src={Logo} alt="" />
          <span className="font-bold">Gestão <span className="text-red-500">Coliseu</span></span>
        </div>
        <button
          type="button"
          aria-label="Abrir menu"
          aria-haspopup="dialog"
          onClick={() => menu.current?.showModal()}
          className="-mr-2 cursor-pointer p-2"
        >
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </header>

      {/* Celular: gaveta lateral (fecha no X, no fundo ou com Esc) */}
      <dialog
        ref={menu}
        aria-label="Menu"
        onClick={(e) => { if (e.target === e.currentTarget) fechar() }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-white p-0 text-black backdrop:bg-black/40"
      >
        <div className="flex min-h-full flex-col gap-6 p-4">
          <button type="button" aria-label="Fechar menu" onClick={fechar}
            className="-mb-4 cursor-pointer self-end px-2 text-3xl leading-none">
            ×
          </button>
          {conteudo}
        </div>
      </dialog>

      {/* Computador e tablet: aside fixo, como antes */}
      <aside className="sticky top-0 left-0 hidden h-screen w-70 shrink-0 flex-col gap-12 overflow-y-auto border-r border-zinc-300 p-4 md:flex">
        {conteudo}
      </aside>
    </>
  )
}

export default Aside