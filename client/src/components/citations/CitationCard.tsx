import { useState } from 'react';
import { FileText, ChevronDown, AlertTriangle, Copy } from 'lucide-react';
import type { Source } from '../../lib/types';

export function CitationCard({ source }: { source: Source }) {
  const [expanded, setExpanded] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const excerpt = source.excerpt || source.fullText || '';
  const full = source.fullText || excerpt;
  const visibleText = expanded ? full : excerpt;

  async function copyExcerpt() {
    try { await navigator.clipboard.writeText(visibleText); setCopyStatus('Copied'); }
    catch { setCopyStatus('Could not copy'); }
  }

  return (
    <div className="signal-theme font-signal-body w-[22rem] max-w-[calc(100vw-24px)] max-h-[min(70vh,500px)] overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl">
      <div className="flex items-start gap-3 pr-7">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><FileText size={17} /></div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-accent">Source {source.sourceNumber} · {source.cited ? 'Cited in answer' : 'Retrieved for context'}</p>
          <p className="mt-1 break-words text-sm font-semibold text-ink">{source.filename}</p>
          {source.section && <p className="break-words text-xs text-ink-muted">{source.section}</p>}
        </div>
      </div>
      {source.documentDeleted && <div className="mt-3 flex items-start gap-2 rounded-lg bg-highlight/10 p-2.5 text-xs text-highlight"><AlertTriangle size={14} className="shrink-0" /> Document deleted. The original excerpt is preserved.</div>}
      <div className="mt-4 rounded-xl bg-surface-raised p-3">
        <p className="whitespace-pre-wrap break-words border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink">{visibleText || 'No excerpt available.'}</p>
        {full.length > excerpt.length && <button type="button" aria-expanded={expanded} onClick={() => { setExpanded(!expanded); setCopyStatus(''); }} className="mt-3 flex items-center gap-1 text-xs font-semibold text-accent cursor-pointer">{expanded ? 'Show less' : 'Show full excerpt'} <ChevronDown size={13} className={expanded ? 'rotate-180' : ''}/></button>}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <span className="text-xs text-ink-muted">Chunk {source.chunkIndex} · Relevance {Number.isFinite(source.relevanceScore) ? source.relevanceScore.toFixed(2) : '—'}</span>
        {visibleText && <button type="button" onClick={copyExcerpt} aria-label="Copy source excerpt" className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-ink-muted hover:bg-surface-raised cursor-pointer"><Copy size={13} /> Copy</button>}
        <span role="status" className="text-xs text-ink-muted">{copyStatus}</span>
      </div>
    </div>
  );
}
