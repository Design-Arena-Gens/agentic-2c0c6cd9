"use client";

export function MicButton({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} className={`h-12 px-5 rounded-full border flex items-center gap-2 ${active ? 'border-hud-ring text-hud-ring bg-hud-ring/10' : 'border-white/15 hover:bg-white/10'}`}>
      <span className="i">???</span>
      <span>{active ? 'Stop' : 'Listen'}</span>
    </button>
  );
}
