import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// jsdom n'implémente pas scrollIntoView.
Element.prototype.scrollIntoView = () => {};

// Les tests portent sur les libellés français (jsdom annonce un navigateur en anglais).
localStorage.setItem("fightclubs:locale", "fr");
