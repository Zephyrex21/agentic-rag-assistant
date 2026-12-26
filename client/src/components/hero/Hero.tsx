import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, FileText, Search, ShieldCheck, Layers3, GitBranch, BookOpen } from 'lucide-react';
import { ThemeToggle } from '../ThemeToggle';
import { LogoMark } from '../LogoMark';
import { KnowledgeOrb } from './KnowledgeOrb';
import { FeaturesSection } from './FeaturesSection';
import { Footer } from './Footer';

const stages = [{ icon: Search, title: 'Find relevant context' }, { icon: Layers3, title: 'Rank the evidence' }, { icon: ShieldCheck, title: 'Check the answer' }];

export function Hero({ onEnter }: { onEnter: () => void }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="min-h-svh bg-background text-ink">
      <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-5 py-5 sm:px-10 lg:px-14">
        <a href="#" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight" aria-label="Signal home">
          <LogoMark size={34} /> Signal <span className="hidden border-l border-border pl-2.5 text-xs font-medium text-ink-muted sm:inline">RAG Assistant</span>
        </a>
        <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-7">
          <a href="#features" className="hidden text-sm font-medium text-ink-muted hover:text-ink sm:inline">Explore features</a>
          <a href="https://github.com/Zephyrex21/agentic-rag-assistant" target="_blank" rel="noreferrer" className="hidden items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink lg:flex">GitHub <ArrowUpRight size={13}/></a>
          <ThemeToggle />
          <button onClick={onEnter} className="hidden rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold transition-colors hover:border-accent sm:block">Open workspace</button>
        </nav>
      </header>
      <main>
        <section className="relative mx-auto grid min-h-[min(720px,calc(100svh-82px))] max-w-[1440px] items-center gap-3 px-5 pb-12 pt-8 sm:px-10 lg:grid-cols-[.95fr_1.05fr] lg:gap-8 lg:px-14 lg:pb-20 lg:pt-10">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }} className="relative z-10 max-w-[650px]">
            <p className="mb-6 flex items-center gap-2 text-sm font-semibold text-accent"><span className="size-2 rounded-full bg-accent"/> Agentic document intelligence</p>
            <h1 className="text-[clamp(3rem,6vw,6.35rem)] font-semibold leading-[.98] tracking-[-.06em]">
              From documents<br className="hidden xl:block"/> to <span className="hero-gradient-text">decisions.</span>
            </h1>
            <p className="mt-7 max-w-[490px] text-[17px] leading-relaxed text-ink-muted sm:text-[19px]">An intelligent research workspace that searches across your documents, reasons over relevant passages and links answers to their sources.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onEnter} className="group inline-flex items-center gap-3 rounded-xl bg-accent px-6 py-3.5 text-[15px] font-semibold text-accent-ink transition-opacity hover:opacity-90" style={{boxShadow:'0 10px 25px -12px var(--accent)'}}>Enter the assistant <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5"/></button>
              <a href="#features" className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold hover:border-accent">How it works <ArrowUpRight size={15}/></a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-5 text-xs font-medium text-ink-muted">
              <span className="flex items-center gap-1.5"><GitBranch size={15} className="text-accent"/> Hybrid search</span>
              <span className="flex items-center gap-1.5"><BookOpen size={15} className="text-accent"/> Source citations</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-accent"/> Self-verification</span>
            </div>
          </motion.div>
          <motion.div initial={reduceMotion ? false : { opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .8 }} className="hero-visual relative mx-auto aspect-square w-full max-w-[630px] min-w-0">
            <KnowledgeOrb />
            <div className="hero-float pointer-events-none absolute left-[1%] top-[13%] flex items-center gap-2.5 rounded-2xl border border-border bg-surface/95 px-3 py-3 shadow-md sm:px-4">
              <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent"><FileText size={18}/></span>
              <span className="text-xs font-semibold">Document context<span className="mt-0.5 block text-[11px] font-normal text-ink-muted">Relevant passages</span></span>
            </div>
            <div className="hero-float pointer-events-none absolute bottom-[13%] right-[1%] flex items-center gap-2.5 rounded-2xl border border-border bg-surface/95 px-3 py-3 shadow-md sm:px-4" style={{animationDelay:'-3s'}}>
              <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent"><ShieldCheck size={18}/></span>
              <span className="text-xs font-semibold">Source-grounded answers<span className="mt-0.5 block text-[11px] font-normal text-ink-muted">Evidence you can inspect</span></span>
            </div>
            <div className="absolute inset-x-0 bottom-1 text-center text-[11px] text-ink-muted">Illustration of the retrieval process</div>
          </motion.div>
          <div className="lg:col-span-2 grid gap-2 sm:grid-cols-3">
            {stages.map(({icon: Icon,title})=><div key={title} className="flex items-center gap-3 rounded-xl border border-border bg-surface/65 px-4 py-3.5 text-sm font-medium"><Icon size={18} className="text-accent"/>{title}</div>)}
          </div>
        </section>
        <FeaturesSection onEnter={onEnter} />
      </main>
      <Footer />
    </div>
  );
}
