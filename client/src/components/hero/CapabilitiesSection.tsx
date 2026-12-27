import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Bot, Calculator, GitMerge, ShieldCheck, Workflow, Zap } from 'lucide-react';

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
  return (
    <section id="capabilities" aria-labelledby="capabilities-heading" className="capabilities-section relative border-t border-border">
      <div className="signal-wrap py-14 sm:py-20">
        <div className="mx-auto mb-8 max-w-[58rem] text-center sm:mb-10">
          <RotatingHeading />
          <p className="mx-auto mt-4 max-w-[42rem] text-base leading-relaxed text-ink-muted">Explore the advanced retrieval, reasoning and evidence techniques built into the engine.</p>
        </div>
        <div className="capability-grid grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
          {capabilities.map(({ icon: Icon, title, description, techniques }) => (
            <article key={title} className="capability-card flex h-full min-w-0 flex-col rounded-[22px] border border-border p-5 sm:p-6">
              <span className="capability-icon grid size-11 shrink-0 place-items-center rounded-xl border border-border text-accent"><Icon size={22} strokeWidth={1.8} aria-hidden="true"/></span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{description}</p>
              <ul aria-label="Techniques" className="mt-auto flex flex-wrap gap-1.5 pt-5">
                {techniques.map(technique => <li key={technique} className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-ink-muted">{technique}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <a href="https://github.com/Zephyrex21/agentic-rag-assistant#architecture" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">Explore the system architecture <ArrowUpRight size={16}/></a>
          <button type="button" onClick={onEnter} className="home-action">Explore the workspace <ArrowRight size={17}/></button>
        </div>
      </div>
    </section>
  );
}
