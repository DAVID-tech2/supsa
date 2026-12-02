import { env } from '../config/env.js';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  answer: string;
  provider: 'gemini' | 'groq' | 'retrieval-only';
  model: string;
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  if (!env.geminiApiKey) return null;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.geminiEmbedModel
    )}:embedContent?key=${encodeURIComponent(env.geminiApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: { parts: [{ text: text.slice(0, 8000) }] },
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { embedding?: { values?: number[] } };
    return json.embedding?.values || null;
  } catch {
    return null;
  }
}

async function callGemini(params: {
  systemPrompt: string;
  history: ChatTurn[];
  userPrompt: string;
}): Promise<AIResponse> {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const contents = [
    ...params.history.slice(-8).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: params.userPrompt }],
    },
  ];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: params.systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 900,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GEMINI_HTTP_${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const answer =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || '';

  if (!answer) {
    throw new Error('GEMINI_EMPTY_RESPONSE');
  }

  return {
    answer,
    provider: 'gemini',
    model: env.geminiModel,
  };
}

async function callGroq(params: {
  systemPrompt: string;
  history: ChatTurn[];
  userPrompt: string;
}): Promise<AIResponse> {
  if (!env.groqApiKey) {
    throw new Error('GROQ_NOT_CONFIGURED');
  }

  const messages = [
    { role: 'system', content: params.systemPrompt },
    ...params.history.slice(-8).map((t) => ({
      role: t.role,
      content: t.content,
    })),
    { role: 'user', content: params.userPrompt },
  ];

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.groqApiKey}`,
    },
    body: JSON.stringify({
      model: env.groqModel,
      messages,
      temperature: 0.2,
      max_tokens: 900,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GROQ_HTTP_${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const answer = data.choices?.[0]?.message?.content?.trim() || '';
  if (!answer) {
    throw new Error('GROQ_EMPTY_RESPONSE');
  }

  return {
    answer,
    provider: 'groq',
    model: env.groqModel,
  };
}

export async function generateGroundedAnswer(params: {
  systemPrompt: string;
  history: ChatTurn[];
  userPrompt: string;
}): Promise<AIResponse> {
  // Primary provider: Gemini
  if (env.geminiApiKey) {
    try {
      return await callGemini(params);
    } catch (err) {
      console.warn('[Pharmify] Gemini failed, attempting Groq fallback:', (err as Error).message);
    }
  }

  // Fallback provider: Groq
  if (env.groqApiKey) {
    try {
      return await callGroq(params);
    } catch (err) {
      console.warn('[Pharmify] Groq fallback failed:', (err as Error).message);
    }
  }

  throw new Error('ALL_AI_PROVIDERS_UNAVAILABLE');
}

export function getAIProviderStatus() {
  return {
    geminiConfigured: Boolean(env.geminiApiKey),
    groqConfigured: Boolean(env.groqApiKey),
    geminiModel: env.geminiModel,
    groqModel: env.groqModel,
  };
}
