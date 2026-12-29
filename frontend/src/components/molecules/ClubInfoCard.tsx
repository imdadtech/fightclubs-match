import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAsync } from "../../hooks/useAsync";
import { getMyClub } from "../../lib/club";
import { disciplineLabel } from "../../lib/fighters";
import StateMessage from "./StateMessage";
import { t } from "../../i18n";

const shared = (value: boolean) => (value ? t("Visible par les autres clubs") : t("Non communiqué aux autres clubs"));

function Info({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">{label}</dt>
      <dd className="m-0 text-[15px] leading-5.5 font-semibold wrap-break-word">{children}</dd>
      {note && <dd className="m-0 text-[12px] leading-4 text-ink-muted">{note}</dd>}
    </div>
  );
}

/** « Mon club » : les informations saisies à l'inscription, en lecture seule. */
function ClubInfoCard() {
  const club = useAsync(getMyClub, "me");

  if (club.status === "loading") return <StateMessage>{t("Chargement des informations du club…")}</StateMessage>;
  if (club.status === "error") return <StateMessage alert>{t("Impossible de charger les informations du club. Recharge la page.")}</StateMessage>;

  const c = club.data;
  return (
    <section aria-labelledby="club-info-title" className="rounded-lg bg-surface-raised px-4 py-3.5 shadow-soft min-[900px]:px-6 min-[900px]:py-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 id="club-info-title" className="m-0 font-display text-[20px] leading-6 font-extrabold">
          {c.name}
        </h2>
        <Link
          to="/profil/club/modifier"
          className="inline-flex min-h-11 flex-none items-center text-[15px] font-bold text-red-deep underline underline-offset-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
        >
          {t("Modifier")}
        </Link>
      </div>
      <dl className="m-0 grid gap-3 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3 min-[900px]:gap-x-6">
        <Info label={t("Ville")}>
          {c.postalCode} {c.city}
        </Info>
        <Info label={t("Disciplines")}>{c.disciplines.map(disciplineLabel).join(", ")}</Info>
        <Info label={t("Fédérations")}>{c.federations.join(", ")}</Info>
        <Info label={t("Contact")}>
          {c.contactFirstName} {c.contactLastName}
        </Info>
        <Info label={t("E-mail")} note={shared(c.shareEmail)}>
          {c.email}
        </Info>
        <Info label={t("Téléphone")} note={c.contactPhone ? shared(c.sharePhone) : undefined}>
          {c.contactPhone ? `${c.contactPhone}${c.phoneHasWhatsapp ? " · WhatsApp" : ""}` : t("Non renseigné")}
        </Info>
      </dl>
    </section>
  );
}

export default ClubInfoCard;
