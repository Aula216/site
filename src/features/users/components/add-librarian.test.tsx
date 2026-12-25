// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Actions from "../actions";
import type { User } from "../types";
import { AddLibrarian } from "./add-librarian";

const mocks = vi.hoisted(() => ({
  addLibrarian: vi.fn<typeof Actions.addLibrarian>(),
  updateUserRole: vi.fn<typeof Actions.updateUserRole>(),
  refresh: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("../actions", () => ({
  addLibrarian: mocks.addLibrarian,
  updateUserRole: mocks.updateUserRole,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("@/components/ui/toast", () => ({ toast: mocks.toast }));

const person = (id: string, name: string, change: Partial<User> = {}): User => ({
  id,
  name,
  email: `${id}@unmsm.edu.pe`,
  claimed: true,
  emailVerified: true,
  role: "user",
  suspendedAt: null,
  createdAt: new Date(),
  ...change,
});
const users = [
  person("ana", "Ana Ríos"),
  person("beto", "Beto Ríos", { role: "librarian" }),
  person("carla", "Carla Ríos", { suspendedAt: new Date() }),
];

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.addLibrarian.mockResolvedValue({ ok: true, value: undefined });
  mocks.updateUserRole.mockResolvedValue({ ok: true, value: undefined });
  render(<AddLibrarian users={users} />);
  press("Agregar bibliotecario");
});
afterEach(cleanup);

describe("AddLibrarian", () => {
  it("makes a librarian of a reader who already has an account", async () => {
    type(/^¿Quién es/, "rios");
    press(/Ana Ríos/);
    press("Hacer bibliotecario");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.updateUserRole).toHaveBeenCalledWith({ userId: "ana", newRole: "librarian" });
    expect(mocks.addLibrarian).not.toHaveBeenCalled();
  });

  it("says why a librarian or a suspended person cannot be picked", () => {
    type(/^¿Quién es/, "rios");

    expect(screen.getByText("Ya es bibliotecario")).toBeTruthy();
    expect(screen.getByText("Su cuenta está suspendida")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Beto|Carla/ })).toBeNull();
  });

  it("adds somebody without an account under the name that was searched", async () => {
    type(/^¿Quién es/, "Diego Paz");
    press("Persona nueva");
    press("Agregar");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.addLibrarian).toHaveBeenCalledWith({ name: "Diego Paz", email: "" });
  });

  it("leads to the account when the address of a new person already has one", () => {
    type(/^¿Quién es/, "Anita");
    press("Persona nueva");
    type(/^Correo/, "ANA@unmsm.edu.pe");
    press("Agregar");

    expect(screen.getByRole("button", { name: /Ana Ríos/ })).toBeTruthy();
    expect(mocks.addLibrarian).not.toHaveBeenCalled();
  });
});
