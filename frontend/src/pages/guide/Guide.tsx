import LanguageSelect from "../../components/molecules/LanguageSelect";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import AppLogo from "../../components/atoms/AppLogo";
import { ButtonLink } from "../../components/atoms/Buttons";
import { useAuth } from "../auth/useAuth";
import { guideSections } from "./guideContent";
import { useFeatures } from "../../hooks/useFeatures";
import { t } from "../../i18n";

/** Guide utilisateur, public : pas besoin de compte pour le lire. Les sections ont une ancre (`/guide#annonces`). */
function Guide() {
  const { auth } = useAuth();
  const { hash } = useLocation();
  const signedIn = auth.status === "signed-in";
  const sections = guideSections(useFeatures()?.credits ?? false);

  // React Router ne défile pas vers l'ancre d'un lien venu d'une autre page.
  useEffect(() => {
    if (hash)
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <div className="min-h-screen-app bg-canvas text-ink">
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
        <Link to="/" className="text-ink no-underline hover:text-ink">
          <AppLogo className="text-[22px] sm:text-[26px]" />
        </Link>
        <div className="flex items-center gap-3">
          <LanguageSelect />
        {auth.status !== "loading" && (
          <ButtonLink
            to={signedIn ? "/profil" : "/onboarding"}
            size="sm"
            className="px-3.5 whitespace-nowrap"
          >
            {signedIn ? t("Mon espace") : t("S'inscrire")}
          </ButtonLink>
        )}
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pt-3 pb-16 sm:px-8 min-[900px]:gap-8 min-[900px]:pt-8">
        <div>
          <h1 className="m-0 font-display text-[clamp(32px,8vw,52px)] leading-[1.05] font-black tracking-[-0.02em] text-balance">
            {t("Guide d'utilisation")}
          </h1>
          <p className="mt-2 mb-0 max-w-150 text-[16px] leading-6 text-ink-muted min-[900px]:text-[18px] min-[900px]:leading-7">
            {t("Tout ce qu'il faut savoir pour trouver des adversaires, publier une annonce et organiser tes combats.")}
          </p>
        </div>

        <nav
          aria-label={t("Sommaire")}
          className="rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:p-5"
        >
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0">
            {sections.map((s) => (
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

        {sections.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-titre`}
            className="flex scroll-mt-6 flex-col gap-3 rounded-lg bg-surface-raised p-5 shadow-soft min-[900px]:p-7"
          >
            <h2
              id={`${s.id}-titre`}
              className="m-0 font-display text-[24px] leading-7 font-black min-[900px]:text-[30px] min-[900px]:leading-8.5"
            >
              {s.title}
            </h2>
            <p className="m-0 text-[16px] leading-6 text-ink-muted">
              {s.summary}
            </p>
            <ol className="m-0 flex list-none flex-col gap-5 p-0 text-[16px] leading-6">
              {s.steps.map((step, i) => (
                <li key={step.text} className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-7 flex-none items-center justify-center rounded-pill bg-ink text-[14px] font-extrabold text-canvas"
                    >
                      {i + 1}
                    </span>
                    <span>{step.text}</span>
                  </div>
                  {step.image && (
                    <figure className="m-0 min-[900px]:pl-10">
                      <img
                        src={step.image.src}
                        alt={step.image.alt}
                        width={step.image.width ?? 840}
                        height={step.image.height ?? 720}
                        loading="lazy"
                        style={{ maxWidth: step.image.width ?? 840 }}
                        className="block h-auto w-full rounded-lg border-2 border-ink shadow-soft"
                      />
                    </figure>
                  )}
                </li>
              ))}
            </ol>
            {s.tips && (
              <div className="flex flex-col gap-1.5 rounded-md bg-red-tint px-4 py-3 text-[15px] leading-5.5">
                <strong>{t("À retenir")}</strong>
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
