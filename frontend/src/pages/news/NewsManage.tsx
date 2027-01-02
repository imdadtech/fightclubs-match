import { useState } from "react";
import { Navigate } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import Pill from "../../components/atoms/Pill";
import EmptyState from "../../components/molecules/EmptyState";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import Modal from "../../components/molecules/Modal";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDay } from "../../lib/announcements";
import { authorName, categoryLabel, deleteNews, listAllNews, listMyNews, moderateNews } from "../../lib/news";
import type { NewsSummary } from "../../lib/news";
import { useAuth } from "../auth/useAuth";
import NewsFrame from "./NewsFrame";
import { t } from "../../i18n";

/** Publications du club (`admin` : toutes les informations, avec la modération de l'équipe). */
function NewsManage({ admin = false }: { admin?: boolean }) {
  const { auth } = useAuth();
  const allowed = !admin || (auth.status === "signed-in" && auth.user.isAdmin);
  const list = useAsync(() => (allowed ? (admin ? listAllNews() : listMyNews()) : Promise.resolve([])), admin ? "admin" : "mine");
  const [removing, setRemoving] = useState<NewsSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!allowed) return <Navigate to="/actualites" replace />;

  /** Applique un changement puis relit la liste ; faux en cas d'échec. */
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      list.reload();
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (removing && (await run(() => deleteNews(removing.id)))) setRemoving(null);
  };

  return (
    <NewsFrame>
      <BackLink to="/actualites">{t("Actualités")}</BackLink>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <ScreenTitle
          title={admin ? t("Administration") : t("Mes publications")}
          subtitle={admin ? t("Épingle ou masque les informations publiées.") : t("Les informations publiées par ton club.")}
        />
        <ButtonLink to={admin ? "/actualites/admin/nouvelle" : "/actualites/nouvelle"}>
          {admin ? t("Rédiger pour FightClubs") : t("Publier une information")}
        </ButtonLink>
      </div>

      {list.status === "loading" && <StateMessage>{t("Chargement des actualités…")}</StateMessage>}
      {list.status === "error" && <StateMessage alert>{t("Impossible de charger les actualités. Recharge la page.")}</StateMessage>}
      {failed && <StateMessage alert>{t("L'opération a échoué. Réessaie dans un instant.")}</StateMessage>}
      {list.status === "done" && list.data.length === 0 && <EmptyState>{t("Aucune actualité pour le moment")}</EmptyState>}
      {list.status === "done" && list.data.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {list.data.map((n) => (
            <li key={n.id} className="flex flex-col gap-2 rounded-lg bg-surface-raised p-4 shadow-soft">
              <div className="flex flex-wrap items-center gap-1.5">
                <Pill tone="blue">{categoryLabel(n.category)}</Pill>
                {n.pinned && <Pill tone="tape">{t("À la une")}</Pill>}
                {n.hidden && <Pill tone="muted">{t("Masquée")}</Pill>}
              </div>
              <h2 className="m-0 font-display text-[18px] leading-6 font-extrabold">{n.title}</h2>
              <div className="text-[13px] leading-4.5 text-ink-muted">
                {formatDay(n.publishedAt, true)} · {authorName(n)}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <ButtonLink to={`/actualites/${n.id}`} variant="secondary" size="sm" flat>
                  {t("Voir")}
                </ButtonLink>
                {admin && (
                  <>
                    <Button variant="secondary" size="sm" flat disabled={busy} onClick={() => void run(() => moderateNews(n.id, { pinned: !n.pinned }))}>
                      {n.pinned ? t("Désépingler") : t("Épingler")}
                    </Button>
                    <Button variant="secondary" size="sm" flat disabled={busy} onClick={() => void run(() => moderateNews(n.id, { hidden: !n.hidden }))}>
                      {n.hidden ? t("Afficher") : t("Masquer")}
                    </Button>
                  </>
                )}
                {/* L'équipe ne modifie et ne supprime que ses propres informations : elle masque celles des clubs. */}
                {(!admin || !n.club) && (
                  <>
                    <ButtonLink to={`/actualites/${n.id}/modifier`} variant="secondary" size="sm" flat>
                      {t("Modifier")}
                    </ButtonLink>
                    <Button variant="subtle" size="sm" disabled={busy} onClick={() => setRemoving(n)}>
                      {t("Supprimer")}
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={removing !== null}
        onClose={() => (busy ? undefined : setRemoving(null))}
        title={t("Supprimer cette information ?")}
        footer={
          <>
            <Button variant="subtle" disabled={busy} onClick={() => setRemoving(null)}>
              {t("Annuler")}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => void remove()}>
              {busy ? t("Suppression…") : t("Supprimer")}
            </Button>
          </>
        }
      >
        <p className="m-0 text-[15px] leading-5.5">
          <strong>{removing?.title}</strong> {t("ne sera plus affiché nulle part. Cette opération est irréversible.")}
        </p>
      </Modal>
    </NewsFrame>
  );
}

export default NewsManage;
