import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Save,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { AiEngineModal } from './components/AiEngineModal';
import { ClauseEditorCard } from './components/ClauseEditorCard';
import { ClauseLibraryView } from './components/ClauseLibraryView';
import { ContractChatbox } from './components/ContractChatbox';
import { ContractPaperPreview } from './components/ContractPaperPreview';
import { ContractsDirectoryView } from './components/ContractsDirectoryView';
import { GenerateContractModal } from './components/GenerateContractModal';
import { RiskReviewPanel } from './components/RiskReviewPanel';
import { TemplatesGalleryView } from './components/TemplatesGalleryView';
import { TopBar } from './components/TopBar';
import { buildContractFromTemplate } from './data/templates';
import {
  analyzeRiskWithAi,
  chatContractWithAi,
  generateContractWithAi,
  loadAiEngineConfig,
  rewriteClauseWithAi,
  saveAiEngineConfig,
  suggestClauseWithAi,
} from './lib/aiClient';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  createSafeId,
  sanitizeContractForFirestore,
  sanitizeSavedClauseForFirestore,
} from './lib/validation';
import type {
  AiEngineConfig,
  AppView,
  ChatMessage,
  ClauseItem,
  ContractDocument,
  ContractLanguage,
  ContractStatus,
  ContractType,
  GenerateContractRequest,
  MissingClauseSuggestion,
  RiskAnalysisResult,
  SavedClause,
} from './types/contract';

const CHATS_STORAGE_KEY = 'aktaforge_chats_v1';

function timestampToDate(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function loadStoredChats(): Record<string, ChatMessage[]> {
  try {
    const raw = window.localStorage.getItem(CHATS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ChatMessage[]>;
  } catch {
    return {};
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [activeView, setActiveView] = useState<AppView>('editor');
  const [rightTab, setRightTab] = useState<'preview' | 'edit' | 'risk'>('preview');
  const [mobilePane, setMobilePane] = useState<'chat' | 'document'>('chat');

  const [contracts, setContracts] = useState<ContractDocument[]>([]);
  const [activeContractId, setActiveContractId] = useState<string | null>(null);
  const [savedClauses, setSavedClauses] = useState<SavedClause[]>([]);

  const [chatsBySession, setChatsBySession] = useState<Record<string, ChatMessage[]>>(
    () => loadStoredChats(),
  );
  const [scratchChatId, setScratchChatId] = useState<string>(() =>
    createSafeId('chat'),
  );
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [cloudIds, setCloudIds] = useState<Set<string>>(() => new Set());
  const [persistedFinalizedIds, setPersistedFinalizedIds] = useState<Set<string>>(
    () => new Set(),
  );

  const [showPartyDetails, setShowPartyDetails] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiEngine, setAiEngine] = useState<AiEngineConfig>(() => loadAiEngineConfig());

  const [aiClausePrompt, setAiClausePrompt] = useState('');
  const [isDraftingClause, setIsDraftingClause] = useState(false);

  const [riskAnalysis, setRiskAnalysis] = useState<RiskAnalysisResult | null>(null);
  const [isAnalyzingRisk, setIsAnalyzingRisk] = useState(false);
  const [riskError, setRiskError] = useState<string | null>(null);

  const [notice, setNotice] = useState<{ type: 'info' | 'error'; text: string } | null>(
    null,
  );

  const activeContract = useMemo(
    () => contracts.find((c) => c.id === activeContractId) ?? null,
    [contracts, activeContractId],
  );

  const currentChatKey = activeContract ? activeContract.id : scratchChatId;
  const currentMessages = chatsBySession[currentChatKey] ?? [];
  const isLocked = activeContract?.status === 'finalized';

  const showNotice = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setNotice({ text, type });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Persist chat logs locally
  useEffect(() => {
    try {
      window.localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chatsBySession));
    } catch {
      // Ignore storage quota errors
    }
  }, [chatsBySession]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load Firestore data once auth is ready & user signed in
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    async function loadUserData(uid: string) {
      setIsLoadingData(true);
      try {
        const contractsRef = collection(db, 'contracts');
        const contractsQuery = query(
          contractsRef,
          where('ownerId', '==', uid),
          limit(50),
        );
        const contractsSnap = await getDocs(contractsQuery).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'contracts'),
        );

        const loadedContracts: ContractDocument[] = contractsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? uid),
            title: String(data.title ?? 'Untitled Contract'),
            contractType: (data.contractType as ContractType) ?? 'Custom',
            language: (data.language as ContractLanguage) ?? 'id',
            status: (data.status as ContractStatus) ?? 'draft',
            jurisdiction: String(data.jurisdiction ?? ''),
            effectiveDate: String(data.effectiveDate ?? ''),
            partyAName: String(data.partyAName ?? ''),
            partyARole: String(data.partyARole ?? ''),
            partyAAddress: String(data.partyAAddress ?? ''),
            partyBName: String(data.partyBName ?? ''),
            partyBRole: String(data.partyBRole ?? ''),
            partyBAddress: String(data.partyBAddress ?? ''),
            contractValue: String(data.contractValue ?? ''),
            preamble: String(data.preamble ?? ''),
            clauses: Array.isArray(data.clauses) ? (data.clauses as ClauseItem[]) : [],
            createdAt: timestampToDate(data.createdAt),
            updatedAt: timestampToDate(data.updatedAt),
          };
        });

        loadedContracts.sort(
          (a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0),
        );

        const clausesRef = collection(db, 'savedClauses');
        const clausesQuery = query(
          clausesRef,
          where('ownerId', '==', uid),
          limit(50),
        );
        const clausesSnap = await getDocs(clausesQuery).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'savedClauses'),
        );

        const loadedClauses: SavedClause[] = clausesSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? uid),
            title: String(data.title ?? ''),
            category: String(data.category ?? 'General'),
            language: (data.language as ContractLanguage) ?? 'id',
            content: String(data.content ?? ''),
            createdAt: timestampToDate(data.createdAt),
            updatedAt: timestampToDate(data.updatedAt),
          };
        });

        if (cancelled) return;

        setCloudIds(new Set(loadedContracts.map((c) => c.id)));
        setPersistedFinalizedIds(
          new Set(
            loadedContracts
              .filter((c) => c.status === 'finalized')
              .map((c) => c.id),
          ),
        );

        if (loadedContracts.length > 0) {
          setContracts((prev) => {
            const loadedIds = new Set(loadedContracts.map((c) => c.id));
            const localUnsaved = prev.filter((c) => !loadedIds.has(c.id));
            return [...localUnsaved, ...loadedContracts];
          });
        }
        setSavedClauses(loadedClauses);
      } catch (err) {
        if (!cancelled) {
          showNotice(
            err instanceof Error ? err.message : 'Gagal memuat data cloud.',
            'error',
          );
        }
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    }

    void loadUserData(user.uid);
    return () => {
      cancelled = true;
    };
  }, [authReady, user, showNotice]);

  const updateActiveContract = useCallback(
    (updater: (prev: ContractDocument) => ContractDocument) => {
      if (!activeContractId) return;
      setContracts((prevList) =>
        prevList.map((item) =>
          item.id === activeContractId ? updater(item) : item,
        ),
      );
      setIsDirty(true);
    },
    [activeContractId],
  );

  const persistContractToCloud = useCallback(
    async (contractToSave: ContractDocument, explicit = false) => {
      if (!user) {
        if (explicit) {
          showNotice('Masuk dengan Google terlebih dahulu untuk menyimpan ke cloud.');
        }
        return;
      }

      if (persistedFinalizedIds.has(contractToSave.id)) {
        return;
      }

      setIsSaving(true);
      const path = `contracts/${contractToSave.id}`;
      try {
        const sanitized = sanitizeContractForFirestore(contractToSave, user.uid);
        const docRef = doc(db, 'contracts', contractToSave.id);
        const existsInCloud = cloudIds.has(contractToSave.id);

        if (!existsInCloud) {
          await setDoc(docRef, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.CREATE, path));

          setCloudIds((prev) => new Set(prev).add(contractToSave.id));
        } else {
          await updateDoc(docRef, {
            ...sanitized,
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, path));
        }

        if (contractToSave.status === 'finalized') {
          setPersistedFinalizedIds((prev) => new Set(prev).add(contractToSave.id));
        }

        setIsDirty(false);
        if (explicit) {
          showNotice('Kontrak berhasil disimpan ke cloud.');
        }
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Gagal menyimpan kontrak.',
          'error',
        );
      } finally {
        setIsSaving(false);
      }
    },
    [user, cloudIds, persistedFinalizedIds, showNotice],
  );

  // Debounced auto-save when signed in and dirty
  const autoSaveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!user || !isDirty || !activeContract) return;
    if (persistedFinalizedIds.has(activeContract.id)) return;
    if (activeContract.status === 'finalized') return;

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      void persistContractToCloud(activeContract, false);
    }, 1800);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [user, isDirty, activeContract, persistedFinalizedIds, persistContractToCloud]);

  const handleStartNewChat = () => {
    setActiveContractId(null);
    setScratchChatId(createSafeId('chat'));
    setRiskAnalysis(null);
    setRiskError(null);
    setChatError(null);
    setActiveView('editor');
    setMobilePane('chat');
  };

  const handleSendChat = async (text: string) => {
    setChatError(null);
    const userMsg: ChatMessage = {
      id: createSafeId('msg'),
      role: 'user',
      text,
      createdAt: Date.now(),
    };

    const existingThread = chatsBySession[currentChatKey] ?? [];
    const nextThread = [...existingThread, userMsg];
    setChatsBySession((prev) => ({ ...prev, [currentChatKey]: nextThread }));
    setIsSendingChat(true);

    try {
      const response = await chatContractWithAi(
        {
          message: text,
          history: existingThread.map((m) => ({ role: m.role, text: m.text })),
          currentContract: activeContract
            ? {
                title: activeContract.title,
                contractType: activeContract.contractType,
                language: activeContract.language,
                jurisdiction: activeContract.jurisdiction,
                effectiveDate: activeContract.effectiveDate,
                partyAName: activeContract.partyAName,
                partyARole: activeContract.partyARole,
                partyAAddress: activeContract.partyAAddress,
                partyBName: activeContract.partyBName,
                partyBRole: activeContract.partyBRole,
                partyBAddress: activeContract.partyBAddress,
                contractValue: activeContract.contractValue,
                preamble: activeContract.preamble,
                clauses: activeContract.clauses,
              }
            : null,
        },
        aiEngine,
      );

      let updatedTitle: string | undefined;
      let updatedClauseCount: number | undefined;
      let targetKey = currentChatKey;

      if (response.hasContractUpdate && response.contract) {
        const draft = response.contract;
        const clauses: ClauseItem[] = Array.isArray(draft.clauses)
          ? draft.clauses.slice(0, 35).map((c) => ({
              id: createSafeId('cl'),
              title: String(c.title || 'Klausul'),
              category: String(c.category || 'General'),
              content: String(c.content || ''),
            }))
          : [];

        if (activeContract) {
          const updatedDoc: ContractDocument = {
            ...activeContract,
            title: String(draft.title || activeContract.title),
            contractType: draft.contractType || activeContract.contractType,
            language: draft.language || activeContract.language,
            jurisdiction: String(draft.jurisdiction || activeContract.jurisdiction),
            effectiveDate: String(draft.effectiveDate || activeContract.effectiveDate),
            partyAName: String(draft.partyAName || activeContract.partyAName),
            partyARole: String(draft.partyARole || activeContract.partyARole),
            partyAAddress: String(draft.partyAAddress || activeContract.partyAAddress),
            partyBName: String(draft.partyBName || activeContract.partyBName),
            partyBRole: String(draft.partyBRole || activeContract.partyBRole),
            partyBAddress: String(draft.partyBAddress || activeContract.partyBAddress),
            contractValue: String(draft.contractValue || activeContract.contractValue),
            preamble: String(draft.preamble || activeContract.preamble),
            clauses: clauses.length > 0 ? clauses : activeContract.clauses,
          };
          setContracts((prev) =>
            prev.map((c) => (c.id === activeContract.id ? updatedDoc : c)),
          );
          setIsDirty(true);
          updatedTitle = updatedDoc.title;
          updatedClauseCount = updatedDoc.clauses.length;
        } else {
          const newId = createSafeId('ctr');
          const createdDoc: ContractDocument = {
            id: newId,
            ownerId: user?.uid ?? 'local',
            title: String(draft.title || 'Perjanjian Bisnis'),
            contractType: draft.contractType || 'Custom',
            language: draft.language || 'id',
            status: 'draft',
            jurisdiction: String(draft.jurisdiction || 'Republik Indonesia'),
            effectiveDate: String(
              draft.effectiveDate || new Date().toISOString().slice(0, 10),
            ),
            partyAName: String(draft.partyAName || 'Pihak Pertama'),
            partyARole: String(draft.partyARole || 'Pihak Pertama'),
            partyAAddress: String(draft.partyAAddress || '-'),
            partyBName: String(draft.partyBName || 'Pihak Kedua'),
            partyBRole: String(draft.partyBRole || 'Pihak Kedua'),
            partyBAddress: String(draft.partyBAddress || '-'),
            contractValue: String(draft.contractValue || '-'),
            preamble: String(draft.preamble || ''),
            clauses,
          };
          setContracts((prev) => [createdDoc, ...prev]);
          setActiveContractId(newId);
          setRightTab('preview');
          targetKey = newId;
          updatedTitle = createdDoc.title;
          updatedClauseCount = createdDoc.clauses.length;

          if (user) {
            void persistContractToCloud(createdDoc, false);
          } else {
            setIsDirty(true);
          }
        }
      }

      const assistantMsg: ChatMessage = {
        id: createSafeId('msg'),
        role: 'assistant',
        text: response.reply || 'Draf kontrak telah diperbarui.',
        updatedContractTitle: updatedTitle,
        clauseCount: updatedClauseCount,
        createdAt: Date.now(),
      };

      setChatsBySession((prev) => {
        const finalThread = [...nextThread, assistantMsg];
        const nextMap = { ...prev, [targetKey]: finalThread };
        if (targetKey !== currentChatKey) {
          delete nextMap[currentChatKey];
        }
        return nextMap;
      });
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Gagal berkomunikasi dengan AI.',
      );
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleStatusChange = async (nextStatus: ContractStatus) => {
    if (!activeContract) return;
    const wasPersistedFinalized = persistedFinalizedIds.has(activeContract.id);

    if (wasPersistedFinalized && nextStatus !== 'finalized') {
      if (!user) return;
      setIsSaving(true);
      const path = `contracts/${activeContract.id}`;
      try {
        await updateDoc(doc(db, 'contracts', activeContract.id), {
          status: 'draft',
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, path));

        setPersistedFinalizedIds((prev) => {
          const next = new Set(prev);
          next.delete(activeContract.id);
          return next;
        });
        setContracts((prevList) =>
          prevList.map((item) =>
            item.id === activeContract.id ? { ...item, status: 'draft' } : item,
          ),
        );
        setIsDirty(false);
        showNotice('Kontrak dibuka kembali ke status Draf.');
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Gagal membuka kunci kontrak.',
          'error',
        );
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const updated: ContractDocument = { ...activeContract, status: nextStatus };
    setContracts((prevList) =>
      prevList.map((item) =>
        item.id === activeContract.id ? updated : item,
      ),
    );
    if (nextStatus === 'finalized' && user) {
      await persistContractToCloud(updated, true);
    } else {
      setIsDirty(true);
    }
  };

  const handleGenerateContract = async (payload: GenerateContractRequest) => {
    const data = await generateContractWithAi(payload, aiEngine);
    const newId = createSafeId('ctr');

    const newDoc: ContractDocument = {
      id: newId,
      ownerId: user?.uid ?? 'local',
      title: String(data.title || `${payload.contractType} Agreement`),
      contractType: payload.contractType,
      language: payload.language,
      status: 'draft',
      jurisdiction: payload.jurisdiction,
      effectiveDate: payload.effectiveDate,
      partyAName: payload.partyAName,
      partyARole: payload.partyARole,
      partyAAddress: payload.partyAAddress,
      partyBName: payload.partyBName,
      partyBRole: payload.partyBRole,
      partyBAddress: payload.partyBAddress,
      contractValue: payload.contractValue,
      preamble: String(data.preamble || ''),
      clauses: Array.isArray(data.clauses)
        ? data.clauses.slice(0, 35).map((c) => ({
            id: createSafeId('cl'),
            title: String(c.title || 'Klausul'),
            category: String(c.category || 'General'),
            content: String(c.content || ''),
          }))
        : [],
    };

    setContracts((prev) => [newDoc, ...prev]);
    setActiveContractId(newDoc.id);
    setChatsBySession((prev) => ({
      ...prev,
      [newDoc.id]: [
        {
          id: createSafeId('msg'),
          role: 'assistant',
          text: `Draf "${newDoc.title}" telah dibuat. Anda dapat meminta saya mengubah pasal, menyesuaikan pembayaran, atau menerjemahkannya langsung di chat ini.`,
          updatedContractTitle: newDoc.title,
          clauseCount: newDoc.clauses.length,
          createdAt: Date.now(),
        },
      ],
    }));
    setActiveView('editor');
    setRightTab('preview');
    setRiskAnalysis(null);
    setRiskError(null);
    setIsDirty(true);

    if (user) {
      await persistContractToCloud(newDoc, true);
    } else {
      showNotice('Draf kontrak AI berhasil disusun.');
    }
  };

  const handleUseTemplate = async (type: ContractType, language: ContractLanguage) => {
    const created = buildContractFromTemplate(type, language, user?.uid ?? 'local');
    setContracts((prev) => [created, ...prev]);
    setActiveContractId(created.id);
    setChatsBySession((prev) => ({
      ...prev,
      [created.id]: [
        {
          id: createSafeId('msg'),
          role: 'assistant',
          text: `Template "${created.title}" siap digunakan. Beri tahu saya jika ingin menyesuaikan nama pihak, nilai kontrak, atau menambah klausul khusus.`,
          updatedContractTitle: created.title,
          clauseCount: created.clauses.length,
          createdAt: Date.now(),
        },
      ],
    }));
    setActiveView('editor');
    setRightTab('preview');
    setRiskAnalysis(null);
    setIsDirty(true);
    if (user) {
      await persistContractToCloud(created, true);
    }
  };

  const handleDeleteContract = async (id: string) => {
    if (user && cloudIds.has(id)) {
      const path = `contracts/${id}`;
      try {
        await deleteDoc(doc(db, 'contracts', id)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, path),
        );
        setCloudIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Gagal menghapus kontrak.',
          'error',
        );
        return;
      }
    }

    setContracts((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (id === activeContractId) {
        setActiveContractId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
    showNotice('Kontrak dihapus.');
  };

  const handleAiRewriteClause = async (
    clause: ClauseItem,
    instruction: string,
  ) => {
    if (!activeContract) {
      throw new Error('Belum ada kontrak aktif.');
    }
    return rewriteClauseWithAi(
      {
        contractTitle: activeContract.title,
        contractType: activeContract.contractType,
        language: activeContract.language,
        jurisdiction: activeContract.jurisdiction,
        clauseTitle: clause.title,
        clauseContent: clause.content,
        instruction,
        partyContext: `${activeContract.partyARole}: ${activeContract.partyAName}; ${activeContract.partyBRole}: ${activeContract.partyBName}`,
      },
      aiEngine,
    );
  };

  const handleAddBlankClause = () => {
    if (!activeContract || isLocked || activeContract.clauses.length >= 35) return;
    updateActiveContract((prev) => ({
      ...prev,
      clauses: [
        ...prev.clauses,
        {
          id: createSafeId('cl'),
          title:
            prev.language === 'en' ? 'Additional Provision' : 'Ketentuan Tambahan',
          category: 'General',
          content: '',
        },
      ],
    }));
  };

  const handleDraftAiClause = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activeContract ||
      !aiClausePrompt.trim() ||
      isLocked ||
      activeContract.clauses.length >= 35
    ) {
      return;
    }
    setIsDraftingClause(true);
    try {
      const data = await suggestClauseWithAi(
        {
          contractTitle: activeContract.title,
          contractType: activeContract.contractType,
          language: activeContract.language,
          jurisdiction: activeContract.jurisdiction,
          prompt: aiClausePrompt.trim(),
          existingTitles: activeContract.clauses.map((c) => c.title),
        },
        aiEngine,
      );
      updateActiveContract((prev) => ({
        ...prev,
        clauses: [
          ...prev.clauses,
          {
            id: createSafeId('cl'),
            title: String(data.title || 'Klausul Tambahan'),
            category: String(data.category || 'General'),
            content: String(data.content || ''),
          },
        ],
      }));
      setAiClausePrompt('');
      showNotice('Klausul AI ditambahkan ke kontrak.');
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menyusun klausul AI.',
        'error',
      );
    } finally {
      setIsDraftingClause(false);
    }
  };

  const handleRunRiskAnalysis = async () => {
    if (!activeContract) return;
    setIsAnalyzingRisk(true);
    setRiskError(null);
    setRightTab('risk');
    setMobilePane('document');
    try {
      const data = await analyzeRiskWithAi(
        {
          title: activeContract.title,
          contractType: activeContract.contractType,
          language: activeContract.language,
          jurisdiction: activeContract.jurisdiction,
          partyARole: activeContract.partyARole,
          partyBRole: activeContract.partyBRole,
          clauses: activeContract.clauses,
        },
        aiEngine,
      );
      setRiskAnalysis(data);
    } catch (err) {
      setRiskError(
        err instanceof Error ? err.message : 'Gagal menganalisis risiko kontrak.',
      );
    } finally {
      setIsAnalyzingRisk(false);
    }
  };

  const handleApplyRiskRewrite = (clauseId: string, newContent: string) => {
    if (isLocked) return;
    updateActiveContract((prev) => ({
      ...prev,
      clauses: prev.clauses.map((c) =>
        c.id === clauseId ? { ...c, content: newContent } : c,
      ),
    }));
    showNotice('Saran redaksi diterapkan ke klausul.');
  };

  const handleInsertMissingClause = (suggestion: MissingClauseSuggestion) => {
    if (!activeContract || isLocked || activeContract.clauses.length >= 35) return;
    updateActiveContract((prev) => ({
      ...prev,
      clauses: [
        ...prev.clauses,
        {
          id: createSafeId('cl'),
          title: suggestion.title,
          category: suggestion.category || 'General',
          content: suggestion.draftContent,
        },
      ],
    }));
    showNotice(`Klausul "${suggestion.title}" disisipkan.`);
  };

  const handleSaveClauseToLibrary = async (clause: {
    title: string;
    category: string;
    language?: ContractLanguage;
    content: string;
  }) => {
    const id = createSafeId('lib');
    const lang = clause.language ?? activeContract?.language ?? 'id';
    const newItem: SavedClause = {
      id,
      ownerId: user?.uid ?? 'local',
      title: clause.title,
      category: clause.category || 'General',
      language: lang,
      content: clause.content,
    };

    if (user) {
      const path = `savedClauses/${id}`;
      try {
        const sanitized = sanitizeSavedClauseForFirestore(newItem, user.uid);
        await setDoc(doc(db, 'savedClauses', id), {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, path));
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Gagal menyimpan klausul ke pustaka.',
          'error',
        );
        return;
      }
    }

    setSavedClauses((prev) => [newItem, ...prev]);
    showNotice(`"${clause.title}" disimpan ke Pustaka Klausul.`);
  };

  const handleDeleteSavedClause = async (id: string) => {
    if (user) {
      const path = `savedClauses/${id}`;
      try {
        await deleteDoc(doc(db, 'savedClauses', id)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, path),
        );
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Gagal menghapus klausul.',
          'error',
        );
        return;
      }
    }
    setSavedClauses((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.',
        'error',
      );
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setCloudIds(new Set());
    setPersistedFinalizedIds(new Set());
    setSavedClauses([]);
    setContracts([]);
    setActiveContractId(null);
    setScratchChatId(createSafeId('chat'));
    setIsDirty(false);
  };

  return (
    <div className="min-h-screen h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenNewModal={handleStartNewChat}
      />

      {notice && (
        <div
          role="status"
          className={`no-print px-6 py-2 text-xs font-medium border-b shrink-0 ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-slate-900 border-slate-900 text-white'
          }`}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {activeView === 'contracts' && (
        <main className="flex-1 overflow-y-auto">
          <ContractsDirectoryView
            contracts={contracts}
            activeContractId={activeContractId ?? ''}
            isLoading={isLoadingData}
            isSignedIn={Boolean(user)}
            onSelectContract={(item) => {
              setActiveContractId(item.id);
              setActiveView('editor');
              setRightTab('preview');
              setRiskAnalysis(null);
            }}
            onDeleteContract={(id) => void handleDeleteContract(id)}
            onOpenNewModal={handleStartNewChat}
            onSignIn={() => void handleSignIn()}
          />
        </main>
      )}

      {activeView === 'templates' && (
        <main className="flex-1 overflow-y-auto">
          <TemplatesGalleryView
            onUseTemplate={(type, lang) => void handleUseTemplate(type, lang)}
            onOpenAiWizard={() => setIsNewModalOpen(true)}
          />
        </main>
      )}

      {activeView === 'clauses' && (
        <main className="flex-1 overflow-y-auto">
          <ClauseLibraryView
            savedClauses={savedClauses}
            isSignedIn={Boolean(user)}
            isLocked={Boolean(isLocked)}
            onCreateClause={handleSaveClauseToLibrary}
            onDeleteClause={handleDeleteSavedClause}
            onInsertIntoContract={(clause) => {
              if (!activeContract) {
                const starter = buildContractFromTemplate('Custom', 'id', user?.uid ?? 'local');
                starter.clauses = [{ ...clause, id: createSafeId('cl') }];
                setContracts((prev) => [starter, ...prev]);
                setActiveContractId(starter.id);
              } else {
                updateActiveContract((prev) => ({
                  ...prev,
                  clauses: [
                    ...prev.clauses,
                    { ...clause, id: createSafeId('cl') },
                  ],
                }));
              }
              setActiveView('editor');
              setRightTab('preview');
              showNotice(`Klausul "${clause.title}" disisipkan ke kontrak aktif.`);
            }}
          />
        </main>
      )}

      {activeView === 'editor' && (
        <div className="flex-1 flex min-h-0">
          {/* Left Workspace Sidebar */}
          <aside className="no-print hidden lg:flex w-[260px] shrink-0 bg-white border-r border-slate-200 flex-col justify-between">
            <div className="p-4 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-500">
                  Riwayat Kontrak ({contracts.length})
                </h2>
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  + Chat Baru
                </button>
              </div>

              {contracts.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 leading-relaxed">
                  Belum ada kontrak. Mulai percakapan di chatbox untuk membuat draf pertama Anda.
                </div>
              ) : (
                <div className="space-y-1">
                  {contracts.map((item) => {
                    const isCurrent = item.id === activeContract?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveContractId(item.id);
                          setRiskAnalysis(null);
                          setRightTab('preview');
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-slate-100 text-slate-900'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate">
                          <span>{item.contractType}</span>
                          <span className="mx-1" aria-hidden="true">·</span>
                          <span>
                            {item.status === 'finalized'
                              ? 'Final'
                              : item.status === 'review'
                                ? 'Tinjauan'
                                : 'Draf'}
                          </span>
                          <span className="mx-1" aria-hidden="true">·</span>
                          <span>{item.clauses.length} pasal</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50/70">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {user.displayName || 'Pengguna Terdaftar'}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    title="Keluar"
                    aria-label="Keluar dari akun"
                    className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="w-full h-9 inline-flex items-center justify-center gap-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Masuk Google (Cloud Sync)</span>
                </button>
              )}
            </div>
          </aside>

          {/* Main Split: AI Chatbox + Live Document Workspace */}
          <main className="flex-1 min-w-0 grid grid-cols-1 xl:grid-cols-12 min-h-0">
            {/* Left Split: Primary AI Chatbox */}
            <section
              className={`no-print xl:col-span-5 border-r border-slate-200 flex flex-col min-h-0 ${
                mobilePane !== 'chat' ? 'hidden xl:flex' : 'flex'
              }`}
            >
              <ContractChatbox
                messages={currentMessages}
                hasDraft={Boolean(activeContract)}
                isLocked={Boolean(isLocked)}
                isSending={isSendingChat}
                aiEngine={aiEngine}
                error={chatError}
                onSendMessage={handleSendChat}
                onOpenAiSettings={() => setIsAiModalOpen(true)}
                onOpenFormModal={() => setIsNewModalOpen(true)}
                onViewDocument={() => setMobilePane('document')}
              />
            </section>

            {/* Right Split: Live Document Preview / Manual Editor / AI Risk Review */}
            <section
              className={`xl:col-span-7 bg-slate-100/70 flex flex-col min-h-0 ${
                mobilePane !== 'document' ? 'hidden xl:flex' : 'flex'
              }`}
            >
              {!activeContract ? (
                <div className="flex-1 flex items-center justify-center p-8">
                  <div className="max-w-md text-center space-y-4">
                    <div className="w-12 h-12 mx-auto rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-base font-semibold text-slate-900">
                        Pratinjau Dokumen Kontrak
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Begitu Anda mengirim perintah di chatbox AI sebelah kiri, naskah kontrak lengkap beserta pasal-pasal hukum dan kolom tanda tangan akan langsung muncul di sini.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveView('templates')}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Lihat Template
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsNewModalOpen(true)}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Buka Formulir Detail
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Document Workspace Toolbar */}
                  <div className="no-print px-6 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMobilePane('chat')}
                        className="xl:hidden px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                      >
                        Kembali ke Chat
                      </button>

                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                        {(
                          [
                            { id: 'preview', label: 'Pratinjau' },
                            { id: 'edit', label: 'Edit Manual' },
                            { id: 'risk', label: 'Audit Risiko' },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setRightTab(tab.id)}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                              rightTab === tab.id
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={activeContract.status}
                        onChange={(e) =>
                          void handleStatusChange(e.target.value as ContractStatus)
                        }
                        aria-label="Status kontrak"
                        className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="draft">Draf</option>
                        <option value="review">Tinjauan</option>
                        <option value="finalized">Final</option>
                      </select>

                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() =>
                            void persistContractToCloud(activeContract, true)
                          }
                          disabled={isSaving}
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              <span>Menyimpan...</span>
                            </>
                          ) : !isDirty && user && cloudIds.has(activeContract.id) ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>Tersimpan</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-3.5 h-3.5 shrink-0" />
                              <span>{user ? 'Simpan' : 'Simpan Cloud'}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Document Pane Content */}
                  <div className="flex-1 overflow-y-auto p-6">
                    {isLocked && (
                      <div className="no-print mb-5 p-3.5 bg-white border border-slate-300 rounded-xl flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5 text-xs text-slate-800">
                          <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                          <span>
                            Kontrak berstatus Final dan terkunci untuk menjaga integritas naskah.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleStatusChange('draft')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Unlock className="w-3.5 h-3.5 shrink-0" />
                          <span>Buka Kembali Draf</span>
                        </button>
                      </div>
                    )}

                    {rightTab === 'preview' && (
                      <ContractPaperPreview contract={activeContract} />
                    )}

                    {rightTab === 'risk' && (
                      <RiskReviewPanel
                        analysis={riskAnalysis}
                        isAnalyzing={isAnalyzingRisk}
                        error={riskError}
                        isLocked={Boolean(isLocked)}
                        onRunAnalysis={() => void handleRunRiskAnalysis()}
                        onApplyRewrite={handleApplyRiskRewrite}
                        onInsertMissingClause={handleInsertMissingClause}
                      />
                    )}

                    {rightTab === 'edit' && (
                      <div className="space-y-4 max-w-3xl mx-auto">
                        <div className="bg-white border border-slate-200 rounded-xl p-4">
                          <label className="block text-xs font-medium text-slate-500 mb-1">
                            Judul Perjanjian
                          </label>
                          <input
                            type="text"
                            value={activeContract.title}
                            disabled={Boolean(isLocked)}
                            maxLength={200}
                            onChange={(e) =>
                              updateActiveContract((prev) => ({
                                ...prev,
                                title: e.target.value,
                              }))
                            }
                            className="w-full text-lg font-bold tracking-tight text-slate-900 bg-transparent border-b border-slate-200 focus:border-blue-600 focus:outline-none py-1 disabled:opacity-75"
                          />
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setShowPartyDetails((prev) => !prev)}
                            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <div>
                              <div className="text-sm font-semibold text-slate-900">
                                Identitas Para Pihak & Ketentuan Komersial
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5 truncate">
                                {activeContract.partyAName} · {activeContract.partyBName} ·{' '}
                                {activeContract.effectiveDate}
                              </div>
                            </div>
                            {showPartyDetails ? (
                              <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                            )}
                          </button>

                          {showPartyDetails && (
                            <div className="p-4 pt-2 border-t border-slate-200 space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Tanggal Efektif
                                  </label>
                                  <input
                                    type="date"
                                    disabled={Boolean(isLocked)}
                                    value={activeContract.effectiveDate}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        effectiveDate: e.target.value,
                                      }))
                                    }
                                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Nilai Kontrak
                                  </label>
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={80}
                                    value={activeContract.contractValue}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        contractValue: e.target.value,
                                      }))
                                    }
                                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Yurisdiksi Hukum
                                  </label>
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={120}
                                    value={activeContract.jurisdiction}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        jurisdiction: e.target.value,
                                      }))
                                    }
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <div className="text-xs font-semibold text-slate-700">
                                    Pihak Pertama
                                  </div>
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={160}
                                    value={activeContract.partyAName}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        partyAName: e.target.value,
                                      }))
                                    }
                                    placeholder="Nama Pihak Pertama"
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={80}
                                    value={activeContract.partyARole}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        partyARole: e.target.value,
                                      }))
                                    }
                                    placeholder="Peran Pihak Pertama"
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={300}
                                    value={activeContract.partyAAddress}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        partyAAddress: e.target.value,
                                      }))
                                    }
                                    placeholder="Alamat Pihak Pertama"
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                </div>

                                <div className="space-y-2">
                                  <div className="text-xs font-semibold text-slate-700">
                                    Pihak Kedua
                                  </div>
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={160}
                                    value={activeContract.partyBName}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        partyBName: e.target.value,
                                      }))
                                    }
                                    placeholder="Nama Pihak Kedua"
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={80}
                                    value={activeContract.partyBRole}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        partyBRole: e.target.value,
                                      }))
                                    }
                                    placeholder="Peran Pihak Kedua"
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                  <input
                                    type="text"
                                    disabled={Boolean(isLocked)}
                                    maxLength={300}
                                    value={activeContract.partyBAddress}
                                    onChange={(e) =>
                                      updateActiveContract((prev) => ({
                                        ...prev,
                                        partyBAddress: e.target.value,
                                      }))
                                    }
                                    placeholder="Alamat Pihak Kedua"
                                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">
                                  Mukadimah / Pembukaan (Preamble)
                                </label>
                                <textarea
                                  rows={3}
                                  disabled={Boolean(isLocked)}
                                  maxLength={3000}
                                  value={activeContract.preamble}
                                  onChange={(e) =>
                                    updateActiveContract((prev) => ({
                                      ...prev,
                                      preamble: e.target.value,
                                    }))
                                  }
                                  className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3">
                          {activeContract.clauses.map((clause, index) => (
                            <ClauseEditorCard
                              key={clause.id}
                              clause={clause}
                              index={index}
                              total={activeContract.clauses.length}
                              language={activeContract.language}
                              isLocked={Boolean(isLocked)}
                              onChange={(updatedClause) =>
                                updateActiveContract((prev) => ({
                                  ...prev,
                                  clauses: prev.clauses.map((c) =>
                                    c.id === clause.id ? updatedClause : c,
                                  ),
                                }))
                              }
                              onMove={(direction) => {
                                updateActiveContract((prev) => {
                                  const list = [...prev.clauses];
                                  const target =
                                    direction === 'up' ? index - 1 : index + 1;
                                  if (target < 0 || target >= list.length) return prev;
                                  const [moved] = list.splice(index, 1);
                                  list.splice(target, 0, moved);
                                  return { ...prev, clauses: list };
                                });
                              }}
                              onDelete={() =>
                                updateActiveContract((prev) => ({
                                  ...prev,
                                  clauses: prev.clauses.filter(
                                    (c) => c.id !== clause.id,
                                  ),
                                }))
                              }
                              onSaveToLibrary={(item) =>
                                void handleSaveClauseToLibrary({
                                  title: item.title,
                                  category: item.category,
                                  language: activeContract.language,
                                  content: item.content,
                                })
                              }
                              onAiRewrite={handleAiRewriteClause}
                            />
                          ))}
                        </div>

                        {!isLocked && (
                          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                            <form
                              onSubmit={handleDraftAiClause}
                              className="flex items-center gap-2"
                            >
                              <input
                                type="text"
                                value={aiClausePrompt}
                                onChange={(e) => setAiClausePrompt(e.target.value)}
                                placeholder="Buat klausul baru dengan AI..."
                                className="flex-1 h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                              <button
                                type="submit"
                                disabled={isDraftingClause || !aiClausePrompt.trim()}
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {isDraftingClause ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                    <span>Menyusun...</span>
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                    <span>Tambah via AI</span>
                                  </>
                                )}
                              </button>
                            </form>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={handleAddBlankClause}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5 shrink-0" />
                                <span>Tambah Pasal Kosong</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setActiveView('clauses')}
                                className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                              >
                                Pilih dari Pustaka Klausul
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </main>
        </div>
      )}

      <GenerateContractModal
        isOpen={isNewModalOpen}
        aiEngine={aiEngine}
        onOpenAiSettings={() => setIsAiModalOpen(true)}
        onClose={() => setIsNewModalOpen(false)}
        onGenerate={handleGenerateContract}
      />

      <AiEngineModal
        isOpen={isAiModalOpen}
        config={aiEngine}
        onClose={() => setIsAiModalOpen(false)}
        onSave={(next) => {
          setAiEngine(next);
          saveAiEngineConfig(next);
          showNotice(
            `Mesin AI diubah ke ${
              next.provider === 'gemini'
                ? 'Google Gemini'
                : next.provider === 'claude'
                  ? 'Anthropic Claude'
                  : 'llama.cpp Lokal'
            } (${next.model}).`,
          );
        }}
      />
    </div>
  );
}
