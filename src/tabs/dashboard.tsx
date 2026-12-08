import { usePapel } from "../utils/roles";
import PainelGestao from "../components/painelGestao";
import DashboardAdmin from "../components/dashboardAdmin";
import "../styles/dashboard.css";

export default function Dashboard() {
  const papel = usePapel();

  if (!papel) {
    return (
      <div className="dashboard-theme">
        <p className="text-sm text-neutral-500">Carregando dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-theme w-full min-w-0">
      {papel === "admin" ? <DashboardAdmin /> : <PainelGestao financeiro={false} />}
    </div>
  );
}
