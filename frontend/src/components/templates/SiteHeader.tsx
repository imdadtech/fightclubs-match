import { Link } from "react-router-dom";
import { t } from "../../i18n";
import { useAuth } from "../../pages/auth/useAuth";
import AppLogo from "../atoms/AppLogo";
import { ButtonLink } from "../atoms/Buttons";
import HamburgerMenu from "../molecules/HamburgerMenu";
import type { MenuItem } from "../molecules/HamburgerMenu";
import LanguageSelect from "../molecules/LanguageSelect";

interface SiteHeaderProps {
  /** Faux quand l'écran a déjà son bouton principal : « S'inscrire » passe alors en secondaire. */
  primarySignup?: boolean;
}

/** En-tête des pages publiques (accueil, connexion) ; sur petit écran, les liens tiennent dans le menu hamburger. */
function SiteHeader({ primarySignup = true }: SiteHeaderProps) {
  const { auth } = useAuth();
  const signedIn = auth.status === "signed-in";
  // Mêmes liens que l'en-tête desktop.
  const menuItems: MenuItem[] = [
    { to: "/guide", label: t("Guide") },
    ...(signedIn
      ? [{ to: "/profil", label: t("Mon espace"), primary: true }]
      : [
          { to: "/login", label: t("Se connecter") },
          { to: "/onboarding", label: t("S'inscrire"), primary: primarySignup },
        ]),
  ];

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
      <Link to="/" className="text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink">
        <AppLogo className="text-[22px] sm:text-[26px]" />
      </Link>
      {auth.status !== "loading" && (
        <>
          <div className="hidden items-center gap-3 sm:flex">
            <LanguageSelect />
            <ButtonLink to="/guide" variant="subtle" size="sm" className="px-2 whitespace-nowrap">
              {t("Guide")}
            </ButtonLink>
            {signedIn ? (
              <ButtonLink to="/profil" size="sm">
                {t("Mon espace")}
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to="/login" variant="subtle" size="sm" className="px-2 whitespace-nowrap">
                  {t("Se connecter")}
                </ButtonLink>
                <ButtonLink to="/onboarding" variant={primarySignup ? undefined : "secondary"} size="sm" className="px-3.5 whitespace-nowrap">
                  {t("S'inscrire")}
                </ButtonLink>
              </>
            )}
          </div>
          <HamburgerMenu className="sm:hidden" items={menuItems} />
        </>
      )}
    </header>
  );
}

export default SiteHeader;
