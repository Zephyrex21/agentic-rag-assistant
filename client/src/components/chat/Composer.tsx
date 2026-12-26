import { useState, useLayoutEffect, useRef, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

export function Composer({ onSend, disabled }: { onSend: (text: string) => void; disabled: boolean }) {
  const [value, setValue] = useState('');
  const [sendCount, setSendCount] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 160) + 'px';
    }
  }, [value]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
    setSendCount((c) => c + 1);
  };

  const canSend = !disabled && value.trim().length > 0;

  return (
    <form
      onSubmit={submit}
      className="relative flex items-end gap-2 rounded-[20px] border border-border bg-background p-2.5 shadow-sm transition-colors focus-within:border-accent"
      style={{ boxShadow: '0 5px 30px -15px color-mix(in srgb, var(--accent) 22%, transparent)' }}
    >
      <textarea
        ref={inputRef}
        aria-label="Ask your documents"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            submit(e);
          }
        }}
        placeholder="Ask a question about your documents..."
        rows={1}
        className="max-h-40 min-h-[46px] min-w-0 flex-1 resize-none bg-transparent px-3 py-3 text-base sm:text-[15px] leading-relaxed text-ink placeholder:text-ink-muted focus:outline-none"
      />
      <motion.button
        type="submit"
        aria-label="Send message"
        disabled={!canSend}
        whileHover={canSend ? { scale: 1.05 } : {}}
        whileTap={canSend ? { scale: 0.92 } : {}}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-accent-ink transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
        style={{
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          boxShadow: canSend
            ? '0 1px 0 0 rgba(255,255,255,0.2) inset, 0 4px 20px -4px color-mix(in srgb, var(--accent) 70%, transparent), 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent)'
            : 'none',
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={sendCount}
            initial={{ y: 0, opacity: 1 }}
            exit={{ y: -28, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex"
          >
            <ArrowUp size={18} />
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </form>
  );
}

