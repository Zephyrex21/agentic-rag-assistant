import { lazy, Suspense, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { Hero } from './components/hero/Hero';
import { LogoMark } from './components/LogoMark';

// Public visitors need neither the API client nor account/workspace providers.
// Load the complete runtime only on workspace entry or an OAuth return.
const WorkspaceRuntime = lazy(() => import('./WorkspaceRuntime'));
const VIEW_STORAGE_KEY = 'rag_view';
type View = 'hero' | 'app';

function getInitialView(): View {
  try { return sessionStorage.getItem(VIEW_STORAGE_KEY) === 'app' ? 'app' : 'hero'; }
  catch { return 'hero'; }
}
function persistView(view: View) {
  try { sessionStorage.setItem(VIEW_STORAGE_KEY, view); } catch { /* optional persistence */ }
}
function hasOAuthCallback() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.has('oauth_token') || params.has('oauth_error');
}
function LoadingFallback() {
  return (
    <div className="flex h-svh w-full items-center justify-center bg-background" role="status" aria-label="Opening workspace">
      <div className="motion-safe:animate-pulse"><LogoMark size={32} /></div>
    </div>
  );
}

export default function App() {
  const [view, setViewState] = useState<View>(getInitialView);
  const [workspaceStarted, setWorkspaceStarted] = useState(view === 'app');
  const [oauthReturn] = useState(hasOAuthCallback);
  const setView = (next: View) => {
    if (next === 'app') setWorkspaceStarted(true);
    setViewState(next);
    persistView(next);
  };
  const home = <Hero onEnter={() => setView('app')} />;
  return (
    <ThemeProvider>
      {workspaceStarted || oauthReturn ? (
        <Suspense fallback={<LoadingFallback />}>
          <WorkspaceRuntime active={view === 'app'} started={workspaceStarted} onGoHome={() => setView('hero')}>
            {home}
          </WorkspaceRuntime>
        </Suspense>
      ) : home}
    </ThemeProvider>
  );
}
