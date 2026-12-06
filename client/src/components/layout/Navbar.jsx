import React, { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, getDashboardPathForRole } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import MagneticButton from '../ui/MagneticButton';
import {
  MedicalCrossIcon,
  HospitalBuildingIcon,
  TvBoardIcon,
  TicketSlipIcon,
} from '../ui/AnimatedIcons';
import { IS_MOCK_MODE } from '../../services/api';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Fullscreen TV waiting-hall board uses its own dark station masthead
  if (location.pathname.startsWith('/board/')) {
    return null;
  }

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const rolePortalLabel =
    user?.role === 'admin'
      ? t('adminLedger')
      : user?.role === 'staff'
        ? t('staffConsole')
        : t('patientDesk');

  const navItemClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-2.5 py-1.5 font-sans text-sm font-bold transition-colors ${
      isActive
        ? 'text-signal border-b-2 border-signal'
        : 'text-ink-soft hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper/95 backdrop-blur-[2px]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand Masthead */}
        <Link
          to="/"
          data-cursor="Home"
          className="group flex items-center gap-3"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-slip border-2 border-ink bg-signal text-paper-light shadow-press transition-transform group-hover:-rotate-3">
            <MedicalCrossIcon className="h-5 w-5" />
          </span>
          <div className="leading-none">
            <div className="flex items-center gap-2">
              <span className="font-display-variable text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                QueueLess
              </span>
              <span className="hidden rounded-[2px] border border-ink bg-marigold px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink sm:inline-block">
                BLR · OPD
              </span>
            </div>
            <p className="mt-0.5 font-kannada text-[11px] font-medium text-ink-muted">
              {t('brandSub')}
            </p>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 md:flex">
          <NavLink to="/hospitals" data-cursor="Directory" className={navItemClass}>
            <HospitalBuildingIcon className="h-4 w-4" />
            <span>{t('hospitals')}</span>
          </NavLink>
          <NavLink
            to="/board/hosp_victoria"
            data-cursor="TV Hall"
            className={navItemClass}
          >
            <TvBoardIcon className="h-4 w-4" />
            <span>{t('liveBoard')}</span>
          </NavLink>
          {isAuthenticated && user && (
            <NavLink
              to={getDashboardPathForRole(user.role)}
              data-cursor="Portal"
              className={navItemClass}
            >
              <TicketSlipIcon className="h-4 w-4" />
              <span>{rolePortalLabel}</span>
            </NavLink>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {IS_MOCK_MODE && (
            <span
              title="Running with in-memory Bangalore hospital mock data"
              className="hidden lg:inline-flex items-center gap-1.5 border border-dashed border-teal bg-teal/10 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-teal"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-teal" />
              SIMULATED LIVE
            </span>
          )}

          {/* EN / ಕನ್ನಡ Bilingual Switch */}
          <MagneticButton
            size="xs"
            variant="paper"
            onClick={toggleLanguage}
            cursorText={lang === 'en' ? 'ಕನ್ನಡ' : 'English'}
            ariaLabel="Toggle English and Kannada labels"
            label={lang === 'en' ? 'EN · ಕನ್ನಡ' : 'ಕನ್ನಡ · EN'}
            className="font-kannada"
          />

          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-2">
              <MagneticButton
                size="sm"
                variant="teal"
                to={getDashboardPathForRole(user.role)}
                cursorText="Open Desk"
                label={`${user.role.toUpperCase()} · ${user.name.split(' ')[0]}`}
              />
              <MagneticButton
                size="sm"
                variant="ghost"
                onClick={handleLogout}
                cursorText="Sign Out"
                label={t('logout')}
              />
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <MagneticButton
                size="sm"
                variant="ghost"
                to="/login"
                cursorText="Sign In"
                label={t('login')}
              />
              <MagneticButton
                size="sm"
                variant="signal"
                to="/hospitals"
                cursorText="Book"
                label={t('bookToken')}
              />
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-slip border-2 border-ink bg-paper-light font-mono text-xs font-bold md:hidden"
          >
            {mobileOpen ? '✕' : '≡'}
          </button>
        </div>
      </div>

      {/* Mobile Perforated Dropdown Slip */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="overflow-hidden border-t-2 border-dashed border-ink bg-paper-light md:hidden"
          >
            <div className="flex flex-col gap-2 px-4 py-4">
              <Link
                to="/hospitals"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between border-b border-line py-2 font-sans font-bold"
              >
                <span>{t('hospitals')}</span>
                <span className="font-mono text-xs text-ink-muted">01 →</span>
              </Link>
              <Link
                to="/board/hosp_victoria"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between border-b border-line py-2 font-sans font-bold"
              >
                <span>{t('liveBoard')} (Victoria)</span>
                <span className="font-mono text-xs text-ink-muted">02 →</span>
              </Link>

              {isAuthenticated && user ? (
                <>
                  <Link
                    to={getDashboardPathForRole(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between border-b border-line py-2 font-sans font-bold text-teal"
                  >
                    <span>
                      {rolePortalLabel} ({user.name})
                    </span>
                    <span className="font-mono text-xs">OPEN →</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 w-full rounded-slip border-2 border-ink bg-paper-deep py-2 font-mono text-xs font-bold uppercase tracking-wider text-signal"
                  >
                    {t('logout')}
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-slip border-2 border-ink bg-paper py-2.5 text-center font-sans text-sm font-bold"
                  >
                    {t('login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-slip border-2 border-ink bg-signal py-2.5 text-center font-sans text-sm font-bold text-paper-light"
                  >
                    {t('register')}
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
