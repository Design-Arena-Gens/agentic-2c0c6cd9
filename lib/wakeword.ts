export function normalizeText(t: string) {
  return t.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function detectWakeWord(text: string, wakeWord: string): boolean {
  const a = normalizeText(text);
  const b = normalizeText(wakeWord);
  if (a.includes(b)) return true;
  // simple fuzzy variants
  const variants = [b.replace(/\bhey\b/, ''), b.replace(/\bjarvis\b/, '').trim()].filter(Boolean);
  return variants.some(v => v && a.includes(v));
}
