import { Fragment, useEffect, useRef, useState } from 'react';

/*
 * Движок интерфейсных эффектов без зависимостей.
 *  - прогресс прокрутки (--scroll, --scroll-p на <html>, data-scrolled);
 *  - появление элементов при прокрутке (IntersectionObserver, класс .rv → .rv.in);
 *  - подсветка под курсором (.spot: --mx/--my), наклон (.tilt), магнитные кнопки (.magnetic);
 *  - «волна» при клике по кнопке (.btn).
 * Всё отключается при prefers-reduced-motion.
 */
const REVEAL = '[data-reveal], .page .card, .page .match, .page .meeting, .admin-main .card, .admin-main .kpi, .admin-main .mod-item, .review';
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function MotionRoot() {
  useEffect(() => {
    const root = document.documentElement;
    const still = reduced();

    // --- прокрутка ---
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const max = Math.max(1, root.scrollHeight - innerHeight);
        root.style.setProperty('--scroll', String(scrollY));
        root.style.setProperty('--scroll-p', (scrollY / max).toFixed(4));
        root.dataset.scrolled = scrollY > 8 ? 'yes' : 'no';
        ticking = false;
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // --- появление ---
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }),
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    );
    const seen = new WeakSet(); // своё множество на каждый запуск эффекта (StrictMode запускает его дважды)
    const scan = (node) => {
      if (still || !(node instanceof Element)) return;
      const found = node.matches?.(REVEAL) ? [node] : [];
      node.querySelectorAll?.(REVEAL).forEach((el) => found.push(el));
      found.forEach((el) => {
        if (seen.has(el) || el.classList.contains('in')) return;
        seen.add(el);
        const siblings = el.parentElement ? [...el.parentElement.children] : [];
        el.style.setProperty('--i', String(Math.min(siblings.indexOf(el), 10)));
        el.classList.add('rv');
        io.observe(el);
      });
    };
    scan(document.body);
    const mo = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan)));
    mo.observe(document.body, { childList: true, subtree: true });

    // --- курсор: подсветка, наклон, магнит ---
    let magnet = null;
    const onMove = (e) => {
      root.style.setProperty('--cx', `${e.clientX}px`);
      root.style.setProperty('--cy', `${e.clientY}px`);
      if (still) return;
      const spot = e.target.closest?.('.spot, .card, .btn, .demo button, .mod-item');
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
        spot.style.setProperty('--my', `${e.clientY - r.top}px`);
      }
      const tilt = e.target.closest?.('.tilt');
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
        tilt.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
      }
      const m = e.target.closest?.('.magnetic');
      if (magnet && magnet !== m) magnet.style.removeProperty('--tx'), magnet.style.removeProperty('--ty');
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.setProperty('--tx', `${((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1)}px`);
        m.style.setProperty('--ty', `${((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1)}px`);
      }
    };
    const onLeave = (e) => {
      const tilt = e.target.closest?.('.tilt');
      if (tilt && !tilt.contains(e.relatedTarget)) tilt.style.removeProperty('--rx'), tilt.style.removeProperty('--ry');
    };
    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onLeave, { passive: true });

    // --- волна при клике ---
    const onDown = (e) => {
      if (still) return;
      const b = e.target.closest?.('.btn, .chip.btnlike, .seg button, .toolbar button');
      if (!b || b.disabled) return;
      const r = b.getBoundingClientRect();
      const s = document.createElement('span');
      s.className = 'ripple';
      const d = Math.max(r.width, r.height) * 2.2;
      Object.assign(s.style, { width: `${d}px`, height: `${d}px`, left: `${e.clientX - r.left - d / 2}px`, top: `${e.clientY - r.top - d / 2}px` });
      b.appendChild(s);
      setTimeout(() => s.remove(), 650);
    };
    addEventListener('pointerdown', onDown, { passive: true });

    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeave);
      removeEventListener('pointerdown', onDown);
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <>
      <div className="scroll-progress" aria-hidden="true" />
      <div className="cursor-glow" aria-hidden="true" />
    </>
  );
}

/** Заголовок, который «собирается» из слов. */
export function SplitText({ text, as: Tag = 'span', className = '', delay = 0 }) {
  const words = String(text).split(' ');
  return (
    <Tag className={`split ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w" aria-hidden="true"><span style={{ animationDelay: `${delay + i * 55}ms` }}>{w}</span></span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Число, которое «набегает», когда попадает в экран. */
export function Count({ value, decimals = 0, suffix = '' }) {
  const ref = useRef(null);
  const target = Number(value) || 0;
  const [shown, setShown] = useState(reduced() ? target : 0);
  useEffect(() => {
    if (reduced()) return setShown(target);
    let raf;
    const run = () => {
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 1100);
        setShown(target * (1 - Math.pow(1 - p, 4)));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (run(), io.disconnect()));
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target]);
  return <span ref={ref} className="count">{shown.toFixed(decimals)}{suffix}</span>;
}

/** Прогресс прохождения секции экраном: 0 — секция только показалась сверху, 1 — прокручена. */
export function useSectionProgress() {
  const ref = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf;
    const update = () => {
      raf = null;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - innerHeight;
      setP(Math.max(0, Math.min(1, total > 0 ? -r.top / total : 0)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    update();
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return [ref, p];
}
