// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Actions from "../actions";
import type { User } from "../types";
import { UserRoles } from "./user-roles";

const mocks = vi.hoisted(() => ({
  updateUserRole: vi.fn<typeof Actions.updateUserRole>(),
  setUserSuspended: vi.fn<typeof Actions.setUserSuspended>(),
  refresh: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("../actions", () => ({
  updateUserRole: mocks.updateUserRole,
  setUserSuspended: mocks.setUserSuspended,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("@/components/ui/toast", () => ({ toast: mocks.toast }));

const person = (id: string, name: string): User => ({
  id,
  name,
  email: `${id}@unmsm.edu.pe`,
  claimed: true,
  emailVerified: true,
  role: "user",
  suspendedAt: null,
  createdAt: new Date(),
});
const users = [person("ana", "Ana"), person("beto", "Beto")];

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
});
afterEach(cleanup);

/** Opens the row of a person and gives the queries of the window it shows. */
function openPerson(name: string) {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(name) }));
  return within(screen.getByRole("dialog", { name }));
}

describe("UserRoles", () => {
  it("keeps the window open with the reason when a role change is refused", async () => {
    mocks.updateUserRole.mockResolvedValue({
      ok: false,
      error: { code: "forbidden", message: "No puedes cambiar ese rol." },
    });
    render(<UserRoles users={users} selfId="root" />);

    const dialog = openPerson("Beto");
    fireEvent.change(dialog.getByLabelText("Rol"), { target: { value: "librarian" } });
    fireEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    const alert = await dialog.findByRole("alert");
    expect(alert.textContent).toContain("No puedes cambiar ese rol.");
    expect(mocks.updateUserRole).toHaveBeenCalledWith({ userId: "beto", newRole: "librarian" });
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it("offers to reactivate a suspended person and keeps their role in view", async () => {
    mocks.setUserSuspended.mockResolvedValue({ ok: true, value: undefined });
    const beto: User = { ...users[1], role: "librarian", suspendedAt: new Date() };
    render(<UserRoles users={[users[0], beto]} selfId="root" />);

    const dialog = openPerson("Beto");
    expect((dialog.getByLabelText("Rol") as unknown as HTMLSelectElement).value).toBe("librarian");
    fireEvent.click(dialog.getByRole("button", { name: "Reactivar cuenta" }));

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
    expect(mocks.setUserSuspended).toHaveBeenCalledWith({ userId: "beto", suspended: false });
  });
});
