import DashboardAdmin from "../components/dashboardAdmin";
import PainelGestao from "../components/painelGestao";
import LoadState from "../components/ui/loadState";
import PageHeader from "../components/ui/pageHeader";
import type { DashboardProps } from "../types/dashboard";
import { hojePorExtenso } from "../utils/date";
import { usePapel } from "../utils/roles";

export default function Dashboard({ irPara }: DashboardProps) {
  const papel = usePapel();

  if (!papel) return <LoadState message="Carregando dashboard..." />;

  if (papel === "admin") return <DashboardAdmin irPara={irPara} />;

  return (
    <>
      <PageHeader title="Hoje na academia" description={hojePorExtenso()} />
      <PainelGestao financeiro={false} irPara={irPara} />
    </>
  );
}
