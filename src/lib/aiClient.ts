import type {
  AiEngineConfig,
  ClauseItem,
  ContractLanguage,
  ContractType,
  GenerateContractRequest,
  RiskAnalysisResult,
  ServerProviderStatus,
} from '../types/contract';

const STORAGE_KEY = 'aktaforge_ai_engine_v1';

export const DEFAULT_AI_ENGINE: AiEngineConfig = {
  provider: 'gemini',
  model: 'gemini-4-hydrogen',
  llamaMode: 'browser',
  llamaUrl: 'http://127.0.0.1:8080',
};

export function loadAiEngineConfig(): AiEngineConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AI_ENGINE;
    const parsed = JSON.parse(raw) as Partial<AiEngineConfig>;
    return {
      provider:
        parsed.provider === 'claude' || parsed.provider === 'llamacpp'
          ? parsed.provider
          : 'gemini',
      model:
        typeof parsed.model === 'string' && parsed.model.trim()
          ? parsed.model.trim()
          : DEFAULT_AI_ENGINE.model,
      llamaMode: parsed.llamaMode === 'server' ? 'server' : 'browser',
      llamaUrl:
        typeof parsed.llamaUrl === 'string' && parsed.llamaUrl.trim()
          ? parsed.llamaUrl.trim()
          : DEFAULT_AI_ENGINE.llamaUrl,
    };
  } catch {
    return DEFAULT_AI_ENGINE;
  }
}

export function saveAiEngineConfig(config: AiEngineConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeSafeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('URL server llama.cpp harus menggunakan protokol http:// atau https://.');
  }
  return trimmed.replace(/\/+$/, '');
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? candidate.slice(firstBrace, lastBrace + 1)
      : candidate;
  return JSON.parse(jsonSlice) as T;
}

export async function fetchServerProviderStatus(): Promise<ServerProviderStatus> {
  const response = await fetch('/api/ai/providers');
  if (!response.ok) {
    throw new Error('Gagal memeriksa status penyedia AI di server.');
  }
  return (await response.json()) as ServerProviderStatus;
}

export async function testLlamaConnection(
  config: AiEngineConfig,
): Promise<{ ok: boolean; message: string }> {
  if (config.llamaMode === 'server') {
    const response = await fetch('/api/ai/llamacpp-server/health', {
      method: 'POST',
    });
    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (!response.ok) {
      return {
        ok: false,
        message: data.error || 'Gagal terhubung ke server llama.cpp melalui proxy.',
      };
    }
    return { ok: true, message: 'Terhubung ke server llama.cpp (Mode Proxy Server).' };
  }

  let baseUrl: string;
  try {
    baseUrl = normalizeSafeHttpUrl(config.llamaUrl);
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'URL tidak valid.',
    };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${baseUrl}/v1/models`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        ok: false,
        message: `llama.cpp merespons status HTTP ${response.status}.`,
      };
    }
    const payload = (await response.json().catch(() => ({}))) as {
      data?: Array<{ id?: string }>;
    };
    const modelId = payload?.data?.[0]?.id;
    return {
      ok: true,
      message: modelId
        ? `Terhubung ke llama.cpp lokal (Model aktif: ${modelId}).`
        : 'Terhubung ke llama.cpp lokal.',
    };
  } catch {
    return {
      ok: false,
      message:
        'Tidak dapat menjangkau server llama.cpp lokal. Pastikan llama-server berjalan dan mengizinkan koneksi dari browser (CORS / http://127.0.0.1:8080).',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

async function runBrowserLlamaJson<T>({
  config,
  systemInstruction,
  prompt,
  schemaDescription,
  fallback,
}: {
  config: AiEngineConfig;
  systemInstruction: string;
  prompt: string;
  schemaDescription: string;
  fallback: T;
}): Promise<T> {
  const baseUrl = normalizeSafeHttpUrl(config.llamaUrl);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.model || 'local-model',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${systemInstruction}\n\nRespond ONLY with valid JSON matching this schema:\n${schemaDescription}`,
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
  } catch {
    throw new Error(
      `Gagal terhubung ke llama.cpp di ${baseUrl}. Pastikan llama-server aktif dan CORS diizinkan.`,
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: { message?: string };
    choices?: Array<{ message?: { content?: string } }>;
  };

  if (!response.ok) {
    throw new Error(
      data?.error?.message || `llama.cpp mengembalikan error HTTP ${response.status}.`,
    );
  }

  const content = data.choices?.[0]?.message?.content;
  return safeParseJson<T>(content, fallback);
}

function getServerProviderField(config: AiEngineConfig): {
  aiProvider: 'gemini' | 'claude' | 'llamacpp-server';
  aiModel: string;
} {
  if (config.provider === 'claude') {
    return { aiProvider: 'claude', aiModel: config.model };
  }
  if (config.provider === 'llamacpp') {
    return { aiProvider: 'llamacpp-server', aiModel: config.model };
  }
  return { aiProvider: 'gemini', aiModel: config.model };
}

export async function generateContractWithAi(
  payload: GenerateContractRequest,
  config: AiEngineConfig,
): Promise<{
  title: string;
  preamble: string;
  clauses: Array<{ title: string; category: string; content: string }>;
}> {
  if (config.provider === 'llamacpp' && config.llamaMode === 'browser') {
    const langInstruction =
      payload.language === 'en'
        ? 'Write the entire contract in formal commercial legal English.'
        : 'Tulis seluruh isi kontrak dalam Bahasa Indonesia hukum bisnis yang formal dan presisi (struktur Pasal).';

    return runBrowserLlamaJson({
      config,
      systemInstruction: `You are an experienced corporate commercial counsel. ${langInstruction}`,
      prompt: [
        `Draft a complete ${payload.contractType} business contract:`,
        `Language: ${payload.language}`,
        `Jurisdiction: ${payload.jurisdiction}`,
        `Effective Date: ${payload.effectiveDate}`,
        `Party A: ${payload.partyAName} (${payload.partyARole}), ${payload.partyAAddress}`,
        `Party B: ${payload.partyBName} (${payload.partyBRole}), ${payload.partyBAddress}`,
        `Value: ${payload.contractValue}, Duration: ${payload.duration}`,
        `Scope: ${payload.scopeSummary}`,
        payload.specialInstructions ? `Special Instructions: ${payload.specialInstructions}` : '',
        'Include 8 to 10 numbered-ready clauses.',
      ]
        .filter(Boolean)
        .join('\n'),
      schemaDescription:
        '{ "title": string, "preamble": string, "clauses": [{ "title": string, "category": "Scope"|"Payment"|"Confidentiality"|"IP"|"Liability"|"Termination"|"General", "content": string }] }',
      fallback: { title: '', preamble: '', clauses: [] },
    });
  }

  const serverFields = getServerProviderField(config);
  const response = await fetch('/api/contracts/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, ...serverFields }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Gagal menyusun draf kontrak.');
  }
  return data;
}

export async function rewriteClauseWithAi(
  payload: {
    contractTitle: string;
    contractType: ContractType;
    language: ContractLanguage;
    jurisdiction: string;
    clauseTitle: string;
    clauseContent: string;
    instruction: string;
    partyContext: string;
  },
  config: AiEngineConfig,
): Promise<{ title: string; content: string; rationale: string }> {
  if (config.provider === 'llamacpp' && config.llamaMode === 'browser') {
    const langInstruction =
      payload.language === 'en'
        ? 'Write in formal legal English.'
        : 'Tulis dalam Bahasa Indonesia hukum bisnis yang formal.';
    return runBrowserLlamaJson({
      config,
      systemInstruction: `You are a senior corporate counsel revising a contract clause. ${langInstruction}`,
      prompt: [
        `Contract: ${payload.contractTitle} (${payload.contractType}), Jurisdiction: ${payload.jurisdiction}`,
        `Parties: ${payload.partyContext}`,
        `Original Clause Title: ${payload.clauseTitle}`,
        `Original Clause Content:\n${payload.clauseContent}`,
        `Instruction: ${payload.instruction}`,
      ].join('\n\n'),
      schemaDescription: '{ "title": string, "content": string, "rationale": string }',
      fallback: {
        title: payload.clauseTitle,
        content: payload.clauseContent,
        rationale: '',
      },
    });
  }

  const serverFields = getServerProviderField(config);
  const response = await fetch('/api/contracts/rewrite-clause', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, ...serverFields }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Gagal merevisi klausul.');
  }
  return data;
}

export async function suggestClauseWithAi(
  payload: {
    contractTitle: string;
    contractType: ContractType;
    language: ContractLanguage;
    jurisdiction: string;
    prompt: string;
    existingTitles: string[];
  },
  config: AiEngineConfig,
): Promise<{ title: string; category: string; content: string }> {
  if (config.provider === 'llamacpp' && config.llamaMode === 'browser') {
    const langInstruction =
      payload.language === 'en'
        ? 'Write in formal legal English.'
        : 'Tulis dalam Bahasa Indonesia hukum bisnis yang formal.';
    return runBrowserLlamaJson({
      config,
      systemInstruction: `You are a commercial lawyer drafting a standalone contract clause. ${langInstruction}`,
      prompt: [
        `Contract: ${payload.contractTitle} (${payload.contractType}), Jurisdiction: ${payload.jurisdiction}`,
        `Existing Clauses: ${payload.existingTitles.join(', ')}`,
        `New Clause Request: ${payload.prompt}`,
      ].join('\n'),
      schemaDescription: '{ "title": string, "category": string, "content": string }',
      fallback: { title: 'Klausul Tambahan', category: 'General', content: '' },
    });
  }

  const serverFields = getServerProviderField(config);
  const response = await fetch('/api/contracts/suggest-clause', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, ...serverFields }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Gagal menyusun klausul baru.');
  }
  return data;
}

export async function analyzeRiskWithAi(
  payload: {
    title: string;
    contractType: ContractType;
    language: ContractLanguage;
    jurisdiction: string;
    partyARole: string;
    partyBRole: string;
    clauses: ClauseItem[];
  },
  config: AiEngineConfig,
): Promise<RiskAnalysisResult> {
  if (config.provider === 'llamacpp' && config.llamaMode === 'browser') {
    const langInstruction =
      payload.language === 'en'
        ? 'Provide all analysis in English.'
        : 'Berikan seluruh hasil audit dalam Bahasa Indonesia yang jelas.';
    const serialized = payload.clauses
      .map((c, idx) => `[Clause ID: ${c.id}] Pasal ${idx + 1}: ${c.title}\n${c.content}`)
      .join('\n\n---\n\n');
    return runBrowserLlamaJson({
      config,
      systemInstruction: `You are a meticulous corporate contract risk reviewer. ${langInstruction}`,
      prompt: `Review ${payload.contractType} "${payload.title}" (${payload.jurisdiction}) between ${payload.partyARole} and ${payload.partyBRole}:\n\n${serialized}`,
      schemaDescription:
        '{ "overallSummary": string, "riskLevel": "low"|"medium"|"high", "findings": [{ "clauseId": string, "clauseTitle": string, "severity": "low"|"medium"|"high", "issue": string, "recommendation": string, "suggestedRewrite": string }], "missingClauses": [{ "title": string, "category": string, "reason": string, "draftContent": string }] }',
      fallback: {
        overallSummary: '',
        riskLevel: 'medium',
        findings: [],
        missingClauses: [],
      },
    });
  }

  const serverFields = getServerProviderField(config);
  const response = await fetch('/api/contracts/analyze-risk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, ...serverFields }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Gagal menganalisis risiko kontrak.');
  }
  return data;
}

export async function chatContractWithAi(
  payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
    currentContract: {
      title: string;
      contractType: ContractType;
      language: ContractLanguage;
      jurisdiction: string;
      effectiveDate: string;
      partyAName: string;
      partyARole: string;
      partyAAddress: string;
      partyBName: string;
      partyBRole: string;
      partyBAddress: string;
      contractValue: string;
      preamble: string;
      clauses: ClauseItem[];
    } | null;
  },
  config: AiEngineConfig,
): Promise<import('../types/contract').ChatContractResponse> {
  if (config.provider === 'llamacpp' && config.llamaMode === 'browser') {
    const todayStr = new Date().toISOString().slice(0, 10);
    const systemInstruction = [
      'You are AktaForge AI, an expert business contract counsel in a chat-first contract builder.',
      'Reply concisely in the user language (Indonesian or English).',
      `If creating or modifying a contract, set hasContractUpdate=true and return the complete updated contract in \`contract\` (use ${todayStr} as effectiveDate if unspecified). Otherwise set hasContractUpdate=false and contract=null.`,
    ].join(' ');

    const historyText = payload.history
      .slice(-8)
      .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.text.slice(0, 800)}`)
      .join('\n');

    const contractText = payload.currentContract
      ? `Current Contract JSON:\n${JSON.stringify(payload.currentContract)}`
      : 'No contract drafted yet.';

    return runBrowserLlamaJson({
      config,
      systemInstruction,
      prompt: [contractText, historyText, `Latest User Message:\n${payload.message}`]
        .filter(Boolean)
        .join('\n\n'),
      schemaDescription:
        '{ "reply": string, "hasContractUpdate": boolean, "contract": { "title": string, "contractType": "MSA"|"NDA"|"Employment"|"Partnership"|"SaaS"|"Vendor"|"IPAssignment"|"Custom", "language": "id"|"en", "jurisdiction": string, "effectiveDate": string, "partyAName": string, "partyARole": string, "partyAAddress": string, "partyBName": string, "partyBRole": string, "partyBAddress": string, "contractValue": string, "preamble": string, "clauses": [{ "title": string, "category": string, "content": string }] } | null }',
      fallback: {
        reply: 'Maaf, model lokal belum menghasilkan respons yang valid.',
        hasContractUpdate: false,
        contract: null,
      },
    });
  }

  const serverFields = getServerProviderField(config);
  const response = await fetch('/api/contracts/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, ...serverFields }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Gagal berkomunikasi dengan AI.');
  }
  return data;
}

