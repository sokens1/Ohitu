/**
 * Fiche « Détails du syndicat » (DESIGN_SPEC §3.15) — FicheSyndicat.html (modale 900 px) / FicheMobile.html (bottom sheet).
 * Onglets défilants (tous les syndicats), navigation précédent/suivant, contenu défilant, établissement au choix.
 */
import React, { useEffect, useRef, useState } from 'react';
import { C, FONT_DISPLAY, FONT_UI } from '@/lib/public/tokens';
import { frInt, frPct1, frPct2, plural } from '@/lib/public/format';
import { initials, type ResultsVM } from '@/lib/public/resultsVM';
import { useModalA11y } from './a11y';
import { EtabSelect, UnionAvatar } from './ResultsSections';
import { IcChevL, IcChevR, IcClose, IcEtab, IcInfo, IcStar } from './primitives';

const jak: React.CSSProperties = { fontFamily: FONT_DISPLAY };

interface Props { vm: ResultsVM; index: number; onIndex: (i: number) => void; onClose: () => void; mobile: boolean; etabId: string }

export const UnionSheet: React.FC<Props> = ({ vm, index, onIndex, onClose, mobile, etabId }) => {
  const boxRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [etab, setEtab] = useState(etabId);
  useModalA11y(true, boxRef, onClose);

  const n = vm.unions.length;
  const i = Math.min(Math.max(index, 0), n - 1);
  const u = vm.unions[i];
  const tint = u.winner ? C.ficheGoldTint : C.ficheTint;
  const ring = u.winner ? C.gold : C.fieldBorder;
  const isFirst = i === 0;
  const isLast = i === n - 1;
  const prev = () => onIndex(Math.max(0, i - 1));
  const next = () => onIndex(Math.min(n - 1, i + 1));

  // Onglet actif toujours visible dans la bande défilante.
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [i]);

  // Flèches gauche/droite dans la liste d'onglets (motif tablist).
  const onTabsKey = (ev: React.KeyboardEvent) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    ev.preventDefault();
    const j = ev.key === 'ArrowRight' ? Math.min(n - 1, i + 1) : Math.max(0, i - 1);
    onIndex(j);
    requestAnimationFrame(() => tabsRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[j]?.focus());
  };

  const et = vm.etabs.find((e) => e.id === etab) || vm.etabs[0];
  const rows = (et?.groups || []).map((g) => {
    const r = g.rows.find((x) => x.unionId === u.id);
    if (!r) return null;
    const lit = r.votes != null && (r.seats || 0) > 0;
    return { college: g.name, seats: r.seats, v: r.votes, pct: r.pct, delegate: r.delegate, tiebreak: r.tiebreak, seatBg: lit ? u.color : C.muted, seatText: lit ? u.on : C.text2 };
  }).filter(Boolean) as { college: string; seats: number | null; v: number | null; pct: number | null; delegate: string; tiebreak: string | null; seatBg: string; seatText: string }[];
  const showDetail = vm.isPro && !!et;
  const rankChip = <span className="num" style={{ padding: mobile ? '3px 9px' : '4px 10px', borderRadius: 999, background: C.muted, color: C.text2, fontSize: mobile ? 12 : 12.5, fontWeight: 600 }}>{mobile ? `Rang ${u.rank}` : `Rang ${u.rank} sur ${n}`}</span>;
  const winChip = u.winner && (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: mobile ? '3px 9px' : '4px 10px', borderRadius: 999, background: C.goldBg, color: C.goldText, fontSize: mobile ? 12 : 12.5, fontWeight: 700 }}>
      {!mobile && <IcStar size={13} fill={C.gold} stroke={C.warnIcon} strokeWidth={1.6} />}Gagnant
    </span>
  );
  const colChip = u.colleges.length > 0 && <span style={{ padding: mobile ? '3px 9px' : '4px 10px', borderRadius: 999, background: C.tintBlue, color: C.blue600, fontSize: mobile ? 12 : 12.5, fontWeight: 600 }}>{plural(u.colleges.length, 'collège', 'collèges')}</span>;
  const tabs = (
    <div ref={tabsRef} role="tablist" aria-label={`Choisir un ${vm.noun.one}`} onKeyDown={onTabsKey}
      style={mobile ? { display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -20px', padding: '0 20px 2px', scrollbarWidth: 'none' } : { display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'thin', paddingBottom: 2 }}>
      {vm.unions.map((t, j) => (
        <button key={t.id} type="button" role="tab" aria-selected={j === i} tabIndex={j === i ? 0 : -1} aria-controls="us-panel" className={`tab${j === i ? ' tabon' : ''}`} onClick={() => onIndex(j)}
          style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: mobile ? 7 : 8, height: 44, padding: mobile ? '0 12px 0 5px' : '0 14px 0 6px', borderRadius: 999, font: `600 ${mobile ? 13.5 : 14}px ${FONT_UI}`, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          <UnionAvatar u={t} size={32} radius="50%" />
          <span>{t.name}</span>
          {!mobile && <span className="num" style={{ fontSize: 12, opacity: 0.75 }}>{vm.isPro ? `${t.seats} s.` : frPct1(t.pct)}</span>}
        </button>
      ))}
    </div>
  );
  const select = showDetail && vm.etabs.length > 0 && et.id !== '_none';

  if (mobile) {
    return (
      <div className="ohp-f" style={{ position: 'fixed', inset: 0, zIndex: 60 }}>
        <button type="button" className="bd" aria-label="Fermer la fiche" onClick={onClose} style={{ position: 'absolute', inset: 0, border: 0, padding: 0, background: 'rgba(8,17,46,.55)', cursor: 'pointer' }} />
        <section ref={boxRef} className="sh" role="dialog" aria-modal="true" aria-labelledby="ms-name" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: 'min(780px, calc(100dvh - 24px))', background: C.surface, borderRadius: '28px 28px 0 0', boxShadow: '0 -20px 50px -20px rgba(8,17,46,.5)', display: 'flex', flexDirection: 'column', overflow: 'hidden', color: C.ink, fontFamily: FONT_UI }}>
          <div style={{ flex: 'none', display: 'grid', placeItems: 'center', padding: '10px 0 4px' }}><span style={{ width: 40, height: 5, borderRadius: 99, background: C.fieldBorder }} /></div>
          <header style={{ flex: 'none', padding: '8px 20px 14px', display: 'flex', flexDirection: 'column', gap: 14, background: `linear-gradient(180deg, ${tint}, #fff)`, borderBottom: `1px solid ${C.line2}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="num" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: C.text3 }}>{vm.noun.One} {i + 1} sur {n}</span>
              <button type="button" className="ib" onClick={onClose} aria-label="Fermer" style={{ width: 40, height: 40, border: 0, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IcClose size={18} /></button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
              <UnionAvatar u={u} size={60} radius={17} shadow={`0 0 0 3px #fff, 0 0 0 4px ${ring}`} alt={`Logo ${u.name}`} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <h2 id="ms-name" style={{ margin: 0, ...jak, fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, overflowWrap: 'anywhere' }}>{u.name}</h2>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{winChip}{rankChip}{colChip}</div>
              </div>
            </div>
            {tabs}
          </header>

          <div id="us-panel" role="tabpanel" key={u.id} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="fu d1" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {vm.isPro && <Stat m l="Sièges" v={<>{u.seats}<span style={{ fontSize: 13, color: C.text3 }}> / {vm.seatsTotal || '—'}</span></>} color={u.text} />}
              <Stat m l="Voix" v={frInt(u.votes)} />
              <Stat m l="Score" v={frPct1(u.pct)} />
              {!vm.isPro && <Stat m l="Rang" v={`${u.rank} / ${n}`} />}
            </div>
            {select && (
              <div className="fu d2" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="us-etab-m" style={{ fontSize: 13, fontWeight: 600, color: C.text2 }}>Établissement</label>
                <EtabSelect id="us-etab-m" etabs={vm.etabs} value={et.id} onChange={setEtab} height={46} radius={12} top={14} />
              </div>
            )}
            {showDetail && (
              <div className="fu d2" style={{ border: `1px solid ${C.line}`, borderRadius: 18, overflow: 'hidden' }}>
                <div style={{ padding: '12px 14px', background: C.ficheTint, fontSize: 13.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{et.name}</div>
                {rows.length === 0 && <p style={{ margin: 0, padding: '12px 14px', borderTop: `1px solid ${C.line2}`, fontSize: 13, color: C.text3 }}>Aucun résultat dans cet établissement.</p>}
                {rows.map((r) => (
                  <div key={r.college} style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, borderTop: `1px solid ${C.line2}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14.5, fontWeight: 700 }}>{r.college}</span>
                      <span className="num" style={{ flex: 'none', display: 'inline-grid', placeItems: 'center', minWidth: 28, height: 28, padding: '0 6px', boxSizing: 'border-box', borderRadius: 9, background: r.seatBg, color: r.seatText, fontSize: 13, fontWeight: 800 }}>{r.seats ?? '—'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ flex: 1, height: 7, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className="bar" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${r.pct ?? 0}%`, background: u.color }} /></span>
                      <span className="num" style={{ flex: 'none', fontSize: 12.5, fontWeight: 600 }}>{r.v == null ? '—' : frInt(r.v)} voix · {frPct2(r.pct)}</span>
                    </div>
                    <span style={{ fontSize: 12, color: C.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Délégué : <strong style={{ color: C.ink }}>{r.delegate}</strong>{r.tiebreak && <> · <span style={{ color: C.orangeDeep, fontWeight: 600 }}>{r.tiebreak}</span></>}</span>
                  </div>
                ))}
              </div>
            )}
            <p style={{ margin: 0, fontSize: 12, color: C.text3, textAlign: 'center' }}>{vm.provisional}</p>
          </div>

          <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px 16px', paddingBottom: 'max(16px, env(safe-area-inset-bottom))', borderTop: `1px solid ${C.line2}`, background: C.surface }}>
            <button type="button" className="ib" onClick={prev} disabled={isFirst} style={{ flex: 1, height: 48, border: 0, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, font: `600 14px ${FONT_UI}`, cursor: isFirst ? 'default' : 'pointer' }}><IcChevL size={17} />Précédent</button>
            <button type="button" className="ib" onClick={next} disabled={isLast} style={{ flex: 1, height: 48, border: 0, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, font: `600 14px ${FONT_UI}`, cursor: isLast ? 'default' : 'pointer' }}>Suivant<IcChevR size={17} /></button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="ohp-f" style={{ position: 'fixed', inset: 0, zIndex: 60 }}>
      <button type="button" className="bd" aria-label="Fermer la fiche" onClick={onClose} style={{ position: 'absolute', inset: 0, border: 0, padding: 0, background: 'rgba(8,17,46,.55)', backdropFilter: 'blur(2px)', cursor: 'pointer' }} />
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 24, pointerEvents: 'none' }}>
        <section ref={boxRef} className="mi" role="dialog" aria-modal="true" aria-labelledby="dlg-t" style={{ pointerEvents: 'auto', width: '100%', maxWidth: 900, maxHeight: 'calc(100vh - 48px)', background: C.surface, borderRadius: 28, boxShadow: '0 40px 80px -30px rgba(8,17,46,.6)', overflow: 'hidden', display: 'flex', flexDirection: 'column', color: C.ink, fontFamily: FONT_UI }}>
          <header style={{ flex: 'none', position: 'relative', padding: '24px 28px 20px', display: 'flex', flexDirection: 'column', gap: 18, background: `linear-gradient(180deg, ${tint}, #fff)`, borderBottom: `1px solid ${C.line2}` }}>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
              <UnionAvatar u={u} size={76} radius={20} shadow={`0 0 0 4px #fff, 0 0 0 5px ${ring}`} alt={`Logo ${u.name}`} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: C.text3 }}>Détails du {vm.noun.one}</span>
                <h2 id="dlg-t" style={{ margin: 0, ...jak, fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, overflowWrap: 'anywhere' }}>{u.name}</h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{winChip}{rankChip}{colChip}</div>
              </div>
              <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}>
                <button type="button" className="ib" onClick={prev} disabled={isFirst} aria-label={`${vm.noun.One} précédent`} style={{ width: 44, height: 44, border: 0, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: isFirst ? 'default' : 'pointer' }}><IcChevL size={18} /></button>
                <span className="num" aria-live="polite" style={{ fontSize: 14, fontWeight: 600, color: C.text2, minWidth: 44, textAlign: 'center' }}>{i + 1} / {n}</span>
                <button type="button" className="ib" onClick={next} disabled={isLast} aria-label={`${vm.noun.One} suivant`} style={{ width: 44, height: 44, border: 0, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: isLast ? 'default' : 'pointer' }}><IcChevR size={18} /></button>
                <button type="button" className="ib" onClick={onClose} aria-label="Fermer" style={{ width: 44, height: 44, marginLeft: 6, border: 0, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IcClose size={18} /></button>
              </div>
            </div>
            {tabs}
          </header>

          <div id="us-panel" role="tabpanel" key={u.id} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '22px 28px 28px', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div className="fu d1" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              {vm.isPro
                ? <Stat l="Sièges obtenus" v={<>{u.seats}<span style={{ fontSize: 16, color: C.text3, fontWeight: 700 }}> / {vm.seatsTotal || '—'}</span></>} color={u.text} />
                : <Stat l="Rang" v={<>{u.rank}<span style={{ fontSize: 16, color: C.text3, fontWeight: 700 }}> / {n}</span></>} color={u.text} />}
              <Stat l="Voix" v={<>{frInt(u.votes)}<span style={{ fontSize: 16, color: C.text3, fontWeight: 700 }}> / {frInt(vm.exprimes)}</span></>} />
              <div style={{ border: `1px solid ${C.line}`, borderRadius: 18, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 13, color: C.text3 }}>Score</span>
                <span className="num" style={{ ...jak, fontSize: 30, fontWeight: 800, lineHeight: 1 }}>{frPct2(u.pct)}</span>
                <span style={{ height: 6, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className="bar" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${u.pct}%`, background: u.color }} /></span>
              </div>
            </div>

            {select && (
              <div className="fu d2" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <label htmlFor="us-etab" style={{ fontSize: 14, fontWeight: 600, color: C.text2 }}>Établissement</label>
                <div style={{ flex: 1, minWidth: 260 }}><EtabSelect id="us-etab" etabs={vm.etabs} value={et.id} onChange={setEtab} height={46} radius={12} top={14} /></div>
              </div>
            )}

            {showDetail && (
              <div className="fu d3" style={{ border: `1px solid ${C.line}`, borderRadius: 20, overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', background: C.ficheTint, fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}><IcEtab size={18} stroke={C.blue600} />{et.name}</div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', fontSize: 15 }}>
                    <thead><tr style={{ textAlign: 'left', color: C.text3, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                      <th scope="col" style={{ padding: '14px 18px', fontWeight: 700 }}>Collège</th>
                      <th scope="col" style={{ padding: '14px 12px', fontWeight: 700, textAlign: 'center' }}>Sièges</th>
                      <th scope="col" style={{ padding: '14px 12px', fontWeight: 700, textAlign: 'right' }}>Voix</th>
                      <th scope="col" style={{ padding: '14px 12px', fontWeight: 700, width: 200 }}>Score</th>
                      <th scope="col" style={{ padding: '14px 18px', fontWeight: 700 }}>Délégué</th>
                    </tr></thead>
                    <tbody>
                      {rows.length === 0 && <tr style={{ borderTop: `1px solid ${C.line2}` }}><td colSpan={5} style={{ padding: '14px 18px', fontSize: 14, color: C.text3 }}>Aucun résultat dans cet établissement.</td></tr>}
                      {rows.map((r) => (
                        <tr key={r.college} className="row" style={{ borderTop: `1px solid ${C.line2}` }}>
                          <td style={{ padding: '14px 18px', fontWeight: 600 }}>{r.college}</td>
                          <td style={{ padding: '14px 12px', textAlign: 'center' }}><span className="num" style={{ display: 'inline-grid', placeItems: 'center', minWidth: 32, height: 32, padding: '0 6px', boxSizing: 'border-box', borderRadius: 10, background: r.seatBg, color: r.seatText, fontWeight: 800 }}>{r.seats ?? '—'}</span></td>
                          <td className="num" style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 600 }}>{r.v == null ? '—' : frInt(r.v)}</td>
                          <td style={{ padding: '14px 12px' }}><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ flex: 1, height: 8, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className="bar" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${r.pct ?? 0}%`, background: u.color }} /></span><span className="num" style={{ fontWeight: 600, minWidth: 64, textAlign: 'right' }}>{frPct2(r.pct)}</span></span></td>
                          <td style={{ padding: '14px 18px' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <span style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', background: C.tintBlue, color: C.blue600, display: 'grid', placeItems: 'center', fontSize: 12.5, fontWeight: 700 }}>{initials(r.delegate)}</span>
                              <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                <strong style={{ fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.delegate}>{r.delegate}</strong>
                                {r.tiebreak && <span style={{ fontSize: 11.5, fontWeight: 700, color: C.orangeDeep }}>{r.tiebreak}</span>}
                              </span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <p className="fu d4" style={{ margin: 0, display: 'flex', gap: 10, alignItems: 'center', fontSize: 13.5, color: C.warnText, background: C.warnBg, border: `1px solid ${C.warnBorder}`, padding: '12px 14px', borderRadius: 12 }}><IcInfo size={18} stroke={C.warnIcon} style={{ flex: 'none' }} />{vm.provisional}</p>
          </div>
        </section>
      </div>
    </div>
  );
};

const Stat: React.FC<{ l: string; v: React.ReactNode; color?: string; m?: boolean }> = ({ l, v, color, m }) => (
  <div style={m
    ? { border: `1px solid ${C.line}`, borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }
    : { border: `1px solid ${C.line}`, borderRadius: 18, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 4 }}>
    <span style={{ fontSize: m ? 12 : 13, color: C.text3 }}>{l}</span>
    <span className="num" style={{ ...jak, fontSize: m ? 22 : 30, fontWeight: 800, color, whiteSpace: m ? 'nowrap' : undefined }}>{v}</span>
  </div>
);
