import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import BoxerList from "../../components/molecules/interclub/BoxerList";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import ClubTabs from "../../components/molecules/interclub/ClubTabs";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import Modal from "../../components/molecules/Modal";
import RadialMenu from "../../components/molecules/RadialMenu";
import TextField from "../../components/molecules/form/TextField";
import StateMessage from "../../components/molecules/StateMessage";
import { deleteBoxer, deleteInterclub, formatDate, fullName, updateBoxer } from "../../lib/interclub";
import type { Boxer } from "../../lib/interclub";
import { SEXES } from "../../lib/fighters";
import type { Sex } from "../../lib/fighters";
import InterclubScreen from "./InterclubScreen";
import { useInterclub } from "./useInterclub";
import { plural, t } from "../../i18n";
import { tx } from "../../i18n/rich";

/** Boxeurs de l'interclub, un onglet par club (organisateur en premier). */
function InterclubBoxers() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const { interclub, fallback, reload } = useInterclub(id, { to: "/interclubs", label: t("Interclubs") });
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string | null>(params.get("club"));
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Boxer | null>(null);
  const [weight, setWeight] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [removing, setRemoving] = useState<Boxer | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  if (!interclub) return fallback;

  const openEdit = (b: Boxer) => {
    setWeight(String(b.weightKg).replace(".", ","));
    setSex(b.sex);
    setActionError(null);
    setEditing(b);
  };
  const openRemove = (b: Boxer) => {
    setActionError(null);
    setRemoving(b);
  };
  const run = async (action: () => Promise<unknown>, done: () => void) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      done();
      reload();
    } catch {
      setActionError(t("L'opération a échoué. Réessaie dans un instant."));
    }
    setBusy(false);
  };
  const saveEdit = () => {
    const kg = Number(weight.trim().replace(",", "."));
    if (!weight.trim() || !Number.isFinite(kg) || kg <= 0 || kg > 200) return setActionError(t("Indique un poids en kg (ex. 71 ou 63,5)."));
    void run(() => updateBoxer(id, editing!.id, { weightKg: kg, sex: sex ?? undefined }), () => setEditing(null));
  };

  const activeId = interclub.clubs.some((c) => c.id === picked) ? picked! : interclub.clubs[0].id;
  const active = interclub.clubs.find((c) => c.id === activeId)!;
  const boxers = interclub.boxers.filter((b) => b.clubId === activeId);
  const total = interclub.boxers.length;
  const withoutSex = interclub.boxers.filter((b) => b.sex === null).length;
  const addTo = `/interclubs/${id}/boxeurs/nouveau?club=${activeId}`;
  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteInterclub(id);
      navigate("/interclubs", { replace: true });
    } catch {
      setDeleteError(t("Impossible de supprimer l'interclub. Réessaie dans un instant."));
      setDeleting(false);
    }
  };
  const proposalsTo = `/interclubs/${id}/propositions`;

  return (
    <InterclubScreen
      mobileActions={
        <ButtonLink to={proposalsTo} size="lg" className="w-full px-8">
          {t("Voir les propositions")}
        </ButtonLink>
      }
    >
      <BackLink to="/interclubs">{t("Interclubs")}</BackLink>
      <div className="min-[900px]:flex min-[900px]:items-end min-[900px]:justify-between min-[900px]:gap-6">
        <ScreenTitle
          title={t("Boxeurs")}
          subtitle={interclub.name}
          desktopSubtitle={`${interclub.name} · ${formatDate(interclub.date)}`}
        />
        <div className="hidden flex-none min-[900px]:block">
          <ButtonLink to={addTo} size="lg" className="px-8 whitespace-nowrap">
            {t("Ajouter un boxeur")}
          </ButtonLink>
        </div>
      </div>

      <ClubTabs clubs={interclub.clubs} activeId={activeId} onChange={setPicked} />

      {withoutSex > 0 && (
        <StateMessage>
          {plural(withoutSex, "Sexe à renseigner pour {n} boxeur : aucun adversaire ne leur est proposé automatiquement tant qu'il manque (menu « ⋯ », « Modifier »).", "Sexe à renseigner pour {n} boxeurs : aucun adversaire ne leur est proposé automatiquement tant qu'il manque (menu « ⋯ », « Modifier »).")}
        </StateMessage>
      )}

      {boxers.length === 0 ? (
        <StateMessage>
          {active.clubId && !active.own
            ? t("Ce club n'a pas encore choisi ses boxeurs. Tu peux aussi en ajouter toi-même.")
            : t("Aucun boxeur dans ce club pour l'instant. Ajoute-en un pour qu'il soit rapproché des autres clubs.")}
        </StateMessage>
      ) : (
        <BoxerList boxers={boxers} opposeTo={(b) => `/interclubs/${id}/boxeurs/${b.id}/adversaire`} onEdit={openEdit} onRemove={openRemove} />
      )}

      {active.own && (
        <ButtonLink to={`/interclubs/participations/${active.id}`} variant="secondary" size="sm" flat className="self-start">
          {t("Choisir mes boxeurs")}
        </ButtonLink>
      )}

      <Link
        to={addTo}
        className="inline-flex min-h-11 items-center self-start text-[15px] font-bold text-red-deep no-underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink min-[900px]:hidden"
      >
        {t("+ Ajouter un boxeur")}
      </Link>

      <div className="hidden items-center justify-between gap-4 min-[900px]:flex">
        <span className="text-[14px] text-ink-muted">
          {plural(total, "{n} boxeur au total", "{n} boxeurs au total")} · {plural(interclub.clubs.length, "{n} club", "{n} clubs")}
        </span>
        <ButtonLink to={proposalsTo} size="lg" className="px-8 whitespace-nowrap">
          {t("Voir les propositions")}
        </ButtonLink>
      </div>

      <div className="self-start">
        <RadialMenu
          text={t("Actions")}
          label={t("Actions sur l'interclub")}
          items={[
            { label: t("Modifier l'interclub"), to: `/interclubs/${id}/modifier` },
            { label: t("Supprimer l'interclub"), onSelect: () => setConfirming(true), danger: true },
          ]}
        />
      </div>

      <Modal
        open={confirming}
        onClose={() => (deleting ? undefined : setConfirming(false))}
        title={t("Supprimer cet interclub ?")}
        footer={
          <>
            <Button variant="subtle" disabled={deleting} onClick={() => setConfirming(false)}>
              {t("Annuler")}
            </Button>
            <Button variant="secondary" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting ? t("Suppression…") : t("Supprimer définitivement")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            {tx("{name} sera supprimé avec ses boxeurs, ses propositions et son programme de sparrings.", { name: <strong>{interclub.name}</strong> })}{" "}
            <strong>{t("Cette opération est irréversible.")}</strong>
          </p>
          {deleteError && <StateMessage alert>{deleteError}</StateMessage>}
        </div>
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => (busy ? undefined : setEditing(null))}
        title={t("Modifier le boxeur")}
        footer={
          <>
            <Button variant="subtle" disabled={busy} onClick={() => setEditing(null)}>
              {t("Annuler")}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={saveEdit}>
              {busy ? t("Enregistrement…") : t("Enregistrer")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            {tx("Sexe et poids à la pesée de {name}. Les propositions non validées en tiendront compte.", { name: <strong>{editing && fullName(editing)}</strong> })}
          </p>
          <ChoiceGroup label={t("Sexe")} options={SEXES} value={sex} onChange={setSex} />
          <TextField label={t("Poids (kg)")} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
          {actionError && editing && <StateMessage alert>{actionError}</StateMessage>}
        </div>
      </Modal>

      <Modal
        open={removing !== null}
        onClose={() => (busy ? undefined : setRemoving(null))}
        title={t("Retirer ce boxeur ?")}
        footer={
          <>
            <Button variant="subtle" disabled={busy} onClick={() => setRemoving(null)}>
              {t("Annuler")}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => deleteBoxer(id, removing!.id), () => setRemoving(null))}>
              {busy ? t("Suppression…") : t("Retirer le boxeur")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            {tx("{name} sera retiré de l'interclub, ainsi que son sparring (proposé ou validé).", { name: <strong>{removing && fullName(removing)}</strong> })}
          </p>
          {actionError && removing && <StateMessage alert>{actionError}</StateMessage>}
        </div>
      </Modal>
    </InterclubScreen>
  );
}

export default InterclubBoxers;
