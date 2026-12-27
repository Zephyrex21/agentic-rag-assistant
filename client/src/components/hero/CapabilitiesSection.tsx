import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Bot, Calculator, Check, FileText, GitMerge, Layers3, Search, ShieldCheck, Workflow, Zap } from 'lucide-react';

const traceStages = [
  { label: 'Plan', icon: Bot, title: 'Agent tool calls', detail: 'The planner decides which document searches and calculations are needed, within the configured tool budget.', facts: [{ label: 'Tool', value: 'search_documents' }, { label: 'Query', value: 'Team plan limits' }] },
  { label: 'Retrieve', icon: Search, title: 'Retrieval and rank fusion', detail: 'Inspect the retrieval signals and fused candidates when present in the recorded trace.', facts: [{ label: 'Vector hits', value: '12' }, { label: 'Keyword hits', value: '8' }, { label: 'Fused candidates', value: '15' }] },
  { label: 'Generate', icon: Layers3, title: 'Evidence in answer context', detail: 'See how many chunks reached the generation prompt and, for comparisons, how many retrieved documents are represented.', facts: [{ label: 'Chunks used', value: '5' }, { label: 'Documents in context', value: '2 of 2 retrieved' }] },
  { label: 'Verify', icon: ShieldCheck, title: 'Evidence verification', detail: 'A background check assesses source support. If it flags an issue, a suggested correction can be reviewed without replacing the original automatically.', facts: [{ label: 'Example verdict', value: 'Supported' }, { label: 'Revision', value: 'Not needed' }] },
];

const cardClass = 'capability-card min-w-0 h-full flex flex-col rounded-[22px] border border-border p-5 sm:p-7';
const iconClass = 'grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-surface-raised text-accent';
const panelClass = 'mt-6 rounded-xl border border-border bg-background p-3 sm:p-4';

function TracePreview() {
  const [active, setActive] = useState(0);
  const stage = traceStages[active];
  return (
    <article className={cardClass + ' lg:col-span-2 lg:row-span-2'}>
      <div className="flex items-center gap-3">
        <span className={iconClass}><Workflow size={21} aria-hidden="true"/></span>
        <div><h3 className="text-xl font-semibold tracking-tight sm:text-2xl">Full pipeline observability</h3>
          <p className="text-sm text-ink-muted">Inspect what actually happened, not just the answer.</p></div>
      </div>
      <p className="mt-4 leading-relaxed text-ink-muted">Per-query execution traces expose agent decisions, search results, timing, reranking outcomes, context coverage and verification verdicts directly in the workspace.</p>
      <div className={panelClass + ' flex flex-1 flex-col'}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <span className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 rounded-full bg-accent" aria-hidden="true"/>Pipeline inspector</span>
          <span className="rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-ink-muted">Illustrative trace</span>
        </div>
        <div role="group" aria-label="Illustrative pipeline stages" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {traceStages.map(({ label, icon: Icon }, i) => (
            <button key={label} type="button" aria-pressed={active === i} onClick={() => setActive(i)}
              className="capability-stage flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-2 text-sm font-semibold">
              <Icon size={16} aria-hidden="true"/>{label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-1 flex-col rounded-xl border border-border bg-surface p-4" aria-live="polite" aria-atomic="true">
          <div className="flex items-center gap-2 text-accent"><stage.icon size={17} aria-hidden="true"/><h4 className="font-semibold">{stage.title}</h4></div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{stage.detail}</p>
          <dl className="mt-auto pt-4">
            {stage.facts.map(fact => <div key={fact.label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-border py-2 text-xs sm:text-sm">
              <dt className="text-ink-muted">{fact.label}</dt><dd className="break-words font-mono text-ink">{fact.value}</dd>
            </div>)}
          </dl>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">Explore each stage. Values are illustrative, not live performance metrics.</p>
      </div>
    </article>
  );
}

function CapabilityCard({ title, description, icon: Icon, children }: { title: string; description: string; icon: typeof Bot; children: React.ReactNode }) {
  return <article className={cardClass}>
    <span className={iconClass}><Icon size={21} aria-hidden="true"/></span>
    <h3 className="mt-4 text-xl font-semibold tracking-tight">{title}</h3>
    <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{description}</p>
    <div className="mt-auto pt-5">{children}</div>
  </article>;
}

function MiniRow({ children }: { children: React.ReactNode }) {
  return <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium sm:text-[13px]">{children}</div>;
}

export function CapabilitiesSection({ onEnter }: { onEnter: () => void }) {
  return (
    <section id="capabilities" aria-labelledby="capabilities-heading" className="capabilities-section relative border-t border-border">
      <div className="signal-wrap py-16 sm:py-24">
        <div className="mb-8 grid items-end gap-5 lg:grid-cols-[1.2fr_.8fr] sm:mb-11">
          <h2 id="capabilities-heading" className="home-heading">More than a RAG chatbot.<br/><span className="text-accent">An intelligent knowledge engine.</span></h2>
          <p className="max-w-xl text-base leading-relaxed text-ink-muted lg:justify-self-end">A bounded agent plans its searches, evaluates evidence and exposes the pipeline behind its answers. Explore the engineering that makes it different.</p>
        </div>
        <div className="grid auto-rows-auto gap-4 md:grid-cols-2 lg:grid-cols-4 sm:gap-5">
          <TracePreview />
          <CapabilityCard icon={Bot} title="Agentic orchestration" description="Decides whether to search, list documents or calculate. Focused follow-up searches adapt to the question instead of running a fixed routine.">
            <div className="grid gap-2">
              <MiniRow><Bot size={15} className="shrink-0 text-accent"/><span className="font-mono">search_documents</span></MiniRow>
              <MiniRow><FileText size={15} className="shrink-0 text-accent"/><span className="font-mono">list_documents</span></MiniRow>
              <MiniRow><Calculator size={15} className="shrink-0 text-accent"/><span className="font-mono">calculate</span></MiniRow>
            </div>
          </CapabilityCard>
          <CapabilityCard icon={GitMerge} title="Multi-stage retrieval" description="Combines semantic and keyword signals through reciprocal rank fusion, deduplication and LLM reranking. Adaptive top-K adjusts context for broader questions.">
            <div className="grid grid-cols-2 gap-2">
              <MiniRow><Search size={14} className="shrink-0 text-accent"/>Semantic</MiniRow>
              <MiniRow><Search size={14} className="shrink-0 text-accent"/>Keyword</MiniRow>
              <div className="col-span-2 flex justify-center text-accent"><span aria-hidden="true">↓</span></div>
              <div className="col-span-2"><MiniRow><GitMerge size={15} className="text-accent"/>Fuse · Dedupe · Rerank</MiniRow></div>
            </div>
          </CapabilityCard>
          <CapabilityCard icon={Calculator} title="Cross-document intelligence" description="Prioritizes distinct sources in comparisons, flags conflicting or missing evidence and uses deterministic arithmetic for derived numerical answers.">
            <div className="grid gap-2">
              <MiniRow><FileText size={15} className="text-accent"/>Document A <span className="ml-auto text-ink-muted">Evidence</span></MiniRow>
              <MiniRow><FileText size={15} className="text-accent"/>Document B <span className="ml-auto text-ink-muted">Evidence</span></MiniRow>
              <MiniRow><Calculator size={15} className="text-accent"/>Compare &amp; compute</MiniRow>
            </div>
          </CapabilityCard>
          <CapabilityCard icon={ShieldCheck} title="Self-verifying answers" description="A background verifier checks source support and can suggest a correction. The original response stays visible until the user chooses to revise it.">
            <div className="grid gap-2">
              <MiniRow><Check size={15} className="text-accent"/>Stream cited answer</MiniRow>
              <MiniRow><ShieldCheck size={15} className="text-accent"/>Check source support</MiniRow>
              <MiniRow><ArrowRight size={15} className="text-accent"/>Review suggested correction</MiniRow>
            </div>
          </CapabilityCard>
          <div className="md:col-span-2">
            <CapabilityCard icon={FileText} title="Evidence Explorer &amp; precise citations" description="Open the exact indexed passages behind an answer. Explore document text independently, and distinguish cited evidence from passages that were merely retrieved.">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted"><FileText size={15} className="text-accent"/>pricing-guide.md <span className="ml-auto rounded-md bg-surface-raised px-2 py-1 text-accent">Source 1</span></div>
                <blockquote className="border-l-2 border-accent pl-3 text-sm leading-relaxed">Team — $34 per month, up to 10 user seats.</blockquote>
                <p className="mt-2 text-xs text-ink-muted">Sample source passage</p>
              </div>
            </CapabilityCard>
          </div>
          <div className="md:col-span-2">
            <CapabilityCard icon={Zap} title="Intelligent efficiency &amp; resilience" description="Scoped semantic caching can reuse verified equivalent answers. Bounded tool calls, embedding reuse and model fallbacks help protect limited provider quotas.">
              <div className="grid gap-2 sm:grid-cols-2">
                <MiniRow><Zap size={15} className="text-accent"/>Semantic cache</MiniRow>
                <MiniRow><ShieldCheck size={15} className="text-accent"/>Scoped reuse</MiniRow>
                <MiniRow><Workflow size={15} className="text-accent"/>Bounded execution</MiniRow>
                <MiniRow><GitMerge size={15} className="text-accent"/>Model fallbacks</MiniRow>
              </div>
            </CapabilityCard>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-7">
          <a href="https://github.com/Zephyrex21/agentic-rag-assistant#architecture" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">Explore the system architecture <ArrowUpRight size={16}/></a>
          <button type="button" onClick={onEnter} className="home-action">Explore the workspace <ArrowRight size={17}/></button>
        </div>
      </div>
    </section>
  );
}
