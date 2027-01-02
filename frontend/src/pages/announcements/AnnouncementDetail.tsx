import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ButtonLink } from "../../components/atoms/Buttons";
import AnnouncementPills from "../../components/molecules/announcement/AnnouncementPills";
import ResponseList from "../../components/molecules/announcement/ResponseList";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import StateMessage from "../../components/molecules/StateMessage";
import { acceptResponse, announcementTitle, criteriaLabel, declineResponse, formatDay } from "../../lib/announcements";
import { ApiError } from "../../lib/api";
import { unlockOpponent } from "../../lib/credits";
import type { AnnouncementDetail as Detail, AnnouncementResponse } from "../../lib/announcements";
import { criteriaForFighter, disciplineLabel, fighterName, formatWeight } from "../../lib/fighters";
import { useSearch } from "../search/useSearch";
import AnnouncementScreen from "./AnnouncementScreen";
import { useAnnouncement } from "./useAnnouncement";
import { plural, t } from "../../i18n";

const eyebrow = "text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase";

/** Récapitulatif : lignes libellé / valeur sur mobile, grille de 4 colonnes sur desktop. */
function Summary({ a }: { a: Detail }) {
  const items: [string, string][] = [
    ...(a.kind === "SEEK" && a.fighter ? [[t("Combattant"), `${fighterName(a.fighter)} · ${plural(a.fighter.fights, "{n} combat", "{n} combats")}`] as [string, string]] : []),
    [t("Discipline"), disciplineLabel(a.discipline)],
    [t("Catégorie"), formatWeight(a.weightClassKg)],
    [t("Date"), formatDay(a.fightDate, true)],
    [t("Lieu"), a.place],
    [a.sparring ? t("Partenaire recherché") : a.kind === "SEEK" ? t("Adversaire recherché") : t("Combattant recherché"), criteriaLabel(a)],
    ...(a.purse ? [[t("Bourse"), a.purse] as [string, string]] : []),
  ];
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:box-border min-[900px]:grid min-[900px]:grid-cols-4 min-[900px]:gap-x-6 min-[900px]:gap-y-4 min-[900px]:px-6 min-[900px]:py-5">
      {items.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 text-[13px] leading-4.5 min-[900px]:min-w-0 min-[900px]:flex-col min-[900px]:justify-start min-[900px]:gap-0.5 min-[900px]:leading-normal">
          <span className="text-ink-muted min-[900px]:text-[12px]">{label}</span>
          <strong className="text-right min-[900px]:text-left min-[900px]:text-[15px]">{value}</strong>
        </div>
      ))}
      {a.message && (
        <div className="flex flex-col gap-0.5 border-t border-line pt-2 text-[13px] leading-4.5 min-[900px]:col-span-4 min-[900px]:pt-4 min-[900px]:leading-normal">
          <span className="text-ink-muted min-[900px]:text-[12px]">{t("Message aux clubs")}</span>
          <span className="whitespace-pre-line min-[900px]:text-[15px]">{a.message}</span>
        </div>
      )}
    </div>
  );
}

/** Mon annonce : récapitulatif et réponses reçues (accepter, décliner, voir la fiche). */
function AnnouncementDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { fighters, setCriteria } = useSearch();
  const { announcement: a, fallback, reload } = useAnnouncement(id, { to: "/annonces", label: t("Mes annonces") });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [needCredits, setNeedCredits] = useState(false);
  if (!a) return fallback;

  const active = a.status === "ACTIVE";
  const own = a.kind === "SEEK" && a.fighter ? fighters.find((f) => f.id === a.fighter!.id) : undefined;
  const contactTo = (r: AnnouncementResponse) => (r.proposalId ? `/notifications/${r.proposalId}` : `/annonces/${a.id}/reponses/${r.id}/contact`);

  const answer = async (r: AnnouncementResponse, accept: boolean) => {
    setBusyId(r.id);
    setError(undefined);
    try {
      if (accept) {
        const { proposalId } = await acceptResponse(a.id, r.id);
        // Les coordonnées ne s'affichent qu'une fois le combattant débloqué : sinon on reste ici, où le bouton le débloque.
        if (r.unlocked) navigate(proposalId ? `/notifications/${proposalId}` : `/annonces/${a.id}/reponses/${r.id}/contact`);
        else {
          reload();
          setBusyId(null);
        }
      } else {
        await declineResponse(a.id, r.id);
        navigate("/annonces");
      }
    } catch {
      setError(t("Ta réponse n'a pas pu être enregistrée. Recharge la page et réessaie."));
      setBusyId(null);
    }
  };

  const unlock = async (r: AnnouncementResponse) => {
    setUnlockingId(r.id);
    setError(undefined);
    setNeedCredits(false);
    try {
      await unlockOpponent(r.fighter.id);
      reload();
    } catch (err) {
      const short = err instanceof ApiError && err.code === "insufficient_credits";
      setNeedCredits(short);
      setError(short ? t("Tu n'as pas assez de crédits pour débloquer ce club.") : t("Le déblocage a échoué. Réessaie dans un instant."));
    }
    setUnlockingId(null);
  };

  const viewProfile = own
    ? (r: AnnouncementResponse) => {
        setCriteria({ ...criteriaForFighter(own, "", a.sparring), disciplines: [a.discipline], weight: String(a.weightClassKg) });
        navigate(`/adversaires/${r.fighter.id}`, { state: { back: { to: `/annonces/${a.id}`, label: t("Mon annonce") } } });
      }
    : undefined;

  const published = `${t("Publiée le {date}", { date: formatDay(a.createdAt) })} · ${plural(a.sentTo, "envoyée à {n} club", "envoyée à {n} clubs")}`;
  const closed = a.closedAt ? t(" · clôturée le {v}", { v: formatDay(a.closedAt) }) : "";

  return (
    <AnnouncementScreen
      mobileActions={
        active ? (
          <div className="flex gap-2.5">
            <ButtonLink to={`/annonces/${a.id}/cloturer`} size="lg" className="flex-1 px-8">
              {t("Clôturer")}
            </ButtonLink>
          </div>
        ) : undefined
      }
    >
      <BackLink to="/annonces">{t("Mes annonces")}</BackLink>
      {active && (
        <p className="m-0 rounded-md bg-red-tint px-4 py-3 text-[14px] leading-5 min-[900px]:text-[15px]">
          {t("Une annonce publiée ne se modifie pas. Pour changer la date, le lieu ou les critères, clôture-la puis publie-en une nouvelle.")}{" "}
          <Link to="/guide#annonces" className="font-bold text-red-deep underline">
            {t("Voir le guide")}
          </Link>
        </p>
      )}
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <AnnouncementPills announcement={a} className="mb-2 min-[900px]:mb-2.5" />
          <h1 className="m-0 font-display text-[26px] leading-7 font-black min-[900px]:text-[38px] min-[900px]:leading-9.5 min-[900px]:tracking-[-0.02em]">
            {announcementTitle(a)}
          </h1>
          <p className="mt-2 mb-0 text-[13px] text-ink-muted min-[900px]:text-[17px]">
            {published}
            {closed}
          </p>
        </div>
        {active && (
          <div className="hidden flex-none gap-3 min-[900px]:flex">
            <ButtonLink to={`/annonces/${a.id}/cloturer`} size="lg" className="px-6 whitespace-nowrap">
              {t("Clôturer l’annonce")}
            </ButtonLink>
          </div>
        )}
      </div>

      <Summary a={a} />

      <div className="flex flex-col gap-3.5 min-[900px]:gap-3">
        <span className={eyebrow}>{t("Réponses reçues")} · {a.responses.length}</span>
        {error && <StateMessage alert>{error}</StateMessage>}
        {needCredits && (
          <ButtonLink to="/credits/tarifs" size="sm" variant="secondary" flat className="self-start">
            {t("Acheter des crédits")}
          </ButtonLink>
        )}
        {a.responses.length === 0 ? (
          <StateMessage>
            {active ? t("Aucune réponse pour l'instant. Tu es notifié dès qu'un club propose un combattant.") : t("Aucun club n'a répondu à cette annonce.")}
          </StateMessage>
        ) : (
          <ResponseList
            responses={a.responses}
            weightClassKg={a.weightClassKg}
            open={active}
            busyId={busyId}
            onAccept={(r) => void answer(r, true)}
            onDecline={(r) => void answer(r, false)}
            onViewProfile={viewProfile}
            contactTo={contactTo}
            onUnlock={(r) => void unlock(r)}
            unlockingId={unlockingId}
          />
        )}
      </div>
    </AnnouncementScreen>
  );
}

export default AnnouncementDetail;
