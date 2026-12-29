import type { ReactNode } from "react";
import { AlertIllustration, GloveIllustration, ProgressIllustration, QuickIllustration, RollCallIllustration } from "./illustrations";
import { t } from "../../../i18n";

const benefits = [
  { Illustration: QuickIllustration, title: t("Un appel en quelques secondes"), text: t("Tu touches seulement les absents.") },
  { Illustration: ProgressIllustration, title: t("L'assiduité de chacun"), text: t("Suivie séance après séance.") },
  { Illustration: AlertIllustration, title: t("Les décrochages repérés"), text: t("Réagis avant qu'un adhérent arrête.") },
  { Illustration: GloveIllustration, title: t("La préparation des combattants"), text: t("Vérifie leur présence avant un combat.") },
];

/** Première visite : ce que le module apporte, et le prochain pas (tant qu'aucun appel n'est validé). */
function PresenceIntro({ action }: { action?: ReactNode }) {
  return (
    <section
      aria-labelledby="presence-intro-title"
      className="flex flex-col items-center gap-4 rounded-2xl bg-surface-raised px-4 py-6 text-center shadow-soft min-[900px]:gap-6 min-[900px]:px-10 min-[900px]:py-8"
    >
      <RollCallIllustration />
      <h2
        id="presence-intro-title"
        className="m-0 font-display text-[24px] leading-7 font-black min-[900px]:text-[30px] min-[900px]:leading-8"
      >
        {t("Qui était à l'entraînement ?")}
      </h2>
      <ul className="m-0 grid w-full list-none gap-4 p-0 text-left min-[640px]:grid-cols-2">
        {benefits.map(({ Illustration, title, text }) => (
          <li key={title} className="flex items-center gap-3">
            <Illustration />
            <div>
              <p className="m-0 text-body-strong">{title}</p>
              <p className="m-0 text-[14px] leading-5 text-ink-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      {action}
    </section>
  );
}

export default PresenceIntro;
