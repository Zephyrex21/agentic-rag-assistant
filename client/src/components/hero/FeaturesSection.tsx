import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, FileText, ChevronDown, Quote, Search, GitMerge, ShieldCheck, Check, Layers3 } from 'lucide-react';

const questions = [
  { question: 'What does the Team plan cost?', answer: 'Team costs $34 a month and includes up to 10 seats.', source: 'Team — $34 per month, up to 10 user seats.' },
  { question: 'Which plan covers 15 people?', answer: 'Ledger Pro is the only plan that covers 15 people. It costs $89 a month.', source: 'Starter — 1 seat. Team — up to 10 seats. Ledger Pro — $89 per month, unlimited seats.' },
  { question: 'How many transactions are included?', answer: 'Starter allows 50 transactions a month and Team allows 5,000. Ledger Pro has no monthly limit.', source: 'Monthly transactions — Starter: 50, Team: 5,000, Ledger Pro: unlimited.' },
];

const features = [
  { icon: Search, title: 'Agentic search', detail: 'The assistant can run another search when the first set of passages leaves part of a question unanswered.' },
  { icon: GitMerge, title: 'Hybrid retrieval', detail: 'Keyword search finds precise terms like a product code. Semantic search finds related ideas even when the wording differs. Reciprocal rank fusion combines both lists.' },
  { icon: Layers3, title: 'Reranking', detail: 'A language model compares candidate passages with your question and prioritizes the most relevant ones before writing an answer.' },
  { icon: Quote, title: 'Source citations', detail: 'Open a citation to read the supporting passage. The source list separates cited passages from other results the assistant considered.' },
  { icon: ShieldCheck, title: 'Answer verification', detail: 'A second pass can flag claims that lack support and suggest corrections. You can review them alongside the original answer.' },
  { icon: Check, title: 'Pipeline inspection', detail: 'Use Inspect pipeline on a response to see the available search, ranking and verification steps, including how long they took.' },
];

function Example() {
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(true);
  const { answer, source } = questions[selected];
  return (
    <div className="demo-panel">
      <div className="demo-questions">
        <div className="mb-5 flex items-center gap-2 text-sm font-medium text-ink-muted">
          <FileText size={17} className="text-accent"/> Wrenfield Ledger · Sample pricing guide
        </div>
        <div role="group" aria-label="Sample questions" className="grid gap-2">
          {questions.map(({question}, index) => (
            <button key={question} type="button" aria-pressed={selected === index}
              onClick={() => { setSelected(index); setOpen(true); }}>
              {question}<ArrowRight size={16} className="shrink-0" />
            </button>
          ))}
        </div>
      </div>
      <div className="demo-output">
        <div className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Quote size={17} /> Sample answer
        </div>
        <div aria-live="polite" aria-atomic="true">
          <p key={selected} className="demo-reveal mt-4 text-lg font-medium leading-relaxed tracking-tight sm:text-xl">{answer}</p>
        </div>
        <button className="source-trigger" type="button" aria-expanded={open} aria-controls="sample-source"
          onClick={() => setOpen(!open)}>
          <FileText size={15}/>{open ? 'Hide source' : 'Show source'}
          <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
        </button>
        <div id="sample-source" hidden={!open}>
          <blockquote key={selected} className="demo-reveal border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-muted">
            {source}
          </blockquote>
        </div>
      </div>
    </div>
  );
}

export function FeaturesSection({ onEnter }: { onEnter: () => void }) {
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState<number | null>(0);
  return (
    <section id="features" aria-labelledby="demo-heading" className="relative border-t border-border bg-surface">
      <div className="signal-wrap py-16 sm:py-24">
        <h2 className="home-heading" id="demo-heading">Trace an answer to its source.</h2>
        <p className="mt-3 mb-9 text-base text-ink-muted">Pick a sample question to see the answer and the passage behind it.</p>
        <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: .1 }} transition={{ duration: .48 }}>
          <Example />
        </motion.div>
        <div className="mt-20 grid items-start gap-10 border-t border-border pt-16 sm:mt-28 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
          <div>
            <h2 className="home-heading">How Signal finds<br/>the evidence.</h2>
            <button type="button" onClick={onEnter} className="home-action mt-7">Open workspace <ArrowRight size={17}/></button>
          </div>
          <div>
            {features.map(({icon: Icon, title, detail}, i) => (
              <div key={title} className="feature-row">
                <h3>
                  <button type="button" aria-controls={`feature-${i}`} aria-expanded={expanded === i}
                    onClick={() => setExpanded(expanded === i ? null : i)}>
                    <Icon size={19} className="text-accent" />{title}
                    <ChevronDown size={17} className="ml-auto" />
                  </button>
                </h3>
                <div id={`feature-${i}`} hidden={expanded !== i}>
                  <p className="demo-reveal max-w-xl pb-5 pl-8 text-[15px] leading-relaxed text-ink-muted">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
