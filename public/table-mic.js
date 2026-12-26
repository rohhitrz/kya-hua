// Turns microphone audio (the page asks for 16 kHz) into 100 ms blocks of 16-bit samples.
class TableMic extends AudioWorkletProcessor {
  block = new Int16Array(1600);
  filled = 0;
  process([input]) {
    if (!input.length) return true;
    for (let i = 0; i < input[0].length; i++) {
      let sum = 0;
      for (const channel of input) sum += channel[i];
      const s = Math.max(-1, Math.min(1, sum / input.length));
      this.block[this.filled++] = s * 0x7fff;
      if (this.filled === this.block.length) {
        this.port.postMessage(this.block, [this.block.buffer]);
        this.block = new Int16Array(1600);
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("table-mic", TableMic);
