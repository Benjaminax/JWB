import { DashboardShell } from './dashboard/DashboardShell';
import { useDashboardController } from './dashboard/useDashboardController';

export interface DashboardPageProps { onNavigate: (page: string) => void; }

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const dashboard = useDashboardController(onNavigate);
  return <DashboardShell {...dashboard} />;
}

export default DashboardPage;
