const RATE = 16_000;

/** Any audio the browser can read -> 16 kHz mono 16-bit PCM, which Saaras Realtime needs. */
export async function toPcm(file: Blob): Promise<{ pcm: Blob; seconds: number }> {
  const ctx = new OfflineAudioContext(1, 1, RATE);
  let audio: AudioBuffer;
  try {
    audio = await ctx.decodeAudioData(await file.arrayBuffer()); // also resamples to RATE
  } catch {
    throw new Error("This browser can't read that audio file. Try an m4a, mp3 or wav.");
  }
  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
  const out = new DataView(new ArrayBuffer(audio.length * 2));
  for (let i = 0; i < audio.length; i++) {
    let sum = 0;
    for (const c of channels) sum += c[i];
    const s = Math.max(-1, Math.min(1, sum / channels.length));
    out.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return { pcm: new Blob([out.buffer]), seconds: audio.duration };
}
