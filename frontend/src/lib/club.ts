import { api } from "./api";
import type { Discipline } from "./fighters";

export interface MyClub {
  name: string;
  city: string;
  postalCode: string;
  disciplines: Discipline[];
  federations: string[];
  contactFirstName: string;
  contactLastName: string;
  contactPhone: string | null;
  phoneHasWhatsapp: boolean;
  /** E-mail et téléphone sont-ils communiqués aux autres clubs ? */
  shareEmail: boolean;
  sharePhone: boolean;
  /** E-mail de connexion du compte. */
  email: string;
}

export const getMyClub = () => api<MyClub>("/clubs/me");

/** Informations modifiables du club (l'e-mail de connexion ne l'est pas). */
export type ClubUpdate = Omit<MyClub, "email">;

export const updateMyClub = (input: ClubUpdate) => api<MyClub>("/clubs/me", { method: "PUT", body: input });
