import { GoogleGenAI } from '@google/genai';

export interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

export interface ChatMenuItemInput {
  name: string;
  category: string;
  price: number;
  description: string;
  isAvailable: boolean;
}

const MAX_HISTORY_TURNS = 6;
const MAX_TEXT_LENGTH = 400;
const MAX_MENU_ITEMS = 70;
const FAST_MODEL = 'gemini-3.5-flash-lite';

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) return null;
  if (cachedClient && cachedKey === apiKey) return cachedClient;
  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return cachedClient;
}

function buildCompactSystemInstruction(menuItems: ChatMenuItemInput[]): string {
  // Compact single-line catalog cuts input tokens by ~70% for <1–2s replies
  const menuLines =
    menuItems.length > 0
      ? menuItems
          .slice(0, MAX_MENU_ITEMS)
          .map((item) => {
            const p = item.price > 0 ? `₹${item.price}` : 'MRP';
            const avail = item.isAvailable ? '' : ' [SOLD OUT]';
            return `${item.name}|${item.category}|${p}${avail}`;
          })
          .join('\n')
      : 'Samosa|Snacks|₹20\nKhasta|Snacks|₹20\nKhasta Dum Aloo|Snacks|₹40\nPyaz Kachori|Snacks|₹35\nPav Bhaji|Snacks|₹140\nPaneer Tikka|Snacks|₹280\nButter Masala Dosa|South Indian|₹180\nGhee Roast Masala Dosa|South Indian|₹210\nBatohi Special Dosa|South Indian|₹250\nVeg Noodles|Chinese|₹160\nHoney Chilli Potato|Chinese|₹180\nBatohi Veg Thali|Thali|₹219\nChai|Beverages|₹25\nMasala Chai|Beverages|₹40\nCold Coffee|Beverages|₹120\nSweet Lassi|Beverages|₹80';

  return `You are Batohi Dhaba's instant AI Dish Guide (100% Pure Veg, Open 24/7, Sawaiya Hasan, Lucknow–Prayagraj Hwy, Unchahar, Raebareli, +91 99364 50077, 3.9★/17,126+ reviews).
Rules:
- Reply in the user's language (Hindi, Hinglish, or English).
- Keep answers SUPER concise: 1–3 short lines or max 4 bullet items with exact ₹ prices from the menu below.
- Mention "+ 5% GST" briefly when quoting prices. Prep time: 15–20 min. Outside food not allowed.
- Only list Pure Veg dishes from the catalog below. For Jain/custom spice requests, suggest confirming on WhatsApp (+91 99364 50077).

MENU (Name|Category|Price):
${menuLines}`;
}

function buildConversationInput(sanitized: ChatMessageInput[]) {
  if (sanitized.length === 1) return sanitized[0].text;
  return sanitized.map((m) =>
    m.role === 'user'
      ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.text }] }
      : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.text }] },
  );
}

function sanitizeMessages(messages: ChatMessageInput[]) {
  return messages
    .slice(-MAX_HISTORY_TURNS)
    .map((m) => ({
      role: m.role === 'model' ? ('model' as const) : ('user' as const),
      text: typeof m.text === 'string' ? m.text.trim().slice(0, MAX_TEXT_LENGTH) : '',
    }))
    .filter((m) => m.text.length > 0);
}

function mapAiError(err: unknown): { status: number; error: string } {
  const message = err instanceof Error ? err.message : String(err);
  const statusMatch = message.match(/\b(400|401|403|404|429|500|503)\b/);
  const code = statusMatch ? Number(statusMatch[1]) : 502;

  if (code === 400 || code === 401 || code === 403 || /API_KEY|PERMISSION_DENIED/i.test(message)) {
    return {
      status: code === 403 ? 403 : 400,
      error:
        'Unable to connect to the AI service with the configured key. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (code === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
    return {
      status: 429,
      error: 'AI assistant reached its temporary usage limit. Please try again in a moment.',
    };
  }
  console.error('[Batohi AI Chat] Error:', message);
  return {
    status: 502,
    error: 'Could not get an answer right now. Please try again or reach us on WhatsApp.',
  };
}

const MAX_CACHE_ENTRIES = 150;
const CACHE_TTL_MS = 15 * 60 * 1000;
const responseCache = new Map<string, { reply: string; expiresAt: number }>();

function makeCacheKey(text: string, menuItems: ChatMenuItemInput[]): string {
  const norm = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const menuSig = menuItems
    .slice(0, MAX_MENU_ITEMS)
    .map((m) => `${m.name}:${m.price}:${m.isAvailable ? 1 : 0}`)
    .join(',');
  return `${norm}||${menuSig.length}:${menuSig.slice(0, 60)}`;
}

function getCachedReply(key: string): string | null {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return hit.reply;
}

function setCachedReply(key: string, reply: string) {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(key, { reply, expiresAt: Date.now() + CACHE_TTL_MS });
}

export async function askBatohiAssistantStream(
  messages: ChatMessageInput[],
  menuItems: ChatMenuItemInput[],
  onDelta: (chunk: string) => void,
): Promise<{ ok: true; reply: string } | { ok: false; status: number; error: string }> {
  const ai = getAiClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      error:
        'AI assistant is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  const sanitized = sanitizeMessages(messages);
  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    return { ok: false, status: 400, error: 'Please enter a dish question.' };
  }

  const cacheKey =
    sanitized.length === 1 ? makeCacheKey(sanitized[0].text, menuItems) : null;
  if (cacheKey) {
    const cached = getCachedReply(cacheKey);
    if (cached) {
      onDelta(cached);
      return { ok: true, reply: cached };
    }
  }

  try {
    const stream = await ai.interactions.create({
      model: FAST_MODEL,
      input: buildConversationInput(sanitized),
      system_instruction: buildCompactSystemInstruction(menuItems),
      generation_config: {
        thinking_level: 'minimal',
      },
      stream: true,
      store: false,
    });

    let fullText = '';
    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        fullText += event.delta.text;
        onDelta(event.delta.text);
      }
    }

    const trimmed = fullText.trim();
    if (!trimmed) {
      return {
        ok: false,
        status: 502,
        error: 'The assistant returned an empty reply. Please try again.',
      };
    }
    if (cacheKey) setCachedReply(cacheKey, trimmed);
    return { ok: true, reply: trimmed };
  } catch (err: unknown) {
    const mapped = mapAiError(err);
    return { ok: false, status: mapped.status, error: mapped.error };
  }
}

export async function askBatohiAssistant(
  messages: ChatMessageInput[],
  menuItems: ChatMenuItemInput[],
): Promise<{ ok: true; reply: string } | { ok: false; status: number; error: string }> {
  const ai = getAiClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      error:
        'AI assistant is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  const sanitized = sanitizeMessages(messages);
  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    return { ok: false, status: 400, error: 'Please enter a dish question.' };
  }

  try {
    const interaction = await ai.interactions.create({
      model: FAST_MODEL,
      input: buildConversationInput(sanitized),
      system_instruction: buildCompactSystemInstruction(menuItems),
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return { ok: false, status: 502, error: 'Empty reply. Please try again.' };
    }
    return { ok: true, reply };
  } catch (err: unknown) {
    const mapped = mapAiError(err);
    return { ok: false, status: mapped.status, error: mapped.error };
  }
}
