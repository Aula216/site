"use server";

import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { deviceName } from "@/features/auth/core/device-name";
import { askForEmail, enterEmailCode } from "@/features/auth/core/email-verification";
import { sendAccountNotice } from "@/features/auth/core/mailer";
import { refuseNewPassword } from "@/features/auth/core/new-password";
import {
  currentSite,
  recallChallenge,
  rememberChallenge,
} from "@/features/auth/core/passkey-request";
import {
  beginPasskeyRegistration,
  finishPasskeyRegistration,
  removePasskey,
} from "@/features/auth/core/passkeys";
import { confirmPassword } from "@/features/auth/core/password-check";
import { invalidateOtherSessions, updateUserPassword } from "@/features/auth/core/session";
import { authenticatedAction } from "@/features/auth/protected-action";
import { UserError } from "@/lib/action";
import { isErr } from "@/lib/result";

const Password = z.string().min(1).max(255);

const PasswordChange = z.object({ current: Password, next: z.string() });

const EmailChange = z.object({ email: z.string(), password: Password });

const EmailCode = z.object({ code: z.string() });

const PasskeyAnswer = z.object({
  response: z.custom<RegistrationResponseJSON>(
    (value) => typeof (value as RegistrationResponseJSON | null)?.id === "string",
  ),
});

export const changePassword = authenticatedAction(
  PasswordChange,
  async ({ current, next }, { session, user }) => {
    await confirmPassword(user.id, current);
    const refused = await refuseNewPassword(next);
    if (refused) throw new UserError(refused);

    await updateUserPassword(user.id, next, session);
    after(() => sendAccountNotice(user.email, { kind: "password" }));
  },
);

/** Sends a code to the new address. The account keeps the old one until `confirmEmail`. */
export const requestEmailChange = authenticatedAction(
  EmailChange,
  async ({ email, password }, { user }) => {
    await confirmPassword(user.id, password);
    await askForEmail(user, email);
  },
);

export const confirmEmail = authenticatedAction(EmailCode, async ({ code }, { user }) => {
  const refused = await enterEmailCode(user.id, code);
  if (refused) throw new UserError(refused);
  after(() => sendAccountNotice(user.email, { kind: "email" }));
});

export const closeOtherSessions = authenticatedAction(z.object({}), (_, { session }) =>
  invalidateOtherSessions(session),
);

export const beginAddPasskey = authenticatedAction(
  z.object({ password: Password }),
  async ({ password }, { user }) => {
    await confirmPassword(user.id, password);

    const options = await beginPasskeyRegistration(user, await currentSite());
    await rememberChallenge(options.challenge);
    return options;
  },
);

export const finishAddPasskey = authenticatedAction(
  PasskeyAnswer,
  async ({ response }, { user }) => {
    const challenge = await recallChallenge();
    const userAgent = (await headers()).get("user-agent") ?? "";
    const name = deviceName(userAgent, response.authenticatorAttachment);

    const added = await finishPasskeyRegistration(user.id, await currentSite(), {
      challenge,
      response,
      name,
    });
    if (isErr(added)) {
      throw new UserError(
        added.error === "expired"
          ? "Pasó mucho tiempo. Inténtalo otra vez."
          : "No pudimos comprobar la llave de este dispositivo.",
      );
    }
    after(() => sendAccountNotice(user.email, { kind: "passkey", device: name }));
  },
);

export const deletePasskey = authenticatedAction(
  z.object({ id: z.string().min(1).max(2000) }),
  ({ id }, { user }) => removePasskey(user.id, id),
);
