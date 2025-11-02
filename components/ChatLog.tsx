"use client";

export function ChatLog({ messages }: { messages: { id: string; role: 'user'|'assistant'; text: string; ts: number; }[] }) {
  return (
    <div className="flex-1 min-h-[400px] max-h-[600px] overflow-y-auto pr-2">
      <ul className="space-y-3">
        {messages.map(m => (
          <li key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-3 py-2 rounded-lg border ${m.role==='user' ? 'bg-hud-ring/10 border-hud-ring text-hud-ring' : 'glass border-white/10 text-white'}`}>
              <div className="text-xs opacity-60 mb-1">{m.role === 'user' ? 'You' : 'Jarvis'}</div>
              <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
