import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, CirclePlay, AudioLines } from 'lucide-react';
import { ThemeToggle } from '../ThemeToggle';
import { LogoMark } from '../LogoMark';
import { KnowledgeOrb } from './KnowledgeOrb';
import { CapabilitiesSection } from './CapabilitiesSection';
import { FeaturesSection } from './FeaturesSection';
import { Footer } from './Footer';

const outcomes = ['decisions', 'insights', 'answers', 'clarity', 'evidence', 'knowledge', 'action'];

export function Hero({ onEnter }: { onEnter: () => void }) {
  const reduce = useReducedMotion();
  const [outcome, setOutcome] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let timer: ReturnType<typeof setInterval>;
    const sync = () => {
      clearInterval(timer);
      if (!document.hidden) timer = setInterval(() => setOutcome(i => (i + 1) % outcomes.length), 2800);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [reduce]);
  return (
    <div className="signal-home min-h-svh overflow-x-clip bg-background text-ink">
      <header className="home-sticky-nav">
        <div className="signal-wrap flex items-center justify-between gap-3 py-5 sm:py-6">
          <a href="#" className="flex min-w-0 items-center gap-2.5 text-sm font-semibold leading-tight tracking-tight sm:text-lg" aria-label="Agentic Knowledge Engine home">
            <LogoMark size={35} /> <span className="max-w-[12rem] sm:max-w-none">Agentic Knowledge Engine</span>
          </a>
          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-6 lg:gap-8">
            <a href="#capabilities" className="home-nav hidden xl:block">Capabilities</a>
            <a href="#features" className="home-nav hidden sm:block">How it works</a>
            <a href="https://github.com/Zephyrex21/agentic-rag-assistant" target="_blank" rel="noreferrer"
              className="home-nav hidden items-center gap-1 lg:flex">GitHub <ArrowUpRight size={14}/></a>
            <ThemeToggle />
            <button type="button" onClick={onEnter} aria-label="Open workspace" className="nav-enter">
              <span className="hidden sm:inline">Open workspace</span>
              <span className="sm:hidden">Open</span>
              <ArrowUpRight size={15} />
            </button>
          </nav>
        </div>
      </header>
      <div className="signal-intro">
        <section aria-labelledby="signal-title" className="signal-wrap signal-hero">
          <motion.div className="signal-copy" initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: .55 }}>
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-accent sm:mb-6">
              <AudioLines size={19} aria-hidden="true"/> Agentic document intelligence
            </p>
            <h1 id="signal-title">
              <span className="sr-only">From documents to decisions.</span>
              <span aria-hidden="true">From documents<br/>to <span className="hero-outcome" key={reduce ? 0 : outcome}><span className="hero-gradient-text">{outcomes[reduce ? 0 : outcome]}.</span></span></span>
            </h1>
            <p className="mt-6 max-w-[27em] text-pretty text-[17px] leading-[1.6] text-ink-muted sm:text-[19px]">
              Ask questions across your files, compare documents, and open the exact passages behind each answer.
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
      <main><CapabilitiesSection onEnter={onEnter} /><FeaturesSection onEnter={onEnter} /></main>
      <Footer />
    </div>
  );
}

