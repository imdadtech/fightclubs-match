import { useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import ProgrammeList from "../../components/molecules/interclub/ProgrammeList";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import Toast from "../../components/molecules/Toast";
import { useAsync } from "../../hooks/useAsync";
import { formatDate, getSparrings, programmeText } from "../../lib/interclub";
import InterclubScreen from "./InterclubScreen";
import { useInterclub } from "./useInterclub";
import { plural, t } from "../../i18n";

/** Programme : les sparrings validés, à imprimer ou à partager. */
function InterclubProgramme() {
  const { id = "" } = useParams();
  const backTo = `/interclubs/${id}/propositions`;
  const { interclub, fallback } = useInterclub(id, { to: backTo, label: t("Propositions") });
  const list = useAsync(() => getSparrings(id), id);
  const [toast, setToast] = useState<string>();
  if (!interclub) return fallback;

  const validated = list.status === "done" ? list.data.sparrings.filter((s) => s.validated).sort((a, b) => a.number! - b.number!) : [];
  const count = plural(validated.length, "{n} sparring", "{n} sparrings");

  const share = async () => {
    const text = programmeText(interclub, validated);
    try {
      if (navigator.share) {
        await navigator.share({ title: interclub.name, text });
      } else {
        await navigator.clipboard.writeText(text);
        setToast(t("Programme copié : colle-le dans un message."));
      }
    } catch (error) {
      // L'utilisateur a fermé la feuille de partage : rien à signaler.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setToast(t("Impossible de partager le programme. Utilise Imprimer."));
    }
  };

  const disabled = validated.length === 0;
  const buttons = (
    <>
      <Button variant="secondary" size="lg" flat disabled={disabled} onClick={() => window.print()} className="flex-none px-5.5 whitespace-nowrap min-[900px]:px-6">
        {t("Imprimer")}
      </Button>
      <Button size="lg" disabled={disabled} onClick={() => void share()} className="flex-1 px-8 whitespace-nowrap min-[900px]:flex-none min-[900px]:px-7">
        {t("Partager")}
      </Button>
    </>
  );

  return (
    <InterclubScreen mobileActions={<div className="flex gap-2.5">{buttons}</div>}>
      <div data-no-print className="contents">
        <BackLink to={backTo}>{t("Propositions")}</BackLink>
      </div>
      <div className="min-[900px]:flex min-[900px]:items-end min-[900px]:justify-between min-[900px]:gap-6">
        <ScreenTitle
          title={t("Programme")}
          desktopTitle={t("Programme des sparrings")}
          subtitle={`${interclub.name} · ${formatDate(interclub.date, false)} · ${count}`}
          desktopSubtitle={`${interclub.name} · ${formatDate(interclub.date)} · ${count}`}
        />
        <div data-no-print className="hidden gap-3 min-[900px]:flex">
          {buttons}
        </div>
      </div>

      {list.status === "loading" && <StateMessage>{t("Chargement du programme…")}</StateMessage>}
      {list.status === "error" && <StateMessage alert>{t("Impossible de charger le programme. Recharge la page.")}</StateMessage>}
      {list.status === "done" && validated.length === 0 && (
        <StateMessage>{t("Aucun sparring validé pour l'instant. Valide des propositions pour composer le programme.")}</StateMessage>
      )}
      {validated.length > 0 && <ProgrammeList sparrings={validated} />}
      {toast && <Toast message={toast} onClose={() => setToast(undefined)} />}
    </InterclubScreen>
  );
}

export default InterclubProgramme;
