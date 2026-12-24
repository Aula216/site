// @vitest-environment happy-dom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { StaffHeading } from "./staff-heading";

function Turns({ names }: { names: string[] }) {
  return (
    <main>
      <StaffHeading>Turnos fijos</StaffHeading>
      {names.map((name) => (
        <button key={name} type="button">
          {name}
        </button>
      ))}
    </main>
  );
}

afterEach(cleanup);

it("takes the focus of a control that a change removed", async () => {
  const { rerender } = render(<Turns names={["Ana", "Beto"]} />);
  screen.getByRole("button", { name: "Ana" }).focus();

  rerender(<Turns names={["Beto"]} />);

  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading")));
});

it("leaves the focus on a control that is still there", async () => {
  const { rerender } = render(<Turns names={["Ana", "Beto"]} />);
  const kept = screen.getByRole("button", { name: "Beto" });
  kept.focus();

  rerender(<Turns names={["Beto"]} />);
  await Promise.resolve();

  expect(document.activeElement).toBe(kept);
});
