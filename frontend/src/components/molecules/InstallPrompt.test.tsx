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
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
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

it("reste masqué tant que le navigateur ne permet pas l'installation", () => {
  show();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

const link = () => screen.queryByRole("button", { name: "Installer l'application" });
const popup = () => screen.queryByRole("dialog");

it("explique la manipulation sur iPhone, puis retire la popup et le bandeau", async () => {
  onIphone();
  const first = show();
  expect(screen.getByText("« Sur l'écran d'accueil »")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "J'ai compris" }));
  expect(popup()).not.toBeInTheDocument();
  expect(link()).not.toBeInTheDocument();
  first.unmount();
  show();
  expect(popup()).not.toBeInTheDocument();
  expect(link()).not.toBeInTheDocument();
});

it("n'ouvre pas la popup pendant l'inscription, mais garde le bandeau", () => {
  onIphone();
  show("/onboarding/club");
  expect(popup()).not.toBeInTheDocument();
  expect(link()).toBeInTheDocument();
});

it("garde le bandeau après un refus, et le retire une fois l'app installée", async () => {
  const prompt = vi.fn().mockResolvedValue(undefined);
  show();
  act(() => {
    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt }));
  });
  const buttons = screen.getAllByRole("button", { name: "Installer l'application" });
  await userEvent.click(buttons[buttons.length - 1]);
  expect(prompt).toHaveBeenCalledOnce();
  await userEvent.click(link()!);
  expect(screen.getByText(/menu de ton navigateur/)).toBeInTheDocument();
  act(() => {
    window.dispatchEvent(new Event("appinstalled"));
  });
  expect(link()).not.toBeInTheDocument();
});
