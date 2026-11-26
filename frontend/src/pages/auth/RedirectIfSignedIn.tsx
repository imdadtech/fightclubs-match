import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

/**
 * Réserve les écrans d'accueil aux visiteurs : avec une session, renvoie vers la page
 * demandée avant la connexion (`state.from`, posé par `RequireClub`), sinon vers le dashboard.
 */
function RedirectIfSignedIn() {
  const { auth } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/profil";
  if (auth.status === "loading") return null;
  if (auth.status === "signed-in") return <Navigate to={from} replace />;
  return <Outlet />;
}

export default RedirectIfSignedIn;
