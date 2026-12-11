/**
 * Connexion (§3.17, §5.4) — Main.html (dialogue desktop) / AccueilMobile.html (bottom sheet).
 * L'authentification reste celle de la plateforme (useAuth().login, redirection selon le rôle) ;
 * seule l'interface change. Vitrine : cartes mini défilant en boucle (desktop 2 colonnes inverses, mobile rangée).
 */
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, type UserRole } from '@/contexts/AuthContext';
import { C, FONT_DISPLAY, FONT_UI, OHITU_LOGO } from '@/lib/public/tokens';
import type { PublicElection } from '@/lib/public/publicElections';
import { MiniTicket, miniCaption } from './ElectionTicketCard';
import { IcClose, IcEye, IcEyeOff, IcLock, IcMail, IcPhone } from './primitives';
import { useModalA11y } from './a11y';

const OPERATIONAL_ROLES: UserRole[] = ['agent-saisie', 'validateur', 'observateur', 'president-bureau', 'president-etablissement', 'suppleant-president', 'employeur'];

/** Détection email / téléphone (lgKind de la maquette). */
export function identKind(raw: string) {
  const v = raw.trim();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const digits = v.replace(/[^\d]/g, '');
  const phone = !email && /^[+\d][\d\s.-]*$/.test(v) && v.length > 0;
  return { label: v.includes('@') ? 'Email' : phone ? 'Téléphone' : '', phone, valid: email || (phone && digits.length >= 8) };
}

type Field = 'ident' | 'pwd';

const Showcase: React.FC<{ catalog: PublicElection[]; mobile: boolean }> = ({ catalog, mobile }) => {
  const pool = catalog.filter((e) => e.status === 'done' && e.unions.length > 0);
  const src = pool.length ? pool : catalog;
  if (!src.length) return null;
  const fill = (arr: PublicElection[], min: number) => { const out = [...arr]; while (out.length < min && arr.length) out.push(...arr); return out; };
  const item = (e: PublicElection, i: number, w?: number) => (
    <div key={`${e.id}-${i}`} style={{ display: 'flex', flexDirection: 'column', gap: 8, width: w, flex: w ? 'none' : undefined }}>
      <MiniTicket election={e} />
      <span style={{ fontSize: 12, fontWeight: 500, color: C.lgPanelText }}>{miniCaption(e)}</span>
    </div>
  );
  if (mobile) {
    const row = fill(src, 4);
    return (
      <div style={{ background: C.lgPanel, borderRadius: '24px 24px 0 0', paddingTop: 20 }}>
        <p style={{ margin: '0 22px 12px', fontSize: 12, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.lgPanelText2 }}>Élections publiées</p>
        <div aria-hidden="true" style={{ overflow: 'hidden', padding: '4px 0 26px', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)' }}>
          <div className="rowleft" style={{ display: 'flex', gap: 12, width: 'max-content' }}>{[...row, ...row].map((e, i) => item(e, i, 220))}</div>
        </div>
      </div>
    );
  }
  const a = fill(src.filter((_, i) => i % 2 === 0), 4);
  const b = fill(src.length > 1 ? src.filter((_, i) => i % 2 === 1) : src, 4);
  const logos = Array.from(new Map(catalog.filter((e) => e.orgLogo).map((e) => [e.orgLogo!, e.org])).entries());
  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', minHeight: 0, background: C.lgPanel }}>
      <div className="lgcols" style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, padding: '0 24px', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 14%, #000 86%, transparent)', maskImage: 'linear-gradient(180deg, transparent, #000 14%, #000 86%, transparent)' }}>
        <div className="colup" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 16 }}>{[...a, ...a].map((e, i) => item(e, i))}</div>
        <div className="coldown" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 16 }}>{[...b, ...b].map((e, i) => item(e, i))}</div>
      </div>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', padding: '18px 24px', borderTop: `1px solid ${C.lgPanelLine}`, background: 'rgba(5,11,36,.22)' }}>
        <span style={{ fontSize: 12.5, color: C.lgPanelText }}>Élections publiées sur o'Hitu{logos.length ? ' ·' : ''}</span>
        {logos.map(([src2, name]) => (
          <span key={src2} style={{ display: 'inline-flex', alignItems: 'center', height: 34, padding: '0 10px', borderRadius: 10, background: C.surface }}>
            <img src={src2} alt={name ?? ''} style={{ height: 24, width: 'auto' }} />
          </span>
        ))}
      </div>
    </div>
  );
};

export interface LoginDialogProps {
  catalog: PublicElection[];
  mobile: boolean;
  onClose: () => void;
}

export const LoginDialog: React.FC<LoginDialogProps> = ({ catalog, mobile, onClose }) => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [ident, setIdent] = useState('');
  const [pwd, setPwd] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ msg: string; field: Field } | null>(null);
  const boxRef = useRef<HTMLElement>(null);
  const identRef = useRef<HTMLInputElement>(null);
  const errT = useRef<number>();
  useModalA11y(true, boxRef, onClose, identRef);
  useEffect(() => () => window.clearTimeout(errT.current), []);

  // Déjà connecté (ou connexion réussie) → redirection selon le rôle, comme l'ancienne page Login.
  useEffect(() => {
    if (user) navigate(OPERATIONAL_ROLES.includes(user.role) ? '/results' : '/dashboard', { replace: true });
  }, [user, navigate]);

  const kind = identKind(ident);
  const hint = kind.label === 'Email' ? 'Saisie email détectée' : kind.label === 'Téléphone' ? 'Numéro de téléphone détecté' : 'Saisissez votre email ou votre numéro de téléphone';

  /** Ré-affiche l'erreur après 10 ms pour rejouer le tremblement (comme la maquette). */
  const fail = (msg: string, field: Field) => {
    setErr(null);
    window.clearTimeout(errT.current);
    errT.current = window.setTimeout(() => setErr({ msg, field }), 10);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    if (!kind.valid) return fail('Saisissez un email ou un numéro de téléphone valide.', 'ident');
    if (!pwd.length) return fail('Saisissez votre mot de passe.', 'pwd');
    setBusy(true); setErr(null);
    try {
      const ok = await login(ident.trim(), pwd);
      if (!ok) fail('Email ou mot de passe incorrect.', 'pwd');
    } catch (error: unknown) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'EMAIL_NOT_CONFIRMED') fail('Votre compte est en attente de confirmation. Veuillez patienter l’activation par votre administrateur.', 'ident');
      else if (code === 'PHONE_NOT_FOUND') fail('Aucun compte actif trouvé pour ce numéro de téléphone.', 'ident');
      else if (code === 'ACCOUNT_DISABLED') fail('Votre compte a été désactivé. Veuillez contacter votre administrateur pour le réactiver.', 'ident');
      else fail('Une erreur s’est produite. Vérifiez votre connexion et réessayez.', 'pwd');
    } finally {
      setBusy(false);
    }
  };

  const fieldIcon = { width: 19, height: 19, stroke: C.lgPlaceholder } as const;
  const form = (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
        <img src={OHITU_LOGO} alt="" style={{ width: 52, height: 52, borderRadius: '50%', boxShadow: '0 0 0 6px rgba(31,70,200,.08)' }} />
        <h2 id="lg-t" style={{ margin: 0, fontFamily: FONT_DISPLAY, fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em', color: C.lgTitle }}>Connexion</h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: C.lgText2 }}>Accédez à votre tableau de bord sécurisé</p>
      </div>
      <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 24 }}>
            <label htmlFor="lg-id" style={{ fontSize: 14, fontWeight: 600, color: C.lgText }}>Email ou numéro de téléphone</label>
            {kind.label && <span style={{ flex: 'none', fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: C.lgDetectBg, color: C.green700 }}>{kind.label}</span>}
          </div>
          <div className={`lgfield${err?.field === 'ident' ? ' lgshake' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 54, padding: '0 14px 0 16px', borderRadius: 14 }}>
            {kind.phone ? <IcPhone {...fieldIcon} /> : <IcMail {...fieldIcon} />}
            <input ref={identRef} id="lg-id" type="text" autoComplete="username" inputMode={kind.phone ? 'tel' : 'email'} value={ident}
              aria-describedby="lg-id-hint" aria-invalid={err?.field === 'ident' || undefined}
              onChange={(ev) => { setIdent(ev.target.value); setErr(null); }}
              style={{ flex: 1, minWidth: 0, height: '100%', font: `500 16px ${FONT_UI}` }} />
          </div>
          <span id="lg-id-hint" style={{ fontSize: 12.5, color: C.lgText3 }}>{hint}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="lg-pwd" style={{ fontSize: 14, fontWeight: 600, color: C.lgText }}>Mot de passe</label>
          <div className={`lgfield${err?.field === 'pwd' ? ' lgshake' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 54, padding: '0 6px 0 16px', borderRadius: 14 }}>
            <IcLock {...fieldIcon} />
            <input id="lg-pwd" type={show ? 'text' : 'password'} autoComplete="current-password" value={pwd}
              aria-invalid={err?.field === 'pwd' || undefined}
              onChange={(ev) => { setPwd(ev.target.value); setErr(null); }}
              style={{ flex: 1, minWidth: 0, height: '100%', font: `500 16px ${FONT_UI}` }} />
            <button type="button" className="lgeye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={show}
              style={{ flex: 'none', width: 44, height: 44, borderRadius: 11, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
              {show ? <IcEyeOff size={19} /> : <IcEye size={19} />}
            </button>
          </div>
        </div>
        {err && <span role="alert" style={{ fontSize: 13, color: C.lgError }}>{err.msg}</span>}
        <button type="submit" className="lgbtn" disabled={busy} aria-busy={busy}
          style={{ height: 54, borderRadius: 14, font: `700 16px ${FONT_UI}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: busy ? 'progress' : 'pointer' }}>
          {busy && <span className="lgspin" aria-hidden="true" style={{ width: 18, height: 18, borderRadius: '50%', border: '2.5px solid rgba(255,255,255,.35)', borderTopColor: '#fff' }} />}
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      <p style={{ margin: 0, paddingTop: 18, borderTop: `1px solid ${C.lgLine}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13, color: C.lgText3 }}>
        <img src={OHITU_LOGO} alt="" style={{ width: 18, height: 18, borderRadius: '50%' }} />o'Hitu - une solution de <strong style={{ color: C.lgText, fontWeight: 600 }}>CNX 4.0</strong>
      </p>
    </>
  );

  const closeBtn = (
    <button type="button" className="lgx" onClick={onClose} aria-label="Fermer" style={{ position: 'absolute', zIndex: 3, right: 14, top: 14, width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
      <IcClose size={18} />
    </button>
  );

  if (mobile) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 60 }}>
        <button type="button" onClick={onClose} aria-label="Fermer la connexion" tabIndex={-1} style={{ position: 'absolute', inset: 0, border: 0, background: 'rgba(11,21,51,.38)', cursor: 'pointer' }} />
        <section ref={boxRef} role="dialog" aria-modal="true" aria-labelledby="lg-t" className="sheet"
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '94%', overflowY: 'auto', background: C.lgBg, color: C.lgText, borderRadius: '28px 28px 0 0', boxShadow: '0 -30px 60px -20px rgba(11,21,51,.35)', fontFamily: FONT_UI }}>
          <div style={{ display: 'grid', placeItems: 'center', padding: '10px 0 0' }}><span style={{ width: 40, height: 5, borderRadius: 99, background: C.lgFieldBorder }} /></div>
          {closeBtn}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '26px 22px 22px' }}>{form}</div>
          <Showcase catalog={catalog} mobile />
        </section>
      </div>
    );
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'grid', placeItems: 'center', padding: 24 }}>
      <button type="button" onClick={onClose} aria-label="Fermer la connexion" tabIndex={-1} style={{ position: 'absolute', inset: 0, border: 0, background: 'rgba(11,21,51,.38)', WebkitBackdropFilter: 'blur(6px)', backdropFilter: 'blur(6px)', cursor: 'pointer' }} />
      <section ref={boxRef} className="dlg" role="dialog" aria-modal="true" aria-labelledby="lg-t"
        style={{ position: 'relative', width: '100%', maxWidth: 1040, height: 'min(660px, calc(100vh - 48px))', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))', borderRadius: 26, overflow: 'hidden', background: C.lgBg, boxShadow: '0 50px 120px -30px rgba(11,21,51,.45), 0 0 0 1px rgba(11,21,51,.06)', color: C.lgText, fontFamily: FONT_UI }}>
        {closeBtn}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22, padding: '44px clamp(28px, 4vw, 56px)', overflowY: 'auto' }}>{form}</div>
        <Showcase catalog={catalog} mobile={false} />
      </section>
    </div>
  );
};
