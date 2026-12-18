export type ContractType =
  | 'MSA'
  | 'NDA'
  | 'Employment'
  | 'Partnership'
  | 'SaaS'
  | 'Vendor'
  | 'IPAssignment'
  | 'Custom';

export type ContractLanguage = 'id' | 'en';

export type ContractStatus = 'draft' | 'review' | 'finalized';

export interface ClauseItem {
  id: string;
  title: string;
  category: string;
  content: string;
}

export interface ContractDocument {
  id: string;
  ownerId: string;
  title: string;
  contractType: ContractType;
  language: ContractLanguage;
  status: ContractStatus;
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
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface SavedClause {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  language: ContractLanguage;
  content: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface RiskFinding {
  clauseId: string;
  clauseTitle: string;
  severity: 'low' | 'medium' | 'high';
  issue: string;
  recommendation: string;
  suggestedRewrite: string;
}

export interface MissingClauseSuggestion {
  title: string;
  category: string;
  reason: string;
  draftContent: string;
}

export interface RiskAnalysisResult {
  overallSummary: string;
  riskLevel: 'low' | 'medium' | 'high';
  findings: RiskFinding[];
  missingClauses: MissingClauseSuggestion[];
}

export interface GenerateContractRequest {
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
  duration: string;
  scopeSummary: string;
  specialInstructions: string;
}

export type AppView = 'editor' | 'contracts' | 'templates' | 'clauses';

export type AiProviderId = 'gemini' | 'claude' | 'llamacpp';

export interface AiEngineConfig {
  provider: AiProviderId;
  model: string;
  llamaMode: 'browser' | 'server';
  llamaUrl: string;
}

export interface ServerProviderStatus {
  gemini: { configured: boolean; models: string[] };
  claude: { configured: boolean; models: string[] };
  llamacppServer: { configured: boolean; defaultModel: string };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  updatedContractTitle?: string;
  clauseCount?: number;
  createdAt: number;
}

export interface ChatContractDraftPayload {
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
  clauses: Array<{ title: string; category: string; content: string }>;
}

export interface ChatContractResponse {
  reply: string;
  hasContractUpdate: boolean;
  contract?: ChatContractDraftPayload | null;
}

