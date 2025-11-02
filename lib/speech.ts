export type ListenEvent =
  | { type: 'volume'; value: number }
  | { type: 'result'; text: string };

export class SpeechController {
  private recognition: SpeechRecognition | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private speakingUtterance: SpeechSynthesisUtterance | null = null;
  private stopVol: (() => void) | null = null;

  constructor(private hooks: { onStart?: () => void; onEnd?: () => void } = {}) {}

  private ensureAnalyzer = async () => {
    if (this.analyser) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 512;
    this.micSource = this.audioCtx.createMediaStreamSource(stream);
    this.micSource.connect(this.analyser);
  };

  async *listenStream(opts: { continuous?: boolean } = {}): AsyncGenerator<ListenEvent> {
    await this.ensureAnalyzer();

    const volBuffer = new Uint8Array(this.analyser!.frequencyBinCount);
    let running = true;
    const volLoop = async (emit: (ev: ListenEvent) => void) => {
      while (running) {
        this.analyser!.getByteFrequencyData(volBuffer);
        const avg = volBuffer.reduce((a, b) => a + b, 0) / volBuffer.length;
        emit({ type: 'volume', value: Math.min(1, avg / 200) });
        await new Promise(r => setTimeout(r, 50));
      }
    };

    // Browser SpeechRecognition fallback detection
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) {
      // yield only volume events; no STT in this fallback
      let listener: (ev: ListenEvent) => void = () => {};
      const p = volLoop(ev => listener(ev));
      try {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        for await (const _ of (async function* () { /* noop */ })()) {
          /* keep open */
        }
      } finally {
        running = false; await p;
      }
      return;
    }

    this.recognition = new SR();
    this.recognition.continuous = opts.continuous ?? true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    let resolver: ((value: ListenEvent) => void) | null = null;
    const queue: ListenEvent[] = [];
    const emit = (ev: ListenEvent) => {
      if (resolver) { const r = resolver; resolver = null; r(ev); } else { queue.push(ev); }
    };

    this.recognition.onresult = (e: SpeechRecognitionEvent) => {
      let latest = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) latest = res[0].transcript;
      }
      if (latest) emit({ type: 'result', text: latest });
    };

    this.recognition.onstart = () => { /* started */ };
    this.recognition.onerror = () => { /* ignore */ };
    this.recognition.onend = () => { if (opts.continuous) this.recognition?.start(); };
    this.recognition.start();

    this.stopVol = () => { running = false; };
    void volLoop(emit);

    try {
      while (true) {
        if (queue.length) {
          yield queue.shift()!;
        } else {
          yield await new Promise<ListenEvent>(r => { resolver = r; });
        }
      }
    } finally {
      this.stopListening();
    }
  }

  stopListening() {
    try { this.stopVol?.(); } catch {}
    try { this.recognition?.stop(); } catch {}
  }

  async speak(text: string, opts: { voicePreference?: 'cheerful'|'calm'|'serious' } = {}) {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (this.speakingUtterance) { try { synth.cancel(); } catch {} }
    const u = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const female = voices.find(v => /female|en-US|en-GB/i.test(v.name+v.lang)) || voices[0];
    u.voice = female ?? null;
    u.rate = opts.voicePreference === 'serious' ? 0.95 : opts.voicePreference === 'cheerful' ? 1.08 : 1.0;
    u.pitch = opts.voicePreference === 'serious' ? 0.9 : opts.voicePreference === 'cheerful' ? 1.1 : 1.0;
    u.onstart = () => this.hooks.onStart?.();
    u.onend = () => this.hooks.onEnd?.();
    this.speakingUtterance = u;
    synth.speak(u);
  }
}

declare global {
  interface Window { webkitSpeechRecognition?: any }
  interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start(): void;
    stop(): void;
    onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
    onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
    onend: ((this: SpeechRecognition, ev: Event) => any) | null;
    onerror: ((this: SpeechRecognition, ev: Event) => any) | null;
  }
  interface SpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: SpeechRecognitionResultList;
  }
}
