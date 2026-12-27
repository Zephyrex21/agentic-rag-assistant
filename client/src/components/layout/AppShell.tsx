import { useState, useEffect, useRef, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { LogoMark } from '../LogoMark';

interface AppShellProps {
  sidebar: ReactNode;
  main: ReactNode;
}

export function AppShell({ sidebar, main }: AppShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const menuRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // The landing CTA is removed on entry; place keyboard users in the workspace.
    if (document.activeElement === document.body) mainRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    closeRef.current?.focus();
    const close = () => setMobileSidebarOpen(false);
    const media = window.matchMedia('(min-width: 768px)');
    const onResize = () => { if (media.matches) close(); };
    const onKey = (event: KeyboardEvent) => {
      // A dialog opened from navigation may render in a portal. Let that
      // dialog own Escape/Tab instead of fighting its focus management.
      const activeDialog = (event.target as HTMLElement | null)?.closest?.('[role="dialog"]');
      if (activeDialog && activeDialog !== drawerRef.current) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab') return;
      const items = Array.from(drawerRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
      ) || []).filter(el => el.getClientRects().length > 0 && !el.closest('[inert]'));
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !drawerRef.current?.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawerRef.current?.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    media.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      media.removeEventListener('change', onResize);
      if (!media.matches) requestAnimationFrame(() => menuRef.current?.focus());
    };
  }, [mobileSidebarOpen]);

  return (
    <div className="workspace-shell relative flex w-full overflow-hidden text-ink md:gap-3 md:p-3">
      {/* Desktop sidebar - always visible, static */}
      <aside aria-label="Workspace navigation" className="workspace-surface hidden w-[17.5rem] shrink-0 md:block" >
        {sidebar}
      </aside>

      {/* Mobile sidebar - slide-over with backdrop */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-overlay md:hidden"
            />
            <motion.aside
              ref={drawerRef}
              id="mobile-workspace-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Workspace navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 w-[85vw] max-w-80 border-r border-border shadow-2xl md:hidden"
            >
              <button
                ref={closeRef}
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Close menu"
                className="absolute -right-11 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-raised text-ink cursor-pointer"
              >
                <X size={16} />
              </button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div inert={mobileSidebarOpen ? true : undefined} className="flex min-w-0 flex-1 flex-col md:rounded-[20px] md:border md:border-border md:bg-surface md:overflow-hidden">
        {/* Mobile top bar */}
        <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3 md:hidden">
          <button
            ref={menuRef}
            type="button"
            aria-expanded={mobileSidebarOpen}
            aria-controls={mobileSidebarOpen ? "mobile-workspace-navigation" : undefined}
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-ink cursor-pointer"
          >
            <Menu size={16} />
          </button>
          <LogoMark size={18} />
          <span className="text-sm font-semibold tracking-tight text-ink">Agentic Knowledge Engine</span>
        </div>

        <main ref={mainRef} aria-label="Document workspace" tabIndex={-1} className="min-h-0 flex-1 focus:outline-none">{main}</main>
      </div>
    </div>
  );
}

