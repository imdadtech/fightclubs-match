import { Link } from "react-router-dom";
import { TrashIcon } from "../atoms/NavIcons";
import { disciplineLabel, fighterInitials, fighterName, formatWeightsShort, isAvailable } from "../../lib/fighters";
import type { Fighter } from "../../lib/fighters";
import { plural, t } from "../../i18n";

/**
 * Carte d'un combattant du club (liste « Mes combattants »).
 * Mobile : une ligne (avatar, infos avec disciplines, statut et « Modifier » à droite).
 * Desktop : deux lignes (avatar + infos, puis disciplines, statut et « Modifier »).
 */
function FighterCard({ fighter, onDelete }: { fighter: Fighter; onDelete?: (fighter: Fighter) => void }) {
  const available = isAvailable(fighter);
  const fights = plural(fighter.totalFights, "{n} combat", "{n} combats");
  const info = `${formatWeightsShort(fighter.weightClassesKg)} · ${plural(fighter.age, "{n} an", "{n} ans")} · ${fights}`;
  const disciplines = fighter.records.map((r) => disciplineLabel(r.discipline)).join(" · ");
  // Seul « Disponible » est affiché : l'absence de mention ne dit rien de plus.
  const status = available ? <span className="text-[12px] font-bold text-success min-[900px]:text-[13px]">{t("✓ Disponible")}</span> : null;
  const edit = (
    <Link
      to={`/profil/combattants/${fighter.id}/modifier`}
      aria-label={t("Modifier {name}", { name: fighterName(fighter) })}
      className="inline-flex min-h-11 items-center text-[14px] font-bold text-red-deep underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
    >
      {t("Modifier")}
    </Link>
  );
  const remove = onDelete && (
    <button
      type="button"
      onClick={() => onDelete(fighter)}
      aria-label={t("Supprimer {name}", { name: fighterName(fighter) })}
      className="grid size-11 cursor-pointer place-items-center rounded-full bg-transparent p-0 text-ink-muted hover:text-red-deep focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
    >
      <TrashIcon />
    </button>
  );

  return (
    <article className="flex flex-col rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:gap-3.5 min-[900px]:p-5">
      <div className="flex items-center gap-3 min-[900px]:gap-3.5">
        <div className="grid size-11 flex-none place-items-center rounded-full border-2 border-corner-red bg-red-tint font-display text-[16px] font-black text-red-deep min-[900px]:size-13 min-[900px]:text-[18px]">
          {fighterInitials(fighter)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[18px] leading-5.5 font-extrabold min-[900px]:text-[20px] min-[900px]:leading-6">
            {fighterName(fighter)}
          </div>
          <div className="text-[13px] leading-4.5 text-ink-muted min-[900px]:text-[14px] min-[900px]:leading-5">
            {info}
            <span className="min-[900px]:hidden"> · {disciplines}</span>
          </div>
        </div>
        <div className="flex flex-none flex-col items-end min-[900px]:hidden">
          {status}
          <span className="flex items-center gap-1">
            {edit}
            {remove}
          </span>
        </div>
      </div>
      <div className="hidden flex-wrap items-center justify-between gap-x-3 gap-y-1 min-[900px]:flex">
        <span className="text-[14px] font-semibold">{disciplines}</span>
        <span className="flex items-center gap-3">
          {status}
          {edit}
          {remove}
        </span>
      </div>
    </article>
  );
}

export default FighterCard;
