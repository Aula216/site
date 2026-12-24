import { sendSignal } from "@simplewebauthn/browser";

/** Asks the device to stop offering a passkey the site no longer takes. Few browsers can yet. */
export async function forgetPasskey(credentialID: string): Promise<void> {
  const signal = {
    signalName: "unknownCredential",
    rpID: location.hostname,
    credentialID,
  } as const;
  await sendSignal(signal).catch(() => undefined);
}
