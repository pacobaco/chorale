"use client";
import { detectPitch, hzToMidi } from "./pitch";

/** Microphone pitch tracker using the YIN detector. Calls onPitch ~60×/s with a MIDI value or null. */
export class Mic {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private raf = 0;
  async start(ctx: AudioContext, onPitch: (midi: number | null, clarity: number) => void) {
    this.ctx = ctx;
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
    });
    const src = ctx.createMediaStreamSource(this.stream);
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      const r = detectPitch(buf, ctx.sampleRate, 0.15);
      if (r && r.hz > 55 && r.hz < 700 && r.clarity > 0.8) onPitch(hzToMidi(r.hz), r.clarity);
      else onPitch(null, 0);
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
