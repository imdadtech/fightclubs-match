import { useState } from "react";
import ClubContacts from "../../components/molecules/announcement/ClubContacts";
import LineupForm from "../../components/molecules/interclub/LineupForm";
import Modal from "../../components/molecules/Modal";
import Button from "../../components/atoms/Buttons";
import { formatDay } from "../../lib/announcements";
import { disciplineLabel, relativeTime } from "../../lib/fighters";
import { joinCall, updateCallBoxers } from "../../lib/interclubCalls";
import type { ReceivedCall } from "../../lib/interclubCalls";
import { t } from "../../i18n";

const STATUS = { PENDING: t("en attente"), ACCEPTED: t("acceptée"), DECLINED: t("déclinée") } as const;

/** Jour J compris : la sélection reste modifiable. */
const isUpcoming = (date: string) => date >= new Date().toISOString().slice(0, 10);

/** Annonces d'interclub reçues, dans l'onglet « Annonces » des notifications. */
function ReceivedCalls({ calls, onChange }: { calls: ReceivedCall[]; onChange: () => void }) {
  const [choosing, setChoosing] = useState<ReceivedCall>();
  if (calls.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 font-display text-[20px] leading-6 font-extrabold">{t("Annonces d'interclub")}</h2>
      <div className="flex flex-col gap-3.5 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-5">
        {calls.map((c) => {
          const active = c.status === "ACTIVE";
          return (
            <article
              key={c.id}
              className={`flex flex-col gap-2 rounded-lg p-3.5 min-[900px]:p-5 ${
                active && !c.myResponse ? "border-t-4 border-corner-blue bg-blue-tint" : "border border-line bg-surface-raised"
              } ${active ? "" : "opacity-75"}`}
            >
              <div className="flex justify-between gap-2 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">
                <span>{active ? t("Annonce") : t("Annonce clôturée")}</span>
                <span>{relativeTime(c.createdAt)}</span>
              </div>
              <div className="font-display text-[18px] leading-5.5 font-extrabold">{t("{name} organise un interclub", { name: c.club.name })}</div>
              <div className="text-[14px] leading-5 text-ink-muted">
                {formatDay(c.date, true)} · {c.place}
                <br />
                {c.disciplines.map(disciplineLabel).join(", ")}
              </div>
              {c.message && <p className="m-0 rounded-md bg-surface-raised px-3 py-2 text-[14px] leading-5 whitespace-pre-line">{c.message}</p>}
              {c.myResponse && (
                <span className="text-[14px] font-semibold">
                  {t("Participation demandée")} · {STATUS[c.myResponse.status]}
                </span>
              )}
              {c.myResponse?.contact && <ClubContacts name={c.club.name} contact={c.myResponse.contact} />}
              {active && !c.myResponse && (
                <Button size="sm" variant="secondary" flat onClick={() => setChoosing(c)} className="self-start">
                  {t("Nous participons")}
                </Button>
              )}
              {c.myResponse && c.myResponse.status !== "DECLINED" && isUpcoming(c.date) && (
                <Button size="sm" variant="secondary" flat onClick={() => setChoosing(c)} className="self-start">
                  {t("Modifier mes boxeurs")}
                </Button>
              )}
            </article>
          );
        })}
      </div>
      {choosing && (
        <Modal
          open
          onClose={() => setChoosing(undefined)}
          title={t("Qui participe ?")}
          footer={
            <Button size="sm" variant="ghost" onClick={() => setChoosing(undefined)}>
              {t("Annuler")}
            </Button>
          }
        >
          <LineupForm
            initial={choosing.myResponse ? [...choosing.myResponse.fighterIds, ...choosing.myResponse.memberIds] : []}
            submitLabel={choosing.myResponse ? t("Enregistrer ma sélection") : t("Envoyer ma participation")}
            onSubmit={async (boxers) => {
              await (choosing.myResponse ? updateCallBoxers : joinCall)(choosing.id, boxers);
              setChoosing(undefined);
              onChange();
            }}
          />
        </Modal>
      )}
    </section>
  );
}

export default ReceivedCalls;
