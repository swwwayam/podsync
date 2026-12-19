import { motion } from 'framer-motion';
import { useEffect } from 'react';

const ease = [0.22, 1, 0.36, 1] as const;

export function LaunchSplash({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 850);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      className="launch-splash"
      role="status"
      aria-label="Launching Podsync"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(12px)' }}
      transition={{ duration: 0.45, ease }}
    >
      <motion.div
        className="launch-logo"
        initial={{ opacity: 0, scale: 0.55, rotate: -10 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        aria-hidden="true"
      >
        <svg width="39" height="39" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2m4 0h2" />
        </svg>
      </motion.div>
      <motion.div className="launch-wordmark" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.16, ease }}>
        Podsync
      </motion.div>
      <motion.div className="launch-subtitle" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.27, ease }}>
        Smart Roster Engine · Jan 2027
      </motion.div>
    </motion.div>
  );
}
