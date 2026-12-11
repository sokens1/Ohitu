/**
 * Accueil public o'Hitu (DESIGN_SPEC §4.1) — Main.html (1440) / AccueilMobile.html (390).
 * Cadre #E6ECF8 → loader → hero navy collant qui rétrécit → « Toutes les élections » → footer.
 * La connexion s'ouvre en dialogue (route /login : ouverte d'office) ; la recherche en feuille.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import SEOHead from '@/components/SEOHead';
import { useAuth, type UserRole } from '@/contexts/AuthContext';
import { C, FONT_UI } from '@/lib/public/tokens';
import { fetchPublicCatalog, pickLatest } from '@/lib/public/publicElections';
import { useIsPublicMobile } from '@/components/public/a11y';
import { ElectionsLibrarySheet, useSheet } from '@/components/public/ElectionsLibrarySheet';
import { LoginDialog } from '@/components/public/LoginDialog';
import { ChatFab, ElectionsSection, HomeHero, PublicFooter, PublicLoader, PublicNavbar } from '@/components/public/HomeSections';
import '@/styles/ohitu-public.css';
import '@/styles/ohitu-public-ext.css';

const OPERATIONAL_ROLES: UserRole[] = ['agent-saisie', 'validateur', 'observateur', 'president-bureau', 'president-etablissement', 'suppleant-president', 'employeur'];

export const usePublicCatalog = () =>
  useQuery({ queryKey: ['ohp-public-catalog'], queryFn: fetchPublicCatalog, staleTime: 60_000, retry: 1 });

const PublicHome: React.FC<{ openLogin?: boolean }> = ({ openLogin = false }) => {
  const mobile = useIsPublicMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { data: catalog = [], isLoading } = usePublicCatalog();
  const lib = useSheet(340);
  const [login, setLogin] = useState(openLogin);

  useEffect(() => { setLogin(openLogin); }, [openLogin]);

  // Utilisateur déjà connecté sur /login → tableau de bord (comportement de l'ancienne page).
  useEffect(() => {
    if (user && openLogin) navigate(OPERATIONAL_ROLES.includes(user.role) ? '/results' : '/dashboard', { replace: true });
  }, [user, openLogin, navigate]);

  const latest = useMemo(() => pickLatest(catalog), [catalog]);
  const selection = useMemo(() => catalog.filter((e) => e.featured), [catalog]);

  const openLib = () => lib.show();
  const openLoginDlg = () => setLogin(true);
  const closeLogin = () => {
    setLogin(false);
    if (location.pathname === '/login') navigate('/', { replace: true });
  };

  return (
    <>
      <SEOHead
        title="o'Hitu — Résultats des élections"
        description="Plateforme de gestion du processus électoral alliant accessibilité, sécurité et transparence."
        url="https://www.ohitu.com/"
      />
      <div className="ohp-root ohp-h" style={{ minHeight: '100vh', boxSizing: 'border-box', position: 'relative', display: mobile ? 'flex' : undefined, flexDirection: mobile ? 'column' : undefined, fontFamily: FONT_UI, color: C.ink, background: C.bgFrame }}>
        <PublicLoader />
        <PublicNavbar mobile={mobile} catalogN={catalog.length} onSearch={openLib} onLogin={openLoginDlg} />
        <main>
          <HomeHero mobile={mobile} latest={latest} loading={isLoading} onExplore={openLib} />
          <ElectionsSection mobile={mobile} catalogN={catalog.length} selection={selection} loading={isLoading} onExplore={openLib} modalOpen={lib.open || login} />
        </main>
        <PublicFooter mobile={mobile} latest={latest} onLogin={openLoginDlg} />
        <ChatFab mobile={mobile} />
        {lib.open && <ElectionsLibrarySheet catalog={catalog} closing={lib.closing} onClose={lib.hide} mobile={mobile} />}
        {login && <LoginDialog catalog={catalog} mobile={mobile} onClose={closeLogin} />}
      </div>
    </>
  );
};

export default PublicHome;
