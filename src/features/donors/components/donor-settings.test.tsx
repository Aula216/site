// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as Actions from "../actions";
import { DonorSettings } from "./donor-settings";

const mocks = vi.hoisted(() => ({
  createDonor: vi.fn<typeof Actions.createDonor>(),
  updateDonor: vi.fn<typeof Actions.updateDonor>(),
  refresh: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("../actions", () => ({
  createDonor: mocks.createDonor,
  updateDonor: mocks.updateDonor,
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("@/components/ui/toast", () => ({ toast: mocks.toast }));

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
});
afterEach(cleanup);

it("shows a refused donor inside the form and keeps the name", async () => {
  mocks.createDonor.mockResolvedValue({
    ok: false,
    error: { code: "failed", message: "Ya existe un donante con ese nombre." },
  });
  render(<DonorSettings donors={[]} />);

  fireEvent.click(screen.getByRole("button", { name: "Agregar donante" }));
  fireEvent.change(screen.getByLabelText(/^Nombre/), { target: { value: "Rosa" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  expect((await screen.findByRole("alert")).textContent).toContain("Ya existe un donante");
  expect((screen.getByLabelText(/^Nombre/) as HTMLInputElement).value).toBe("Rosa");
  expect(mocks.toast).not.toHaveBeenCalled();
});
