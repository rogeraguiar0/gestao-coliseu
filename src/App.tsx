
import { useState } from "react"
import Aside from "./components/aside"
import Dashboard from "./tabs/dashboard"
import Alunos from "./tabs/alunos"
import Professores from "./tabs/professores"
import Aulas from "./tabs/aulas"
import Planos from "./tabs/planos"
import Ocorrencias from "./tabs/ocorrencias"
import Pagamentos from "./tabs/pagamentos"
import Vendas from "./tabs/vendas"
import Eventos from "./tabs/eventos"

function App() {
  const [tab, setTab] = useState("Dashboard")

  function irPara(tela: string) {
    setTab(tela)
    window.scrollTo(0, 0)
  }

  const tabContent: Record<string, React.JSX.Element> = {
    Dashboard: <Dashboard irPara={irPara} />,
    Pagamentos: <Pagamentos />,
    Vendas: <Vendas />,
    "Ocorrências": <Ocorrencias />,
    Eventos: <Eventos />,
    Alunos: <Alunos />,
    Professores: <Professores />,
    Aulas: <Aulas />,
    Planos: <Planos />
  }

  return (
    <div className="flex min-h-screen flex-col bg-coliseu-background md:flex-row">
      <Aside tab={tab} irPara={irPara} />

      <main className="min-w-0 flex-1 overflow-x-hidden p-4 md:p-8">
        <div key={tab} className="surgir mx-auto max-w-7xl">
          {tabContent[tab]}
        </div>
      </main>
    </div>
  )
}

export default App
