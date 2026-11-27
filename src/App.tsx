import { useState } from "react"
import Aside from "./components/aside"
import Dashboard from "./tabs/dashboard"
import Alunos from "./tabs/alunos"
import Professores from "./tabs/professores"
import Aulas from "./tabs/aulas"
import Planos from "./tabs/planos"

function App() {
  const [tab, setTab] = useState("Dashboard")

  const tabContent: Record<string, React.JSX.Element> = {
    Dashboard: <Dashboard />,
    Alunos: <Alunos />,
    Professores: <Professores />,
    Aulas: <Aulas />,
    Planos: <Planos />
  }

  return (
    <div className="flex">
      <Aside tab={tab} setTab={setTab} />

      <main className="w-full p-4">
        {tabContent[tab]}
      </main>
    </div>
  )
}

export default App
