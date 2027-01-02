import type { ReactNode } from "react";
import SiteHeader from "../../components/templates/SiteHeader";
import { useAuth } from "../auth/useAuth";
import ClubShell from "../search/ClubShell";
import { SearchProvider } from "../search/SearchContext";

/** Les actualités sont publiques : cadre du club pour un club connecté, en-tête du site pour les visiteurs. */
function NewsFrame({ children }: { children: ReactNode }) {
  const { auth } = useAuth();
  if (auth.status === "signed-in" && auth.user.club) {
    return (
      <SearchProvider>
        <ClubShell mobileLogo mobileTopClassName="pt-4">
          {children}
        </ClubShell>
      </SearchProvider>
    );
  }
  return (
    <div className="min-h-screen-app bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-3 pb-12 sm:px-8 min-[900px]:gap-7 min-[900px]:pt-8">{children}</main>
    </div>
  );
}

export default NewsFrame;
