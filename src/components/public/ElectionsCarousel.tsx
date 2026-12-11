/**
 * Carrousel de l'accueil mobile (§3.18) — AccueilMobile.html + reference/logic/accueil-mobile.js.
 * Scroll-snap natif, 2 cartes compactes visibles + amorce, défilement auto (5 s par défaut, 3–10 s),
 * pause au toucher (reprise 4 s après) et quand une modale est ouverte, points qui se remplissent,
 * désactivé sous prefers-reduced-motion.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { C } from '@/lib/public/tokens';
import type { PublicElection } from '@/lib/public/publicElections';
import { ElectionTicketCard } from './ElectionTicketCard';
import { usePrefersReducedMotion } from './a11y';

export interface ElectionsCarouselProps {
  items: PublicElection[];
  /** Intervalle en secondes (3 à 10). */
  interval?: number;
  autoplay?: boolean;
  /** Vrai quand une modale/feuille est ouverte : suspend le défilement. */
  paused?: boolean;
}

export const ElectionsCarousel: React.FC<ElectionsCarouselProps> = ({ items, interval = 5, autoplay = true, paused = false }) => {
  const reduced = usePrefersReducedMotion();
  const dur = Math.min(Math.max(interval, 3), 10);
  const on = autoplay && !reduced && items.length > 1;
  const trackRef = useRef<HTMLDivElement>(null);
  const lock = useRef(0);
  const later = useRef<number>();
  const [idx, setIdx] = useState(0);
  const [held, setHeld] = useState(false);
  const [cycle, setCycle] = useState(0); // relance la barre de remplissage après un choix manuel
  const idxRef = useRef(idx);
  idxRef.current = idx;

  const slides = () => Array.from(trackRef.current?.querySelectorAll<HTMLElement>('[data-slide]') ?? []);

  const go = useCallback((i: number, manual = false) => {
    const t = trackRef.current; const s = slides(); const n = s.length;
    if (!t || !n) return;
    const j = ((i % n) + n) % n;
    lock.current = Date.now() + 800;
    t.scrollTo({ left: s[j].offsetLeft - s[0].offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
    setIdx(j);
    if (manual) setCycle((c) => c + 1);
  }, [reduced]);

  // Le catalogue change → retour au début.
  useEffect(() => { setIdx(0); trackRef.current?.scrollTo({ left: 0 }); }, [items.length]);

  useEffect(() => {
    if (!on || held || paused) return;
    const t = window.setInterval(() => go(idxRef.current + 1), dur * 1000);
    return () => window.clearInterval(t);
  }, [on, held, paused, dur, go, cycle]);

  useEffect(() => () => window.clearTimeout(later.current), []);

  const onScroll = () => {
    if (Date.now() < lock.current) return;
    const t = trackRef.current; const s = slides();
    if (!t || !s.length) return;
    const base = s[0].offsetLeft;
    let best = 0; let bd = 1e9;
    s.forEach((el, k) => { const d = Math.abs(el.offsetLeft - base - t.scrollLeft); if (d < bd) { bd = d; best = k; } });
    if (t.scrollLeft + t.clientWidth >= t.scrollWidth - 4) best = s.length - 1;
    if (best !== idxRef.current) setIdx(best);
  };

  const fillCls = on ? (held || paused ? 'paused' : '') : 'full';
  const n = items.length;

  return (
    <div aria-roledescription="carrousel" aria-label="Élections" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div ref={trackRef} id="elx-track" className="track" onScroll={onScroll}
        onTouchStart={() => { setHeld(true); window.clearTimeout(later.current); }}
        onTouchEnd={() => { window.clearTimeout(later.current); later.current = window.setTimeout(() => setHeld(false), 4000); }}
        style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollPaddingLeft: 20, overscrollBehaviorX: 'contain', margin: '0 -20px', padding: '4px 20px 14px' }}>
        {items.map((e) => (
          <ElectionTicketCard key={e.id} election={e} variant="full" slide style={{ flex: '0 0 min(340px, calc(100vw - 56px))', scrollSnapAlign: 'start' }} />
        ))}
      </div>
      {n > 1 && (
        <div role="group" aria-label="Choisir une élection" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {items.map((e, i) => {
            const active = i === Math.min(idx, n - 1);
            return (
              <button key={e.id} type="button" className="dotb" onClick={() => go(i, true)} aria-label={`Afficher l’élection ${i + 1} sur ${n}`} aria-current={active ? 'true' : 'false'}
                style={{ height: 44, padding: '0 5px', display: 'grid', placeItems: 'center' }}>
                <span className="pip" style={{ position: 'relative', display: 'block', width: active ? 26 : 8, height: 8, borderRadius: 99, overflow: 'hidden' }}>
                  {active && <span key={`${idx}-${cycle}`} className={`fillbar ${fillCls}`} style={{ position: 'absolute', inset: 0, background: C.blue600, animationDuration: `${dur}s` }} />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
