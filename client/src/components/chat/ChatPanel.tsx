import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArrowDown, AlertCircle, Sparkles, FileText, ListChecks, GitCompare, ClipboardList } from 'lucide-react';
import { useConversations } from '../../context/ConversationsContext';
import { useAuth } from '../../context/AuthContext';
import { MessageBubble } from './MessageBubble';
import { Composer } from './Composer';
import { EmptyState } from './EmptyState';
import { DocumentScopeBar } from './DocumentScopeBar';
import { MessageSkeleton } from '../ui/Skeleton';

export function ChatPanel() {
  const { activeConversationId, activeConversation, threadLoading, sending, sendError, sendMessage } =
    useConversations();
  const { user, guestQueriesRemaining } = useAuth();
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const [showLatest, setShowLatest] = useState(false);

  const messages = activeConversation?.messages;
  const lastMessage = messages?.[messages.length - 1];

  useEffect(() => {
    if (followRef.current) bottomRef.current?.scrollIntoView({ behavior: lastMessage?.isStreaming || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    // lastMessage?.content.length is the key addition here - without it,
    // the view wouldn't auto-scroll as streamed text grows, since the
    // message COUNT doesn't change during streaming, only its content does.
  }, [messages?.length, lastMessage?.content.length, sending]);

  useEffect(() => { followRef.current = true; setShowLatest(false); }, [activeConversationId]);

  if (!activeConversationId) {
    return <EmptyState />;
  }

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex min-h-16 items-center justify-between gap-4 border-b border-border px-5 sm:px-8">
        <div className="min-w-0"><h1 className="truncate text-[15px] font-semibold text-ink">{activeConversation?.title || "New conversation"}</h1><p className="mt-0.5 text-xs text-ink-muted">Answers grounded in your sources</p></div>
        <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-ink-muted sm:flex"><span className="size-1.5 rounded-full bg-accent" /> {user ? "Private workspace" : "Demo workspace"}</span>
      </header>
      <DocumentScopeBar />
      <div ref={scrollRef} onScroll={() => { const el = scrollRef.current; if (el) { followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100; setShowLatest(!followRef.current); } }} aria-label="Conversation messages" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[840px] flex-col gap-7 px-5 py-8 sm:px-8">
          {threadLoading && (
            <>
              <MessageSkeleton />
              <MessageSkeleton />
            </>
          )}

          {!threadLoading && !messages?.length && (
            <section className="py-8 sm:py-16"><div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent"><Sparkles size={23} /></div><h2 className="text-[clamp(1.8rem,4vw,2.7rem)] font-semibold tracking-[-.045em] text-ink">What would you like to explore?</h2><p className="mt-2 text-sm text-ink-muted">Ask a question or start with a guided prompt.</p><div className="mt-7 grid gap-3 sm:grid-cols-2">{[{icon:FileText,label:"Summarize",prompt:"Summarize the key points of the available documents, with citations and any evidence gaps."},{icon:ListChecks,label:"Extract facts",prompt:"List the key facts and figures in the documents, with citations."},{icon:GitCompare,label:"Compare",prompt:"Compare the major topics or options described in the documents, citing each side."},{icon:ClipboardList,label:"Evidence brief",prompt:"Create a concise evidence brief of the available documents, including key findings and missing information."}].map(({icon:Icon,label,prompt})=><button type="button" key={label} disabled={sending || !activeConversation} onClick={() => {followRef.current = true; void sendMessage(prompt);}} className="feature-tile flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-border bg-background p-5 text-left transition-colors hover:border-accent disabled:opacity-50"><Icon size={19} className="text-accent"/><span className="text-sm font-semibold text-ink">{label}</span><span className="text-xs leading-relaxed text-ink-muted">{prompt}</span></button>)}</div></section>
          )}
          <AnimatePresence initial={false}>
            {activeConversation?.messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </AnimatePresence>

          {sendError && (
            <div role="alert" className="flex items-center gap-2 rounded-xl bg-highlight/10 px-3.5 py-2.5 text-sm text-highlight">
              <AlertCircle size={14} className="shrink-0" />
              {sendError}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[840px] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
        {showLatest && <button type="button" onClick={() => {
          followRef.current = true;
          setShowLatest(false);
          bottomRef.current?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }} className="absolute -top-12 left-1/2 z-10 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface-raised px-4 py-2 text-xs font-medium text-ink shadow-sm"><ArrowDown size={14}/> Latest message</button>}
        <span className="sr-only" role="status">{sending ? "Generating answer" : lastMessage?.role === 'assistant' ? "Answer ready" : ""}</span>
        {/* Guest-only, and only once the free allowance is running low - a
            heads-up before the forced sign-in modal (see GuestLimitGate.tsx)
            rather than that modal being the person's first sign that guest
            mode was ever limited. Never shown for a signed-in user, whose
            guestQueriesRemaining is always null. */}
        {!user && guestQueriesRemaining !== null && guestQueriesRemaining <= 1 && (
          <div className="mb-2 flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12.5px] text-ink-muted" style={{ background: 'color-mix(in srgb, var(--accent) 7%, transparent)' }}>
            <Sparkles size={13} className="shrink-0 text-accent" />
            {guestQueriesRemaining === 0
              ? "You've used your free guest questions — sign in to keep going."
              : "1 free guest question left after this one."}
          </div>
        )}
        <Composer onSend={(text) => { followRef.current = true; void sendMessage(text); }} disabled={sending || threadLoading || !activeConversation} />
        <p className="mt-2 text-center text-[11px] text-ink-muted">AI can make mistakes. Check important answers against the cited sources.</p>
      </div>
    </div>
  );
}

