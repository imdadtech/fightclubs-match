import type { ReactNode } from "react";

interface ScreenTitleProps {
  title: string;
  /** Titre desktop, s'il diffère du titre mobile. */
  desktopTitle?: string;
  subtitle?: ReactNode;
  desktopSubtitle?: ReactNode;
}

/** Titre des écrans Interclub : h1 28 px sur mobile, 44 px sur desktop, sous-titre en `ink-muted`. */
function ScreenTitle({ title, desktopTitle, subtitle, desktopSubtitle }: ScreenTitleProps) {
  const swapTitle = desktopTitle !== undefined;
  const swapSubtitle = desktopSubtitle !== undefined;
  return (
    <div>
      <h1 className="m-0 font-display text-[28px] leading-7.5 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
        <span className={swapTitle ? "min-[900px]:hidden" : undefined}>{title}</span>
        {swapTitle && <span className="hidden min-[900px]:inline">{desktopTitle}</span>}
      </h1>
      {(subtitle || swapSubtitle) && (
        <p className="mt-2 mb-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">
          <span className={swapSubtitle ? "min-[900px]:hidden" : undefined}>{subtitle}</span>
          {swapSubtitle && <span className="hidden min-[900px]:inline">{desktopSubtitle}</span>}
        </p>
      )}
    </div>
  );
}

export default ScreenTitle;
