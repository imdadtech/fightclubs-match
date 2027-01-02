import { Link } from "react-router-dom";
import { t } from "../../i18n";
import { useAuth } from "../../pages/auth/useAuth";
import AppLogo from "../atoms/AppLogo";
import { ButtonLink } from "../atoms/Buttons";
import HamburgerMenu from "../molecules/HamburgerMenu";
import type { MenuItem } from "../molecules/HamburgerMenu";
import LanguageSelect from "../molecules/LanguageSelect";

interface SiteHeaderProps {
  /**
   * Sur la page de connexion : pas de lien « Se connecter », et « S'inscrire » passe en secondaire, le formulaire
   * portant déjà le bouton principal.
   */
  onLoginPage?: boolean;
}

/** En-tête des pages publiques (accueil, connexion) ; sur petit écran, les liens tiennent dans le menu hamburger. */
function SiteHeader({ onLoginPage = false }: SiteHeaderProps) {
  const { auth } = useAuth();
  const signedIn = auth.status === "signed-in";
  // Mêmes liens que l'en-tête desktop.
  const menuItems: MenuItem[] = [
    { to: "/actualites", label: t("Actualités") },
    { to: "/guide", label: t("Guide") },
    ...(signedIn
      ? [{ to: "/profil", label: t("Mon espace"), primary: true }]
      : [
          ...(onLoginPage ? [] : [{ to: "/login", label: t("Se connecter") }]),
          { to: "/onboarding", label: t("S'inscrire"), primary: !onLoginPage },
        ]),
  ];

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
      <Link to="/" className="text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink">
        <AppLogo className="text-[22px] sm:text-[26px]" />
      </Link>
      {auth.status !== "loading" && (
        <>
          <div className="hidden items-center gap-3 md:flex">
            <LanguageSelect />
            <ButtonLink to="/actualites" variant="subtle" size="sm" className="px-2 whitespace-nowrap">
              {t("Actualités")}
            </ButtonLink>
            <ButtonLink to="/guide" variant="subtle" size="sm" className="px-2 whitespace-nowrap">
              {t("Guide")}
            </ButtonLink>
            {signedIn ? (
              <ButtonLink to="/profil" size="sm">
                {t("Mon espace")}
              </ButtonLink>
            ) : (
              <>
                {!onLoginPage && (
                  <ButtonLink to="/login" variant="subtle" size="sm" className="px-2 whitespace-nowrap">
                    {t("Se connecter")}
                  </ButtonLink>
                )}
                <ButtonLink to="/onboarding" variant={onLoginPage ? "secondary" : undefined} size="sm" className="px-3.5 whitespace-nowrap">
                  {t("S'inscrire")}
                </ButtonLink>
              </>
            )}
          </div>
          <HamburgerMenu className="md:hidden" items={menuItems} />
        </>
      )}
    </header>
  );
}

export default SiteHeader;
