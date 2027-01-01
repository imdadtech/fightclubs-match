import LanguageSelect from "../molecules/LanguageSelect";
import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import Button from "../atoms/Buttons";
import AppLogo from "../atoms/AppLogo";
import { BellIcon, CalendarIcon, ClipboardIcon, CoinIcon, MegaphoneIcon, ProfileIcon, SearchIcon, UsersIcon } from "../atoms/NavIcons";
import { t } from "../../i18n";
import { useFeatures } from "../../hooks/useFeatures";
import { analyticsConfigured, openConsent } from "../../lib/analytics";

/** `short` : libellé de la barre d'onglets mobile quand le nom entier ne tient pas dans une colonne. */
const links: { to: string; label: string; short?: string; icon: ReactNode }[] = [
  { to: "/profil", label: t("Profil"), icon: <ProfileIcon /> },
  { to: "/adversaires", label: t("Adversaires"), icon: <SearchIcon /> },
  { to: "/interclubs", label: t("Interclubs"), icon: <UsersIcon /> },
  { to: "/annonces", label: t("Annonces"), icon: <MegaphoneIcon /> },
  { to: "/evenements", label: t("Événements"), icon: <CalendarIcon /> },
  { to: "/notifications", label: t("Notifications"), short: t("Notifs"), icon: <BellIcon /> },
  { to: "/credits", label: t("Crédits"), icon: <CoinIcon /> },
];

const attendanceLink = { to: "/presences", label: t("Présences"), icon: <ClipboardIcon /> };

const focus = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink";

interface AppShellProps {
  children: ReactNode;
  /** Nom du club affiché en bas de la barre latérale. */
  clubName?: string;
  /** Écart entre les blocs sur mobile (défaut 14 px). */
  mobileGap?: "gap-3" | "gap-3.5" | "gap-4";
  /** Haut du contenu mobile : 20 px, ou 12 px quand l'écran commence par un lien retour. */
  compactTop?: boolean;
  /** Haut du contenu mobile, s'il diffère de `compactTop` (ex. `pt-4`). */
  mobileTopClassName?: "pt-3.5" | "pt-4";
  /** En-tête mobile fixe au-dessus du contenu (ex. « Annuler · Nouvelle annonce »), masqué sur desktop. */
  mobileHeader?: ReactNode;
  /** Barre d'action mobile (blanche, bordure haute) ; elle remplace la barre d'onglets si `hideTabs`. */
  mobileActions?: ReactNode;
  mobileActionsClassName?: string;
  hideTabs?: boolean;
  /** Barre d'action desktop, au bas du contenu. */
  desktopActions?: ReactNode;
  /** Logo en tête du contenu sur mobile (écrans de la fiche combattant). */
  mobileLogo?: boolean;
  /** Déconnexion : bouton en bas de la barre latérale (desktop) ; sur mobile, en fin de contenu si `mobileLogout`. */
  onLogout?: () => void;
  mobileLogout?: boolean;
}

/**
 * Cadre des écrans du club connecté.
 * Mobile (< 900 px) : contenu défilant + barre d'action + onglets en bas.
 * Desktop : barre latérale de 260 px + contenu.
 */
function AppShell({
  children,
  clubName,
  mobileGap = "gap-3.5",
  compactTop,
  mobileTopClassName,
  mobileHeader,
  mobileActions,
  mobileActionsClassName = "pb-4",
  hideTabs,
  desktopActions,
  mobileLogo,
  onLogout,
  mobileLogout,
}: AppShellProps) {
  const credits = useFeatures()?.credits ?? false;
  const tabs = credits ? links : links.filter((l) => l.to !== "/credits");
  // La barre d'onglets mobile est pleine : « Présences » n'est que dans la barre latérale (et accessible depuis « Profil »).
  const sidebarLinks = [tabs[0], attendanceLink, ...tabs.slice(1)];
  return (
    <div className="flex h-screen-app flex-col overflow-hidden bg-canvas text-ink min-[900px]:flex-row">
      <aside className="hidden w-65 flex-none flex-col gap-6 border-r border-line bg-surface-raised px-5 py-8 min-[900px]:flex">
        <AppLogo className="pl-3.5 text-[24px]" />
        <nav className="flex flex-col gap-1.5" aria-label={t("Navigation principale")}>
          {sidebarLinks.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-12 items-center gap-3 rounded-md px-3.5 text-[16px] no-underline ${focus} ` +
                (isActive ? "bg-red-tint font-bold text-red-deep hover:text-red-deep" : "font-semibold text-ink hover:text-ink")
              }
            >
              {icon}
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col items-start gap-1">
          <NavLink to="/guide" className={`flex min-h-11 items-center px-3.5 text-[15px] font-semibold text-ink underline hover:text-ink ${focus}`}>
            {t("Guide d'utilisation")}
          </NavLink>
          {analyticsConfigured() && (
            <Button variant="subtle" onClick={openConsent} className="px-3.5">
              {t("Mesure d'audience")}
            </Button>
          )}
          <LanguageSelect className="mb-2 ml-3.5" />
          {clubName && <div className="px-3.5 text-[13px] leading-4.5 text-ink-muted">{clubName}</div>}
          {onLogout && (
            <Button variant="ghost" size="sm" onClick={onLogout} className="px-3.5">
              {t("Se déconnecter")}
            </Button>
          )}
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {mobileHeader && <div className="flex-none min-[900px]:hidden">{mobileHeader}</div>}
        <main
          className={
            `flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 ${mobileGap} ${mobileTopClassName ?? (compactTop ? "pt-3" : "pt-5")} ` +
            "min-[900px]:gap-6 min-[900px]:px-14 min-[900px]:pt-10 min-[900px]:pb-6"
          }
        >
          {mobileLogo && <AppLogo className="flex-none text-[22px] min-[900px]:hidden" />}
          {children}
          {onLogout && mobileLogout && (
            <div className="mt-auto flex flex-none flex-col items-center gap-3 min-[900px]:hidden">
              <LanguageSelect />
              {analyticsConfigured() && (
                <Button variant="subtle" onClick={openConsent}>
                  {t("Mesure d'audience")}
                </Button>
              )}
              <Button variant="subtle" onClick={onLogout}>
                {t("Se déconnecter")}
              </Button>
            </div>
          )}
        </main>

        {mobileActions && (
          <div className={`flex-none border-t border-line bg-surface-raised px-4 pt-3 min-[900px]:hidden ${mobileActionsClassName}`}>
            {mobileActions}
          </div>
        )}
        {desktopActions && (
          <div className="mx-14 mb-10 hidden items-center justify-end gap-3.5 border-t border-line pt-4 min-[900px]:flex">
            {desktopActions}
          </div>
        )}

        {!hideTabs && (
          <nav
            className="flex flex-none border-t border-line bg-surface-raised pb-1 min-[900px]:hidden"
            aria-label={t("Navigation principale")}
          >
            {tabs.map(({ to, label, short, icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex min-h-15 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[10px] min-[420px]:text-[11px] no-underline ${focus} ` +
                  (isActive
                    ? "-mt-px border-t-[3px] border-corner-red font-bold text-ink hover:text-ink"
                    : "font-semibold text-ink-muted hover:text-ink-muted")
                }
              >
                {icon}
                {short ?? label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

export default AppShell;
