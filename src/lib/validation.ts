import type {
  ClauseItem,
  ContractDocument,
  ContractLanguage,
  ContractStatus,
  ContractType,
  SavedClause,
} from '../types/contract';

const VALID_TYPES: ContractType[] = [
  'MSA',
  'NDA',
  'Employment',
  'Partnership',
  'SaaS',
  'Vendor',
  'IPAssignment',
  'Custom',
];

const VALID_LANGUAGES: ContractLanguage[] = ['id', 'en'];
const VALID_STATUSES: ContractStatus[] = ['draft', 'review', 'finalized'];

export function createSafeId(prefix = 'item'): string {
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
}

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

export function sanitizeClause(clause: ClauseItem): ClauseItem {
  return {
    id: clampStr(clause.id || createSafeId('cl'), 64, createSafeId('cl')).replace(/[^a-zA-Z0-9_\-]/g, '_'),
    title: clampStr(clause.title.trim() || 'Klausul Tanpa Judul', 200, 'Klausul Tanpa Judul'),
    category: clampStr(clause.category.trim() || 'General', 60, 'General'),
    content: clampStr(clause.content, 8000, ''),
  };
}

export function sanitizeContractForFirestore(
  doc: ContractDocument,
  ownerId: string,
) {
  const safeClauses = doc.clauses.slice(0, 35).map(sanitizeClause);

  return {
    ownerId: clampStr(ownerId, 128),
    title: clampStr(doc.title.trim() || 'Untitled Business Contract', 200, 'Untitled Business Contract'),
    contractType: VALID_TYPES.includes(doc.contractType) ? doc.contractType : 'Custom',
    language: VALID_LANGUAGES.includes(doc.language) ? doc.language : 'id',
    status: VALID_STATUSES.includes(doc.status) ? doc.status : 'draft',
    jurisdiction: clampStr(doc.jurisdiction, 120),
    effectiveDate: clampStr(doc.effectiveDate, 40),
    partyAName: clampStr(doc.partyAName, 160),
    partyARole: clampStr(doc.partyARole, 80),
    partyAAddress: clampStr(doc.partyAAddress, 300),
    partyBName: clampStr(doc.partyBName, 160),
    partyBRole: clampStr(doc.partyBRole, 80),
    partyBAddress: clampStr(doc.partyBAddress, 300),
    contractValue: clampStr(doc.contractValue, 80),
    preamble: clampStr(doc.preamble, 3000),
    clauses: safeClauses,
  };
}

export function sanitizeSavedClauseForFirestore(
  clause: Pick<SavedClause, 'title' | 'category' | 'language' | 'content'>,
  ownerId: string,
) {
  return {
    ownerId: clampStr(ownerId, 128),
    title: clampStr(clause.title.trim() || 'Untitled Clause', 160, 'Untitled Clause'),
    category: clampStr(clause.category.trim() || 'General', 60, 'General'),
    language: VALID_LANGUAGES.includes(clause.language) ? clause.language : 'id',
    content: clampStr(clause.content.trim() || '-', 8000, '-'),
  };
}
