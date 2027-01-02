import Pill from "../../atoms/Pill";
import { closedLabel } from "../../../lib/announcements";
import type { Announcement } from "../../../lib/announcements";
import { t } from "../../../i18n";

/** Pastilles de statut d'une annonce : « Urgente », « Active » ou « Clôturée · … ». */
function AnnouncementPills({ announcement: a, className = "" }: { announcement: Pick<Announcement, "status" | "urgent" | "closeReason" | "sparring">; className?: string }) {
  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {a.sparring && <Pill tone="neutral">{t("Sparring")}</Pill>}
      {a.urgent && <Pill tone="red">{t("Urgente")}</Pill>}
      {a.status === "ACTIVE" ? <Pill tone="success">{t("Active")}</Pill> : <Pill tone="muted">{closedLabel(a.closeReason, a.sparring)}</Pill>}
    </span>
  );
}

export default AnnouncementPills;
