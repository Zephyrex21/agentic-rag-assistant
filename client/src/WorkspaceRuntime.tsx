import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import MainAppView from './MainAppView';
import { AuthProvider } from './context/AuthContext';
import { DocumentsProvider } from './context/DocumentsContext';
import { ConversationsProvider } from './context/ConversationsContext';
import { GrainOverlay } from './components/GrainOverlay';
import { AmbientBackground } from './components/AmbientBackground';
import { ColdStartNotice } from './components/ColdStartNotice';
import { AccessKeyGate } from './components/AccessKeyGate';
import { GuestLimitGate } from './components/GuestLimitGate';
import { OAuthCallbackHandler } from './components/OAuthCallbackHandler';

// Keep provider state alive after the first workspace visit, including when
// navigating back home. The public landing route never mounts this runtime.
export default function WorkspaceRuntime({ active, started, onGoHome, children }: {
  active: boolean; started: boolean; onGoHome: () => void; children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <DocumentsProvider enabled={started}>
          <ConversationsProvider enabled={started}>
            {active && <><AmbientBackground /><GrainOverlay /></>}
            <ColdStartNotice />
            <AccessKeyGate />
            <GuestLimitGate />
            <OAuthCallbackHandler />
            {active ? <MainAppView onGoHome={onGoHome} /> : children}
          </ConversationsProvider>
        </DocumentsProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
