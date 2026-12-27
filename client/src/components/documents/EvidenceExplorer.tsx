import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getDocumentEvidence, type EvidencePage } from '../../lib/api';
import type { DocumentSummary } from '../../lib/types';

export function EvidenceExplorer({ doc }: { doc: DocumentSummary }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button type="button" aria-label={`Preview indexed passages from ${doc.filename}`} title="Preview indexed passages" className="shrink-0 rounded-md p-1.5 text-ink-muted hover:bg-background hover:text-accent focus-visible:text-accent cursor-pointer">
          <BookOpen size={15} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-overlay backdrop-blur-sm" />
        <Dialog.Content className="signal-theme font-signal-body fixed left-1/2 top-1/2 z-[71] flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-surface text-ink shadow-2xl focus:outline-none">
          <header className="flex items-start gap-3 border-b border-border px-5 py-4">
            <span className="rounded-xl bg-accent/10 p-2.5 text-accent"><BookOpen size={21} /></span>
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-lg font-semibold tracking-tight">Indexed passages</Dialog.Title>
              <Dialog.Description className="break-words text-sm text-ink-muted">{doc.filename}</Dialog.Description>
            </div>
            <Dialog.Close asChild><button type="button" aria-label="Close evidence preview" className="rounded-lg p-2 text-ink-muted hover:bg-background hover:text-ink"><X size={18} /></button></Dialog.Close>
          </header>
          <EvidencePages documentId={doc.id} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function EvidencePages({ documentId }: { documentId: string }) {
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<EvidencePage | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getDocumentEvidence(documentId, offset, controller.signal).then(result => {
      if (!controller.signal.aborted) setPage(result);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, [documentId, offset, attempt]);

  function navigate(next: number) {
    setPage(null);
    setError(false);
    setOffset(next);
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <p className="mb-4 text-xs leading-relaxed text-ink-muted">Read the extracted text used for retrieval. Passages may overlap; this is not a full original-file viewer.</p>
        {error ? (
          <div role="alert" className="rounded-xl border border-border p-4 text-sm text-ink-muted">
            Could not load passages. <button type="button" onClick={() => { setError(false); setAttempt(v => v + 1); }} className="font-semibold text-accent underline">Try again</button>
          </div>
        ) : !page ? <p role="status" className="py-10 text-center text-sm text-ink-muted">Loading passages…</p> : page.chunks.length === 0 ? (
          <p role="status" className="py-10 text-center text-sm text-ink-muted">No indexed text is available for this page.</p>
        ) : (
          <ol className="space-y-3">
            {page.chunks.map(chunk => (
              <li key={chunk.chunkIndex} className="rounded-xl border border-border bg-background p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-accent">Passage {chunk.chunkIndex + 1}</span>
                  {chunk.section && <span className="min-w-0 break-words text-ink-muted">{chunk.section}</span>}
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{chunk.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
        <span role="status" className="text-xs text-ink-muted">
          {page && page.chunks.length ? `${page.offset + 1}–${page.offset + page.chunks.length} of ${page.total} passages` : ''}
        </span>
        <div className="ml-auto flex gap-2">
          <button type="button" disabled={offset === 0 || !page} onClick={() => navigate(Math.max(0, offset - 10))} className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-medium disabled:opacity-40 hover:text-accent"><ChevronLeft size={15} /> Previous</button>
          <button type="button" disabled={!page?.hasMore} onClick={() => navigate(offset + 10)} className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-medium disabled:opacity-40 hover:text-accent">Next <ChevronRight size={15} /></button>
        </div>
      </footer>
    </>
  );
}
