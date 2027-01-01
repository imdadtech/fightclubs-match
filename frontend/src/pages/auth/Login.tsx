import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import SiteHeader from "../../components/templates/SiteHeader";
import TextField from "../../components/molecules/form/TextField";
import { ApiError } from "../../lib/api";
import { useAuth } from "./useAuth";
import { t } from "../../i18n";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/profil";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? t("E-mail ou mot de passe incorrect.")
          : err instanceof ApiError && err.status === 429
            ? t("Trop de tentatives. Réessaie dans quelques minutes.")
            : t("Connexion impossible pour le moment. Réessaie dans un instant."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen-app flex-col bg-canvas text-ink">
      <SiteHeader primarySignup={false} />
      <main className="mx-auto flex w-full max-w-100 flex-1 flex-col justify-center gap-6 px-4 py-8">
        <div>
          <h1 className="m-0 font-display text-[30px] leading-8 font-black tracking-[-0.01em]">{t("Connexion")}</h1>
          <p className="mt-1.5 mb-0 text-[14px] leading-5 text-ink-muted">{t("Retrouve les combattants de ton club.")}</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <TextField label={t("E-mail")} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <TextField
            label={t("Mot de passe")}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
            required
          />
          <Button type="submit" size="lg" disabled={busy}>
            {t("Se connecter")}
          </Button>
        </form>
        <p className="m-0 text-[14px] text-ink-muted">
          {t("Pas encore de compte ?")} <Link to="/onboarding/club">{t("Inscris ton club")}</Link>
        </p>
      </main>
    </div>
  );
}

export default Login;
