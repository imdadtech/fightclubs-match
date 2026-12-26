import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import InstallPrompt from "./InstallPrompt";

// jsdom n'implémente pas l'ouverture de <dialog>.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const show = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <InstallPrompt />
    </MemoryRouter>,
  );

const onIphone = () => vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone)");

it("reste masquée tant que le navigateur ne permet pas l'installation", () => {
  show();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("explique la manipulation sur iPhone, une seule fois", async () => {
  onIphone();
  const first = show();
  expect(screen.getByText("« Sur l'écran d'accueil »")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "J'ai compris" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  first.unmount();
  show();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("ne s'affiche pas pendant l'inscription", () => {
  onIphone();
  show("/onboarding/club");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("lance l'installation du navigateur", async () => {
  const prompt = vi.fn().mockResolvedValue(undefined);
  show();
  act(() => {
    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt }));
  });
  await userEvent.click(screen.getByRole("button", { name: "Installer l'application" }));
  expect(prompt).toHaveBeenCalledOnce();
});
