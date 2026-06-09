import { Dashboard } from '@/components/dashboard/dashboard';
import { RoleProvider } from '@/hooks/use-role';

/**
 * Página del dashboard (MVC: View). Provee el contexto de rol y monta el cliente
 * en vivo. El estado real vive en el servidor (SimulationManager); aquí solo se
 * lee vía SSE y se envían comandos al Controller.
 */
export default function Home() {
  return (
    <RoleProvider>
      <Dashboard />
    </RoleProvider>
  );
}
