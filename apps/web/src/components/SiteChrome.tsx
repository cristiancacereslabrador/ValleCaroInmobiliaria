'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getMe, logout } from '../lib/api/auth';
import { getBrokerSettings } from '../lib/api/brokerSettings';
import { ApiError } from '../lib/api/client';
import type { BrokerSettings, BrokerUser } from '../lib/api/types';
import { resolveMediaUrl } from '../lib/config';
import { buildWhatsAppLink } from '../lib/format';
import { FALLBACK_PORTAL_LEGAL, FALLBACK_PORTAL_NAME, FALLBACK_PORTAL_SLOGAN } from '../lib/branding';
import { PwaInstallBanner } from './PwaInstallBanner';
import { WhatsAppCta } from './WhatsAppCta';
import { SocialLinks } from './SocialLinks';
import { BrandMark } from './BrandMark';
import { BottomNav, type BottomSheetAction } from './BottomNav';
import { AppUiProvider, useAppUi } from './AppUiProvider';
import { SavedListsDrawer } from './SavedListsDrawer';
import { CompareBarAndModal } from './CompareBarAndModal';
import { IconBookmark, IconWhatsApp } from './Icons';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

const DEVELOPER_EMAIL_HREF = 'mailto:cristianvianey@gmail.com';
const DEVELOPER_WHATSAPP_HREF = 'https://wa.me/584247411959';

function DeveloperCredit() {
  return (
    <div className="developer-credit">
      <span>
        Desarrollado por:{' '}
        <a
          href={DEVELOPER_EMAIL_HREF}
          className="developer-credit-name"
          title="Enviar correo a cristianvianey@gmail.com"
        >
          Cristian Cáceres
        </a>
      </span>
      <a
        href={DEVELOPER_WHATSAPP_HREF}
        target="_blank"
        rel="noopener noreferrer"
        className="developer-credit-whatsapp"
        aria-label="Contactar a Cristian Cáceres por WhatsApp"
        title="WhatsApp: +584247411959"
      >
        <IconWhatsApp size={13} />
      </a>
    </div>
  );
}

function contrastOn(hex: string): string {
  const raw = hex.replace('#', '').trim();
  if (raw.length !== 3 && raw.length !== 6) return '#111110';
  const full = raw.length === 3 ? raw.split('').map((char) => char + char).join('') : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq < 150 ? '#faf6ee' : '#111110';
}

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const [settings, setSettings] = useState<BrokerSettings | null>(null);
  const [user, setUser] = useState<BrokerUser | null>(null);

  useEffect(() => {
    let cancelled = false;

    getBrokerSettings()
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch(() => {
        if (!cancelled) setSettings(null);
      });

    getMe()
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    if (settings.primaryColor) {
      root.style.setProperty('--color-primary', settings.primaryColor);
      root.style.setProperty('--btn-on-primary', contrastOn(settings.primaryColor));
    }
    if (settings.secondaryColor) {
      root.style.setProperty('--color-primary-dark', settings.secondaryColor);
    }
  }, [settings]);

  const businessName = settings?.businessName?.trim() || FALLBACK_PORTAL_NAME;
  const whatsapp = settings?.whatsapp?.trim() || '';

  return (
    <AppUiProvider whatsappDigits={whatsapp} businessName={businessName}>
      <SiteChromeInner
        settings={settings}
        user={user}
        onClearUser={() => setUser(null)}
        businessName={businessName}
        whatsapp={whatsapp}
      >
        {children}
      </SiteChromeInner>
    </AppUiProvider>
  );
}

function SiteChromeInner({
  children,
  settings,
  user,
  onClearUser,
  businessName,
  whatsapp,
}: {
  children: ReactNode;
  settings: BrokerSettings | null;
  user: BrokerUser | null;
  onClearUser: () => void;
  businessName: string;
  whatsapp: string;
}) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { savedLists, openListsDrawer } = useAppUi();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [headerSolid, setHeaderSolid] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname !== '/') {
      setHeaderSolid(false);
      return;
    }
    const onScroll = () => setHeaderSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setIsLoggingOut(false);
        return;
      }
    }
    onClearUser();
    router.push('/');
    router.refresh();
    setIsLoggingOut(false);
  }

  const showAdminHeader = isAdminPath(pathname) && pathname !== '/admin/login';
  const isPropertyDetail = /^\/(properties|propiedad)\/[^/]+$/.test(pathname);
  const showWhatsAppFab = Boolean(whatsapp) && !showAdminHeader && !isPropertyDetail;
  const isHome = pathname === '/';
  const fabMessage =
    pathname.startsWith('/captacion')
      ? `Hola, quiero vender o alquilar con ${businessName}.`
      : pathname.startsWith('/valuation')
        ? `Hola, quiero un avalúo de mi inmueble con ${businessName}.`
        : `Hola, me interesa una propiedad de ${businessName}.`;

  const publicMoreActions: BottomSheetAction[] = [
    {
      label: savedLists.length > 0 ? `Mis listas guardadas (${savedLists.length})` : 'Mis listas guardadas',
      icon: 'list',
      onClick: openListsDrawer,
    },
    { label: 'Nosotros', icon: 'about', href: '/nosotros' },
    ...(whatsapp
      ? [
          {
            label: 'Hablar con un asesor',
            icon: 'chat' as const,
            href: buildWhatsAppLink(whatsapp, `Hola, escribo a ${businessName}.`),
            external: true,
          },
        ]
      : []),
    user
      ? { label: 'Panel del asesor', icon: 'settings', href: '/admin' }
      : { label: 'Acceso asesor', icon: 'lock', href: '/admin/login' },
  ];
  const adminMoreActions: BottomSheetAction[] = [
    { label: 'Ver sitio público', icon: 'web', href: '/' },
    {
      label: isLoggingOut ? 'Saliendo…' : 'Cerrar sesión',
      icon: 'logout',
      onClick: () => void handleLogout(),
      disabled: isLoggingOut,
    },
  ];

  return (
    <>
      {showAdminHeader ? (
        <header className="site-header site-header-admin">
          <Link href="/admin" className="brand">
            {settings?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolveMediaUrl(settings.logoUrl)} alt="" className="brand-logo" />
            ) : (
              <BrandMark className="brand-mark" />
            )}
            <span className="brand-stack">
              <span>{businessName}</span>
              <span className="brand-sub">Panel del asesor</span>
            </span>
          </Link>
          <nav>
            <Link href="/admin" className={pathname === '/admin' ? 'is-active' : undefined}>
              Mis propiedades
            </Link>
            <Link
              href="/admin/leads"
              className={pathname.startsWith('/admin/leads') ? 'is-active' : undefined}
            >
              Solicitudes
            </Link>
            <Link
              href="/admin/ajustes"
              className={pathname.startsWith('/admin/ajustes') ? 'is-active' : undefined}
            >
              Ajustes
            </Link>
            <Link href="/" className="btn btn-secondary">
              Ver sitio
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Saliendo…' : 'Cerrar sesión'}
            </button>
          </nav>
        </header>
      ) : (
        <header
          className={`site-header ${isHome ? 'site-header-over-hero' : ''} ${
            isHome && (headerSolid || navOpen) ? 'is-solid' : ''
          }`}
        >
          <Link href="/" className="brand">
            {settings?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolveMediaUrl(settings.logoUrl)} alt="" className="brand-logo" />
            ) : (
              <BrandMark className="brand-mark" />
            )}
            <span className="brand-stack">
              <span>{businessName}</span>
              <span className="brand-sub">Bienes Raíces · Táchira</span>
            </span>
          </Link>

          <button
            type="button"
            className="header-saved-btn mobile-header-saved"
            aria-label="Mis listas guardadas"
            onClick={openListsDrawer}
          >
            <IconBookmark size={18} />
            {savedLists.length > 0 && (
              <span className="header-saved-badge">{savedLists.length}</span>
            )}
          </button>

          <button
            type="button"
            className="nav-toggle"
            aria-expanded={navOpen}
            aria-label={navOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setNavOpen((open) => !open)}
          >
            {navOpen ? 'Cerrar' : 'Menú'}
          </button>
          <nav className={navOpen ? 'is-open' : undefined}>
            <Link href="/" className={pathname === '/' ? 'is-active' : undefined}>
              Catálogo
            </Link>
            <Link href="/captacion" className={pathname.startsWith('/captacion') ? 'is-active' : undefined}>
              Quiero vender
            </Link>
            <Link href="/valuation" className={pathname.startsWith('/valuation') ? 'is-active' : undefined}>
              Avalúo
            </Link>
            <Link href="/nosotros" className={pathname.startsWith('/nosotros') ? 'is-active' : undefined}>
              Nosotros
            </Link>
            <Link href="/contacto" className={pathname.startsWith('/contacto') ? 'is-active' : undefined}>
              Contacto
            </Link>
            <div className="header-actions">
              <button
                type="button"
                className="header-saved-btn"
                aria-label="Mis listas guardadas"
                title="Mis listas guardadas"
                onClick={openListsDrawer}
              >
                <IconBookmark size={17} />
                {savedLists.length > 0 && (
                  <span className="header-saved-badge">{savedLists.length}</span>
                )}
              </button>
              {user && (
                <Link href="/admin" className="btn btn-secondary">
                  Panel
                </Link>
              )}
              {whatsapp && (
                <WhatsAppCta
                  className="btn"
                  digits={whatsapp}
                  message={`Hola, escribo a ${businessName}.`}
                >
                  Hablar con un asesor
                </WhatsAppCta>
              )}
            </div>
          </nav>
        </header>
      )}

      {children}

      {!showAdminHeader && <SavedListsDrawer />}
      {!showAdminHeader && <CompareBarAndModal />}
      {!showAdminHeader && <PwaInstallBanner />}

      {showAdminHeader ? (
        <footer className="site-footer-admin">
          <DeveloperCredit />
        </footer>
      ) : (
        <footer className="site-footer">
          <div className="site-footer-inner">
            <div>
              <p className="footer-brand">{businessName}</p>
              <p>{settings?.slogan || FALLBACK_PORTAL_SLOGAN}</p>
              {settings?.advisorName && (
                <p>
                  {settings.advisorName}
                  {settings.advisorTitle ? ` · ${settings.advisorTitle}` : ''}
                </p>
              )}
              <SocialLinks
                instagram={settings?.instagram}
                facebook={settings?.facebook}
                tiktok={settings?.tiktok}
                whatsapp={whatsapp}
                whatsappMessage={`Hola, escribo a ${businessName}.`}
              />
            </div>
            <div>
              <p className="footer-label">Oficina</p>
              {settings?.officeAddress && <p>{settings.officeAddress}</p>}
              {settings?.phone && <p>Tel. {settings.phone}</p>}
              {settings?.email && (
                <p>
                  <a href={`mailto:${settings.email}`}>{settings.email}</a>
                </p>
              )}
              {whatsapp && (
                <p>
                  <a href={buildWhatsAppLink(whatsapp, `Hola, escribo a ${businessName}.`)}>
                    WhatsApp directo
                  </a>
                </p>
              )}
              {settings?.businessHours && <p>{settings.businessHours}</p>}
            </div>
            <div>
              <p className="footer-label">Navegación</p>
              <p>
                <Link href="/">Catálogo</Link>
              </p>
              <p>
                <Link href="/captacion">Quiero vender</Link>
              </p>
              <p>
                <Link href="/valuation">Solicitar avalúo</Link>
              </p>
              <p>
                <Link href="/nosotros">Nosotros</Link>
              </p>
              <p>
                <Link href="/contacto">Contacto</Link>
              </p>
            </div>
            <div>
              <p className="footer-label">Categorías en Táchira</p>
              <p>
                <Link href="/inmuebles/apartamentos-en-venta-san-cristobal">Apartamentos en venta</Link>
              </p>
              <p>
                <Link href="/inmuebles/quintas-en-venta-san-cristobal">Quintas en venta</Link>
              </p>
              <p>
                <Link href="/inmuebles/townhouses-en-venta-san-cristobal">Townhouses en venta</Link>
              </p>
              <p>
                <Link href="/inmuebles/alquiler-en-san-cristobal">Inmuebles en alquiler</Link>
              </p>
              <p>
                <Link href="/inmuebles/propiedades-en-venta-venezuela">Propiedades en Venezuela</Link>
              </p>
            </div>
          </div>
          <div className="site-footer-bottom">
            <p className="site-footer-legal">
              {settings?.footerLegal || FALLBACK_PORTAL_LEGAL}
            </p>
            <div className="site-footer-credit">
              <DeveloperCredit />
            </div>
          </div>
        </footer>
      )}

      {showAdminHeader ? (
        <BottomNav
          ariaLabel="Panel"
          items={[
            { href: '/admin', label: 'Propiedades', icon: 'list', exact: true },
            { href: '/admin/propiedades/nueva', label: 'Nueva', icon: 'add' },
            { href: '/admin/leads', label: 'Solicitudes', icon: 'leads' },
            { href: '/admin/ajustes', label: 'Ajustes', icon: 'settings' },
          ]}
          moreTitle={`Panel · ${businessName}`}
          moreActions={adminMoreActions}
        />
      ) : (
        <BottomNav
          ariaLabel="Secciones"
          items={[
            { href: '/', label: 'Inicio', icon: 'home', exact: true },
            { href: '/captacion', label: 'Vender', icon: 'sell' },
            { href: '/valuation', label: 'Avalúo', icon: 'valuation' },
            { href: '/contacto', label: 'Contacto', icon: 'contact' },
          ]}
          moreTitle={businessName}
          moreActions={publicMoreActions}
        />
      )}

      {showWhatsAppFab && (
        <WhatsAppCta className="whatsapp-fab" digits={whatsapp} message={fabMessage}>
          <IconWhatsApp size={26} />
          <span className="visually-hidden">WhatsApp</span>
        </WhatsAppCta>
      )}
    </>
  );
}
