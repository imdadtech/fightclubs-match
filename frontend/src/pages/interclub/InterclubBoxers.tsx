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
import { AGE_CATEGORIES, deleteBoxer, deleteInterclub, formatDate, fullName, updateBoxer } from "../../lib/interclub";
import type { AgeCategory, Boxer } from "../../lib/interclub";
import { SEXES } from "../../lib/fighters";
import type { Sex } from "../../lib/fighters";
import InterclubScreen from "./InterclubScreen";
import { useInterclub } from "./useInterclub";

/** Boxeurs de l'interclub, un onglet par club (organisateur en premier). */
function InterclubBoxers() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const { interclub, fallback, reload } = useInterclub(id, { to: "/interclubs", label: "Interclubs" });
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string | null>(params.get("club"));
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Boxer | null>(null);
  const [weight, setWeight] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [category, setCategory] = useState<AgeCategory>("SENIOR");
  const [removing, setRemoving] = useState<Boxer | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  if (!interclub) return fallback;

  const openEdit = (b: Boxer) => {
    setWeight(String(b.weightKg).replace(".", ","));
    setCategory(b.ageCategory);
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
      setActionError("L'opération a échoué. Réessaie dans un instant.");
    }
    setBusy(false);
  };
  const saveEdit = () => {
    const kg = Number(weight.trim().replace(",", "."));
    if (!weight.trim() || !Number.isFinite(kg) || kg <= 0 || kg > 200) return setActionError("Indique un poids en kg (ex. 71 ou 63,5).");
    void run(() => updateBoxer(id, editing!.id, { weightKg: kg, ageCategory: category, sex: sex ?? undefined }), () => setEditing(null));
  };

  const activeId = interclub.clubs.some((c) => c.id === picked) ? picked! : interclub.clubs[0].id;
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
      setDeleteError("Impossible de supprimer l'interclub. Réessaie dans un instant.");
      setDeleting(false);
    }
  };
  const proposalsTo = `/interclubs/${id}/propositions`;

  return (
    <InterclubScreen
      mobileActions={
        <ButtonLink to={proposalsTo} size="lg" className="w-full px-8">
          Voir les propositions
        </ButtonLink>
      }
    >
      <BackLink to="/interclubs">Interclubs</BackLink>
      <div className="min-[900px]:flex min-[900px]:items-end min-[900px]:justify-between min-[900px]:gap-6">
        <ScreenTitle
          title="Boxeurs"
          subtitle={interclub.name}
          desktopSubtitle={`${interclub.name} · ${formatDate(interclub.date)}`}
        />
        <div className="hidden flex-none min-[900px]:block">
          <ButtonLink to={addTo} size="lg" className="px-8 whitespace-nowrap">
            Ajouter un boxeur
          </ButtonLink>
        </div>
      </div>

      <ClubTabs clubs={interclub.clubs} activeId={activeId} onChange={setPicked} />

      {withoutSex > 0 && (
        <StateMessage>
          {`Sexe à renseigner pour ${withoutSex} boxeur${withoutSex > 1 ? "s" : ""} : aucun adversaire ne leur est proposé automatiquement tant qu'il manque (menu « ⋯ », « Modifier »).`}
        </StateMessage>
      )}

      {boxers.length === 0 ? (
        <StateMessage>Aucun boxeur dans ce club pour l'instant. Ajoute-en un pour qu'il soit rapproché des autres clubs.</StateMessage>
      ) : (
        <BoxerList boxers={boxers} opposeTo={(b) => `/interclubs/${id}/boxeurs/${b.id}/adversaire`} onEdit={openEdit} onRemove={openRemove} />
      )}

      <Link
        to={addTo}
        className="inline-flex min-h-11 items-center self-start text-[15px] font-bold text-red-deep no-underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink min-[900px]:hidden"
      >
        + Ajouter un boxeur
      </Link>

      <div className="hidden items-center justify-between gap-4 min-[900px]:flex">
        <span className="text-[14px] text-ink-muted">
          {total} boxeur{total > 1 ? "s" : ""} au total · {interclub.clubs.length} clubs
        </span>
        <ButtonLink to={proposalsTo} size="lg" className="px-8 whitespace-nowrap">
          Voir les propositions
        </ButtonLink>
      </div>

      <div className="self-start">
        <RadialMenu
          text="Actions"
          label="Actions sur l'interclub"
          items={[
            { label: "Modifier l'interclub", to: `/interclubs/${id}/modifier` },
            { label: "Supprimer l'interclub", onSelect: () => setConfirming(true), danger: true },
          ]}
        />
      </div>

      <Modal
        open={confirming}
        onClose={() => (deleting ? undefined : setConfirming(false))}
        title="Supprimer cet interclub ?"
        footer={
          <>
            <Button variant="subtle" disabled={deleting} onClick={() => setConfirming(false)}>
              Annuler
            </Button>
            <Button variant="secondary" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting ? "Suppression…" : "Supprimer définitivement"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            <strong>{interclub.name}</strong> sera supprimé avec ses boxeurs, ses propositions et son programme de sparrings.{" "}
            <strong>Cette opération est irréversible.</strong>
          </p>
          {deleteError && <StateMessage alert>{deleteError}</StateMessage>}
        </div>
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => (busy ? undefined : setEditing(null))}
        title="Modifier le boxeur"
        footer={
          <>
            <Button variant="subtle" disabled={busy} onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button variant="secondary" disabled={busy} onClick={saveEdit}>
              {busy ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            Sexe, poids à la pesée et catégorie d'âge de <strong>{editing && fullName(editing)}</strong>. Pour un boxeur FightClubs, la catégorie est
            déduite de sa date de naissance : corrige-la si elle ne correspond pas. Les propositions non validées en tiendront compte.
          </p>
          <ChoiceGroup label="Sexe" options={SEXES} value={sex} onChange={setSex} />
          <TextField label="Poids (kg)" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
          <ChoiceGroup label="Catégorie d'âge" options={AGE_CATEGORIES} value={category} onChange={setCategory} />
          {actionError && editing && <StateMessage alert>{actionError}</StateMessage>}
        </div>
      </Modal>

      <Modal
        open={removing !== null}
        onClose={() => (busy ? undefined : setRemoving(null))}
        title="Retirer ce boxeur ?"
        footer={
          <>
            <Button variant="subtle" disabled={busy} onClick={() => setRemoving(null)}>
              Annuler
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => deleteBoxer(id, removing!.id), () => setRemoving(null))}>
              {busy ? "Suppression…" : "Retirer le boxeur"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            <strong>{removing && fullName(removing)}</strong> sera retiré de l'interclub, ainsi que son sparring (proposé ou validé).
          </p>
          {actionError && removing && <StateMessage alert>{actionError}</StateMessage>}
        </div>
      </Modal>
    </InterclubScreen>
  );
}

export default InterclubBoxers;
