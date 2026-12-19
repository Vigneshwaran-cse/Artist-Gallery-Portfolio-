import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, User, X } from 'lucide-react';
import { BRAND_NAME } from '@atelier/shared-types';
import { AtelierLogo } from '@atelier/shared-ui';
import { useStudioAuth } from '../context/StudioAuthContext';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

export const STOREFRONT_NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'About' },
  { to: '/commissions', label: 'Commissions' },
  { to: '/contact', label: 'Contact' },
] as const;

/**
 * Floating frosted liquid-glass navigation bar readable over light ivory
 * backgrounds as well as deep forest exhibition bands.
 */
export const GlassNavigation: React.FC = () => {
  const { isAuthenticated, profile, email } = useStudioAuth();
  const { prefersReducedMotion } = useResponsiveExhibition();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const accountLabel =
    profile?.display_name?.trim() || email?.split('@')[0] || 'My Account';

  const isNavItemActive = (to: string): boolean => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  return (
    <motion.header
      initial={prefersReducedMotion ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-40 pt-2.5 sm:pt-3.5 pb-2 sm:pb-1.5 transition-all duration-300 ${
        scrolled
          ? 'pointer-events-auto lg:pointer-events-none bg-[#F5E6D2]/90 backdrop-blur-md border-b border-[#79563E]/12 shadow-[0_8px_22px_-12px_rgba(56,36,25,0.16)] lg:bg-transparent lg:backdrop-blur-none lg:border-b-0 lg:shadow-none'
          : 'pointer-events-none'
      }`}
    >
      <div className="studio-container">
        <div
          className={`pointer-events-auto flex items-center justify-between gap-3 transition-all duration-300 ${
            scrolled ? 'drop-shadow-[0_14px_28px_rgba(58,40,31,0.12)]' : ''
          }`}
        >
          {/* Official Brand Logo Pill (aspect ratio strictly preserved) */}
          <Link
            to="/"
            aria-label={`${BRAND_NAME} Home`}
            className="studio-glass rounded-full px-2.5 py-1 sm:px-4 sm:py-2 shrink-0 hover:bg-[#F7F1E8]/95 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
          >
            <AtelierLogo variant="blend" size="md" className="!h-8 sm:!h-11" />
          </Link>

          {/* Desktop Center Glass Capsule Navigation (>=1024px prevents crowding at 768px tablet) */}
          <nav
            aria-label="Main navigation"
            className="studio-glass hidden lg:flex items-center gap-1 px-2 py-1.5 rounded-full"
          >
            {STOREFRONT_NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={`relative px-4 py-1.5 rounded-full text-xs uppercase tracking-[0.14em] transition-colors ${
                    active ? 'text-[#3A281F] font-medium' : 'text-[#3A281F]/80 hover:text-[#A85F48]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="atelierNavActivePill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#F7F1E8]/95 border border-[#704638]/15 shadow-[0_2px_10px_-2px_rgba(58,40,31,0.12)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Desktop Right Glass Actions (Search + Collector Sign In / Account) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              to="/gallery?focus=search"
              aria-label="Search gallery artworks"
              className="studio-glass inline-flex h-10 w-10 items-center justify-center rounded-full text-[#3A281F] hover:text-[#A85F48] hover:bg-[#F7F1E8]/95 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
            >
              <Search className="h-4 w-4" />
            </Link>

            {isAuthenticated ? (
              <Link
                to="/account"
                className="studio-glass inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs uppercase tracking-[0.12em] text-[#3A281F] hover:text-[#A85F48] hover:bg-[#F7F1E8]/95 transition-colors"
              >
                <User className="h-3.5 w-3.5" />
                <span className="max-w-[130px] truncate">{accountLabel}</span>
              </Link>
            ) : (
              <Link
                to="/auth"
                className="studio-glass inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs uppercase tracking-[0.14em] text-[#3A281F] hover:bg-[#3A281F] hover:text-[#F7F1E8] transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile & Tablet Controls */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <Link
              to="/gallery?focus=search"
              aria-label="Search gallery"
              className="studio-glass inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#3A281F]"
            >
              <Search className="h-4 w-4" />
            </Link>
            <Link
              to={isAuthenticated ? '/account' : '/auth'}
              className="studio-glass inline-flex items-center justify-center min-h-[36px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-full text-[11px] sm:text-xs uppercase tracking-[0.1em] text-[#3A281F]"
            >
              {isAuthenticated ? 'Account' : 'Sign In'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="studio-glass inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#3A281F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Glass Drawer + Tap-Outside Scrim */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
              className="lg:hidden pointer-events-auto fixed inset-0 top-[62px] bg-[#24160F]/28 backdrop-blur-[2px]"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
              className="lg:hidden relative z-10 pointer-events-auto studio-container mt-2"
            >
              <nav
                aria-label="Mobile navigation"
                className="studio-glass rounded-2xl p-4 sm:p-5 flex flex-col gap-1 divide-y divide-[#704638]/10 shadow-[0_24px_48px_-16px_rgba(58,40,31,0.28)]"
              >
                <div className="flex flex-col gap-1 pb-2">
                  {STOREFRONT_NAV_ITEMS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `py-3 px-3.5 text-sm uppercase tracking-[0.14em] rounded-xl transition-colors min-h-[44px] flex items-center ${
                          isActive
                            ? 'bg-[#F7F1E8]/95 text-[#A85F48] font-medium shadow-sm'
                            : 'text-[#3A281F] hover:bg-[#F7F1E8]/55'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
                <Link
                  to={isAuthenticated ? '/account' : '/auth'}
                  className="mt-2 inline-flex items-center justify-center min-h-[46px] bg-[#6D3D28] text-[#F8EFDF] text-xs uppercase tracking-[0.15em] font-medium rounded-full"
                >
                  {isAuthenticated ? 'My Collector Account' : 'Sign In / Create Account'}
                </Link>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
};
