import { useNavigate } from "react-router-dom";
import { createInterclub } from "../../lib/interclub";
import InterclubForm from "./InterclubForm";

function InterclubCreate() {
  const navigate = useNavigate();
  return (
    <InterclubForm
      onSubmit={async (input) => {
        const { id } = await createInterclub(input);
        navigate(`/interclubs/${id}/boxeurs`);
      }}
    />
  );
}

export default InterclubCreate;
