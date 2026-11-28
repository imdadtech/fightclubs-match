import BackLink from "../BackLink";

/** Lien retour collé au logo (mobile), à 8 px du titre ; sur desktop, `BackLink` garde sa propre remontée. */
function InterclubBack({ to, children }: { to: string; children: string }) {
  return (
    <div className="-mt-3.5 -mb-1.5 flex min-[900px]:m-0">
      <BackLink to={to}>{children}</BackLink>
    </div>
  );
}

export default InterclubBack;
