import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
const ALLOWED_GEMINI_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
const DEFAULT_CLAUDE_MODEL = 'claude-sonnet-4-5';
const ALLOWED_CLAUDE_MODELS = new Set([
  'claude-sonnet-4-5',
  'claude-3-7-sonnet-latest',
  'claude-3-5-haiku-latest',
]);

type ServerAiProvider = 'gemini' | 'claude' | 'llamacpp-server';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getSafeServerLlamaBaseUrl(): string {
  const raw = (process.env.LLAMACPP_BASE_URL || '').trim();
  if (!raw) {
    throw new Error(
      'LLAMACPP_BASE_URL belum dikonfigurasi di server. Gunakan mode Browser Langsung untuk terhubung ke llama.cpp di komputer Anda.',
    );
  }
  const parsed = new URL(raw);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('LLAMACPP_BASE_URL harus menggunakan protokol http atau https.');
  }
  return raw.replace(/\/+$/, '');
}

function formatAiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('GEMINI_API_KEY') ||
    rawMessage.includes('ANTHROPIC_API_KEY')
  ) {
    return { status: 400, message: rawMessage };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      message: 'Akses ditolak oleh penyedia AI. Periksa API key Anda di Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message: 'Kuota API penyedia AI terlampaui sementara. Coba lagi beberapa saat lagi.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Terjadi kesalahan saat memproses permintaan AI.',
  };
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

async function runClaudeJson<T>({
  model,
  systemInstruction,
  prompt,
  schemaDescription,
  fallback,
}: {
  model?: string;
  systemInstruction: string;
  prompt: string;
  schemaDescription: string;
  fallback: T;
}): Promise<T> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      'ANTHROPIC_API_KEY belum diatur. Tambahkan ANTHROPIC_API_KEY di panel Settings > Secrets untuk memakai Claude.',
    );
  }

  const selectedModel =
    model && ALLOWED_CLAUDE_MODELS.has(model) ? model : DEFAULT_CLAUDE_MODEL;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: selectedModel,
      max_tokens: 4096,
      system: `${systemInstruction}\n\nRespond ONLY with valid JSON matching this schema (no extra commentary):\n${schemaDescription}`,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const body = (await response.json().catch(() => ({}))) as {
    error?: { message?: string };
    content?: Array<{ type?: string; text?: string }>;
  };

  if (!response.ok) {
    throw new Error(
      body?.error?.message || `Anthropic API mengembalikan status ${response.status}.`,
    );
  }

  const text = (body.content || [])
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n');

  return safeParseJson<T>(text, fallback);
}

async function runLlamaServerJson<T>({
  model,
  systemInstruction,
  prompt,
  schemaDescription,
  fallback,
}: {
  model?: string;
  systemInstruction: string;
  prompt: string;
  schemaDescription: string;
  fallback: T;
}): Promise<T> {
  const baseUrl = getSafeServerLlamaBaseUrl();
  const selectedModel = model || process.env.LLAMACPP_MODEL || 'local-model';

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: selectedModel,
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

  const body = (await response.json().catch(() => ({}))) as {
    error?: { message?: string };
    choices?: Array<{ message?: { content?: string } }>;
  };

  if (!response.ok) {
    throw new Error(
      body?.error?.message || `llama.cpp server mengembalikan status ${response.status}.`,
    );
  }

  const text = body.choices?.[0]?.message?.content;
  return safeParseJson<T>(text, fallback);
}

async function runUnifiedStructuredAi<T>({
  provider,
  model,
  systemInstruction,
  prompt,
  geminiSchema,
  schemaDescription,
  thinkingLevel = 'medium',
  fallback,
}: {
  provider: ServerAiProvider;
  model?: string;
  systemInstruction: string;
  prompt: string;
  geminiSchema: Record<string, unknown>;
  schemaDescription: string;
  thinkingLevel?: 'low' | 'medium';
  fallback: T;
}): Promise<T> {
  if (provider === 'claude') {
    return runClaudeJson({
      model,
      systemInstruction,
      prompt,
      schemaDescription,
      fallback,
    });
  }

  if (provider === 'llamacpp-server') {
    return runLlamaServerJson({
      model,
      systemInstruction,
      prompt,
      schemaDescription,
      fallback,
    });
  }

  const ai = getGeminiClient();
  const selectedGeminiModel =
    model && ALLOWED_GEMINI_MODELS.has(model) ? model : DEFAULT_GEMINI_MODEL;

  const interaction = await ai.interactions.create({
    model: selectedGeminiModel,
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: thinkingLevel },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: geminiSchema,
    },
  });

  return safeParseJson<T>(interaction.output_text, fallback);
}

function resolveProvider(raw: unknown): ServerAiProvider {
  if (raw === 'claude') return 'claude';
  if (raw === 'llamacpp-server') return 'llamacpp-server';
  return 'gemini';
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/ai/providers', (_req, res) => {
  res.json({
    gemini: {
      configured: Boolean(process.env.GEMINI_API_KEY),
      models: Array.from(ALLOWED_GEMINI_MODELS),
    },
    claude: {
      configured: Boolean(process.env.ANTHROPIC_API_KEY),
      models: Array.from(ALLOWED_CLAUDE_MODELS),
    },
    llamacppServer: {
      configured: Boolean(process.env.LLAMACPP_BASE_URL),
      defaultModel: process.env.LLAMACPP_MODEL || 'local-model',
    },
  });
});

app.post('/api/ai/llamacpp-server/health', async (_req, res) => {
  try {
    const baseUrl = getSafeServerLlamaBaseUrl();
    const response = await fetch(`${baseUrl}/v1/models`);
    if (!response.ok) {
      res.status(502).json({ error: `Server llama.cpp merespons status ${response.status}.` });
      return;
    }
    const data = await response.json().catch(() => ({}));
    res.json({ ok: true, data });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/contracts/generate', async (req, res) => {
  try {
    const {
      aiProvider,
      aiModel,
      contractType = 'MSA',
      language = 'id',
      jurisdiction = 'Republik Indonesia',
      effectiveDate = new Date().toISOString().slice(0, 10),
      partyAName = 'PT Nusantara Karya Digital',
      partyARole = 'Pihak Pertama',
      partyAAddress = 'Jakarta Selatan, Indonesia',
      partyBName = 'PT Mitra Solusi Bisnis',
      partyBRole = 'Pihak Kedua',
      partyBAddress = 'Bandung, Indonesia',
      contractValue = 'IDR 150.000.000',
      scopeSummary = '',
      duration = '12 bulan',
      specialInstructions = '',
    } = req.body ?? {};

    const langInstruction =
      language === 'en'
        ? 'Write the entire contract in formal, precise commercial legal English.'
        : 'Tulis seluruh isi kontrak dalam Bahasa Indonesia hukum bisnis yang formal, baku, dan presisi (menggunakan struktur Pasal, definisi yang tegas, dan penyebutan pihak sesuai peran).';

    const systemInstruction = [
      'You are an experienced corporate commercial counsel drafting enforceable, well-balanced business contracts.',
      langInstruction,
      'Ensure clauses are clear, unambiguous, free of placeholders like [INSERT HERE] when actual values are provided, and tailored to the specified jurisdiction and commercial terms.',
      'Return valid JSON matching the requested schema only.',
    ].join(' ');

    const prompt = [
      `Draft a complete ${contractType} business contract with the following details:`,
      `- Language: ${language === 'en' ? 'English' : 'Bahasa Indonesia'}`,
      `- Governing Jurisdiction: ${jurisdiction}`,
      `- Effective Date: ${effectiveDate}`,
      `- Party A: ${partyAName} (Role: ${partyARole}), Address: ${partyAAddress}`,
      `- Party B: ${partyBName} (Role: ${partyBRole}), Address: ${partyBAddress}`,
      `- Commercial Value / Compensation: ${contractValue}`,
      `- Term / Duration: ${duration}`,
      `- Scope & Deliverables: ${scopeSummary || 'Standard commercial engagement scope aligned with the contract type.'}`,
      specialInstructions ? `- Special Requirements: ${specialInstructions}` : '',
      'Generate between 8 and 12 comprehensive, numbered-ready clauses covering definitions, scope, payment/value, term & termination, confidentiality, IP/deliverables, warranties, limitation of liability, force majeure, and governing law/dispute resolution.',
    ]
      .filter(Boolean)
      .join('\n');

    const result = await runUnifiedStructuredAi({
      provider: resolveProvider(aiProvider),
      model: typeof aiModel === 'string' ? aiModel : undefined,
      systemInstruction,
      prompt,
      thinkingLevel: 'medium',
      schemaDescription:
        '{ "title": string, "preamble": string, "clauses": [{ "title": string, "category": "Scope"|"Payment"|"Confidentiality"|"IP"|"Liability"|"Termination"|"General", "content": string }] }',
      geminiSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Formal contract title without markdown.' },
          preamble: {
            type: 'string',
            description: 'Formal opening paragraph and recitals identifying both parties and effective date.',
          },
          clauses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: {
                  type: 'string',
                  description: 'Short clause heading without numbering prefix.',
                },
                category: {
                  type: 'string',
                  description:
                    'Clause category (Scope, Payment, Confidentiality, IP, Liability, Termination, General).',
                },
                content: {
                  type: 'string',
                  description: 'Detailed legal clause prose.',
                },
              },
              required: ['title', 'category', 'content'],
            },
          },
        },
        required: ['title', 'preamble', 'clauses'],
      },
      fallback: { title: '', preamble: '', clauses: [] },
    });

    res.json(result);
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/contracts/rewrite-clause', async (req, res) => {
  try {
    const {
      aiProvider,
      aiModel,
      contractTitle = 'Perjanjian Kerja Sama',
      contractType = 'MSA',
      language = 'id',
      jurisdiction = 'Republik Indonesia',
      clauseTitle = '',
      clauseContent = '',
      instruction = '',
      partyContext = '',
    } = req.body ?? {};

    if (!clauseContent || !instruction) {
      res.status(400).json({ error: 'Isi klausul dan instruksi revisi wajib diisi.' });
      return;
    }

    const systemInstruction = [
      'You are a senior corporate legal counsel revising a specific contract clause.',
      language === 'en'
        ? 'Write the revised clause in formal commercial English.'
        : 'Tulis revisi klausul dalam Bahasa Indonesia hukum bisnis yang formal dan presisi.',
      'Maintain consistency with the rest of the agreement and explain the legal rationale concisely.',
    ].join(' ');

    const prompt = [
      `Contract: ${contractTitle} (${contractType})`,
      `Jurisdiction: ${jurisdiction}`,
      partyContext ? `Parties: ${partyContext}` : '',
      `Original Clause Title: ${clauseTitle}`,
      `Original Clause Content:\n${clauseContent}`,
      `Revision Instruction: ${instruction}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const result = await runUnifiedStructuredAi({
      provider: resolveProvider(aiProvider),
      model: typeof aiModel === 'string' ? aiModel : undefined,
      systemInstruction,
      prompt,
      thinkingLevel: 'low',
      schemaDescription: '{ "title": string, "content": string, "rationale": string }',
      geminiSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Updated clause title without number prefix.' },
          content: { type: 'string', description: 'Rewritten clause legal text.' },
          rationale: { type: 'string', description: 'Brief 1-2 sentence explanation of the revision.' },
        },
        required: ['title', 'content', 'rationale'],
      },
      fallback: { title: clauseTitle, content: clauseContent, rationale: '' },
    });

    res.json(result);
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/contracts/suggest-clause', async (req, res) => {
  try {
    const {
      aiProvider,
      aiModel,
      contractTitle = '',
      contractType = 'MSA',
      language = 'id',
      jurisdiction = 'Republik Indonesia',
      prompt: userPrompt = '',
      existingTitles = [],
    } = req.body ?? {};

    if (!userPrompt) {
      res.status(400).json({ error: 'Deskripsi klausul yang ingin dibuat wajib diisi.' });
      return;
    }

    const systemInstruction = [
      'You are an expert commercial lawyer drafting a standalone contract clause.',
      language === 'en'
        ? 'Write in formal legal English.'
        : 'Tulis dalam Bahasa Indonesia hukum bisnis yang formal dan jelas.',
    ].join(' ');

    const prompt = [
      `Contract: ${contractTitle} (${contractType}), Jurisdiction: ${jurisdiction}`,
      Array.isArray(existingTitles) && existingTitles.length > 0
        ? `Existing clauses already in contract: ${existingTitles.join(', ')}`
        : '',
      `Draft a new clause for: ${userPrompt}`,
    ]
      .filter(Boolean)
      .join('\n');

    const result = await runUnifiedStructuredAi({
      provider: resolveProvider(aiProvider),
      model: typeof aiModel === 'string' ? aiModel : undefined,
      systemInstruction,
      prompt,
      thinkingLevel: 'low',
      schemaDescription: '{ "title": string, "category": string, "content": string }',
      geminiSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          category: { type: 'string' },
          content: { type: 'string' },
        },
        required: ['title', 'category', 'content'],
      },
      fallback: { title: 'Klausul Tambahan', category: 'General', content: '' },
    });

    res.json(result);
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/contracts/analyze-risk', async (req, res) => {
  try {
    const {
      aiProvider,
      aiModel,
      title = '',
      contractType = 'MSA',
      language = 'id',
      jurisdiction = 'Republik Indonesia',
      partyARole = 'Pihak Pertama',
      partyBRole = 'Pihak Kedua',
      clauses = [],
    } = req.body ?? {};

    if (!Array.isArray(clauses) || clauses.length === 0) {
      res.status(400).json({ error: 'Kontrak harus memiliki minimal satu klausul untuk dianalisis.' });
      return;
    }

    const systemInstruction = [
      'You are a meticulous corporate contract risk reviewer.',
      language === 'en'
        ? 'Provide all analysis, issues, recommendations, and suggested rewrites in English.'
        : 'Berikan seluruh ringkasan, temuan risiko, rekomendasi, dan saran redaksi klausul dalam Bahasa Indonesia yang jelas dan objektif.',
      'Focus on substantive legal and commercial risks: ambiguous obligations, missing caps on liability, unclear payment triggers, weak IP ownership, missing termination notice periods, or missing dispute resolution.',
    ].join(' ');

    const serializedClauses = clauses
      .map((c: { id: string; title: string; content: string }, idx: number) => {
        return `[Clause ID: ${c.id}] Pasal ${idx + 1}: ${c.title}\n${c.content}`;
      })
      .join('\n\n---\n\n');

    const prompt = [
      `Review this ${contractType} contract titled "${title}" governed by ${jurisdiction} between ${partyARole} and ${partyBRole}:`,
      serializedClauses,
      'Identify up to 6 key clause-level risks or ambiguities (referencing exact Clause ID) and up to 3 important missing standard clauses if applicable.',
    ].join('\n\n');

    const result = await runUnifiedStructuredAi({
      provider: resolveProvider(aiProvider),
      model: typeof aiModel === 'string' ? aiModel : undefined,
      systemInstruction,
      prompt,
      thinkingLevel: 'medium',
      schemaDescription:
        '{ "overallSummary": string, "riskLevel": "low"|"medium"|"high", "findings": [{ "clauseId": string, "clauseTitle": string, "severity": "low"|"medium"|"high", "issue": string, "recommendation": string, "suggestedRewrite": string }], "missingClauses": [{ "title": string, "category": string, "reason": string, "draftContent": string }] }',
      geminiSchema: {
        type: 'object',
        properties: {
          overallSummary: { type: 'string' },
          riskLevel: { type: 'string', enum: ['low', 'medium', 'high'] },
          findings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                clauseId: { type: 'string' },
                clauseTitle: { type: 'string' },
                severity: { type: 'string', enum: ['low', 'medium', 'high'] },
                issue: { type: 'string' },
                recommendation: { type: 'string' },
                suggestedRewrite: { type: 'string' },
              },
              required: [
                'clauseId',
                'clauseTitle',
                'severity',
                'issue',
                'recommendation',
                'suggestedRewrite',
              ],
            },
          },
          missingClauses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                category: { type: 'string' },
                reason: { type: 'string' },
                draftContent: { type: 'string' },
              },
              required: ['title', 'category', 'reason', 'draftContent'],
            },
          },
        },
        required: ['overallSummary', 'riskLevel', 'findings', 'missingClauses'],
      },
      fallback: {
        overallSummary: '',
        riskLevel: 'medium',
        findings: [],
        missingClauses: [],
      },
    });

    res.json(result);
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/contracts/chat', async (req, res) => {
  try {
    const {
      aiProvider,
      aiModel,
      message = '',
      history = [],
      currentContract = null,
    } = req.body ?? {};

    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const systemInstruction = [
      'You are AktaForge AI, an approachable, expert business contract counsel inside an interactive chat-first contract builder.',
      'Respond naturally and concisely in the same language the user writes (Indonesian by default if user writes Indonesian, English if English).',
      'When the user asks to create a new contract OR modify/add/remove/translate/refine any part of the current contract, set hasContractUpdate=true and provide the complete updated contract object in `contract` (8-12 well-structured commercial clauses for a new contract, or full updated clauses array when modifying).',
      'When the user is only asking a general question or greeting without requesting a draft or edit, set hasContractUpdate=false and contract=null.',
      'When drafting a contract from a brief prompt, infer sensible commercial defaults for missing party addresses/roles/dates (using today ' +
        todayStr +
        ' as effectiveDate if unspecified) so the document is immediately usable without forcing the user through rigid forms, and mention in your reply that they can refine any detail via chat.',
      'Return valid JSON matching the schema.',
    ].join(' ');

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m: { role?: string; text?: string }) =>
            `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${String(m.text || '').slice(0, 800)}`,
          )
          .join('\n')
      : '';

    const contractContext = currentContract
      ? `Current Active Contract JSON:\n${JSON.stringify({
          title: currentContract.title,
          contractType: currentContract.contractType,
          language: currentContract.language,
          jurisdiction: currentContract.jurisdiction,
          effectiveDate: currentContract.effectiveDate,
          partyAName: currentContract.partyAName,
          partyARole: currentContract.partyARole,
          partyAAddress: currentContract.partyAAddress,
          partyBName: currentContract.partyBName,
          partyBRole: currentContract.partyBRole,
          partyBAddress: currentContract.partyBAddress,
          contractValue: currentContract.contractValue,
          preamble: currentContract.preamble,
          clauses: Array.isArray(currentContract.clauses)
            ? currentContract.clauses.map((c: { title: string; category: string; content: string }) => ({
                title: c.title,
                category: c.category,
                content: c.content,
              }))
            : [],
        })}`
      : 'No contract drafted yet in this session.';

    const prompt = [
      contractContext,
      safeHistory ? `Recent Conversation:\n${safeHistory}` : '',
      `Latest User Message:\n${message.trim()}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const result = await runUnifiedStructuredAi({
      provider: resolveProvider(aiProvider),
      model: typeof aiModel === 'string' ? aiModel : undefined,
      systemInstruction,
      prompt,
      thinkingLevel: 'medium',
      schemaDescription:
        '{ "reply": string, "hasContractUpdate": boolean, "contract": { "title": string, "contractType": "MSA"|"NDA"|"Employment"|"Partnership"|"SaaS"|"Vendor"|"IPAssignment"|"Custom", "language": "id"|"en", "jurisdiction": string, "effectiveDate": string, "partyAName": string, "partyARole": string, "partyAAddress": string, "partyBName": string, "partyBRole": string, "partyBAddress": string, "contractValue": string, "preamble": string, "clauses": [{ "title": string, "category": string, "content": string }] } | null }',
      geminiSchema: {
        type: 'object',
        properties: {
          reply: { type: 'string', description: 'Conversational reply to the user.' },
          hasContractUpdate: {
            type: 'boolean',
            description: 'True when creating or updating the contract document.',
          },
          contract: {
            type: 'object',
            nullable: true,
            properties: {
              title: { type: 'string' },
              contractType: {
                type: 'string',
                enum: ['MSA', 'NDA', 'Employment', 'Partnership', 'SaaS', 'Vendor', 'IPAssignment', 'Custom'],
              },
              language: { type: 'string', enum: ['id', 'en'] },
              jurisdiction: { type: 'string' },
              effectiveDate: { type: 'string' },
              partyAName: { type: 'string' },
              partyARole: { type: 'string' },
              partyAAddress: { type: 'string' },
              partyBName: { type: 'string' },
              partyBRole: { type: 'string' },
              partyBAddress: { type: 'string' },
              contractValue: { type: 'string' },
              preamble: { type: 'string' },
              clauses: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    category: { type: 'string' },
                    content: { type: 'string' },
                  },
                  required: ['title', 'category', 'content'],
                },
              },
            },
            required: [
              'title',
              'contractType',
              'language',
              'jurisdiction',
              'effectiveDate',
              'partyAName',
              'partyARole',
              'partyAAddress',
              'partyBName',
              'partyBRole',
              'partyBAddress',
              'contractValue',
              'preamble',
              'clauses',
            ],
          },
        },
        required: ['reply', 'hasContractUpdate'],
      },
      fallback: {
        reply: 'Maaf, saya belum dapat memproses permintaan tersebut.',
        hasContractUpdate: false,
        contract: null,
      },
    });

    res.json(result);
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AktaForge server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
