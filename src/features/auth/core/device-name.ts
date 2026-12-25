/** In order: an iPhone also says Mac OS X, and Android also says Linux. */
const DEVICES: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/CrOS/, "Chromebook"],
  [/Windows/, "Windows"],
  [/Mac OS X/, "Mac"],
  [/Linux/, "Linux"],
];

/**
 * What a person would call the thing that holds their passkey. A `cross-platform` one is not the
 * device the page is open on: a phone that read a QR code, or a USB key.
 */
export function deviceName(userAgent: string, attachment: string | undefined): string {
  if (attachment === "cross-platform") return "Otro celular o llave USB";
  return DEVICES.find(([pattern]) => pattern.test(userAgent))?.[1] ?? "Otro dispositivo";
}
