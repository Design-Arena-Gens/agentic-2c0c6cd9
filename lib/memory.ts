import { get, set } from 'idb-keyval';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

async function deriveKey(pass: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', textEncoder.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

function getOrCreatePassphrase(): string {
  const k = localStorage.getItem('jarvis_local_key');
  if (k) return k;
  const newKey = crypto.randomUUID() + crypto.randomUUID();
  localStorage.setItem('jarvis_local_key', newKey);
  return newKey;
}

export class EncryptedMemory<T = unknown> {
  constructor(private storeKey: string) {}

  async save(value: T): Promise<void> {
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(getOrCreatePassphrase(), salt);
      const data = textEncoder.encode(JSON.stringify(value));
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
      await set(this.storeKey, { cipher: new Uint8Array(cipher), iv, salt });
    } catch (e) {
      // as a fallback, store plaintext (still local)
      await set(this.storeKey, { plaintext: value, fallback: true });
    }
  }

  async load(): Promise<T | null> {
    const payload: any = await get(this.storeKey);
    if (!payload) return null;

    if (payload.fallback) return payload.plaintext ?? null;
    try {
      const { cipher, iv, salt } = payload as { cipher: Uint8Array; iv: Uint8Array; salt: Uint8Array };
      const key = await deriveKey(getOrCreatePassphrase(), salt);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
      return JSON.parse(textDecoder.decode(new Uint8Array(plain)));
    } catch {
      return null;
    }
  }
}
