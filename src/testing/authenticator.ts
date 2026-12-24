import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { isoCBOR } from "@simplewebauthn/server/helpers";

const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest();
const base64url = (data: Uint8Array) => Buffer.from(data).toString("base64url");

/** Present, verified by a finger or a PIN, and in the first message also carrying the new key. */
const VERIFIED = 0x05;
const WITH_KEY = 0x40;

/** A device that holds one passkey and signs what a page on `origin` asks. */
export function createAuthenticator(origin: string) {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const { x, y } = publicKey.export({ format: "jwk" });
  const id = randomBytes(16);
  const siteHash = sha256(new URL(origin).hostname);

  const clientData = (type: string, challenge: string) =>
    Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

  const credential = {
    id: base64url(id),
    rawId: base64url(id),
    type: "public-key",
    clientExtensionResults: {},
  } as const;

  return {
    id: credential.id,

    register(challenge: string): RegistrationResponseJSON {
      // COSE names of an ES256 key: kind, algorithm, curve and the two coordinates.
      const coseKey = isoCBOR.encode(
        new Map<number, number | Uint8Array>([
          [1, 2],
          [3, -7],
          [-1, 1],
          [-2, new Uint8Array(Buffer.from(x!, "base64url"))],
          [-3, new Uint8Array(Buffer.from(y!, "base64url"))],
        ]),
      );
      const authData = Buffer.concat([
        siteHash,
        Buffer.from([VERIFIED | WITH_KEY]),
        Buffer.alloc(4), // Counter.
        Buffer.alloc(16), // Model of the device, which nobody asked for.
        Buffer.from([0, id.length]),
        id,
        coseKey,
      ]);
      const attestation = isoCBOR.encode(
        new Map<string, unknown>([
          ["fmt", "none"],
          ["attStmt", new Map()],
          ["authData", new Uint8Array(authData)],
        ]) as Parameters<typeof isoCBOR.encode>[0],
      );

      return {
        ...credential,
        response: {
          clientDataJSON: base64url(clientData("webauthn.create", challenge)),
          attestationObject: base64url(attestation),
          transports: ["internal"],
        },
      };
    },

    signIn(challenge: string): AuthenticationResponseJSON {
      const data = clientData("webauthn.get", challenge);
      const authData = Buffer.concat([siteHash, Buffer.from([VERIFIED]), Buffer.alloc(4)]);
      const signature = sign("sha256", Buffer.concat([authData, sha256(data)]), privateKey);

      return {
        ...credential,
        response: {
          clientDataJSON: base64url(data),
          authenticatorData: base64url(authData),
          signature: base64url(signature),
        },
      };
    },
  };
}
