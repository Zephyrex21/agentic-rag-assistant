import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, CirclePlay, AudioLines } from 'lucide-react';
import { ThemeToggle } from '../ThemeToggle';
import { LogoMark } from '../LogoMark';
import { KnowledgeOrb } from './KnowledgeOrb';
import { FeaturesSection } from './FeaturesSection';
import { Footer } from './Footer';

export function Hero({ onEnter }: { onEnter: () => void }) {
  const reduce = useReducedMotion();
  return (
    <div className="signal-home min-h-svh overflow-x-clip bg-background text-ink">
      <div className="signal-intro">
        <header className="signal-wrap relative z-10 flex items-center justify-between gap-3 py-5 sm:py-6">
          <a href="#" className="flex items-center gap-2.5 text-xl font-semibold tracking-tight" aria-label="Signal home">
            <LogoMark size={35} /> Signal
            <span className="hidden border-l border-border pl-3 text-[13px] font-medium text-ink-muted sm:inline">RAG Assistant</span>
          </a>
          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-6 lg:gap-8">
            <a href="#features" className="home-nav hidden sm:block">How it works</a>
            <a href="https://github.com/Zephyrex21/agentic-rag-assistant" target="_blank" rel="noreferrer"
              className="home-nav hidden items-center gap-1 lg:flex">GitHub <ArrowUpRight size={14}/></a>
            <ThemeToggle />
            <button type="button" onClick={onEnter} className="nav-enter">
              <span className="hidden sm:inline">Open workspace</span>
              <span className="sm:hidden">Open</span>
              <ArrowUpRight size={15} />
            </button>
          </nav>
        </header>
        <section aria-labelledby="signal-title" className="signal-wrap signal-hero">
          <motion.div className="signal-copy" initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: .55 }}>
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-accent sm:mb-6">
              <AudioLines size={19} aria-hidden="true"/> Agentic document intelligence
            </p>
            <h1 id="signal-title">From documents<br/>to <span className="hero-gradient-text">decisions.</span></h1>
            <p className="mt-6 max-w-[27em] text-[17px] leading-[1.6] text-ink-muted sm:text-[19px]">
              Ask a question across your files. Compare answers, check citations, and jump straight to the passages behind each claim.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onEnter} className="home-action">
                Enter the assistant <ArrowRight size={18} />
              </button>
              <a href="#features" className="demo-link"><CirclePlay size={18}/>Try the demo</a>
            </div>
          </motion.div>
          <motion.div className="min-w-0" initial={reduce ? false : { opacity: 0, scale: .96 }}
            animate={{ opacity: 1, scale: 1 }} transition={{ duration: .7 }}>
            <KnowledgeOrb />
          </motion.div>
        </section>
      </div>
      <main><FeaturesSection onEnter={onEnter} /></main>
      <Footer />
    </div>
  );
}
