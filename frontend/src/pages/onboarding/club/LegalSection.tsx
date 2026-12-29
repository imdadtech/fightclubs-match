import type { ReactNode } from "react";

export default function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <h4 className="m-0 mb-1 text-[15px] leading-5 font-bold">{title}</h4>
      <div className="text-[14px] leading-5 text-ink-muted">{children}</div>
    </section>
  );
}
