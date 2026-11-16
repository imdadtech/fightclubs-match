import type { ComponentProps } from "react";
import { useLocation } from "react-router-dom";
import AppShell from "../../components/templates/AppShell";
import { useAuth } from "../auth/useAuth";
import { useSearch } from "./useSearch";

/** `AppShell` avec le nom du club connecté. */
function ClubShell(props: Omit<ComponentProps<typeof AppShell>, "clubName">) {
  const { fighters } = useSearch();
  const { auth, logout } = useAuth();
  const { pathname } = useLocation();
  const sessionClub = auth.status === "signed-in" ? auth.user.club?.name : undefined;
  return <AppShell clubName={sessionClub ?? fighters[0]?.club.name} onLogout={() => void logout()} mobileLogout={pathname === "/profil"} {...props} />;
}

export default ClubShell;
