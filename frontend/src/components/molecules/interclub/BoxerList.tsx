import Button, { ButtonLink } from "../../atoms/Buttons";
import Pill from "../../atoms/Pill";
import { categoryLabel, categoryTone, formatFights, formatKg, fullName } from "../../../lib/interclub";
import type { Boxer } from "../../../lib/interclub";

const columns = "grid-cols-[56px_1.2fr_1.2fr_130px_110px_100px_110px_280px]";
const headers = ["N°", "Nom", "Prénom", "Catégorie", "Poids", "Combats", "Origine", ""];

const origin = (b: Boxer) => <Pill tone="neutral">{b.origin === "FIGHTCLUBS" ? "FightClubs" : "Saisi"}</Pill>;

/** Boxeurs d'un club : tableau sur desktop, cartes sur mobile. */
interface BoxerListProps {
  boxers: Boxer[];
  /** Lien vers l'écran qui ajoute un adversaire au boxeur. */
  opposeTo: (b: Boxer) => string;
  onEdit: (b: Boxer) => void;
  onRemove: (b: Boxer) => void;
}

function BoxerList({ boxers, opposeTo, onEdit, onRemove }: BoxerListProps) {
  const actions = (b: Boxer) => (
    <span className="flex flex-wrap items-center justify-end gap-3">
      <ButtonLink variant="subtle" to={opposeTo(b)} aria-label={`Ajouter un adversaire à ${fullName(b)}`}>
        Opposer
      </ButtonLink>
      <Button variant="subtle" onClick={() => onEdit(b)} aria-label={`Modifier le poids ou la catégorie de ${fullName(b)}`}>
        Modifier
      </Button>
      <Button variant="subtle" onClick={() => onRemove(b)} aria-label={`Retirer ${fullName(b)}`}>
        Retirer
      </Button>
    </span>
  );
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg bg-surface-raised shadow-soft min-[900px]:block">
        <div
          className={`grid ${columns} items-center gap-3 bg-surface-sunken px-6 py-3 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase`}
        >
          {headers.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        {boxers.map((b, i) => (
          <div key={b.id} className={`grid ${columns} min-h-15 items-center gap-3 border-b border-line px-6 text-[15px] last:border-b-0`}>
            <span className="font-bold text-ink-muted">{i + 1}</span>
            <strong>{b.lastName}</strong>
            <span>{b.firstName}</span>
            <span>
              <Pill tone={categoryTone(b.ageCategory)}>{categoryLabel(b.ageCategory)}</Pill>
            </span>
            <span className="font-semibold">{formatKg(b.weightKg)}</span>
            <span className="font-semibold">{b.fights}</span>
            <span>{origin(b)}</span>
            {actions(b)}
          </div>
        ))}
      </div>

      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:hidden">
        {boxers.map((b, i) => (
          <li key={b.id} className="flex items-center gap-3 rounded-lg bg-surface-raised px-3.5 py-3 shadow-soft">
            <span className="w-7 flex-none font-bold text-ink-muted">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[17px] leading-5.5 font-extrabold">{fullName(b)}</div>
              <div className="mt-0.5">
                <Pill tone={categoryTone(b.ageCategory)}>{categoryLabel(b.ageCategory)}</Pill>
              </div>
            </div>
            <div className="flex-none text-right text-[13px] leading-4.75">
              <strong className="text-[15px]">{formatKg(b.weightKg)}</strong>
              <br />
              <span className="text-ink-muted">{formatFights(b.fights)}</span>
            </div>
            <div className="flex flex-none flex-col items-end">{actions(b)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default BoxerList;
