"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { HUDCircle } from '@components/HUDCircle';
import { Waveform } from '@components/Waveform';
import { ChatLog } from '@components/ChatLog';
import { MicButton } from '@components/MicButton';
import { SettingsDrawer } from '@components/SettingsDrawer';
import { SpeechController } from '@lib/speech';
import { EncryptedMemory } from '@lib/memory';
import { detectWakeWord } from '@lib/wakeword';
import { v4 as uuid } from 'uuid';

export default function HomePage() {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [wakeWord, setWakeWord] = useState('hey jarvis');
  const [personality, setPersonality] = useState<'cheerful'|'calm'|'serious'>('cheerful');
  const [messages, setMessages] = useState<{id:string; role:'user'|'assistant'; text:string; ts:number}[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessionId] = useState(() => uuid());

  const speech = useMemo(() => new SpeechController({ onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) }), []);
  const memory = useMemo(() => new EncryptedMemory('jarvis_chat_history'), []);
  const audioLevelRef = useRef(0);

  useEffect(() => {
    (async () => {
      const saved = await memory.load();
      if (saved) setMessages(saved);
    })();
  }, [memory]);

  useEffect(() => {
    void memory.save(messages);
  }, [messages, memory]);

  useEffect(() => {
    let stop = false;
    const run = async () => {
      for await (const evt of speech.listenStream({ continuous: true })) {
        if (stop) break;
        if (evt.type === 'volume') {
          audioLevelRef.current = evt.value;
        } else if (evt.type === 'result') {
          const text = evt.text.toLowerCase();
          if (!listening) {
            if (detectWakeWord(text, wakeWord)) {
              setListening(true);
            }
          } else {
            if (text.trim()) {
              submitUser(text.trim());
              setListening(false);
            }
          }
        }
      }
    };
    run();
    return () => {
      stop = true;
      speech.stopListening();
    };
  }, [speech, listening, wakeWord]);

  const submitUser = async (text: string) => {
    const u = { id: uuid(), role: 'user' as const, text, ts: Date.now() };
    setMessages(prev => [...prev, u]);

    const sysTone = personality === 'cheerful' ? 'caring, witty, upbeat' : personality === 'calm' ? 'calm, supportive, composed' : 'confident, concise, serious';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          system: `You are Jarvis, a ${sysTone} assistant. Keep answers brief.`,
          messages: [...messages, u].map(m => ({ role: m.role, content: m.text }))
        })
      });
      const data = await res.json();
      const a = { id: uuid(), role: 'assistant' as const, text: data.text ?? 'I am here.', ts: Date.now() };
      setMessages(prev => [...prev, a]);

      await speech.speak(a.text, { voicePreference: personality });
    } catch (e) {
      const a = { id: uuid(), role: 'assistant' as const, text: 'I am here.', ts: Date.now() };
      setMessages(prev => [...prev, a]);
      await speech.speak(a.text, { voicePreference: personality });
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 gap-6">
      <div className="w-full max-w-6xl grid grid-cols-1 xl:grid-cols-[520px_minmax(0,1fr)] gap-6">
        <section className="glass rounded-3xl p-6 flex flex-col items-center justify-center">
          <HUDCircle listening={listening} speaking={speaking} levelRef={audioLevelRef} />
          <div className="mt-6 w-full flex items-center justify-center">
            <Waveform levelRef={audioLevelRef} speaking={speaking} />
          </div>
          <div className="mt-6 flex items-center gap-3">
            <MicButton active={listening} onToggle={() => setListening(v => !v)} />
            <button className="px-3 py-2 text-sm rounded-md border border-white/15 hover:bg-white/10" onClick={() => setDrawerOpen(true)}>Settings</button>
          </div>
        </section>
        <section className="glass rounded-3xl p-6 overflow-hidden flex flex-col">
          <ChatLog messages={messages} />
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget as HTMLFormElement); const t = String(f.get('q')||''); if (t.trim()) { (e.currentTarget as HTMLFormElement).reset(); submitUser(t.trim()); } }}>
            <input name="q" placeholder="Type to chat? or say ?Hey Jarvis?" className="flex-1 bg-transparent border border-white/15 rounded-md px-3 py-2 outline-none focus:border-hud-ring" />
            <button type="submit" className="px-4 py-2 rounded-md bg-hud-ring/20 border border-hud-ring text-hud-ring hover:bg-hud-ring/30">Send</button>
          </form>
        </section>
      </div>

      <SettingsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} wakeWord={wakeWord} setWakeWord={setWakeWord} personality={personality} setPersonality={setPersonality} />
    </main>
  );
}
