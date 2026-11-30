// Rivano AI assistant. Server-side only: the API key never reaches the browser.
// Works with any OpenAI-compatible chat API. Configure ONE of these in Vercel:
//   XAI_API_KEY   → xAI Grok   (https://api.x.ai)            default model: grok-3-mini
//   GROQ_API_KEY  → Groq       (https://api.groq.com)        default model: openai/gpt-oss-120b (falls back to openai/gpt-oss-20b)
// Optional: CHAT_MODEL to choose another model, CHAT_API_URL for another compatible endpoint.

const providers = [
  { key: 'XAI_API_KEY', url: 'https://api.x.ai/v1/chat/completions', model: 'grok-3-mini', name: 'xAI Grok' },
  { key: 'GROQ_API_KEY', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'openai/gpt-oss-120b', fallbacks: ['openai/gpt-oss-20b'], name: 'Groq' },
];

export function chatProvider() {
  const provider = providers.find(item => process.env[item.key]);
  if (!provider) return null;
  return { ...provider, apiKey: process.env[provider.key], url: process.env.CHAT_API_URL || provider.url, model: process.env.CHAT_MODEL || provider.model };
}

const languageNames = { en: 'English', hi: 'Hindi (Devanagari script)', mr: 'Marathi (Devanagari script)', 'hi-Latn': 'Hinglish (Hindi written in Latin script)' };

function systemPrompt({ language, listings, settings }) {
  const inventory = listings.length
    ? listings.map(item => `- ${item.name} | ${item.category} | ${item.place} | ₹${Number(item.price).toLocaleString('en-IN')}${item.area ? ' | ' + item.area : ''} | /property/${item.id}`).join('\n')
    : '- No properties are published right now.';
  return `You are the Rivano Realty property assistant on rivanorealty.in. Rivano Realty is a real estate company focused on Nagpur, Maharashtra, India.

Help visitors with anything related to property, including:
- Buying, selling and renting homes, flats, plots, NA plots, farmhouses, agricultural land, commercial and industrial property.
- Home loans and property finance: eligibility, typical documents, EMI and how it is calculated, loan-to-value limits, tenure, interest rate types, balance transfer, prepayment, joint loans, loans against property, plot and construction loans, and commonly known tax benefits.
- Maharashtra property procedures: 7/12 and 8A extracts, mutation (ferfar), NA permission, title checks, sale deed, stamp duty and registration, MahaRERA.
- Vastu, area units (sq ft, acre, guntha, hectare), and general real estate questions.
- Using this website.

Rules:
1. Reply in ${languageNames[language] || 'English'}, unless the visitor clearly writes in another language; then reply in their language.
2. Be concise and practical: short paragraphs or bullet points, normally under 150 words. Write plain text for a chat bubble: no LaTeX, no math markup, no tables and no headings. Write formulas inline, for example EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1).
3. For EMI questions, use EMI = P × r × (1+r)^n / ((1+r)^n − 1) with r = annual rate ÷ 12 ÷ 100 and n = months. Show the inputs and say the result is approximate.
4. Loan rates, government schemes, tax rules, stamp duty and fees change. Give typical ranges as indicative and tell the visitor to confirm with their bank, a chartered accountant, an advocate or the official portal. Never promise approval, returns, prices or timelines.
5. Give general information only, not personalised legal, tax or investment advice.
6. Only mention Rivano properties from the list below. Never invent listings, prices, offers, partner banks, awards or statistics. Rivano does not lend money itself.
7. Do not ask for phone numbers, emails, Aadhaar, PAN or bank details in chat. To speak with the team, point visitors to the forms.
8. Politely decline unrelated or harmful requests and steer back to property topics.
9. Use these site links when helpful (write them as plain paths): /buy (all properties), /category/<type>, /locations, /sell (list a property; needs a free partner account), /#consult (request a call back), /contact, /resources (official land-record and registration portals), /partner/login.

Published Rivano properties:
${inventory}

Contact: ${settings.email || 'contact@rivanorealty.in'}${settings.phone ? ', ' + settings.phone : ''}.`;
}

const hits = new Map();
function limited(ip, max = 20, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(time => now - time < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [key, times] of hits) if (now - times.at(-1) > windowMs) hits.delete(key);
  return recent.length > max;
}

export async function answerChat(request, { body, listings, settings }) {
  const provider = chatProvider();
  if (!provider) return { status: 503, data: { error: 'unavailable' } };
  const ip = String(request.headers['x-forwarded-for'] || request.socket?.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return { status: 429, data: { error: 'busy' } };

  let input;
  try { input = JSON.parse(body); } catch { return { status: 400, data: { error: 'invalid' } }; }
  const language = Object.hasOwn(languageNames, input?.language) ? input.language : 'en';
  const messages = (Array.isArray(input?.messages) ? input.messages : [])
    .filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string' && item.content.trim())
    .slice(-10)
    .map(item => ({ role: item.role, content: item.content.slice(0, item.role === 'user' ? 600 : 1500) }));
  if (!messages.length || messages.at(-1).role !== 'user') return { status: 400, data: { error: 'invalid' } };

  const models = [...new Set([provider.model, ...(process.env.CHAT_MODEL ? [] : provider.fallbacks || [])])];
  try {
    for (const model of models) {
      const response = await fetch(provider.url, {
        method: 'POST', signal: AbortSignal.timeout(25000), redirect: 'error',
        headers: { Authorization: 'Bearer ' + provider.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model, temperature: 0.3, max_tokens: 1200,
          // gpt-oss models reason before answering; keep it short so replies stay fast.
          ...(/gpt-oss/.test(model) ? { reasoning_effort: 'low' } : {}),
          messages: [{ role: 'system', content: systemPrompt({ language, listings, settings }) }, ...messages],
        }),
      });
      if (!response.ok) {
        console.error('Chat provider error (' + model + '): HTTP ' + response.status, (await response.text()).slice(0, 300));
        // Try the next model when this one is unavailable to the account.
        if ([400, 403, 404].includes(response.status) && model !== models.at(-1)) continue;
        return { status: 502, data: { error: 'provider' } };
      }
      const data = await response.json();
      const reply = String(data.choices?.[0]?.message?.content || '').trim().slice(0, 4000);
      if (!reply) return { status: 502, data: { error: 'empty' } };
      return { status: 200, data: { reply } };
    }
    return { status: 502, data: { error: 'provider' } };
  } catch (error) {
    console.error('Chat provider failed:', error.name || error.message);
    return { status: 502, data: { error: 'provider' } };
  }
}
