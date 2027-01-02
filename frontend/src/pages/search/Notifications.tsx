import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import Chip from "../../components/atoms/Chip";
import ContactRow from "../../components/molecules/ContactRow";
import PageHeader from "../../components/molecules/PageHeader";
import PushPrompt from "../../components/molecules/PushPrompt";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import {
  acceptProposal,
  declineProposal,
  disciplineLabel,
  fighterName,
  formatWeight,
  getContact,
  listProposals,
  monthLabel,
  placeOf,
  relativeTime,
  sidesOf,
} from "../../lib/fighters";
import type { Proposal } from "../../lib/fighters";
import { listReceivedAnnouncements, unansweredCount } from "../../lib/announcements";
import type { ReceivedAnnouncement } from "../../lib/announcements";
import { listReceivedCalls, unansweredCalls } from "../../lib/interclubCalls";
import ClubShell from "./ClubShell";
import ReceivedCalls from "./ReceivedCalls";
import ReceivedAnnouncements from "./ReceivedAnnouncements";
import { t } from "../../i18n";

type Box = "received" | "sent" | "announcements";
const BOX_FROM_QUERY: Record<string, Box> = { recues: "received", envoyees: "sent", annonces: "announcements" };

const eyebrow = "flex justify-between gap-2 text-[12px] font-bold tracking-[0.08em] uppercase";
const title = "font-display font-extrabold";
const STATUS = { PENDING: t("en attente"), ACCEPTED: t("acceptée"), DECLINED: t("déclinée") } as const;

/** « Boxe anglaise · Décembre 2026 · Lyon (69) · −71 kg » */
const details = (p: Proposal) =>
  [disciplineLabel(p.from.discipline), p.desiredMonth && monthLabel(p.desiredMonth), placeOf(p.from.club), formatWeight(p.weightClassKg)]
    .filter(Boolean)
    .join(" · ");

/** Coordonnées du club destinataire : repliées par défaut, chargées à la première ouverture. */
// L'API masque le nom du club tant qu'il n'est pas débloqué (identifiant vide).
const clubLabel = (club: { id: string; name: string }) => (club.id ? club.name : t("Club masqué"));

function ReceiverContactDetails({ proposal }: { proposal: Proposal }) {
  const info = useAsync(() => getContact(proposal.id), proposal.id);
  if (info.status === "loading") return <StateMessage>{t("Chargement des coordonnées…")}</StateMessage>;
  if (info.status === "error") return <StateMessage alert>{t("Impossible de charger les coordonnées.")}</StateMessage>;
  const { club, contact } = info.data;
  const none = !contact.whatsapp && !contact.email && !contact.phone;
  return (
    <div id={`contact-${proposal.id}`} className="flex flex-col gap-2">
      <span className="text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">{t("Contacter {name}", { name: club.name })}</span>
      {none && <StateMessage>{t("Ce club n'a partagé aucune coordonnée.")}</StateMessage>}
      {contact.whatsapp && <ContactRow highlight label={t("WhatsApp · préféré")} value={contact.whatsapp} />}
      {contact.email && <ContactRow label={t("E-mail")} value={contact.email} />}
      {contact.phone && <ContactRow label={t("Téléphone")} value={contact.phone} />}
    </div>
  );
}

function ReceiverContact({ proposal }: { proposal: Proposal }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1 flex flex-col gap-2">
      <div>
        <Button variant="ghost" size="sm" aria-expanded={open} aria-controls={`contact-${proposal.id}`} onClick={() => setOpen((v) => !v)} className="px-0">
          {open ? t("Masquer les coordonnées") : t("Afficher les coordonnées")}
        </Button>
      </div>
      {open && <ReceiverContactDetails proposal={proposal} />}
    </div>
  );
}

function Notifications() {
  const location = useLocation();
  const navigate = useNavigate();
  // Onglet de départ : `state.box` (navigation interne) ou `?boite=annonces|envoyees` (clic sur une notification push).
  const [box, setBox] = useState<Box>(
    (location.state as { box?: Box } | null)?.box ?? BOX_FROM_QUERY[new URLSearchParams(location.search).get("boite") ?? ""] ?? "received",
  );
  const received = useAsync(() => listProposals("received"), "received");
  const sent = useAsync(() => listProposals("sent"), "sent");
  const announcements = useAsync(listReceivedAnnouncements, "announcements");
  // Réponses envoyées depuis l'onglet : la liste est mise à jour sans rechargement.
  const [answered, setAnswered] = useState<ReceivedAnnouncement[]>();
  const announcementState = answered ? ({ status: "done", data: answered } as const) : announcements;
  const calls = useAsync(listReceivedCalls, "interclub-calls-received");
  const receivedCalls = calls.status === "done" ? calls.data : [];
  const announcementCount = announcementState.status === "done" ? unansweredCount(announcementState.data) + unansweredCalls(receivedCalls) : undefined;
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();

  const active = box === "sent" ? sent : received;
  const pendingCount = received.status === "done" ? received.data.filter((p) => p.status === "PENDING").length : undefined;

  const answer = async (p: Proposal, accept: boolean) => {
    setBusy(p.id);
    setError(undefined);
    try {
      await (accept ? acceptProposal(p.id) : declineProposal(p.id));
      if (accept) navigate(`/notifications/${p.id}`);
      else received.reload();
    } catch {
      setError(t("Ta réponse n'a pas pu être envoyée. Réessaie dans un instant."));
    } finally {
      setBusy(undefined);
    }
  };

  const list = box !== "announcements" && active.status === "done" ? active.data : [];
  const firstPending = list.find((p) => p.direction === "received" && p.status === "PENDING")?.id;

  return (
    <ClubShell>
      <PageHeader title={t("Notifications")} />
      <PushPrompt />
      <div className="flex flex-wrap gap-2">
        <Chip active={box === "received"} onClick={() => setBox("received")} className="min-[900px]:px-4.5">
          {t("Propositions reçues")}{pendingCount ? ` · ${pendingCount}` : ""}
        </Chip>
        <Chip active={box === "sent"} onClick={() => setBox("sent")} className="min-[900px]:px-4.5">
          {t("Mes propositions")}
        </Chip>
        <Chip active={box === "announcements"} onClick={() => setBox("announcements")} className="min-[900px]:px-4.5">
          {`${t("Annonces")}${announcementCount ? ` · ${announcementCount}` : ""}`}
        </Chip>
      </div>

      {box === "announcements" && (
        <>
          <ReceivedCalls calls={receivedCalls} onChange={calls.reload} />
          {calls.status === "error" && <StateMessage alert>{t("Impossible de charger les annonces d'interclub. Recharge la page.")}</StateMessage>}
          <ReceivedAnnouncements state={announcementState} onChange={setAnswered} hideEmpty={receivedCalls.length > 0} />
        </>
      )}

      {error && <StateMessage alert>{error}</StateMessage>}
      {box !== "announcements" && active.status === "loading" && <StateMessage>{t("Chargement…")}</StateMessage>}
      {box !== "announcements" && active.status === "error" && <StateMessage alert>{t("Impossible de charger tes notifications. Recharge la page.")}</StateMessage>}
      {box !== "announcements" && active.status === "done" && list.length === 0 && (
        <StateMessage>
          {box === "received" ? t("Aucune proposition reçue pour le moment.") : t("Tu n'as encore proposé aucun combat. Cherche un adversaire pour en proposer un.")}
        </StateMessage>
      )}

      <div className="flex flex-col gap-3.5 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-5">
        {list.map((p) => {
          const { mine, other } = sidesOf(p);
          const pending = p.status === "PENDING";

          if (p.direction === "received" && pending) {
            const first = p.id === firstPending;
            return (
              <article
                key={p.id}
                className="flex flex-col gap-2 rounded-lg border-t-4 border-corner-red bg-red-tint p-3.5 min-[900px]:gap-2.5 min-[900px]:p-5"
              >
                <div className={`${eyebrow} text-red-deep`}>
                  <span>{t("Nouveau")}</span>
                  <span className="text-ink-muted">{relativeTime(p.createdAt)}</span>
                </div>
                <div className={`${title} text-[18px] leading-5.5 min-[900px]:text-[20px] min-[900px]:leading-6`}>
                  {p.sparring ? t("{name} propose un sparring", { name: clubLabel(other.club) }) : t("{name} propose un combat", { name: clubLabel(other.club) })}
                </div>
                <div className="text-[14px] leading-5 text-ink-muted min-[900px]:text-[15px] min-[900px]:leading-5.5">{details(p)}</div>
                <div className="flex items-center gap-2 self-start rounded-md bg-surface-raised px-2.5 py-2 text-[13px] font-semibold min-[900px]:px-3 min-[900px]:text-[14px]">
                  <span className="size-2.5 flex-none rounded-full bg-corner-red" />
                  {t("{name} correspond : catégorie {weight}", { name: fighterName(mine), weight: formatWeight(p.weightClassKg) })}
                </div>
                <div className="mt-1 flex flex-wrap gap-2 min-[900px]:mt-1.5 min-[900px]:gap-2.5">
                  <Button size="sm" variant={first ? "primary" : "secondary"} flat disabled={busy === p.id} onClick={() => answer(p, true)} className="flex-1 min-[900px]:min-h-12 min-[900px]:flex-none min-[900px]:px-6 min-[900px]:text-[16px]">
                    {t("Accepter")}
                  </Button>
                  <ButtonLink to="/adversaires" size="sm" variant="secondary" flat className="flex-1 min-[900px]:min-h-12 min-[900px]:flex-none min-[900px]:px-6 min-[900px]:text-[16px]">
                    {t("Proposer un autre")}
                  </ButtonLink>
                  <Button size="sm" variant="ghost" disabled={busy === p.id} onClick={() => answer(p, false)} className="px-3 min-[900px]:min-h-12 min-[900px]:px-5 min-[900px]:text-[15px]">
                    {t("Décliner")}
                  </Button>
                </div>
              </article>
            );
          }

          return (
            <article key={p.id} className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface-raised p-3.5 min-[900px]:gap-2.5 min-[900px]:p-5">
              <div className={`${eyebrow} text-ink-muted`}>
                <span>
                  {p.direction === "received" ? t("Répondue") : t("Envoyée")} · {STATUS[p.status]}
                </span>
                <span>{relativeTime(p.respondedAt ?? p.createdAt)}</span>
              </div>
              <div className={`${title} text-[16px] leading-5 min-[900px]:text-[20px] min-[900px]:leading-6`}>
                {p.direction === "received"
                  ? p.sparring
                    ? t("{name} cherche un sparring {v}", { name: clubLabel(other.club), v: formatWeight(p.weightClassKg) })
                    : t("{name} cherche un {v}", { name: clubLabel(other.club), v: formatWeight(p.weightClassKg) })
                  : p.sparring
                    ? t("{mine} propose un sparring à {name}", { mine: fighterName(mine), name: clubLabel(other.club) })
                    : t("{mine} propose un combat à {name}", { mine: fighterName(mine), name: clubLabel(other.club) })}
              </div>
              {p.direction === "sent" && <ReceiverContact proposal={p} />}
              {p.status === "ACCEPTED" && (
                <div className="mt-1">
                  <ButtonLink to={`/notifications/${p.id}`} size="sm" variant="secondary" flat className="min-[900px]:min-h-12 min-[900px]:px-6 min-[900px]:text-[15px]">
                    {p.sparring ? t("Voir les coordonnées") : p.result ? t("Voir le résultat") : t("Coordonnées et résultat")}
                  </ButtonLink>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </ClubShell>
  );
}

export default Notifications;
