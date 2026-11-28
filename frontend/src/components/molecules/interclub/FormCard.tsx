import type { FormHTMLAttributes } from "react";

/** Formulaire : à plat sur mobile, carte blanche à bordure ink et ombre dure de 6 px sur desktop. */
function FormCard({ className = "", ...props }: FormHTMLAttributes<HTMLFormElement>) {
  return (
    <form
      noValidate
      className={
        "flex flex-col gap-3.5 min-[900px]:box-border min-[900px]:gap-5 min-[900px]:rounded-[28px] min-[900px]:border-2 " +
        "min-[900px]:border-ink min-[900px]:bg-surface-raised min-[900px]:p-7 min-[900px]:shadow-[6px_6px_0_0_var(--color-ink)] " +
        className
      }
      {...props}
    />
  );
}

export default FormCard;
