import { motion } from 'framer-motion';
import { ChevronDown, Sparkles, Search, ShieldCheck, ShieldAlert, Copy } from 'lucide-react';
import { useState } from 'react';
import { AnswerText } from '../citations/AnswerText';
import { CitationBadge } from '../citations/CitationBadge';
import { RevisionSuggestion } from '../citations/RevisionSuggestion';
import { PipelineInspectorTrigger } from '../inspector/PipelineInspector';
import { useConversations } from '../../context/ConversationsContext';
import type { Message } from '../../lib/types';

export function MessageBubble({ message }: { message: Message }) {
  const { acceptRevision, dismissRevision } = useConversations();

  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="flex justify-end"
      >
        <div
          className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md px-4 py-2.5 text-[15px] text-accent-ink"
          style={{
            background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
            boxShadow:
              '0 1px 0 0 rgba(255,255,255,0.2) inset, 0 4px 20px -6px color-mix(in srgb, var(--accent) 80%, transparent)',
          }}
        >
          {message.content}
        </div>
      </motion.div>
    );
  }

  const sources = message.sources || [];
  const cited = sources.filter((s) => s.cited);
  const uncited = sources.filter((s) => !s.cited);
  const showSearching = message.isStreaming && message.phase === 'searching';

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="flex gap-3"
    >
      <div
        className="relative mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-accent-ink"
        style={{
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          boxShadow: '0 0 0 1px color-mix(in srgb, var(--accent) 40%, transparent), 0 2px 12px -2px color-mix(in srgb, var(--accent) 80%, transparent)',
        }}
      >
        <Sparkles size={13} />
      </div>
      <div className="min-w-0 flex-1 sm:max-w-[90%]">
        <>
          {showSearching ? (
            <div key="searching">
              <SearchingIndicator />
            </div>
          ) : (
            <div key="content">
              <AnswerText content={message.content} sources={message.sources} animateCitations={!message.isStreaming} />
              {message.isStreaming && <StreamingCursor />}
              {!message.isStreaming && (
                <>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {sources.length > 0 && <SourcesSummary cited={cited} uncited={uncited} />}
                    {message.content && <CopyAnswer content={message.content} />}
                    <VerificationBadge verified={message.verified} wasRevised={message.wasRevised} />
                    {message.pipelineTrace && <PipelineInspectorTrigger trace={message.pipelineTrace} />}
                  </div>
                  {message.pendingRevision && (
                    <RevisionSuggestion
                      revision={message.pendingRevision}
                      onAccept={() => acceptRevision(message.id)}
                      onDismiss={() => dismissRevision(message.id)}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </>
      </div>
    </motion.div>
  );
}

function SearchingIndicator() {
  return (
    <div className="flex items-center gap-2.5 text-sm text-ink-muted">
      <Search size={13} className="shrink-0" />
      <span>Searching your documents</span>
      <span className="flex items-end gap-[2px]">
        {[7, 11, 7].map((h, i) => (
          <span
            key={i}
            className="w-[2.5px] rounded-full bg-accent"
            style={{
              height: h,
              animation: `signal-pulse-${(i % 3) + 1} ${0.9 + i * 0.15}s ease-in-out infinite`,
              transformOrigin: 'bottom',
            }}
          />
        ))}
      </span>
    </div>
  );
}

function StreamingCursor() {
  return (
    <motion.span
      className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-accent align-middle"
      animate={{ opacity: [1, 1, 0, 0] }}
      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear', times: [0, 0.5, 0.5, 1] }}
    />
  );
}

/**
 * Deliberately quiet in the common case (verified on the first try - no
 * badge at all, avoids clutter on every single answer). Only speaks up
 * when something notable happened: a self-correction (positive framing -
 * it caught its own mistake) or a still-uncertain answer after one
 * revision attempt (honest, not alarmist).
 */
function VerificationBadge({ verified, wasRevised }: { verified?: boolean | null; wasRevised?: boolean }) {
  if (!wasRevised) {
    if (verified === true) return <span className="flex items-center gap-1 text-xs text-accent"><ShieldCheck size={12} /> Source check passed</span>;
    if (verified === false) return <span className="flex items-center gap-1 text-xs text-highlight"><ShieldAlert size={12} /> Source check flagged concerns</span>;
    if (verified === null) return <span className="text-xs text-ink-muted">Source check not finalized</span>;
    return null;
  }

  if (verified) {
    return (
      <motion.span
        initial={{ opacity: 0, scale: 0.7, y: 4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className="flex items-center gap-1 text-xs text-accent"
      >
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 500, damping: 15 }}
        >
          <ShieldCheck size={12} />
        </motion.span>
        Revised for accuracy
      </motion.span>
    );
  }

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.7, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className="flex items-center gap-1 text-xs text-highlight"
    >
      <ShieldAlert size={12} />
      May not be fully supported by the sources
    </motion.span>
  );
}

function CopyAnswer({ content }: { content: string }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(content); setStatus('Copied'); }
    catch { setStatus('Could not copy'); }
  }
  return <div className="flex items-center gap-1"><button type="button" onClick={copy} aria-label="Copy answer" className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-surface-raised hover:text-ink cursor-pointer"><Copy size={13} /> Copy</button><span role="status" className="text-xs text-ink-muted">{status}</span></div>;
}

function SourcesSummary({ cited, uncited }: { cited: NonNullable<Message['sources']>; uncited: NonNullable<Message['sources']> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer">
        {cited.length > 0 && <span>{cited.length} source{cited.length !== 1 ? 's' : ''} used</span>}
        {uncited.length > 0 && <span>{cited.length > 0 ? '· ' : ''}{uncited.length} more considered</span>}
        <ChevronDown size={13} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mt-2 grid gap-2 rounded-xl border border-border bg-surface p-3">
        {[{ label: 'Cited in answer', sources: cited }, { label: 'Retrieved for context', sources: uncited }].filter(group => group.sources.length > 0).map(group => (
          <div key={group.label} className="min-w-0">
            <p className="mb-1 text-[11px] font-semibold text-ink-muted">{group.label}</p>
            {group.sources.map(source => <div key={source.sourceNumber} className="flex items-center gap-2 py-1"><CitationBadge source={source} animate={false} /><span className="min-w-0 break-all text-xs text-ink">{source.filename}</span></div>)}
          </div>
        ))}
      </div>}
    </div>
  );
}
