// Turns microphone audio into 100 ms blocks of 16-bit samples at 16 kHz.
const RATE = 16000;
const STEP = sampleRate / RATE; // microphone samples per 16 kHz sample
const WIDTH = Math.max(1, STEP); // a headset at 8 kHz has nothing above 4 kHz to keep
const REACH = Math.ceil(16 * WIDTH);
const FINE = 64; // filter points per microphone sample

/** Low-pass filter (windowed sinc): without it, sounds above 8 kHz fold back into the speech. */
const filter = Float32Array.from({ length: REACH * FINE + 1 }, (_, i) => {
  const d = i / FINE;
  const x = (Math.PI * d * 0.92) / WIDTH;
  return ((x ? Math.sin(x) / x : 1) * 0.92 * (0.5 + 0.5 * Math.cos((Math.PI * d) / REACH))) / WIDTH;
});

class TableMic extends AudioWorkletProcessor {
  block = new Int16Array(1600);
  filled = 0;
  heard = new Float32Array(2 * REACH + 4096); // only used when the microphone is not at 16 kHz
  count = 0;
  next = REACH;

  process([input]) {
    if (!input.length) return true;
    for (let i = 0; i < input[0].length; i++) {
      let sum = 0;
      for (const channel of input) sum += channel[i];
      const s = sum / input.length;
      if (STEP === 1) this.put(s);
      else this.heard[this.count++] = s;
    }
    if (STEP !== 1) this.resample();
    return true;
  }

  resample() {
    const { heard } = this;
    for (; this.next + REACH < this.count; this.next += STEP) {
      let s = 0;
      for (let i = Math.ceil(this.next - REACH); i <= this.next + REACH; i++)
        s += heard[i] * filter[Math.round(Math.abs(i - this.next) * FINE)];
      this.put(s);
    }
    const used = Math.floor(this.next) - REACH;
    heard.copyWithin(0, used, this.count);
    this.count -= used;
    this.next -= used;
  }

  put(s) {
    this.block[this.filled++] = Math.max(-1, Math.min(1, s)) * 0x7fff;
    if (this.filled < this.block.length) return;
    this.port.postMessage(this.block, [this.block.buffer]);
    this.block = new Int16Array(1600);
    this.filled = 0;
  }
}
registerProcessor("table-mic", TableMic);
