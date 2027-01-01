import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanPath, getConsent, setConsent, track } from "./analytics";
import { eventFor } from "./analyticsEvents";

const logEvent = vi.fn();
vi.mock("firebase/analytics", () => ({
  isSupported: async () => true,
  initializeAnalytics: () => ({}),
  logEvent: (...args: unknown[]) => logEvent(...args),
  setAnalyticsCollectionEnabled: vi.fn(),
}));
vi.mock("./firebase", () => ({ firebaseApp: () => ({}), firebaseConfig: { apiKey: "test" } }));

beforeEach(() => vi.stubEnv("VITE_FIREBASE_MEASUREMENT_ID", "G-TEST"));
afterEach(() => {
  localStorage.removeItem("fightclubs:analytics");
  vi.unstubAllEnvs();
  logEvent.mockClear();
});

describe("mesure d'audience", () => {
  it("n'envoie rien sans accord", async () => {
    track("sign_up");
    setConsent("denied");
    track("sign_up");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(logEvent).not.toHaveBeenCalled();
  });

  it("envoie après accord", async () => {
    setConsent("granted");
    expect(getConsent()).toBe("granted");
    track("fighter_added");
    await vi.waitFor(() => expect(logEvent).toHaveBeenCalledWith({}, "fighter_added", expect.any(Object)));
  });

  it("retire jetons et identifiants des adresses", () => {
    expect(cleanPath("/combattant/s3cr3t-token")).toBe("/combattant/:token");
    expect(cleanPath("/interclubs/0b0e7c1e-1111-4222-8333-123456789abc/programme")).toBe("/interclubs/:id/programme");
  });

  it("déduit l'événement d'un appel API", () => {
    expect(eventFor("GET", "/opponents?fighterId=1")).toBe("opponent_search");
    expect(eventFor("GET", "/opponents/1?fighterId=1")).toBeUndefined();
    expect(eventFor("POST", "/proposals/1/accept")).toBe("proposal_accepted");
    expect(eventFor("GET", "/fighters")).toBeUndefined();
  });
});
