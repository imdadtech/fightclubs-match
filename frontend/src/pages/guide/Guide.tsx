import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import AppLogo from "../../components/atoms/AppLogo";
import { ButtonLink } from "../../components/atoms/Buttons";
import { useAuth } from "../auth/useAuth";
import { GUIDE_SECTIONS } from "./guideContent";

/** Guide utilisateur, public : pas besoin de compte pour le lire. Les sections ont une ancre (`/guide#annonces`). */
function Guide() {
  const { auth } = useAuth();
  const { hash } = useLocation();
  const signedIn = auth.status === "signed-in";

  // React Router ne défile pas vers l'ancre d'un lien venu d'une autre page.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
        <Link to="/" className="text-ink no-underline hover:text-ink">
          <AppLogo className="text-[22px] sm:text-[26px]" />
        </Link>
        {auth.status !== "loading" && (
          <ButtonLink to={signedIn ? "/profil" : "/onboarding"} size="sm" className="px-3.5 whitespace-nowrap">
            {signedIn ? "Mon espace" : "S'inscrire"}
          </ButtonLink>
        )}
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pt-3 pb-16 sm:px-8 min-[900px]:gap-8 min-[900px]:pt-8">
        <div>
          <h1 className="m-0 font-display text-[clamp(32px,8vw,52px)] leading-[1.05] font-black tracking-[-0.02em] text-balance">
            Guide d'utilisation
          </h1>
          <p className="mt-2 mb-0 max-w-150 text-[16px] leading-6 text-ink-muted min-[900px]:text-[18px] min-[900px]:leading-7">
            Tout ce qu'il faut savoir pour trouver des adversaires, publier une annonce et organiser tes combats.
          </p>
        </div>

        <nav aria-label="Sommaire" className="rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:p-5">
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0">
            {GUIDE_SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="inline-flex min-h-11 items-center text-[15px] font-bold text-red-deep underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {GUIDE_SECTIONS.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-titre`}
            className="flex scroll-mt-6 flex-col gap-3 rounded-lg bg-surface-raised p-5 shadow-soft min-[900px]:p-7"
          >
            <h2 id={`${s.id}-titre`} className="m-0 font-display text-[24px] leading-7 font-black min-[900px]:text-[30px] min-[900px]:leading-8.5">
              {s.title}
            </h2>
            <p className="m-0 text-[16px] leading-6 text-ink-muted">{s.summary}</p>
            <ol className="m-0 flex flex-col gap-2 pl-5 text-[16px] leading-6">
              {s.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {s.tips && (
              <div className="flex flex-col gap-1.5 rounded-md bg-red-tint px-4 py-3 text-[15px] leading-5.5">
                <strong>À retenir</strong>
                <ul className="m-0 flex flex-col gap-1.5 pl-5">
                  {s.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))}
      </main>
    </div>
  );
}

export default Guide;
