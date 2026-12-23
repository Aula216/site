// @vitest-environment happy-dom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { toast, Toaster } from "./toast";

afterEach(cleanup);

it("runs the action once and closes", async () => {
  const undo = vi.fn();
  render(<Toaster />);
  act(() =>
    toast({
      title: "Devuelto",
      action: { label: "Deshacer", description: "Deshacer la devolución", onPress: undo },
    }),
  );

  fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));

  expect(undo).toHaveBeenCalledOnce();
  await waitFor(() => expect(screen.queryByText("Devuelto")).toBeNull());
});

it("shows only the newest, for its own time on screen", async () => {
  render(<Toaster />);
  act(() => toast({ title: "Primero", duration: 20 }));
  act(() => toast({ title: "Segundo", duration: 60_000 }));

  await new Promise((resolve) => setTimeout(resolve, 60));

  expect(screen.queryByText("Primero")).toBeNull();
  expect(screen.getByText("Segundo")).toBeTruthy();
});
