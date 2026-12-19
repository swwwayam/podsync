import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LaunchSplash } from './components/LaunchSplash';
import { Workspace } from './components/Workspace';
import { RosterAssistant } from './components/RosterAssistant';
import { hasLaunched, markLaunched } from './launch-session.js';

declare global {
  interface Window {
    podsyncRender?: (markup: string, page: string) => void;
  }
}

function shouldLaunch() {
  try {
    return !hasLaunched(window.sessionStorage) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function PodsyncApp({ markup, page }: { markup: string; page: string }) {
  const [launch] = useState(shouldLaunch);
  const [splash, setSplash] = useState(launch);
  const [ready, setReady] = useState(!launch);
  const finishSplash = useCallback(() => setSplash(false), []);
  const finishExit = useCallback(() => {
    try { markLaunched(window.sessionStorage); } catch { /* Storage may be unavailable. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!launch) {
      try { markLaunched(window.sessionStorage); } catch { /* Storage may be unavailable. */ }
    }
  }, [launch]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence onExitComplete={finishExit}>
        {splash && <LaunchSplash key="launch" onFinish={finishSplash} />}
      </AnimatePresence>
      {ready && <Workspace markup={markup} page={page} animateEntrance={launch} />}
    </MotionConfig>
  );
}

const root = createRoot(document.getElementById('app')!);
createRoot(document.getElementById('assistant-root')!).render(<RosterAssistant />);
window.podsyncRender = (markup, page) => root.render(<PodsyncApp markup={markup} page={page} />);
import('../app.js').catch(error => {
  console.error('Unable to start Podsync', error);
  root.render(<p role="alert">Podsync could not start. Please refresh the page.</p>);
});
