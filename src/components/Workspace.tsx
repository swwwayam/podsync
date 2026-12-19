import { motion, type Variants } from 'framer-motion';
import { useEffect, useMemo, useRef } from 'react';

const ease = [0.22, 1, 0.36, 1] as const;
const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } }
};
const item: Variants = {
  hidden: { y: 18, scale: 0.98, opacity: 0 },
  visible: {
    y: 0, scale: 1, opacity: 1,
    transition: { type: 'spring', stiffness: 320, damping: 28, mass: 0.85 }
  }
};

type DashboardPart = { className: string; html: string; kind: 'header' | 'card' | 'wide' };
type Frame = { sidebar: string; toolbar: string; content: string; parts: DashboardPart[] };

function readFrame(markup: string): Frame {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const root = template.content;
  const main = root.querySelector<HTMLElement>('main.v');
  const parts: DashboardPart[] = [];
  for (const child of Array.from(main?.children ?? [])) {
    if (child.classList.contains('g4')) {
      for (const card of Array.from(child.children)) {
        parts.push({ className: card.className, html: card.innerHTML, kind: 'card' });
      }
    } else if (child.classList.contains('cycle-bar')) {
      parts.push({ className: child.className, html: child.innerHTML, kind: 'header' });
    } else {
      parts.push({ className: 'dashboard-wide', html: child.outerHTML, kind: 'wide' });
    }
  }
  return {
    sidebar: root.querySelector('.sb')?.innerHTML ?? '',
    toolbar: root.querySelector('.tb')?.innerHTML ?? '',
    content: main?.innerHTML ?? '',
    parts
  };
}

export function Workspace({ markup, page, animateEntrance }: { markup: string; page: string; animateEntrance: boolean }) {
  const frame = useMemo(() => readFrame(markup), [markup]);
  const firstEntrance = useRef(animateEntrance);
  useEffect(() => { firstEntrance.current = false; }, []);
  const animate = firstEntrance.current;

  return (
    <div className="win">
      <motion.aside
        className="sb"
        initial={animate ? { x: -24, opacity: 0 } : false}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease }}
        dangerouslySetInnerHTML={{ __html: frame.sidebar }}
      />
      <section className="ct">
        <header className="tb" dangerouslySetInnerHTML={{ __html: frame.toolbar }} />
        <main className="v pad">
          {page === 'overview' ? (
            <motion.div
              className="dashboard-entrance"
              variants={container}
              initial={animate ? 'hidden' : false}
              animate="visible"
            >
              {frame.parts.map((part, index) => part.kind === 'card' ? (
                <motion.article key={index} className={part.className} variants={item} dangerouslySetInnerHTML={{ __html: part.html }} />
              ) : (
                <motion.div key={index} className={part.className} variants={item} dangerouslySetInnerHTML={{ __html: part.html }} />
              ))}
            </motion.div>
          ) : <div dangerouslySetInnerHTML={{ __html: frame.content }} />}
        </main>
      </section>
    </div>
  );
}
