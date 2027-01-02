import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import Pill from "../../components/atoms/Pill";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import Modal from "../../components/molecules/Modal";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDay } from "../../lib/announcements";
import { ApiError } from "../../lib/api";
import { disciplineLabel } from "../../lib/fighters";
import { authorName, categoryLabel, deleteNews, getNews, newsImageUrl } from "../../lib/news";
import { useAuth } from "../auth/useAuth";
import NewsFrame from "./NewsFrame";
import { t } from "../../i18n";

/** Détail d'une information, avec sa propre adresse (partageable). */
function NewsDetail() {
  const { id = "" } = useParams();
  const { auth } = useAuth();
  // Un club revient à sa section ; un visiteur, à l'accueil.
  const inClub = auth.status === "signed-in" && !!auth.user.club;
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const back = inClub ? "/actualites" : "/";

  const remove = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await deleteNews(id);
      navigate(back, { replace: true });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  const loaded = useAsync(() => getNews(id), id);
  const n = loaded.status === "done" ? loaded.data : undefined;
  const notFound = loaded.status === "error" && loaded.error instanceof ApiError && loaded.error.status === 404;

  return (
    <NewsFrame>
      <BackLink to={back}>{inClub ? t("Actualités") : t("Accueil")}</BackLink>
      {loaded.status === "loading" && <StateMessage>{t("Chargement des actualités…")}</StateMessage>}
      {loaded.status === "error" && (
        <StateMessage alert>{notFound ? t("Cette information n'existe plus.") : t("Impossible de charger les actualités. Recharge la page.")}</StateMessage>
      )}
      {n && (
        <article className="flex w-full max-w-190 flex-col gap-4">
          {n.hidden && <StateMessage alert>{t("Cette information est masquée par l'équipe FightClubs : le public ne la voit pas.")}</StateMessage>}
          <div className="flex flex-wrap items-center gap-1.5">
            <Pill tone="blue">{categoryLabel(n.category)}</Pill>
            {n.disciplines.map((d) => (
              <Pill key={d} tone="neutral">
                {disciplineLabel(d)}
              </Pill>
            ))}
          </div>
          <h1 className="m-0 font-display text-[clamp(28px,6vw,44px)] leading-[1.1] font-black tracking-[-0.02em] text-balance">{n.title}</h1>
          <div className="text-[14px] leading-5 text-ink-muted">
            {formatDay(n.publishedAt, true)} · {authorName(n)}
            {n.club && ` · ${n.club.city}`}
          </div>
          {n.hasImage && <img src={newsImageUrl(n)} alt="" className="max-h-130 w-full rounded-lg bg-surface-sunken object-contain" />}
          <p className="m-0 text-[18px] leading-7 font-semibold">{n.summary}</p>
          <p className="m-0 text-[16px] leading-6.5 break-words whitespace-pre-line">{n.body}</p>
          {n.link && (
            <a
              href={n.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center self-start text-[15px] font-bold text-red-deep underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
            >
              {t("Plus d'infos")}
            </a>
          )}
          {n.canEdit && (
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink to={`/actualites/${n.id}/modifier`} variant="secondary">
                {t("Modifier")}
              </ButtonLink>
              <Button variant="subtle" onClick={() => setConfirming(true)}>
                {t("Supprimer")}
              </Button>
            </div>
          )}
        </article>
      )}
      <Modal
        open={confirming}
        onClose={() => (busy ? undefined : setConfirming(false))}
        title={t("Supprimer cette information ?")}
        footer={
          <>
            <Button variant="subtle" disabled={busy} onClick={() => setConfirming(false)}>
              {t("Annuler")}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => void remove()}>
              {busy ? t("Suppression…") : t("Supprimer")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            <strong>{n?.title}</strong> {t("ne sera plus affiché nulle part. Cette opération est irréversible.")}
          </p>
          {failed && <StateMessage alert>{t("La suppression a échoué. Réessaie dans un instant.")}</StateMessage>}
        </div>
      </Modal>
    </NewsFrame>
  );
}

export default NewsDetail;
