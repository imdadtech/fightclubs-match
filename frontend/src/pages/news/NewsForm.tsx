import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import ChipGroup from "../../components/molecules/form/ChipGroup";
import TextField from "../../components/molecules/form/TextField";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import FormCard from "../../components/molecules/interclub/FormCard";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { DISCIPLINES } from "../../lib/fighters";
import type { Discipline } from "../../lib/fighters";
import { POSTER_MAX_FILE_BYTES, compressImage } from "../../lib/image";
import { NEWS_CATEGORIES, createNews, deleteNewsImage, getNews, newsImageUrl, updateNews, uploadNewsImage } from "../../lib/news";
import type { NewsCategory, NewsDetail, NewsInput } from "../../lib/news";
import { useAuth } from "../auth/useAuth";
import NewsFrame from "./NewsFrame";
import { t } from "../../i18n";

/** Rédaction et modification d'une information. `team` : au nom de FightClubs. */
function NewsForm({ team = false }: { team?: boolean }) {
  const { id } = useParams();
  const { auth } = useAuth();
  const loaded = useAsync(() => (id ? getNews(id) : Promise.resolve(undefined)), id ?? "new");

  if (team && !(auth.status === "signed-in" && auth.user.isAdmin)) return <Navigate to="/actualites" replace />;
  if (loaded.status !== "done" || (loaded.data && !loaded.data.canEdit)) {
    return (
      <NewsFrame>
        <BackLink to="/actualites">{t("Actualités")}</BackLink>
        {loaded.status === "loading" ? (
          <StateMessage>{t("Chargement des actualités…")}</StateMessage>
        ) : (
          <StateMessage alert>
            {loaded.status === "error" && !(loaded.error instanceof ApiError && loaded.error.status === 404)
              ? t("Impossible de charger les actualités. Recharge la page.")
              : t("Cette information n'existe plus.")}
          </StateMessage>
        )}
      </NewsFrame>
    );
  }
  return <NewsFormBody news={loaded.data} team={team} />;
}

function NewsFormBody({ news, team }: { news?: NewsDetail; team: boolean }) {
  const navigate = useNavigate();
  const imageFailed = (useLocation().state as { imageFailed?: boolean } | null)?.imageFailed;
  const [title, setTitle] = useState(news?.title ?? "");
  const [summary, setSummary] = useState(news?.summary ?? "");
  const [body, setBody] = useState(news?.body ?? "");
  const [category, setCategory] = useState<NewsCategory>(news?.category ?? "CLUB_LIFE");
  const [disciplines, setDisciplines] = useState<Discipline[]>(news?.disciplines ?? []);
  const [link, setLink] = useState(news?.link ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string>();

  // Image : `newImage` (déjà réduite) remplace l'existante ; `removeImage` retire l'existante.
  const [newImage, setNewImage] = useState<Blob | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [imageError, setImageError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);
  const shownImage = preview ?? (news?.hasImage && !removeImage ? newsImageUrl(news) : undefined);

  const pickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImageError(undefined);
    if (!file.type.startsWith("image/") || file.size > POSTER_MAX_FILE_BYTES) {
      return setImageError(t("Choisis une image (JPEG, PNG ou WebP) de 10 Mo maximum."));
    }
    try {
      const blob = await compressImage(file);
      setNewImage(blob);
      setRemoveImage(false);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setImageError(t("Cette image n'a pas pu être lue. Essaie un autre fichier."));
    }
  };

  const dropImage = () => {
    setNewImage(null);
    setPreview(undefined);
    setRemoveImage(true);
    setImageError(undefined);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = t("Donne un titre à l'information.");
    if (!summary.trim()) next.summary = t("Résume l'information en une ou deux phrases.");
    if (!body.trim()) next.body = t("Écris le détail de l'information.");
    if (link.trim() && !/^https?:\/\/\S+$/i.test(link.trim())) next.link = t("Le lien doit commencer par http:// ou https://.");
    setErrors(next);
    setFailed(undefined);
    if (Object.keys(next).length > 0) return;

    const input: NewsInput = { title: title.trim(), summary: summary.trim(), body: body.trim(), category, disciplines, link: link.trim() || null };
    setSubmitting(true);
    let saved: NewsDetail;
    try {
      saved = news ? await updateNews(news.id, input) : await createNews(input, team);
    } catch (err) {
      setFailed(
        err instanceof ApiError && err.status === 429
          ? t("Tu as publié beaucoup d'informations. Réessaie plus tard.")
          : t("L'enregistrement a échoué. Réessaie dans un instant."),
      );
      setSubmitting(false);
      return;
    }
    try {
      if (newImage) await uploadNewsImage(saved.id, newImage);
      else if (removeImage && news?.hasImage) await deleteNewsImage(saved.id);
    } catch {
      // L'information est enregistrée : on rouvre son formulaire pour réessayer l'image seule.
      navigate(`/actualites/${saved.id}/modifier`, { replace: true, state: { imageFailed: true } });
      return;
    }
    navigate(`/actualites/${saved.id}`);
  };

  const fieldError = (message?: string) =>
    message && (
      <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
        {message}
      </p>
    );
  const optional = <span className="font-medium text-ink-muted">{t("(facultatif)")}</span>;

  return (
    <NewsFrame>
      <BackLink to="/actualites">{t("Actualités")}</BackLink>
      <ScreenTitle
        title={news ? t("Modifier l'information") : t("Publier une information")}
        subtitle={t("Visible par tout le monde dès la publication.")}
      />
      <FormCard onSubmit={(e) => void submit(e)} className="w-full max-w-190">
        <TextField label={t("Titre")} value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={100} autoComplete="off" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="news-summary">{t("Résumé")}</label>
          <textarea id="news-summary" maxLength={240} rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
          <span className="text-[12px] leading-4 text-ink-muted">{t("Affiché sur le mur, 240 caractères maximum.")}</span>
          {fieldError(errors.summary)}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="news-body">{t("Détail")}</label>
          <textarea id="news-body" maxLength={5000} rows={8} value={body} onChange={(e) => setBody(e.target.value)} />
          {fieldError(errors.body)}
        </div>
        <ChoiceGroup label={t("Catégorie")} options={NEWS_CATEGORIES} value={category} onChange={setCategory} />
        <ChipGroup
          label={t("Disciplines")}
          hint={t("(plusieurs choix possibles)")}
          options={DISCIPLINES.map((d) => d.label)}
          value={DISCIPLINES.filter((d) => disciplines.includes(d.value)).map((d) => d.label)}
          onChange={(labels) => setDisciplines(DISCIPLINES.filter((d) => labels.includes(d.label)).map((d) => d.value))}
        />
        <TextField
          label={
            <>
              {t("Lien vers la source")} {optional}
            </>
          }
          type="url"
          inputMode="url"
          placeholder="https://"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          error={errors.link}
          autoComplete="off"
        />
        <div role="group" aria-label={t("Image")} className="flex flex-col gap-2">
          <span className="text-[13px] font-bold">
            {t("Image")} <span className="font-medium text-ink-muted">{t("(facultatif · image de 10 Mo maximum)")}</span>
          </span>
          {shownImage && <img src={shownImage} alt={t("Aperçu de l'image")} className="max-h-72 w-full max-w-sm rounded-lg bg-surface-sunken object-contain" />}
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => void pickImage(e)} />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" flat onClick={() => fileInput.current?.click()}>
              {shownImage ? t("Changer l'image") : t("Choisir une image")}
            </Button>
            {shownImage && (
              <Button variant="subtle" size="sm" onClick={dropImage}>
                {t("Retirer l'image")}
              </Button>
            )}
          </div>
          {fieldError(imageError)}
          <span className="text-[12px] leading-4 text-ink-muted">{t("N'utilise que des photos que tu as le droit de publier.")}</span>
        </div>

        {imageFailed && <StateMessage alert>{t("L'information est enregistrée, mais l'image n'a pas pu être envoyée. Choisis-la de nouveau puis enregistre.")}</StateMessage>}
        {failed && <StateMessage alert>{failed}</StateMessage>}
        <div className="flex justify-end gap-3">
          <ButtonLink to="/actualites" variant="secondary" size="lg" flat className="px-6">
            {t("Annuler")}
          </ButtonLink>
          <Button type="submit" size="lg" disabled={submitting} className="px-8">
            {submitting ? t("Enregistrement…") : news ? t("Enregistrer") : t("Publier")}
          </Button>
        </div>
      </FormCard>
    </NewsFrame>
  );
}

export default NewsForm;
