import { usePapel } from "../utils/roles";
import PainelGestao from "../components/painelGestao";
import DashboardAdmin from "../components/dashboardAdmin";

export default function Dashboard() {
  const papel = usePapel();
  if (!papel) return <p className="text-sm text-neutral-500">Carregando dashboard...</p>;
  return papel === "admin" ? <DashboardAdmin /> : <PainelGestao financeiro={false} />;
}
