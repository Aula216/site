import { afterEach, describe, expect, it, vi } from "vitest";
import { sendPasswordResetEmail, sendVerificationEmail } from "./mailer";

const from = { name: "Biblioteca 216", email: "biblioteca216@rising.sh" };

function fakeSender() {
  return { send: vi.fn(async (_message: unknown) => ({ messageId: "id" })) };
}

afterEach(() => vi.restoreAllMocks());

describe("mailer", () => {
  it("sends each code from the library's address in production, and never logs it", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const sender = fakeSender();

    await sendVerificationEmail("a@b.pe", "123456", { sender, production: true });
    await sendPasswordResetEmail("a@b.pe", "654321", { sender, production: true });

    expect(sender.send.mock.calls).toEqual([
      [
        {
          from,
          to: "a@b.pe",
          subject: "123456 · Tu código de verificación",
          text: expect.stringContaining(
            "Tu código de verificación es 123456. Expira en 10 minutos.",
          ),
          html: expect.stringContaining("123456"),
        },
      ],
      [
        {
          from,
          to: "a@b.pe",
          subject: "654321 · Restablece tu contraseña",
          text: expect.stringContaining("la contraseña es 654321. Expira en 10 minutos."),
          html: expect.stringContaining("654321"),
        },
      ],
    ]);
    expect(log).not.toHaveBeenCalled();
  });

  it("logs the code and sends nothing outside production", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const sender = fakeSender();

    await sendVerificationEmail("a@b.pe", "123456", { sender, production: false });

    expect(log).toHaveBeenCalledWith(expect.stringContaining("123456"));
    expect(sender.send).not.toHaveBeenCalled();
  });

  it("passes on a refusal, so the caller can undo the sign-up", async () => {
    const sender = fakeSender();
    sender.send.mockRejectedValueOnce(new Error("recipient suppressed"));

    await expect(
      sendVerificationEmail("a@b.pe", "123456", { sender, production: true }),
    ).rejects.toThrow("recipient suppressed");
  });
});
