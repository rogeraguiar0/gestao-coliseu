import Logo from "../assets/logo.png"

function Aside({ tab, setTab }: { tab: string, setTab: React.Dispatch<React.SetStateAction<string>> }) {
  const navButtons = [
    { key: "dash", text: "Dashboard" },
    { key: "alunos", text: "Alunos" },
    { key: "prof", text: "Professores" },
    { key: "aulas", text: "Aulas" },
    { key: "planos", text: "Planos" },
  ]

  return (
    <aside className="sticky top-0 left-0 flex flex-col gap-12 w-70 p-4 border-r border-zinc-300 h-screen">
      <div className="flex items-center flex-col gap-4">
        <img width={100} height={100} className="rounded-full" src={Logo} />
        <h1 className="font-bold text-xl text-center">Gestão <span className="text-red-500">Coliseu</span></h1>
      </div>


      <nav className="flex flex-col gap-4 items-start">
        {navButtons.map((i) => (
          <button
            key={i.key}
            onClick={() => setTab(i.text)}
            className={`${i.text === tab ? "font-bold text-black" : "text-zinc-700"}  cursor-pointer`}
          >
            {i.text}
          </button>
        ))}
      </nav>
    </aside>
  )
}

export default Aside
