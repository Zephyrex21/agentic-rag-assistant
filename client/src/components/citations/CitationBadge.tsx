import * as Popover from '@radix-ui/react-popover';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { CitationCard } from './CitationCard';
import type { Source } from '../../lib/types';

export function CitationBadge({ source, animate = true }: { source: Source | undefined; animate?: boolean }) {
  const reduceMotion = useReducedMotion();
  if (!source) return null;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <motion.button type="button"
          aria-label={`Show source ${source.sourceNumber}: ${source.filename}`}
          initial={animate && !reduceMotion ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-accent/20 bg-accent/10 px-1.5 align-baseline text-[11px] font-semibold text-accent transition-colors hover:bg-accent/20 cursor-pointer">
          {source.sourceNumber}
        </motion.button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="top" align="center" sideOffset={8} collisionPadding={12} aria-label="Source evidence" className="relative z-50">
          <CitationCard source={source} />
          <Popover.Close aria-label="Close source" className="signal-theme absolute right-3 top-3 rounded-md p-1 text-ink-muted hover:bg-surface-raised hover:text-ink cursor-pointer"><X size={16} /></Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
