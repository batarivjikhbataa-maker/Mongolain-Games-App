import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  BrainCircuit,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  LogIn,
  MessageSquarePlus,
  Paperclip,
  Send,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  askMongolAi,
  deleteUserConversationInSupabase,
  loadGuestQuota,
  loadUserConversations,
  saveUserConversations,
  syncUserConversationsFromSupabase,
} from '../lib/aiService';
import { readImageFileAsDataUrl } from '../lib/marketplaceSecurity';
import {
  AiAttachment,
  AiChatMessage,
  AiConversation,
  AiGuestQuota,
  AiSourceRef,
} from '../types/loreverse';

const MAX_ATTACHMENTS = 3;
const MAX_TEXT_FILE_BYTES = 100 * 1024;
const ALLOWED_TEXT_EXT = /\.(txt|md|json|ts|tsx|js|jsx|kt|java|py|sql|csv|log|yaml|yml)$/i;

export function MongolAiPage() {
  const {
    authUser,
    isAuthenticated,
    currentUserId,
    effectiveRole,
    games,
    builds,
    marketplaceListings,
    marketplaceRequests,
    news,
    language,
    t,
    openAuthModal,
    openGameDetails,
    openBuildDetails,
    setPage,
    refreshAiTelemetry,
    isSeasonalActive,
  } = useApp();

  const [conversations, setConversations] = useState<AiConversation[]>(() =>
    isAuthenticated ? loadUserConversations(currentUserId) : [],
  );
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [guestMessages, setGuestMessages] = useState<AiChatMessage[]>([]);
  const [guestQuota, setGuestQuota] = useState<AiGuestQuota>(() => loadGuestQuota());
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      setConversations([]);
      setActiveConvId(null);
      setGuestQuota(loadGuestQuota());
      return;
    }

    const local = loadUserConversations(currentUserId);
    setConversations(local);
    setActiveConvId((prev) => prev ?? local[0]?.id ?? null);

    void syncUserConversationsFromSupabase(currentUserId, authUser?.id ?? null).then(
      (synced) => {
        if (!active) return;
        setConversations(synced);
        setActiveConvId((prev) =>
          prev && synced.some((c) => c.id === prev) ? prev : (synced[0]?.id ?? null),
        );
      },
    );

    return () => {
      active = false;
    };
  }, [isAuthenticated, currentUserId, authUser?.id]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? null,
    [conversations, activeConvId],
  );

  const visibleMessages: AiChatMessage[] = isAuthenticated
    ? activeConversation?.messages ?? []
    : guestMessages;

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [visibleMessages.length, sending]);

  const handleNewChat = () => {
    setErrorMsg(null);
    setAttachments([]);
    if (isAuthenticated) {
      setActiveConvId(null);
    } else {
      setGuestMessages([]);
    }
  };

  const handleDeleteConversation = (convId: string) => {
    const next = conversations.filter((c) => c.id !== convId);
    setConversations(next);
    saveUserConversations(currentUserId, next);
    if (activeConvId === convId) {
      setActiveConvId(next[0]?.id ?? null);
    }
    if (isAuthenticated && authUser?.id) {
      void deleteUserConversationInSupabase(convId, authUser.id);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrorMsg(null);

    const next = [...attachments];
    for (const file of files) {
      if (next.length >= MAX_ATTACHMENTS) break;
      try {
        if (file.type.startsWith('image/')) {
          const dataUrl = await readImageFileAsDataUrl(file, language);
          next.push({
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'image',
            name: file.name,
            mimeType: file.type,
            dataUrl,
            sizeBytes: file.size,
          });
        } else if (ALLOWED_TEXT_EXT.test(file.name) || file.type.startsWith('text/')) {
          if (file.size > MAX_TEXT_FILE_BYTES) {
            throw new Error(
              language === 'mn'
                ? 'Текст файлын хэмжээ 100KB-аас ихгүй байна.'
                : 'Document file must be 100KB or smaller.',
            );
          }
          const textContent = await file.text();
          next.push({
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'document',
            name: file.name,
            mimeType: file.type || 'text/plain',
            textContent: textContent.slice(0, 12000),
            sizeBytes: file.size,
          });
        } else {
          throw new Error(t.mongolAi.attachmentHint);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to attach file');
        break;
      }
    }
    setAttachments(next);
    e.target.value = '';
  };

  const handleSourceClick = (src: AiSourceRef) => {
    if (src.type === 'web' && src.url) {
      // Safe verified external web reference opened via anchor/non-blocked link behavior isn't needed unless clicked
      return;
    }
    if (src.type === 'game') {
      openGameDetails(src.refId);
      return;
    }
    if (src.type === 'build') {
      openBuildDetails(src.refId);
      return;
    }
    if (src.type === 'listing') {
      const target = marketplaceListings.find((l) => l.id === src.refId);
      setPage(target?.category === 'account' ? 'account-marketplace' : 'marketplace');
      return;
    }
    if (src.type === 'request') {
      setPage('marketplace-requests');
      return;
    }
    if (src.type === 'news') {
      setPage('news');
      return;
    }
    if (src.type === 'guide') {
      setPage('genshin-builds');
    }
  };

  const sendQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if ((!trimmed && attachments.length === 0) || sending) return;

    const effectiveText =
      trimmed ||
      (language === 'mn'
        ? 'Хавсаргасан файл болон зургийг шинжилж тайлбарлана уу.'
        : 'Analyze and explain the attached document or image.');

    const pendingAttachments = [...attachments];
    const priorHistory = [...visibleMessages];
    const currentConvIdSnapshot = activeConvId;
    const tempConvId = currentConvIdSnapshot ?? `conv-${Date.now()}`;

    setErrorMsg(null);
    setSending(true);
    setInput('');
    setAttachments([]);

    const userMsg: AiChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: effectiveText,
      sources: [],
      createdAt: new Date().toISOString(),
      attachments:
        pendingAttachments.length > 0
          ? pendingAttachments.map((a) => ({
              id: a.id,
              kind: a.kind,
              name: a.name,
              mimeType: a.mimeType,
              sizeBytes: a.sizeBytes,
            }))
          : undefined,
    };

    if (isAuthenticated) {
      if (currentConvIdSnapshot) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === currentConvIdSnapshot
              ? {
                  ...c,
                  updatedAt: userMsg.createdAt,
                  messages: [...c.messages, userMsg],
                }
              : c,
          ),
        );
      } else {
        const created: AiConversation = {
          id: tempConvId,
          userId: currentUserId,
          title: effectiveText.slice(0, 60),
          updatedAt: userMsg.createdAt,
          messages: [userMsg],
        };
        setConversations((prev) => [created, ...prev]);
        setActiveConvId(tempConvId);
      }
    } else {
      setGuestMessages((prev) => [...prev, userMsg]);
    }

    const result = await askMongolAi({
      query: effectiveText,
      language,
      isAuthenticated,
      userId: currentUserId,
      actorRole: effectiveRole,
      conversationId: currentConvIdSnapshot ?? undefined,
      history: priorHistory,
      attachments: pendingAttachments,
      context: {
        games,
        builds,
        listings: marketplaceListings,
        requests: marketplaceRequests,
        news,
      },
    });

    if (result.guestQuota) {
      setGuestQuota(result.guestQuota);
    }
    void refreshAiTelemetry();

    if (!result.ok || !result.reply) {
      // Roll back the unsent user turn cleanly and restore draft so failed messages don't corrupt memory
      if (isAuthenticated) {
        setConversations((prev) => {
          const next = currentConvIdSnapshot
            ? prev.map((c) =>
                c.id === currentConvIdSnapshot
                  ? { ...c, messages: c.messages.filter((m) => m.id !== userMsg.id) }
                  : c,
              )
            : prev.filter((c) => c.id !== tempConvId);
          return next;
        });
        if (!currentConvIdSnapshot) {
          setActiveConvId(null);
        }
      } else {
        setGuestMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      }
      setInput(rawText);
      setAttachments(pendingAttachments);
      setErrorMsg(
        result.error ??
          (language === 'mn'
            ? 'Хүсэлтийг боловсруулах үед алдаа гарлаа.'
            : 'Unable to process your request.'),
      );
      setSending(false);
      return;
    }

    const assistantMsg: AiChatMessage = {
      id: `msg-a-${Date.now()}`,
      role: 'assistant',
      content: result.reply,
      sources: result.sources,
      createdAt: new Date().toISOString(),
      mode: result.mode,
      category: result.category,
      routeStrategy: result.routeStrategy,
      verificationStatus: result.verificationStatus,
      diagnostics: result.diagnostics,
    };

    if (isAuthenticated) {
      setConversations((prev) => {
        const resolvedConvId = result.conversationId || tempConvId;
        const next = prev.map((c) => {
          if (c.id !== tempConvId) return c;
          return {
            ...c,
            id: resolvedConvId,
            updatedAt: assistantMsg.createdAt,
            messages: [...c.messages, assistantMsg],
          };
        });
        saveUserConversations(currentUserId, next);
        if (resolvedConvId !== tempConvId) {
          setActiveConvId(resolvedConvId);
        }
        return next;
      });
    } else {
      setGuestMessages((prev) => [...prev, assistantMsg]);
    }

    setSending(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuery(input);
  };

  const quickPrompts = [
    t.mongolAi.prompts.genshin,
    t.mongolAi.prompts.hsrZzz,
    t.mongolAi.prompts.marketListings,
    t.mongolAi.prompts.marketRequests,
  ];

  const quotaPct = Math.round((guestQuota.remaining / guestQuota.limit) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-3 text-xs font-semibold text-[var(--accent-primary)]">
            <img src="/rinora-ai-avatar.jpg?v=rinora-2" alt="RINORA AI" className="h-12 w-12 rounded-full border-2 border-[var(--accent-border)] object-cover shadow-[0_0_18px_rgba(45,145,255,0.35)]" />
            <span>RINORA AI · Gemini + OpenAI</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.mongolAi.title}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
            {t.mongolAi.subtitle}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-primary)]">
              <BrainCircuit className="h-3.5 w-3.5" aria-hidden="true" />
              Gemini + OpenAI Hybrid
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
              Автомат сонголт · Нөөц provider · Монгол хэл
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <MessageSquarePlus className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t.mongolAi.newChat}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Sidebar: Guest Quota or Saved History */}
        <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
          {!isAuthenticated ? (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {t.mongolAi.guestQuotaLabel}
                </span>
                <span className="font-mono-num font-bold text-[var(--accent-primary)]">
                  {guestQuota.remaining} / {guestQuota.limit}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-all duration-200"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {t.mongolAi.guestHistoryNotice}
              </p>
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.mongolAi.signInToSave}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <History className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t.mongolAi.historyTitle}</span>
                </div>
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  {conversations.length}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t.mongolAi.loggedInHistorySaved}
              </p>

              {conversations.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--border-hairline)] p-3 text-xs text-[var(--text-muted)]">
                  {t.mongolAi.emptyWelcome}
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-[280px] overflow-y-auto">
                  {conversations.map((conv) => {
                    const isActive = conv.id === activeConvId;
                    return (
                      <li key={conv.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveConvId(conv.id)}
                          className={`min-h-[36px] flex-1 truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                            isActive
                              ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)] border border-[var(--accent-border)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {conv.title}
                        </button>
                        <button
                          type="button"
                          aria-label={t.marketSystem.deleteBtn}
                          onClick={() => handleDeleteConversation(conv.id)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--status-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{language === 'mn' ? 'Жишээ асуултууд' : 'Quick Prompts'}</span>
            </div>
            <div className="space-y-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuery(prompt)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Column: Active Chat Workspace */}
        <section
          className={`flex flex-col overflow-hidden rounded-xl border bg-[var(--bg-surface)] lg:col-span-8 xl:col-span-9 ${
            isSeasonalActive ? 'winter-card-frame' : 'border-[var(--border-hairline)]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              {isSeasonalActive ? (
                <Snowflake
                  className="h-4 w-4 shrink-0 text-[var(--winter-gold)]"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
              )}
              <span>{isSeasonalActive ? t.seasonal.aiGreetingHint : t.mongolAi.groundedNotice}</span>
            </div>
            <div className="flex items-center gap-3">
              {visibleMessages.length > 0 && (
                <span className="text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                  {t.mongolAi.memoryActive} ({visibleMessages.length})
                </span>
              )}
              <span className="font-mono-num text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                {effectiveRole.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 min-h-[380px] max-h-[60vh]">
            {visibleMessages.length === 0 ? (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center px-4">
                <img src="/rinora-ai-avatar.jpg?v=rinora-2" alt="RINORA AI" className="mb-3 h-16 w-16 rounded-full border-2 border-[var(--accent-border)] object-cover shadow-[0_0_20px_rgba(45,145,255,0.4)]" />
                <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
                  {t.mongolAi.emptyWelcome}
                </p>
              </div>
            ) : (
              visibleMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <img src="/rinora-ai-avatar.jpg?v=rinora-2" alt="RINORA AI" className="mr-2 mt-1 h-9 w-9 shrink-0 rounded-full border border-[var(--accent-border)] object-cover shadow-[0_0_12px_rgba(45,145,255,0.25)]" />
                  )}
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3 text-sm ${
                      msg.role === 'user'
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
                          RINORA AI
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1.5 font-mono-num">
                          {msg.diagnostics?.providerUsed && (
                            <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                              {msg.diagnostics.providerUsed === 'gemini'
                                ? 'Google Gemini'
                                : msg.diagnostics.providerUsed === 'openai'
                                  ? 'OpenAI'
                                  : msg.diagnostics.providerUsed === 'none'
                                    ? 'AI unavailable'
                                    : 'Local AI'}
                            </span>
                          )}
                          {msg.diagnostics?.modelUsed && msg.diagnostics.modelUsed !== 'none' && (
                            <span className="max-w-[140px] truncate rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px]">
                              {msg.diagnostics.modelUsed}
                            </span>
                          )}
                          {msg.diagnostics?.fallbackUsed && (
                            <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-500">
                              Нөөц AI ашиглав
                            </span>
                          )}
                          {msg.routeStrategy && (
                            <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] border border-[var(--border-hairline)]">
                              {msg.routeStrategy}
                            </span>
                          )}
                          <span>
                            {msg.mode === 'live-edge' ? t.mongolAi.modeEdge : t.mongolAi.modeLocal}
                          </span>
                        </div>
                      </div>
                    )}

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {msg.attachments.map((att) => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1 rounded bg-black/20 px-2 py-0.5 text-[11px]"
                          >
                            {att.kind === 'image' ? (
                              <ImageIcon className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <FileText className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{att.name}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                    {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 border-t border-[var(--border-hairline)] pt-2.5 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          {t.mongolAi.sourcesTitle}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((src, idx) =>
                            src.url ? (
                              <a
                                key={`${src.type}-${src.refId}-${idx}`}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
                              >
                                <span className="truncate max-w-[230px]">{src.title}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <button
                                key={`${src.type}-${src.refId}-${idx}`}
                                type="button"
                                onClick={() => handleSourceClick(src)}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
                              >
                                <span className="truncate max-w-[230px]">{src.title}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                              </button>
                            ),
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={threadEndRef} />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mx-4 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]"
            >
              <span>{errorMsg}</span>
              {!isAuthenticated && guestQuota.remaining <= 0 && (
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="rounded-md bg-[var(--accent-primary)] px-2.5 py-1 font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
                >
                  {t.auth.signIn}
                </button>
              )}
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2">
              {attachments.map((att) => (
                <span
                  key={att.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                >
                  {att.kind === 'image' ? (
                    <ImageIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  )}
                  <span className="max-w-[160px] truncate">{att.name}</span>
                  <button
                    type="button"
                    aria-label={t.mongolAi.removeAttachment}
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 sm:flex-row sm:items-center sm:p-4"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.json,.ts,.tsx,.js,.jsx,.kt,.java,.py,.sql,.csv,.log,.yaml,.yml,image/png,image/jpeg,image/webp"
              multiple
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={sending || attachments.length >= MAX_ATTACHMENTS}
              onClick={() => fileInputRef.current?.click()}
              title={t.mongolAi.attachmentHint}
              aria-label={t.mongolAi.attachBtn}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <Paperclip className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.mongolAi.inputPlaceholder}
              disabled={sending}
              className="h-11 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || (!input.trim() && attachments.length === 0)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{sending ? t.mongolAi.sending : t.mongolAi.sendBtn}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
