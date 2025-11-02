"use client";

import { Dispatch, SetStateAction } from 'react';

export function SettingsDrawer({ open, onClose, wakeWord, setWakeWord, personality, setPersonality }: {
  open: boolean;
  onClose: () => void;
  wakeWord: string;
  setWakeWord: Dispatch<SetStateAction<string>>;
  personality: 'cheerful'|'calm'|'serious';
  setPersonality: Dispatch<SetStateAction<'cheerful'|'calm'|'serious'>>;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/60 flex">
      <div className="ml-auto w-full max-w-md h-full glass p-6 overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Settings</h2>
          <button onClick={onClose} className="text-white/70 hover:text-white">?</button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <label className="text-sm opacity-80">Wake word</label>
            <input value={wakeWord} onChange={e => setWakeWord(e.target.value.toLowerCase())} className="mt-2 w-full bg-transparent border border-white/15 rounded-md px-3 py-2 outline-none focus:border-hud-ring" />
            <div className="text-xs opacity-60 mt-1">Default: "hey jarvis"</div>
          </div>

          <div>
            <label className="text-sm opacity-80">Personality</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {["cheerful","calm","serious"].map(p => (
                <button key={p} onClick={() => setPersonality(p as any)} className={`px-3 py-2 rounded-md border ${personality===p ? 'border-hud-ring text-hud-ring bg-hud-ring/10' : 'border-white/15 hover:bg-white/10'}`}>{p}</button>
              ))}
            </div>
          </div>

          <div className="text-xs opacity-60">
            Cloud APIs are used if configured. Otherwise browser speech APIs are used as fallback. System automation and integrations are available in desktop app builds.
          </div>
        </div>
      </div>
    </div>
  );
}
