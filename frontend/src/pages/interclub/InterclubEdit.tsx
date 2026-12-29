import { useNavigate, useParams } from "react-router-dom";
import { updateInterclub } from "../../lib/interclub";
import InterclubForm from "./InterclubForm";
import { useInterclub } from "./useInterclub";
import { t } from "../../i18n";

/** Modification des informations d'un interclub existant ; revient aux propositions, recalculées à l'ouverture. */
function InterclubEdit() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { interclub, fallback } = useInterclub(id, { to: "/interclubs", label: t("Interclubs") });
  if (!interclub) return fallback;

  return (
    <InterclubForm
      interclub={interclub}
      onSubmit={async ({ guests, ...input }) => {
        await updateInterclub(id, { ...input, addGuests: guests });
        navigate(`/interclubs/${id}/propositions`);
      }}
    />
  );
}

export default InterclubEdit;
