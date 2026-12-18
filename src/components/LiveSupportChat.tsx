import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Headset,
  MessageCircle,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getOrCreateClientVisitorKey } from '../lib/visitor-session';
import { localSiteService } from '../services/site-data';
import { SupportConversation, SupportMessage } from '../types/site';
import { isValidEmail } from '../utils/pricing-engine';
import {
  createOrResumeSupportConversationInFirestore,
  markSupportMessagesSeenInFirestore,
  sendSupportMessageToFirestore,
  setSupportTypingInFirestore,
  subscribeSupportConversationHeader,
  subscribeSupportConversationMessages,
} from '../services/firebase-service';

interface LiveSupportChatProps {
  variant?: 'compact' | 'page';
  onClose?: () => void;
}

const TYPING_STALE_MS = 6500;

function isFreshTimestamp(iso?: string | null): boolean {
  if (!iso) return false;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return false;
  return Date.now() - parsed < TYPING_STALE_MS;
}

export function LiveSupportChat({ variant = 'compact', onClose }: LiveSupportChatProps) {
  const { language } = useLanguage();
  const { siteSettings } = useSiteData();

  const [conversation, setConversation] = useState<SupportConversation | null>(() =>
    localSiteService.loadSupportConversation()
  );
  const [fullName, setFullName] = useState(() => localSiteService.loadSupportConversation()?.customerName || '');
  const [email, setEmail] = useState(() => localSiteService.loadSupportConversation()?.customerEmail || '');
  const [formError, setFormError] = useState('');
  const [startingChat, setStartingChat] = useState(false);

  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [sendError, setSendError] = useState('');

  const [supportOnline, setSupportOnline] = useState<boolean>(siteSettings.supportOnline !== false);
  const [agentTypingAt, setAgentTypingAt] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingStopTimerRef = useRef<number | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  useEffect(() => {
    setSupportOnline(siteSettings.supportOnline !== false);
  }, [siteSettings.supportOnline]);

  // Re-evaluate typing freshness automatically every 2s
  useEffect(() => {
    if (!agentTypingAt) return;
    const id = window.setInterval(() => {
      setTick((n) => n + 1);
    }, 2000);
    return () => window.clearInterval(id);
  }, [agentTypingAt]);

  const isAgentTyping = isFreshTimestamp(agentTypingAt);

  const markAgentRepliesSeen = useCallback(
    async (convId: string, messages: SupportMessage[]) => {
      const hasUnseenAgentReply = messages.some(
        (m) => m.sender === 'agent' && m.status !== 'seen'
      );
      if (!hasUnseenAgentReply) return;
      const visitorKey = getOrCreateClientVisitorKey();
      try {
        await fetch(`/api/support-conversations/${encodeURIComponent(convId)}/seen`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorKey }),
        });
      } catch {
        // Ignore network interruption
      }
      void markSupportMessagesSeenInFirestore(convId, 'customer');
    },
    []
  );

  const fetchConversationSnapshot = useCallback(
    async (convId: string) => {
      const visitorKey = getOrCreateClientVisitorKey();
      try {
        const resp = await fetch(
          `/api/support-conversations/${encodeURIComponent(convId)}?visitorKey=${encodeURIComponent(visitorKey)}`,
          { cache: 'no-store' }
        );
        if (resp.status === 404 || resp.status === 403) {
          return;
        }
        if (!resp.ok) return;
        const data = (await resp.json()) as {
          conversation?: Partial<SupportConversation> & { agentTypingAt?: string | null };
          messages?: SupportMessage[];
          supportOnline?: boolean;
        };
        if (typeof data.supportOnline === 'boolean') {
          setSupportOnline(data.supportOnline);
        }
        if (data.conversation) {
          setAgentTypingAt(data.conversation.agentTypingAt || null);
        }
        if (Array.isArray(data.messages)) {
          const nextMsgs = data.messages;
          setConversation((prev) => {
            if (!prev || prev.id !== convId) return prev;
            const merged: SupportConversation = {
              ...prev,
              status: (data.conversation?.status as SupportConversation['status']) || prev.status,
              ackSent: Boolean(data.conversation?.ackSent ?? prev.ackSent),
              updatedAt: data.conversation?.updatedAt || prev.updatedAt,
              messages: nextMsgs,
            };
            localSiteService.saveSupportConversation(merged);
            return merged;
          });
          void markAgentRepliesSeen(convId, nextMsgs);
        }
      } catch {
        // Preserve existing thread state offline
      }
    },
    [markAgentRepliesSeen]
  );

  // Sync live status & conversation state via SSE + Firestore real-time listeners
  useEffect(() => {
    void fetch('/api/support-status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { supportOnline?: boolean } | null) => {
        if (data && typeof data.supportOnline === 'boolean') {
          setSupportOnline(data.supportOnline);
        }
      })
      .catch(() => undefined);

    if (!conversation?.id) return;
    const convId = conversation.id;

    void fetchConversationSnapshot(convId);

    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/offers/stream');
      eventSource.addEventListener('offers_updated', () => {
        void fetchConversationSnapshot(convId);
      });
    }

    const unsubMsgs = subscribeSupportConversationMessages(convId, (liveMessages) => {
      if (liveMessages.length === 0) return;
      setConversation((prev) => {
        if (!prev || prev.id !== convId) return prev;
        const merged: SupportConversation = {
          ...prev,
          messages: liveMessages,
          updatedAt: new Date().toISOString(),
        };
        localSiteService.saveSupportConversation(merged);
        return merged;
      });
      void markAgentRepliesSeen(convId, liveMessages);
    });

    const unsubHeader = subscribeSupportConversationHeader(convId, (header) => {
      if (header.agentTypingAt !== undefined) {
        setAgentTypingAt(header.agentTypingAt || null);
      }
      if (header.status) {
        const normalized: SupportConversation['status'] =
          header.status === 'resolved'
            ? 'resolved'
            : header.status === 'pending' || header.status === 'read'
            ? 'pending'
            : 'open';
        setConversation((prev) => (prev && prev.id === convId ? { ...prev, status: normalized } : prev));
      }
    });

    return () => {
      eventSource?.close();
      unsubMsgs();
      unsubHeader();
    };
  }, [conversation?.id, fetchConversationSnapshot, markAgentRepliesSeen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages.length, isAgentTyping]);

  const emitCustomerTyping = useCallback(
    (isTyping: boolean) => {
      if (!conversation?.id) return;
      const visitorKey = getOrCreateClientVisitorKey();
      void fetch(`/api/support-conversations/${encodeURIComponent(conversation.id)}/typing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorKey, isTyping }),
      }).catch(() => undefined);
      void setSupportTypingInFirestore(conversation.id, 'customer', isTyping);
    },
    [conversation?.id]
  );

  useEffect(() => {
    return () => {
      if (typingStopTimerRef.current) {
        window.clearTimeout(typingStopTimerRef.current);
      }
    };
  }, []);

  const handleStartChat = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setFormError('');
    setStartingChat(true);
    const visitorKey = getOrCreateClientVisitorKey();

    try {
      const resp = await fetch('/api/support-conversations/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: cleanName,
          customerEmail: cleanEmail,
          visitorKey,
        }),
      });

      const data = (await resp.json()) as {
        conversation?: SupportConversation;
        messages?: SupportMessage[];
        supportOnline?: boolean;
        error?: string;
      };

      if (!resp.ok || !data.conversation) {
        throw new Error(data.error || 'Unable to start support chat right now.');
      }

      if (typeof data.supportOnline === 'boolean') {
        setSupportOnline(data.supportOnline);
      }

      const activeConv: SupportConversation = {
        ...data.conversation,
        messages: Array.isArray(data.messages) ? data.messages : [],
      };
      setConversation(activeConv);
      localSiteService.saveSupportConversation(activeConv);

      void createOrResumeSupportConversationInFirestore({
        conversationId: activeConv.id,
        visitorKey,
        customerName: cleanName,
        customerEmail: cleanEmail,
        topic: 'Support',
      });
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setStartingChat(false);
    }
  };

  const handleMessageInputChange = (val: string) => {
    setMessageInput(val);
    if (!conversation?.id) return;

    const hasText = val.trim().length > 0;
    const now = Date.now();
    if (hasText && now - lastTypingEmitRef.current > 2000) {
      lastTypingEmitRef.current = now;
      emitCustomerTyping(true);
    }
    if (typingStopTimerRef.current) {
      window.clearTimeout(typingStopTimerRef.current);
    }
    if (hasText) {
      typingStopTimerRef.current = window.setTimeout(() => {
        emitCustomerTyping(false);
      }, 3200);
    } else {
      emitCustomerTyping(false);
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!conversation?.id || sendingMessage) return;
    const text = messageInput.trim();
    if (!text) return;

    if (typingStopTimerRef.current) {
      window.clearTimeout(typingStopTimerRef.current);
    }
    emitCustomerTyping(false);
    setSendError('');
    setSendingMessage(true);

    const visitorKey = getOrCreateClientVisitorKey();

    try {
      const resp = await fetch(
        `/api/support-conversations/${encodeURIComponent(conversation.id)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorKey, text }),
        }
      );

      const data = (await resp.json()) as {
        conversation?: SupportConversation;
        messages?: SupportMessage[];
        error?: string;
      };

      if (!resp.ok || !data.messages) {
        throw new Error(data.error || 'Message could not be sent. Please try again.');
      }

      const nextMessages = data.messages;
      const lastCustomerMsg = [...nextMessages].reverse().find((m) => m.sender === 'customer');

      setConversation((prev) => {
        if (!prev) return prev;
        const updated: SupportConversation = {
          ...prev,
          status: data.conversation?.status || prev.status || 'open',
          ackSent: Boolean(data.conversation?.ackSent ?? true),
          updatedAt: data.conversation?.updatedAt || new Date().toISOString(),
          messages: nextMessages,
        };
        localSiteService.saveSupportConversation(updated);
        return updated;
      });

      setMessageInput('');

      if (lastCustomerMsg) {
        void sendSupportMessageToFirestore({
          conversationId: conversation.id,
          visitorKey,
          customerName: conversation.customerName,
          customerEmail: conversation.customerEmail,
          topic: 'Support',
          text,
          messageId: lastCustomerMsg.id,
        });
      }
    } catch (err) {
      setSendError((err as Error).message);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleStartNewConversation = () => {
    emitCustomerTyping(false);
    localSiteService.clearSupportConversation();
    setConversation(null);
    setAgentTypingAt(null);
    setMessageInput('');
    setSendError('');
    setFormError('');
  };

  const formatTime = (iso: string) => {
    try {
      const locale = language === 'ar' ? 'ar-AE' : language === 'hi' ? 'hi-IN' : 'en-US';
      return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const isCompact = variant === 'compact';

  return (
    <div
      className={`flex flex-col overflow-hidden bg-white text-[#141210] ${
        isCompact
          ? 'w-[min(23.5rem,calc(100vw-1.5rem))] h-[min(32rem,calc(100vh-7.5rem))] rounded-2xl border border-[#D2C0A4] shadow-[0_20px_50px_rgba(20,18,16,0.24)]'
          : 'rounded-2xl border border-[#D2C0A4] shadow-sm min-h-[480px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 bg-[#141210] px-4 py-3.5 text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#B8531E]/25 text-[#E4B36C]">
            <Headset className="h-4.5 w-4.5" aria-hidden="true" />
            <span
              aria-hidden="true"
              className={`absolute bottom-0 end-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#141210] ${
                supportOnline ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'
              }`}
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-sans text-sm font-semibold text-white truncate">
              Support
            </h2>
            <p className="text-[11px] text-[#D2C0A4] truncate">
              {supportOnline ? 'Online now · Live chat' : 'Offline · Leave a message'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {conversation && (
            <button
              type="button"
              onClick={handleStartNewConversation}
              title="Start new conversation"
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-[11px] font-medium text-[#E7DED2] hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>New</span>
            </button>
          )}
          {isCompact && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Support chat"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#D2C0A4] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Step 1: Compact Identity Prompt (Full Name, Email Address, Continue Chat) */}
      {!conversation ? (
        <form
          onSubmit={handleStartChat}
          className={`flex-1 flex flex-col justify-between bg-[#FAF7F2]/60 ${
            isCompact ? 'p-4' : 'p-6 sm:p-8'
          }`}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E5DAC8] bg-white p-3.5 text-xs leading-relaxed text-[#5D554B]">
              <p className="font-semibold text-[#141210] mb-1">
                {siteSettings.brandName} Support
              </p>
              <p>
                Enter your name and email address to start a private conversation with our team.
              </p>
            </div>

            <div>
              <label htmlFor={`sup-name-${variant}`} className="block text-xs font-semibold text-[#141210]">
                Full Name
              </label>
              <input
                id={`sup-name-${variant}`}
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-white px-3.5 py-2.5 text-sm text-[#141210] placeholder:text-[#8C8275] focus:border-[#B8531E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor={`sup-email-${variant}`} className="block text-xs font-semibold text-[#141210]">
                Email Address
              </label>
              <input
                id={`sup-email-${variant}`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-white px-3.5 py-2.5 text-sm text-[#141210] placeholder:text-[#8C8275] focus:border-[#B8531E] focus:outline-none"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {formError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={startingChat}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B8531E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#943F13] cursor-pointer disabled:opacity-60"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{startingChat ? 'Opening Chat...' : 'Continue Chat'}</span>
          </button>
        </form>
      ) : (
        <>
          {/* Session Meta Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E5DAC8] bg-[#FAF7F2] px-4 py-2 text-[11px] text-[#5D554B] shrink-0">
            <span className="truncate font-medium text-[#141210]">
              {conversation.customerName} · {conversation.customerEmail}
            </span>
            <span className="font-mono text-[10px] text-[#78716C] shrink-0">
              #{conversation.id.slice(-8)}
            </span>
          </div>

          {/* Messages Stream */}
          <div
            className={`flex-1 overflow-y-auto bg-[#FAF7F2]/65 p-4 space-y-3 ${
              isCompact ? 'min-h-0' : 'min-h-[300px] max-h-[440px] p-6'
            }`}
          >
            {conversation.messages.length === 0 && (
              <div className="rounded-xl border border-[#E5DAC8] bg-white p-3.5 text-xs leading-relaxed text-[#5D554B]">
                <p className="font-semibold text-[#141210] mb-0.5">
                  Hi {conversation.customerName},
                </p>
                <p>Send a message below and our team will respond directly in this chat.</p>
              </div>
            )}

            {conversation.messages.map((msg) => {
              const isAgent = msg.sender === 'agent';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'}`}
                >
                  <span className="mb-1 text-[10px] font-medium text-[#5D554B]">
                    {isAgent ? 'Support' : conversation.customerName}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      isAgent
                        ? 'rounded-bs-sm border border-[#D2C0A4] bg-white text-[#141210] shadow-xs'
                        : 'rounded-be-sm bg-[#B8531E] text-white'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[10px] text-[#5D554B] tabular-nums">
                    <span>{formatTime(msg.timestamp)}</span>
                    {!isAgent && (
                      <span className="inline-flex items-center gap-0.5 ms-1">
                        {msg.status === 'seen' ? (
                          <>
                            <CheckCheck className="h-3 w-3 text-[#116B3C]" aria-hidden="true" />
                            <span className="text-[#116B3C] font-medium">Seen</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-3 w-3 text-[#78716C]" aria-hidden="true" />
                            <span>Delivered</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {isAgentTyping && (
              <div className="flex flex-col items-start">
                <span className="mb-1 text-[10px] font-medium text-[#5D554B]">Support</span>
                <div className="rounded-2xl rounded-bs-sm border border-[#D2C0A4] bg-white px-3.5 py-2 text-xs italic text-[#5D554B]">
                  Support is typing...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Reply Composer */}
          <form
            onSubmit={handleSendMessage}
            className="border-t border-[#E5DAC8] bg-white p-3 shrink-0 space-y-2"
          >
            {sendError && (
              <p role="alert" className="text-[11px] font-semibold text-[#B91C1C]">
                {sendError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => handleMessageInputChange(e.target.value)}
                placeholder="Write your message..."
                aria-label="Write your message"
                className="flex-1 rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] placeholder:text-[#8C8275] focus:border-[#B8531E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingMessage || !messageInput.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B8531E] text-white transition-colors hover:bg-[#943F13] cursor-pointer disabled:opacity-50"
              >
                <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
