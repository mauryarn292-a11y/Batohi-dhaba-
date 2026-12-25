import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShoppingCart,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useRoyalApp } from '../context/RoyalAppContext';

interface ChatBubble {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const WELCOME_MESSAGE: ChatBubble = {
  id: 'welcome',
  role: 'model',
  text: 'Namaste! Welcome to Batohi Dhaba (100% Pure Veg · Open 24 Hrs). Ask me anything about our dishes, prices, spicy/mild options, or combos in Hindi, Hinglish, or English!',
};

const QUICK_PROMPTS = [
  'Best dosa kaunsa hai?',
  'Snacks under ₹50',
  'Chai aur lassi ka price?',
  'Family ke liye best thali?',
];

interface DishChatbotDrawerProps {
  open: boolean;
  onClose: () => void;
}

type FallbackProduct = {
  name: string;
  categoryName: string;
  price: number;
  description?: string;
  isAvailable?: boolean;
  isPopular?: boolean;
  isFeatured?: boolean;
};

type FallbackSettings = {
  name: string;
  address?: string;
  openingHours?: string;
  phone?: string;
};

// Offline/demo fallback: answers from local menu data when the AI server
// (/api/chat, Gemini) is unavailable, e.g. on static GitHub Pages hosting.
// Only facts already present in code are used; unknown prices stay unpriced.
function localFallbackAnswer(
  question: string,
  products: FallbackProduct[],
  settings: FallbackSettings,
): string {
  const q = question.toLowerCase();
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  const priceText = (p: FallbackProduct) =>
    p.price > 0 ? `₹${p.price}` : 'counter rate (WhatsApp par confirm karein)';
  const line = (p: FallbackProduct) => `• ${p.name} — ${priceText(p)}`;
  const available = products.filter((p) => p.isAvailable !== false);

  if (has('namaste', 'hello', 'hi ', 'hey', 'नमस्ते')) {
    return `Namaste! ${settings.name} mein aapka swagat hai — 100% Pure Veg, ${settings.openingHours || 'Open 24 Hours'}. Menu, price, timing ya location, kuch bhi puchhiye.`;
  }
  if (has('timing', 'time', 'khula', 'open', 'band', 'kab', 'hours', '24', 'समय', 'खुला')) {
    return `${settings.name} ${settings.openingHours || 'Open 24 Hours, every day'} hai — raat ko bhi khana milta hai.`;
  }
  if (has('address', 'location', 'kahan', 'kaha', 'rasta', 'map', 'पता', 'कहाँ', 'कहां')) {
    return `Hum yahan hain: ${settings.address || 'Sawaiya Hasan, NH-30, Unchahar, Raebareli'}. Highway par hi hai, rukna aasan hai.`;
  }
  if (has('veg', 'non veg', 'non-veg', 'meat', 'anda', 'egg', 'शाकाहारी')) {
    return 'Yahan sab kuch 100% Pure Vegetarian hai — bina lahsun-pyaaz ke options ke liye counter par ya WhatsApp par confirm kar lein.';
  }
  if (has('book', 'table', 'reservation', 'seat', 'बुक')) {
    return 'Table book karne ke liye website par "Book a Table" wala option use karein, ya WhatsApp par message kar dein — hum confirm kar denge.';
  }
  if (has('order', 'whatsapp', 'delivery', 'parcel', 'ऑर्डर')) {
    return `Order ke liye menu se dish cart mein daalein, ya seedha WhatsApp par order bhej dein${settings.phone ? ` (${settings.phone})` : ''}.`;
  }
  if (has('offer', 'discount', 'coupon', 'code', 'ऑफर')) {
    return 'Abhi BATOHI10 code par ₹299 se upar ke online order par flat 10% off hai. Final price WhatsApp par confirm kar lein.';
  }
  if (has('phone', 'number', 'call', 'contact', 'फ़ोन', 'नंबर')) {
    return settings.phone
      ? `Aap humein ${settings.phone} par call ya WhatsApp kar sakte hain.`
      : 'Contact ke liye neeche WhatsApp wala button use karein.';
  }

  // Budget queries, e.g. "snacks under ₹50", "100 ke andar"
  const budgetMatch = q.match(/(?:under|below|andar|tak|₹|rs\.?)\s*(\d{2,4})|(\d{2,4})\s*(?:ke andar|tak|rupees|rupaye)/);
  if (budgetMatch && has('under', 'below', 'andar', 'tak', 'sasta', 'cheap', 'budget')) {
    const budget = Number(budgetMatch[1] || budgetMatch[2]);
    const items = available.filter((p) => p.price > 0 && p.price <= budget).slice(0, 6);
    if (items.length) {
      return `₹${budget} ke andar ye options hain:\n${items.map(line).join('\n')}\nPrice WhatsApp par confirm kar lein.`;
    }
    return `₹${budget} ke andar confirmed price wala item menu mein nahi dikha. Kuch items counter rate par hain — WhatsApp par puchh lein, sahi price bata denge.`;
  }

  // Category queries
  const categories: Array<[string[], string]> = [
    [['dosa', 'idli', 'south indian', 'डोसा'], 'South Indian'],
    [['thali', 'थाली'], 'Thali'],
    [['snack', 'chaat', 'samosa', 'चाट'], 'Snacks & Chaat'],
    [['paneer', 'dal', 'sabzi', 'north indian', 'पनीर'], 'North Indian'],
    [['noodle', 'chinese', 'chilli', 'नूडल'], 'Chinese'],
    [['roti', 'naan', 'bread', 'रोटी', 'नान'], 'Tandoori Breads'],
    [['pizza', 'burger', 'पिज़्ज़ा'], 'Pizza & Continental'],
    [['mithai', 'sweet', 'jalebi', 'जलेबी', 'मिठाई'], 'Sweets'],
    [['chai', 'lassi', 'coffee', 'drink', 'beverage', 'चाय', 'लस्सी'], 'Beverages'],
  ];
  for (const [words, categoryName] of categories) {
    if (has(...words)) {
      const items = available.filter((p) => p.categoryName === categoryName).slice(0, 6);
      if (items.length) {
        return `${categoryName} mein ye hai:\n${items.map(line).join('\n')}\nKisi dish ka final price WhatsApp par confirm kar lein.`;
      }
    }
  }

  // Specific dish name match
  const dish = available.find((p) =>
    p.name.toLowerCase().split(/\s+/).some((word) => word.length > 3 && q.includes(word)),
  );
  if (dish) {
    return `${dish.name} — ${priceText(dish)}.${dish.description ? ` ${dish.description}` : ''} Final price WhatsApp par confirm kar lein.`;
  }

  if (has('menu', 'kya milta', 'kya hai', 'dishes', 'khana', 'मेनू', 'खाना')) {
    const popular = available.filter((p) => p.isPopular || p.isFeatured).slice(0, 6);
    const list = (popular.length ? popular : available.slice(0, 6)).map(line).join('\n');
    return `Hamari khaas dishes:\n${list}\nPoora menu dekhne ke liye neeche "Browse Full Menu" dabayein.`;
  }
  if (has('best', 'special', 'famous', 'recommend', 'badhiya', 'accha', 'बेस्ट')) {
    const popular = available.filter((p) => p.isPopular || p.isFeatured).slice(0, 5);
    if (popular.length) {
      return `Logon ko ye sabse zyada pasand aata hai:\n${popular.map(line).join('\n')}`;
    }
  }
  if (has('price', 'daam', 'kitne', 'kitna', 'cost', 'दाम', 'कितने')) {
    const priced = available.filter((p) => p.price > 0).slice(0, 6);
    return `Kuch confirmed prices:\n${priced.map(line).join('\n')}\nBaaki dishes counter rate par hain — WhatsApp par confirm kar lein.`;
  }

  return 'Is sawal ka pakka jawab main yahan se nahi de pa raha. Neeche WhatsApp button se seedha dhabe par puchh lein — wahan turant sahi jawab milega. Menu, price, timing ya location puchhna ho to main yahin bata deta hoon.';
}

export function DishChatbotDrawer({ open, onClose }: DishChatbotDrawerProps) {
  const { products, settings, navigate, cartCount } = useRoyalApp();
  const [messages, setMessages] = useState<ChatBubble[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open]);

  if (!open) return null;

  const waHref = `https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
    `Hello ${settings.name}, I would like to ask about your menu dishes.`,
  )}`;

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userBubble: ChatBubble = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const replyId = `m-${Date.now() + 1}`;
    const nextHistory = [...messages, userBubble];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    const showLocalFallback = () => {
      const answer = localFallbackAnswer(trimmed, products, settings);
      setMessages((prev) =>
        prev.some((m) => m.id === replyId)
          ? prev.map((m) => (m.id === replyId ? { ...m, text: answer } : m))
          : [...prev, { id: replyId, role: 'model', text: answer }],
      );
    };

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      // Send lean payload (name/category/price/availability only) for instant answers
      const menuItems = products.slice(0, 70).map((p) => ({
        name: p.name,
        category: p.categoryName,
        price: p.price,
        description: '',
        isAvailable: p.isAvailable,
      }));

      const res = await fetch('/api/chat?stream=1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({ messages: apiMessages, menuItems }),
      });

      const contentType = res.headers.get('content-type') || '';

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let createdBubble = false;
        let receivedText = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const block of lines) {
            const line = block.trim();
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload) continue;

            try {
              const parsed = JSON.parse(payload) as {
                delta?: string;
                error?: string;
                done?: boolean;
              };
              if (parsed.error) {
                showLocalFallback();
              } else if (parsed.delta) {
                receivedText += parsed.delta;
                if (!createdBubble) {
                  createdBubble = true;
                  setMessages((prev) => [
                    ...prev,
                    { id: replyId, role: 'model', text: receivedText },
                  ]);
                } else {
                  setMessages((prev) =>
                    prev.map((m) => (m.id === replyId ? { ...m, text: receivedText } : m)),
                  );
                }
              }
            } catch {
              // ignore malformed SSE chunk
            }
          }
        }

        if (!createdBubble && !receivedText.trim()) {
          showLocalFallback();
        }
        return;
      }

      // Fallback JSON handling
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        showLocalFallback();
        return;
      }
      setMessages((prev) => [...prev, { id: replyId, role: 'model', text: data.reply! }]);
    } catch {
      showLocalFallback();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setErrorMsg(null);
    setInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-end justify-end bg-black/60 backdrop-blur-[2px] md:bg-transparent md:backdrop-blur-none md:pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label="Batohi Dhaba AI Dish Assistant"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:w-[400px] md:mr-5 md:mb-5 h-[84vh] max-h-[680px] md:h-[580px] rounded-t-3xl md:rounded-2xl overflow-hidden bg-[#FAF3E6] text-[#1D0F0E] border-t-4 md:border-2 border-[#8B0D22] shadow-[0_28px_70px_rgba(0,0,0,0.6)] flex flex-col md:pointer-events-auto"
      >
        {/* Header */}
        <div className="bg-[#520814] text-[#FAF3E6] px-4 py-3.5 flex items-center justify-between gap-3 shrink-0 border-b border-[#F5B700]/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#F5B700] text-[#1D0F0E] inline-flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-poster text-xl font-extrabold uppercase tracking-wide leading-none truncate">
                Batohi AI Guide
              </h2>
              <p className="text-[11px] text-[#F5B700] mt-0.5 truncate">
                AI assistant · answers can be wrong — confirm price on WhatsApp
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset chat"
              title="New conversation"
              className="w-8 h-8 rounded-lg bg-[#36050D] hover:bg-[#8B0D22] text-[#FAF3E6]/85 inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI assistant"
              className="w-8 h-8 rounded-lg bg-[#36050D] hover:bg-[#8B0D22] text-[#F5B700] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#FAF3E6]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-[#8B0D22] text-[#FAF3E6] rounded-br-sm'
                      : 'bg-white text-[#1D0F0E] border border-[#8B0D22]/15 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}

          {loading && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white border border-[#8B0D22]/15 text-xs text-[#5C443E]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8B0D22]" aria-hidden="true" />
                <span>Typing...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-[#8B0D22]/10 border border-[#8B0D22]/30 p-3 flex items-start gap-2 text-xs text-[#520814]">
              <AlertCircle className="w-4 h-4 text-[#8B0D22] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="leading-snug">{errorMsg}</p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#8B0D22] hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ask on WhatsApp instead</span>
                </a>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Quick Prompts + Input */}
        <div className="px-3.5 pt-2 pb-2 bg-[#F4E9D4] border-t border-[#8B0D22]/12 space-y-2 shrink-0">
          {messages.length <= 2 && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(prompt)}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#8B0D22] text-[#8B0D22] hover:text-[#FAF3E6] border border-[#8B0D22]/25 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Dish, price ya taste puchhiye..."
              maxLength={400}
              disabled={loading}
              className="flex-1 h-10 px-3.5 rounded-xl bg-white border border-[#8B0D22]/25 text-sm text-[#1D0F0E] placeholder:text-[#7A615B] focus:outline-none focus:border-[#8B0D22]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-[#8B0D22] hover:bg-[#6E0A1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F5B700] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('menu');
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#8B0D22] hover:underline cursor-pointer"
            >
              <UtensilsCrossed className="w-3 h-3" aria-hidden="true" />
              <span>Browse Full Menu</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('cart');
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#520814] hover:underline cursor-pointer"
            >
              <ShoppingCart className="w-3 h-3" aria-hidden="true" />
              <span>Cart ({cartCount})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
