/** Small synthesised effects, so there are no audio files to license or download. */
export type Effect = "play" | "bomb" | "turn" | "win" | "deal";

const NOTES: Record<Effect, [frequency: number, at: number, length: number][]> = {
  play: [[320, 0, 0.07]],
  bomb: [[110, 0, 0.3], [70, 0.08, 0.35]],
  turn: [[660, 0, 0.1], [880, 0.1, 0.14]],
  win: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.35]],
  deal: [[420, 0, 0.04], [460, 0.07, 0.04], [500, 0.14, 0.04]],
};

const BUZZ: Partial<Record<Effect, number[]>> = { play: [12], bomb: [60, 40, 90], turn: [30] };

let audio: AudioContext | null = null;

export function effect(name: Effect, soundOn: boolean): void {
  const pattern = BUZZ[name];
  if (pattern && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    for (const [frequency, at, length] of NOTES[name]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + at;
      osc.type = name === "bomb" ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + length);
    }
  } catch {
    // Audio is a nicety; ignore devices that refuse it.
  }
}
