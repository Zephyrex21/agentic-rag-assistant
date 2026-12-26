import { motion, useReducedMotion } from 'framer-motion';
import { Bot, GitMerge, SlidersHorizontal, ShieldCheck, Quote, Activity, ArrowRight, FileText, Check } from 'lucide-react';

const FEATURES = [
  { icon: Bot, title: 'Agentic search', description: 'A tool-calling planner decides when to search, what to retrieve and whether another search is needed.' },
  { icon: GitMerge, title: 'Hybrid retrieval', description: 'Semantic and keyword search combine through reciprocal rank fusion to find relevant passages.' },
  { icon: SlidersHorizontal, title: 'Intelligent reranking', description: 'An LLM reranks candidate passages before they reach the answer generator.' },
  { icon: ShieldCheck, title: 'Self-verification', description: 'A background check can suggest a corrected answer when claims need stronger support.' },
  { icon: Quote, title: 'Exact source citations', description: 'Inspect the cited passage and distinguish sources used in the answer from those merely retrieved.' },
  { icon: Activity, title: 'Pipeline transparency', description: 'Inspect available retrieval, ranking and verification traces for individual answers.' },
];

export function FeaturesSection({ onEnter }: { onEnter: () => void }) {
  const reduceMotion = useReducedMotion();
  return (
    <section id="features" className="relative border-t border-border bg-background px-5 py-20 sm:px-10 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <h2 className="font-serif text-4xl leading-tight tracking-tight text-ink sm:text-5xl">Answers you can trace back.</h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted">Follow an answer directly to the passage behind it, rather than trusting a black box.</p>
            <button type="button" onClick={onEnter} className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90">Try the assistant <ArrowRight size={16} /></button>
          </div>
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-[28px] border border-border bg-surface p-4 sm:p-7" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <div className="flex items-center justify-between gap-2 border-b border-border pb-4 text-xs text-ink-muted"><span>Illustrative demo</span><span className="flex items-center gap-1"><Check size={13} /> Source linked</span></div>
            <p className="mt-5 rounded-xl bg-background px-4 py-3 text-sm font-medium text-ink">What does the Wrenfield Ledger Team plan cost?</p>
            <p className="mt-5 text-[15px] leading-relaxed text-ink">The plan costs <strong>$34/month</strong> and includes up to 10 seats. <span className="rounded-md bg-accent/10 px-1.5 py-0.5 text-xs font-semibold text-accent">1</span></p>
            <div className="mt-5 rounded-xl border border-border bg-surface-raised p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink"><FileText size={16} className="text-accent" /> Sample pricing document</div>
              <p className="mt-2 border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-muted">Wrenfield Ledger Team — $34 per month; up to 10 user seats.</p>
            </div>
          </motion.div>
        </div>
        <div className="mt-24 border-t border-border pt-16">
          <h2 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Built for trustworthy retrieval.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">A retrieval pipeline that adapts to the question, with source evidence available for inspection.</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-border bg-surface p-6 transition-colors hover:bg-surface-raised">
                <div className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon size={20} strokeWidth={1.8} /></div>
                <h3 className="mt-5 text-base font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
