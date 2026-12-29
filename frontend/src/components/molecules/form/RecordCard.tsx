import TextField from "./TextField";
import { t } from "../../../i18n";

interface RecordCardProps {
  /** Nom de la discipline, ex. « Boxe anglaise ». */
  discipline: string;
  fights: string;
  wins: string;
  koWins: string;
  tkoWins: string;
  onChange: (patch: { fights?: string; wins?: string; koWins?: string; tkoWins?: string }) => void;
  /** Erreur sur le nombre de victoires (ex. plus de victoires que de combats). */
  winsError?: string;
  /** Erreur sur les KO / TKO (ex. plus de KO + TKO que de victoires). */
  koError?: string;
  className?: string;
}

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 3);

/** Palmarès d'une discipline : combats amateurs, victoires, et parmi elles les victoires par KO et par TKO. */
function RecordCard({ discipline, fights, wins, koWins, tkoWins, onChange, winsError, koError, className = "" }: RecordCardProps) {
  return (
    <div
      role="group"
      aria-label={t("Palmarès {discipline}", { discipline: t(discipline) })}
      className={`flex flex-col gap-2.5 rounded-2xl border border-line bg-surface-raised p-3.5 ${className}`}
    >
      <span className="font-display text-[16px] leading-5 font-extrabold">{t("Palmarès · {discipline}", { discipline: t(discipline) })}</span>
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-3 min-[900px]:gap-x-4">
        <TextField
          label={t("Combats amateurs")}
          type="text"
          inputMode="numeric"
          value={fights}
          onChange={(e) => onChange({ fights: digits(e.target.value) })}
        />
        <TextField
          label={t("Victoires")}
          type="text"
          inputMode="numeric"
          value={wins}
          error={winsError}
          onChange={(e) => onChange({ wins: digits(e.target.value) })}
        />
        <TextField
          label={t("Victoires par KO")}
          type="text"
          inputMode="numeric"
          value={koWins}
          aria-invalid={koError ? true : undefined}
          onChange={(e) => onChange({ koWins: digits(e.target.value) })}
        />
        <TextField
          label={t("Victoires par TKO")}
          type="text"
          inputMode="numeric"
          value={tkoWins}
          aria-invalid={koError ? true : undefined}
          onChange={(e) => onChange({ tkoWins: digits(e.target.value) })}
        />
        {koError && (
          <p role="alert" className="col-span-2 m-0 text-[13px] leading-4.5 font-bold text-red-deep">
            {koError}
          </p>
        )}
      </div>
    </div>
  );
}

export default RecordCard;
