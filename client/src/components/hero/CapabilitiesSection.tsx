import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Bot, Calculator, GitMerge, ShieldCheck, Workflow, Zap, X, FileText, Search, CheckCircle2, ArrowDown, Layers, Clock, Database, CircleHelp } from 'lucide-react';

const headlines = [
  'An intelligent knowledge engine.',
  'An evidence-first assistant.',
  'A transparent retrieval engine.',
  'An agentic research workspace.',
  'A source-grounded AI engine.',
  'A smarter document assistant.',
];

const capabilities = [
  { icon: Bot, title: 'Agentic orchestration', description: 'Plans its own document searches and selects bounded tools, adapting the retrieval strategy to each question.', techniques: ['Tool calling', 'Adaptive search', 'Planner fallback'] },
  { icon: GitMerge, title: 'Multi-stage retrieval', description: 'Combines semantic and keyword search, fuses rankings, removes duplicate chunks and reranks evidence before generation.', techniques: ['Hybrid search', 'RRF', 'LLM reranking', 'Adaptive top-K'] },
  { icon: Workflow, title: 'Full pipeline observability', description: 'Inspect per-query execution traces, agent tool calls, retrieval candidates, stage timings and verification outcomes.', techniques: ['Pipeline inspector', 'Stage timings', 'Evidence coverage'] },
  { icon: Calculator, title: 'Cross-document intelligence', description: 'Compares evidence across files, flags missing or conflicting information and calculates derived answers using deterministic arithmetic.', techniques: ['Multi-document synthesis', 'Grounded calculation'] },
  { icon: ShieldCheck, title: 'Evidence & self-verification', description: 'Trace citations to indexed passages, explore source text and review suggested corrections from a background verifier.', techniques: ['Evidence Explorer', 'Precise citations', 'Self-verification'] },
  { icon: Zap, title: 'Intelligent efficiency', description: 'Reuses verified equivalent answers within the same scope, limits tool calls and supports model fallbacks when providers fail.', techniques: ['Semantic caching', 'Quota safeguards', 'Model fallback'] },
];


// Static educational examples: no requests, production metrics or user documents.
const explainers = [
  { meaning: 'Instead of sending every question through one fixed retrieval path, a bounded agent chooses the next useful action and adapts its search to the evidence it finds.', steps: [
    ['Understand the question', 'Identify the intent and what information is missing.'],
    ['Choose a retrieval tool', 'Search the selected documents with an appropriate query.'],
    ['Refine when necessary', 'Expand or adapt the search within a bounded tool budget.'],
    ['Answer with evidence', 'Use the gathered passages and a fallback if planning fails.'],
  ] },
  { meaning: 'One search method can miss exact terms or related concepts. The engine combines complementary search methods and prioritizes the most useful passages before answering.', steps: [
    ['Search in parallel', 'Semantic similarity finds meaning; keyword search finds exact terms.'],
    ['Fuse and deduplicate', 'Reciprocal Rank Fusion combines ranked candidates and removes duplicates.'],
    ['Rerank the evidence', 'A reranker can prioritize relevant passages for the question.'],
    ['Select context', 'Adaptive top-K limits the passages passed to generation.'],
  ] },
  { meaning: 'The Pipeline Inspector makes the retrieval workflow inspectable instead of hiding it behind a generated answer. It exposes stage-level execution details for the current query.', steps: [
    ['Follow the agent plan', 'Inspect selected tools and retrieval decisions.'],
    ['Inspect candidate evidence', 'See retrieved passages, ranking and coverage information.'],
    ['Review stage timings', 'Identify latency and the parts of the pipeline that ran.'],
    ['Review verification', 'Inspect verification outcomes and suggested corrections when available.'],
  ] },
  { meaning: 'Questions can span several files. The engine brings relevant passages together, detects missing or conflicting evidence and uses deterministic arithmetic for supported calculations.', steps: [
    ['Retrieve across the scope', 'Find supporting passages from multiple selected documents.'],
    ['Compare the evidence', 'Identify compatible, missing or conflicting information.'],
    ['Calculate when needed', 'Use explicit source values with deterministic arithmetic.'],
    ['Synthesize with sources', 'Cite the passages behind the combined result.'],
  ] },
  { meaning: 'Answers are designed to be traceable to retrieved evidence, not just fluent. You can inspect the indexed passage behind a cited claim and review possible corrections.', steps: [
    ['Generate with source references', 'Associate the answer with retrieved passages.'],
    ['Open the evidence', 'Inspect the source text using Evidence Explorer.'],
    ['Check the claims', 'A background verifier can identify unsupported claims.'],
    ['Review suggested corrections', 'Use the evidence to evaluate a correction rather than assuming every claim is true.'],
  ] },
  { meaning: 'The engine is designed to work within free-tier quotas by avoiding repeated work and limiting expensive steps. A fallback helps when a supported provider fails.', steps: [
    ['Check the cache', 'Reuse a verified equivalent answer only within the appropriate scope.'],
    ['Retrieve on a miss', 'Use the normal retrieval workflow when no suitable cached answer exists.'],
    ['Bound the work', 'Apply tool limits and quota safeguards to avoid unnecessary calls.'],
    ['Fallback when appropriate', 'Use a configured alternative when the primary model fails.'],
  ] },
];

function DemoNode({ children, tone = false }: { children: React.ReactNode; tone?: boolean }) {
  return <div className={'cap-demo-node' + (tone ? ' cap-demo-accent' : '')}>{children}</div>;
}

function FlowArrow() {
  return <ArrowDown size={17} aria-hidden="true" className="cap-demo-arrow" />;
}

function CapabilityVisual({ index }: { index: number }) {
  return <div className="cap-demo" aria-label="Illustrative workflow example">
    <div className="cap-demo-label"><span>Illustrative workflow</span><span className="flex items-center gap-1.5"><span className="cap-demo-dot" /> Animated example</span></div>
    {index === 0 && <div className="cap-demo-flow">
      <DemoNode><CircleHelp size={16}/> Which policy applies?</DemoNode><FlowArrow/>
      <DemoNode tone><Bot size={18}/> Agent plans a search</DemoNode><FlowArrow/>
      <div className="cap-demo-split"><DemoNode><Search size={16}/> Retrieve passages</DemoNode><DemoNode><Workflow size={16}/> Refine if needed</DemoNode></div><FlowArrow/>
      <DemoNode><CheckCircle2 size={16}/> Grounded answer</DemoNode>
    </div>}
    {index === 1 && <div className="cap-demo-flow">
      <div className="cap-demo-split"><DemoNode><Search size={16}/> Semantic search</DemoNode><DemoNode><FileText size={16}/> Keyword search</DemoNode></div><FlowArrow/>
      <DemoNode tone><GitMerge size={18}/> Reciprocal Rank Fusion</DemoNode><FlowArrow/>
      <div className="cap-demo-ranked">{['Passage A','Passage C','Passage B'].map((label,i)=><div key={label}><span>{i+1}</span><span>{label}</span><i style={{width:[85,63,43][i]+'%'}}/></div>)}</div>
      <p className="cap-demo-note">Illustrative ranking, not measured scores.</p>
    </div>}
    {index === 2 && <div className="cap-demo-trace">
      {['Query planning','Hybrid retrieval','Ranking & context','Answer generation','Evidence verification'].map((label,i)=><div className="cap-demo-trace-row" key={label}><span className="cap-demo-index">{i+1}</span><span>{label}</span><div className="cap-demo-meter"><i style={{width:[42,82,58,94,52][i]+'%'}}/></div><Clock size={15}/></div>)}
      <p className="cap-demo-note">Example trace only; inspect actual timings in the workspace.</p>
    </div>}
    {index === 3 && <div className="cap-demo-flow">
      <div className="cap-demo-split"><DemoNode><FileText size={17}/> File A · 120 units</DemoNode><DemoNode><FileText size={17}/> File B · 80 units</DemoNode></div><FlowArrow/>
      <DemoNode tone><Calculator size={18}/> 120 + 80 = 200 units</DemoNode><FlowArrow/>
      <DemoNode><Layers size={17}/> Combined result · Sources A & B</DemoNode>
      <p className="cap-demo-note">Example calculation using fictional document values.</p>
    </div>}
    {index === 4 && <div className="cap-demo-flow">
      <DemoNode><FileText size={17}/> The policy covers 30 days. <b className="cap-demo-citation">[1]</b></DemoNode><FlowArrow/>
      <div className="cap-demo-passage"><span>Source 1 · Example policy</span><p>Coverage lasts for <mark>30 days</mark> from activation.</p></div><FlowArrow/>
      <DemoNode tone><ShieldCheck size={18}/> Claim matches passage</DemoNode>
      <p className="cap-demo-note">Fictional passage illustrating citation verification.</p>
    </div>}
    {index === 5 && <div className="cap-demo-flow">
      <DemoNode><Search size={17}/> Incoming question</DemoNode><FlowArrow/>
      <DemoNode tone><Database size={18}/> Scoped cache lookup</DemoNode><FlowArrow/>
      <div className="cap-demo-split"><DemoNode><CheckCircle2 size={16}/> Hit · reuse answer</DemoNode><DemoNode><Zap size={16}/> Miss · bounded retrieval</DemoNode></div>
      <p className="cap-demo-note">Provider fallback is used when appropriate.</p>
    </div>}
  </div>;
}

function CapabilityDialog({ index, onClose, opener }: { index: number; onClose: () => void; opener: HTMLButtonElement | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const pressedBackdrop = useRef(false);
  const { icon: Icon, title, techniques } = capabilities[index];
  const detail = explainers[index];
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const previousOverflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    close.current?.focus({ preventScroll: true });
    return () => {
      if (el.open) el.close();
      document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, [opener]);
  return <dialog ref={dialog} className="capability-dialog" aria-labelledby="capability-dialog-title"
    aria-describedby="capability-dialog-meaning" onCancel={event => { event.preventDefault(); onClose(); }}
    onPointerDown={event => { pressedBackdrop.current = event.target === event.currentTarget; }}
    onClick={event => { if (pressedBackdrop.current && event.target === event.currentTarget) onClose(); pressedBackdrop.current = false; }}>
    <div className="capability-dialog-inner">
      <div className="capability-dialog-header">
        <span className="capability-icon grid size-12 shrink-0 place-items-center rounded-xl border border-border text-accent"><Icon size={24} aria-hidden="true"/></span>
        <div className="min-w-0 flex-1">
          <h2 id="capability-dialog-title" className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
          <p className="mt-1 text-xs font-medium text-ink-muted">Feature explained</p>
        </div>
        <button ref={close} type="button" onClick={onClose} className="capability-dialog-close" aria-label="Close feature details"><X size={21}/></button>
      </div>
      <div className="capability-dialog-body" role="region" aria-label="Feature explanation" tabIndex={0}>
        <p id="capability-dialog-meaning" className="leading-relaxed text-ink-muted">{detail.meaning}</p>
        <div className="capability-dialog-grid">
          <CapabilityVisual index={index}/>
          <div className="capability-dialog-guide">
            <h3 className="text-base font-semibold">How it works</h3>
            <ol className="capability-dialog-steps">
              {detail.steps.map(([label,description],i) => <li key={label}><span className="cap-demo-index">{i+1}</span><div><h4>{label}</h4><p>{description}</p></div></li>)}
            </ol>
          </div>
        </div>
        <ul className="capability-dialog-techniques" aria-label="Techniques">{techniques.map(t=><li key={t}>{t}</li>)}</ul>
      </div>
    </div>
  </dialog>;
}

function RotatingHeading() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let timer: ReturnType<typeof setInterval>;
    const sync = () => {
      clearInterval(timer);
      if (!document.hidden) timer = setInterval(() => setIndex(i => (i + 1) % headlines.length), 3200);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [reduce]);
  const active = reduce ? 0 : index;
  return <h2 id="capabilities-heading" className="home-heading">
    <span className="sr-only">More than a RAG chatbot. An intelligent knowledge engine.</span>
    <span aria-hidden="true" className="block">More than a RAG chatbot.</span>
    <span aria-hidden="true" className="capability-heading-cycle">
      {headlines.map(phrase => <span key={phrase} className="capability-heading-sizer">{phrase}</span>)}
      <span key={active} className="capability-heading-active hero-gradient-text">{headlines[active]}</span>
    </span>
  </h2>;
}

export function CapabilitiesSection({ onEnter }: { onEnter: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  return (
    <section id="capabilities" aria-labelledby="capabilities-heading" className="capabilities-section relative border-t border-border">
      <div className="signal-wrap py-14 sm:py-20">
        <div className="mx-auto mb-8 max-w-[58rem] text-center sm:mb-10">
          <RotatingHeading />
          <p className="mx-auto mt-4 max-w-[42rem] text-base leading-relaxed text-ink-muted">Explore the advanced retrieval, reasoning and evidence techniques built into the engine.</p>
        </div>
        <div className="capability-grid grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
          {capabilities.map(({ icon: Icon, title, description, techniques }, index) => (
            <article key={title} className="capability-card relative flex h-full min-w-0 flex-col rounded-[22px] border border-border p-5 sm:p-6">
              <div className="flex items-center justify-between"><span className="capability-icon grid size-11 shrink-0 place-items-center rounded-xl border border-border text-accent"><Icon size={22} strokeWidth={1.8} aria-hidden="true"/></span><ArrowUpRight size={19} className="capability-card-arrow" aria-hidden="true"/></div>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{description}</p>
              <ul aria-label="Techniques" className="mt-auto flex flex-wrap gap-1.5 pt-5">
                {techniques.map(technique => <li key={technique} className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-ink-muted">{technique}</li>)}
              </ul>
              <button type="button" className="capability-card-trigger" aria-label={'Explore ' + title} aria-haspopup="dialog" onClick={event => { opener.current = event.currentTarget; setSelected(index); }} />
            </article>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <a href="https://github.com/Zephyrex21/agentic-rag-assistant#architecture" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">Explore the system architecture <ArrowUpRight size={16}/></a>
          <button type="button" onClick={onEnter} className="home-action">Explore the workspace <ArrowRight size={17}/></button>
        </div>
      </div>
      {selected !== null && <CapabilityDialog key={selected} index={selected} opener={opener.current} onClose={() => setSelected(null)} />}
    </section>
  );
}
