// OpenAI-compatible Multimodal LLM Client (works with OpenAI, DeepSeek, Qwen/DashScope, Gemini OpenAI-compat, Moonshot, etc.)
// Supports runtime configuration from UI settings as well as environment variables, with seamless graceful fallback.

const env = typeof process !== 'undefined' && process.env ? process.env : {};

const runtimeConfig = {
  apiKey: env.LLM_API_KEY || '',
  baseUrl: (env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  model: env.LLM_MODEL || 'gpt-4o-mini',
  visionModel: env.LLM_VISION_MODEL || env.LLM_MODEL || 'gpt-4o-mini'
};

export function getLlmStatus() {
  return {
    configured: Boolean(runtimeConfig.apiKey && runtimeConfig.apiKey.trim().length > 6),
    baseUrl: runtimeConfig.baseUrl,
    model: runtimeConfig.model,
    visionModel: runtimeConfig.visionModel,
    mode: runtimeConfig.apiKey ? 'live_llm_hybrid' : 'local_clinical_engine'
  };
}

export function updateLlmConfig({ apiKey, baseUrl, model, visionModel }) {
  if (typeof apiKey === 'string') runtimeConfig.apiKey = apiKey.trim();
  if (typeof baseUrl === 'string' && baseUrl.trim()) {
    runtimeConfig.baseUrl = baseUrl.trim().replace(/\/+$/, '');
  }
  if (typeof model === 'string' && model.trim()) runtimeConfig.model = model.trim();
  if (typeof visionModel === 'string' && visionModel.trim()) {
    runtimeConfig.visionModel = visionModel.trim();
  }
  return getLlmStatus();
}

export async function callLlmJson({ systemPrompt, userPrompt, imageDataUrl = null, temperature = 0.3, timeoutMs = 15000 }) {
  if (!runtimeConfig.apiKey) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const userContent = imageDataUrl
      ? [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: imageDataUrl } }
        ]
      : userPrompt;

    const payload = {
      model: imageDataUrl ? runtimeConfig.visionModel : runtimeConfig.model,
      temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ]
    };

    const res = await fetch(`${runtimeConfig.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${runtimeConfig.apiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (!raw || typeof raw !== 'string') return null;

    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1) return null;

    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
