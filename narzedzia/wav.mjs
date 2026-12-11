// Zapis próbek do pliku WAV (16-bit PCM, mono). Narzędzie testów: fałszywy mikrofon Chromium.
import { writeFileSync } from "node:fs";

export function wav(probki, fs) {
  const dane = Buffer.alloc(44 + probki.length * 2);
  dane.write("RIFF", 0);
  dane.writeUInt32LE(36 + probki.length * 2, 4);
  dane.write("WAVE", 8);
  dane.write("fmt ", 12);
  dane.writeUInt32LE(16, 16);
  dane.writeUInt16LE(1, 20);
  dane.writeUInt16LE(1, 22);
  dane.writeUInt32LE(fs, 24);
  dane.writeUInt32LE(fs * 2, 28);
  dane.writeUInt16LE(2, 32);
  dane.writeUInt16LE(16, 34);
  dane.write("data", 36);
  dane.writeUInt32LE(probki.length * 2, 40);
  for (let i = 0; i < probki.length; i++) dane.writeInt16LE(Math.round(Math.max(-1, Math.min(1, probki[i])) * 32767), 44 + i * 2);
  return dane;
}

export function zapiszWav(sciezka, probki, fs) {
  writeFileSync(sciezka, wav(probki, fs));
}
