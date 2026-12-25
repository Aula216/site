const SIGNALS = {
  /** The book is fine: one short high tone. */
  ok: { tones: [1320], vibration: [40] },
  /** The book needs a look: two low tones, told apart without looking at the phone. */
  attention: { tones: [330, 330], vibration: [90, 60, 90] },
};

const TONE_SECONDS = 0.09;
const GAP_SECONDS = 0.06;
const VOLUME = 0.2;

let audio: AudioContext | null = null;

/** Browsers allow sound only from a press, so the button that opens the camera calls this. */
export function allowScanSound() {
  audio ??= new AudioContext();
  void audio.resume();
}

/** Tells the person who holds the phone how a scan went. An iPhone has the sound only. */
export function signalScan(result: keyof typeof SIGNALS) {
  const { tones, vibration } = SIGNALS[result];
  navigator.vibrate?.(vibration);
  if (audio?.state !== "running") return;

  let start = audio.currentTime;
  for (const frequency of tones) {
    const tone = new OscillatorNode(audio, { frequency });
    tone.connect(new GainNode(audio, { gain: VOLUME })).connect(audio.destination);
    tone.start(start);
    tone.stop(start + TONE_SECONDS);
    start += TONE_SECONDS + GAP_SECONDS;
  }
}
