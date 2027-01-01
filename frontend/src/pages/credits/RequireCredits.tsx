import { Navigate, Outlet } from "react-router-dom";
import { useFeatures } from "../../hooks/useFeatures";

/** Écrans des crédits : renvoyés vers le profil quand les crédits sont désactivés. */
function RequireCredits() {
  const features = useFeatures();
  if (!features) return null;
  return features.credits ? <Outlet /> : <Navigate to="/profil" replace />;
}

export default RequireCredits;
