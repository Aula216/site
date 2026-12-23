// @vitest-environment happy-dom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LandingInput } from "./landing-input";

function withPointer(pointer: "fine" | "coarse") {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === `(pointer: ${pointer})` }));
}

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

it("takes focus where there is a mouse", () => {
  withPointer("fine");
  render(<LandingInput aria-label="Título" />);
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});

it("leaves the keyboard closed on a touch screen", () => {
  withPointer("coarse");
  render(<LandingInput aria-label="Título" />);
  expect(document.activeElement).toBe(document.body);
});

it("does not take focus from a control in use", () => {
  withPointer("fine");
  const button = document.body.appendChild(document.createElement("button"));
  button.focus();
  render(<LandingInput aria-label="Título" />);
  expect(document.activeElement).toBe(button);
});
