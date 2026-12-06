import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, getDashboardPathForRole } from '../context/AuthContext';
import FormField from '../components/ui/FormField';
import MagneticButton from '../components/ui/MagneticButton';
import PerforatedTicket from '../components/ui/PerforatedTicket';
import RubberStamp from '../components/ui/RubberStamp';
import { slipToast } from '../components/ui/TokenToast';
import { TicketSlipIcon, ArrowRightIcon } from '../components/ui/AnimatedIcons';

const DEMO_ACCOUNTS = [
  {
    role: 'Patient',
    email: 'patient@queueless.in',
    note: 'Active slip A-050 at Victoria Hospital',
    tone: 'teal',
  },
  {
    role: 'Staff (Victoria)',
    email: 'staff@queueless.in',
    note: 'OPD Counter Console · Spacebar Call Next',
    tone: 'signal',
  },
  {
    role: 'Admin',
    email: 'admin@queueless.in',
    note: 'Analytics charts, Hospitals & Staff CRUD',
    tone: 'ink',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const redirectHint = location.state?.switchRoleHint || '';

  const performLogin = async (targetEmail, targetPassword) => {
    setErrors({});
    if (!targetEmail) {
      setErrors({ email: 'Enter your registered email address.' });
      return;
    }
    if (!targetPassword) {
      setErrors({ password: 'Enter your counter password.' });
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login({ email: targetEmail, password: targetPassword });
      slipToast.success(
        `Signed in as ${loggedUser.name}`,
        `Role: ${loggedUser.role.toUpperCase()}`
      );
      const from = location.state?.from;
      if (from && loggedUser.role === 'patient' && from.startsWith('/patient')) {
        navigate(from, { replace: true });
      } else {
        navigate(getDashboardPathForRole(loggedUser.role), { replace: true });
      }
    } catch (err) {
      setErrors({ form: err.message || 'Sign in failed.' });
      slipToast.error('Authentication Refused', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  const handleQuickDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Demo@123');
    performLogin(demoEmail, 'Demo@123');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left 7 Cols: Sign-in Counter Slip */}
        <div className="lg:col-span-7">
          <PerforatedTicket
            headerLeft="COUNTER AUTHENTICATION · FORM OPD-01"
            headerRight="SIGN IN"
            footerStub={
              <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-sm">
                <span className="text-ink-soft">First visit to QueueLess?</span>
                <Link
                  to="/register"
                  data-cursor="Register"
                  className="font-bold text-signal underline underline-offset-4"
                >
                  Self-register a Patient Pass →
                </Link>
              </div>
            }
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-stamp text-teal">
                  PATIENT · STAFF · ADMIN PORTAL
                </span>
                <h1 className="mt-1 font-display-variable text-3xl font-extrabold text-ink sm:text-4xl">
                  Present your counter pass.
                </h1>
              </div>
              <RubberStamp status="open" label="VERIFIED" size="xs" />
            </div>

            {redirectHint && (
              <div className="mt-4 border-l-4 border-marigold bg-marigold/10 px-3.5 py-2.5 font-sans text-xs font-bold text-ink">
                {redirectHint}
              </div>
            )}

            {errors.form && (
              <div
                role="alert"
                className="mt-4 border-2 border-signal bg-signal/10 px-4 py-2.5 font-mono text-xs font-bold text-signal"
              >
                ▲ {errors.form}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6">
              <FormField
                label="Email Address"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                valid={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
                autoComplete="email"
                required
              />

              <FormField
                label="Password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                valid={password.length >= 6}
                autoComplete="current-password"
                required
              />

              <div className="mt-6">
                <MagneticButton
                  type="submit"
                  variant="signal"
                  size="lg"
                  disabled={submitting}
                  cursorText="Sign In"
                  icon={<TicketSlipIcon className="h-5 w-5" />}
                  iconRight={<ArrowRightIcon className="h-4 w-4" />}
                  label={submitting ? 'Verifying Pass…' : 'Enter Counter Desk'}
                  className="w-full"
                />
              </div>
            </form>
          </PerforatedTicket>
        </div>

        {/* Right 5 Cols: One-Tap Demo Role Stamps */}
        <aside className="lg:col-span-5">
          <div className="border border-line rounded-xl bg-paper-deep p-6 shadow-slip">
            <span className="inline-block border border-ink bg-marigold px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-stamp text-ink">
              INSTANT EVALUATOR ACCESS
            </span>
            <h2 className="mt-3 font-display-variable text-2xl font-bold text-ink">
              One-tap Demo Passes
            </h2>
            <p className="mt-1 font-sans text-xs leading-relaxed text-ink-soft">
              All three roles share password{' '}
              <code className="border border-line bg-paper-light px-1.5 py-0.5 font-mono font-bold text-ink">
                Demo@123
              </code>{' '}
              in both mock mode and the backend contract. Tap any pass below to sign in immediately:
            </p>

            <div className="mt-5 space-y-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-3 border border-line rounded-xl bg-paper-light p-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-sans text-sm font-extrabold text-ink">{acc.role}</p>
                    <p className="truncate font-mono text-xs text-teal">{acc.email}</p>
                    <p className="mt-0.5 font-sans text-[11px] text-ink-muted">{acc.note}</p>
                  </div>
                  <MagneticButton
                    size="xs"
                    variant={acc.tone}
                    disabled={submitting}
                    cursorText={`Demo ${acc.role.split(' ')[0]}`}
                    onClick={() => handleQuickDemo(acc.email)}
                    label="Stamp In"
                  />
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
