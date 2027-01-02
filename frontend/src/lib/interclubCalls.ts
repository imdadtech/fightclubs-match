/** Annonces d'interclub, envoyées aux clubs du même département. */
import { api } from "./api";
import type { Discipline, ProposalStatus } from "./fighters";
import type { Pick as Boxer } from "./lineup";

export interface CallContact {
  whatsapp: string | null;
  email: string | null;
  phone: string | null;
}

export interface InterclubCall {
  id: string;
  status: "ACTIVE" | "CLOSED";
  /** « 2026-12-12 » */
  date: string;
  place: string;
  disciplines: Discipline[];
  message: string;
  createdAt: string;
  club: { id: string; name: string; city: string; postalCode: string };
}

export interface MyCall extends InterclubCall {
  /** Nombre de clubs qui l'ont reçue. */
  sentTo: number;
  responses: {
    id: string;
    status: ProposalStatus;
    club: InterclubCall["club"];
    /** Boxeurs que le club propose d'envoyer. */
    boxers: { firstName: string; lastName: string; competitor: boolean; weightKg: number }[];
    contact: CallContact | null;
  }[];
}

export interface ReceivedCall extends InterclubCall {
  myResponse: { id: string; status: ProposalStatus; fighterIds: string[]; memberIds: string[]; contact: CallContact | null } | null;
}

export interface CallInput {
  date: string;
  place: string;
  disciplines: Discipline[];
  message: string;
}

export const getCallReach = (disciplines: Discipline[]) => api<{ clubs: number }>(`/interclub-calls/reach?disciplines=${disciplines.join(",")}`);
export const createCall = (input: CallInput) => api<MyCall>("/interclub-calls", { method: "POST", body: input });
export const listMyCalls = () => api<MyCall[]>("/interclub-calls");
export const listReceivedCalls = () => api<ReceivedCall[]>("/interclub-calls/received");
export const joinCall = (id: string, boxers: Boxer[]) => api<{ ok: true }>(`/interclub-calls/${id}/responses`, { method: "POST", body: { boxers } });
export const updateCallBoxers = (id: string, boxers: Boxer[]) => api<{ ok: true }>(`/interclub-calls/${id}/responses/mine`, { method: "PUT", body: { boxers } });
export const acceptCallResponse = (id: string, responseId: string, interclubId: string | null) =>
  api<{ ok: true }>(`/interclub-calls/${id}/responses/${responseId}/accept`, { method: "POST", body: { interclubId } });
export const declineCallResponse = (id: string, responseId: string) =>
  api<{ ok: true }>(`/interclub-calls/${id}/responses/${responseId}/decline`, { method: "POST" });
export const closeCall = (id: string) => api<{ ok: true }>(`/interclub-calls/${id}/close`, { method: "POST" });

/** Annonces reçues qui attendent encore la réponse de mon club. */
export const unansweredCalls = (items: ReceivedCall[]) => items.filter((c) => c.status === "ACTIVE" && !c.myResponse).length;
