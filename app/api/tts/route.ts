import { NextRequest } from 'next/server';

export const runtime = 'edge';

// Optional: Stream TTS from ElevenLabs when configured. Otherwise 501.
export async function POST(req: NextRequest) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    return new Response(JSON.stringify({ error: 'TTS not configured' }), { status: 501, headers: { 'content-type': 'application/json' } });
  }
  const body = await req.json();
  const text: string = body?.text ?? '';
  const voiceId = process.env.ELEVENLABS_VOICE_ID ?? '21m00Tcm4TlvDq8ikWAM';

  const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': key,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ text, model_id: 'eleven_monolingual_v1', voice_settings: { stability: 0.4, similarity_boost: 0.8 } })
  });

  if (!resp.ok) {
    return new Response(JSON.stringify({ error: 'TTS request failed' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }

  const buf = await resp.arrayBuffer();
  return new Response(buf, { headers: { 'content-type': 'audio/mpeg' } });
}
