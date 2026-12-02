import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { previewSrc } from '../pages/Home.jsx';

// Three floating phones that rise in, bob gently, tilt towards the pointer
// and flip through real invitation designs one after another.
const SETS = [
  ['wedding-royal', 'engagement-lights', 'anniversary-botanical', 'corporate-pass'],
  ['birthday-balloons', 'wedding-card', 'engagement-ring', 'anniversary-mist'],
  ['wedding-carnival', 'birthday-string', 'corporate-photo', 'engagement-scratch'],
];

function FloatPhone({ keys, delay, offset, className }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return undefined;
    let every;
    const start = setTimeout(() => {
      setI((n) => (n + 1) % keys.length);
      every = setInterval(() => setI((n) => (n + 1) % keys.length), 4200);
    }, 2600 + offset);
    return () => { clearTimeout(start); clearInterval(every); };
  }, [keys.length, offset, reduce]);
  return (
    <motion.div className={`fp ${className}`} initial={reduce ? false : { opacity: 0, y: 90, rotateX: 25 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay, duration: 1.2, ease: [0.2, 0.75, 0.2, 1] }}>
      <div className="fp-body">
        <span className="fp-notch" />
        <div className="fp-screen">
          <AnimatePresence initial={false}>
            <motion.img
              key={keys[i]}
              src={previewSrc(keys[i])}
              alt=""
              initial={{ opacity: 0, rotateY: -70, scale: 1.08 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: 70, scale: 0.96 }}
              transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
            />
          </AnimatePresence>
        </div>
        <span className="fp-glare" />
      </div>
    </motion.div>
  );
}

export default function FloatingPreviews() {
  const ref = useRef(null);
  const move = (e) => {
    if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 14}deg`);
    ref.current.style.setProperty('--rx', `${(0.5 - ((e.clientY - r.top) / r.height)) * 10}deg`);
  };
  const leave = () => { ref.current.style.removeProperty('--ry'); ref.current.style.removeProperty('--rx'); };
  return (
    <div className="fps" ref={ref} onPointerMove={move} onPointerLeave={leave} aria-hidden="true">
      <FloatPhone keys={SETS[0]} delay={0.3} offset={0} className="a" />
      <FloatPhone keys={SETS[1]} delay={0.5} offset={1400} className="b" />
      <FloatPhone keys={SETS[2]} delay={0.7} offset={2800} className="c" />
    </div>
  );
}
