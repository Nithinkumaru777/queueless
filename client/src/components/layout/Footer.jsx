import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { IS_MOCK_MODE } from '../../services/api';
import { slipToast } from '../ui/TokenToast';
import MagneticButton from '../ui/MagneticButton';
import { MedicalCrossIcon } from '../ui/AnimatedIcons';

export default function Footer() {
  const location = useLocation();
  if (location.pathname.startsWith('/board/')) return null;

  const handleResetDemo = () => {
    api.resetDemoData();
    slipToast.info('Mock OPD Counters Reset', 'Restored initial Bangalore seed queues.');
    setTimeout(() => window.location.reload(), 450);
  };

  return (
    <footer className="mt-20 border-t-2 border-ink bg-ink text-paper-light">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Col 1: Civic Identity */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-slip bg-signal text-paper-light">
                <MedicalCrossIcon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display-variable text-2xl font-bold text-paper-light">
                  QueueLess · ಕ್ಯೂಲೆಸ್
                </h2>
                <p className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                  BENGALURU PUBLIC HOSPITAL OPD DISPATCH
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-md font-sans text-sm leading-relaxed text-paper/75">
              Built so mornings at Victoria, Bowring, Vani Vilas, K.C. General, and Jayanagar
              General begin at home with a numbered paper-style OPD token instead of a four-hour
              corridor queue.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 border border-line-dark bg-ink-card px-3 py-1.5 font-mono text-xs text-marigold">
              <span>OPD COUNTER HOURS · MON–SAT · 08:00–16:00 IST</span>
            </div>
          </div>

          {/* Col 2: Quick Hospital Boards */}
          <div className="md:col-span-4">
            <h3 className="font-mono text-xs font-bold uppercase tracking-stamp text-marigold">
              Live Waiting Hall TV Boards
            </h3>
            <ul className="mt-4 space-y-2 font-sans text-sm">
              <li>
                <Link
                  to="/board/hosp_victoria"
                  data-cursor="TV Board"
                  className="text-paper/80 hover:text-marigold transition-colors"
                >
                  → Victoria Hospital (KR Market)
                </Link>
              </li>
              <li>
                <Link
                  to="/board/hosp_bowring"
                  data-cursor="TV Board"
                  className="text-paper/80 hover:text-marigold transition-colors"
                >
                  → Bowring &amp; Lady Curzon (Shivajinagar)
                </Link>
              </li>
              <li>
                <Link
                  to="/board/hosp_kcgen"
                  data-cursor="TV Board"
                  className="text-paper/80 hover:text-marigold transition-colors"
                >
                  → K.C. General Hospital (Malleshwaram)
                </Link>
              </li>
              <li>
                <Link
                  to="/board/hosp_vanivilas"
                  data-cursor="TV Board"
                  className="text-paper/80 hover:text-marigold transition-colors"
                >
                  → Vani Vilas Hospital (Majestic)
                </Link>
              </li>
              <li>
                <Link
                  to="/board/hosp_jayanagar"
                  data-cursor="TV Board"
                  className="text-paper/80 hover:text-marigold transition-colors"
                >
                  → Jayanagar General Hospital (4th T Block)
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Role Portals & Reset */}
          <div className="md:col-span-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-stamp text-marigold">
              Counter Desks
            </h3>
            <ul className="mt-4 space-y-2 font-sans text-sm">
              <li>
                <Link to="/patient" className="text-paper/80 hover:text-paper-light">
                  Patient Token Slip (/patient)
                </Link>
              </li>
              <li>
                <Link to="/staff" className="text-paper/80 hover:text-paper-light">
                  Staff OPD Console (/staff)
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-paper/80 hover:text-paper-light">
                  Admin Civic Ledger (/admin)
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-paper/80 hover:text-paper-light">
                  Demo Credentials (/login)
                </Link>
              </li>
            </ul>

            {IS_MOCK_MODE && (
              <div className="mt-5">
                <MagneticButton
                  size="xs"
                  variant="ghostDark"
                  onClick={handleResetDemo}
                  cursorText="Reset Seed"
                  label="Reset Demo Seed Data"
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-dashed border-line-dark pt-6 font-mono text-xs text-paper/55 sm:flex-row sm:items-center">
          <span>FORM OPD-BLR-2026 · BACKEND DEVELOPMENT CIA-3 PROJECT</span>
          <span>सत्यमेव जयते · ಸಾರ್ವಜನಿಕ ಆರೋಗ್ಯ ಸೇವೆ · BENGALURU</span>
        </div>
      </div>
    </footer>
  );
}
