import { NextRequest } from 'next/server';
import OpenAI from 'openai';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({} as any));
  const messages = (body?.messages ?? []) as { role: 'user'|'assistant'|'system'; content: string }[];
  const system = body?.system as string | undefined;
  const sessionId = body?.sessionId as string | undefined;

  const key = process.env.OPENAI_API_KEY;
  if (key) {
    try {
      const openai = new OpenAI({ apiKey: key });
      const resp = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
        temperature: 0.7,
        messages: [system ? { role: 'system', content: system } : undefined, ...messages].filter(Boolean) as any
      });
      const text = resp.choices[0]?.message?.content ?? 'Okay.';
      return new Response(JSON.stringify({ text, sessionId }), { headers: { 'content-type': 'application/json' } });
    } catch (e) {
      // fall through to local
    }
  }

  // Local fallback: very small heuristic responder
  const last = messages[messages.length - 1]?.content ?? '';
  const lower = last.toLowerCase();
  let reply = 'Okay.';
  if (/(hello|hi|hey)/.test(lower)) reply = 'Hello! How can I help?';
  else if (/time/.test(lower)) reply = `It is ${new Date().toLocaleTimeString()}.`;
  else if (/date|day/.test(lower)) reply = `Today is ${new Date().toLocaleDateString()}.`;
  else if (/your name|who are you/.test(lower)) reply = 'I am Jarvis, your companion assistant.';
  else if (/joke/.test(lower)) reply = 'Why did the developer go broke? Because he used up all his cache!';
  else if (/open (.+)/.test(lower)) reply = 'On the web version, I cannot open local apps.';

  return new Response(JSON.stringify({ text: reply, sessionId }), { headers: { 'content-type': 'application/json' } });
}
