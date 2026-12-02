import { useEffect } from 'react';

/* "Sink and rise": as the guest scrolls, the first section sinks back (smaller, dimmer)
   while the next section slides up over it. Sets --sink (0 → 1) on the element. */
export default function useSink(ref, on = true) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    // Scroll events don't bubble, so listen in the capture phase: this catches the page,
    // the editor's phone preview and the design preview pane, whichever one scrolls.
    let raf = 0;
    let source = null;
    // until the first scroll, guess the scroller from the nearest scrollable ancestor
    for (let p = el.parentElement; p && p !== document.body && !source; p = p.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) source = p;
    }
    const update = () => {
      raf = 0;
      const onPage = !source || source === document;
      const top = onPage ? window.scrollY : source.scrollTop;
      const view = onPage ? window.innerHeight : source.clientHeight;
      const h = el.offsetHeight;
      // a hero taller than the screen sticks by its bottom edge, so all of it is seen before it sinks
      const over = Math.max(0, h - view);
      el.style.top = `${-over}px`;
      const p = Math.min(1, Math.max(0, (top - over) / Math.max(1, h - over)));
      el.style.setProperty('--sink', p.toFixed(3));
    };
    const onScroll = (e) => {
      const t = e.target;
      if (t !== document && !(t instanceof Element && t.contains(el))) return;
      source = t;
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => { if (!raf) raf = requestAnimationFrame(update); };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null; // hero grows as images load
    ro?.observe(el);
    update();
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [ref, on]);
}
