import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/ui/FormField';
import MagneticButton from '../components/ui/MagneticButton';
import PerforatedTicket from '../components/ui/PerforatedTicket';
import RubberStamp from '../components/ui/RubberStamp';
import { slipToast } from '../components/ui/TokenToast';
import { TicketSlipIcon, ArrowRightIcon } from '../components/ui/AnimatedIcons';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '+91 ',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter the patient’s full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      next.phone = 'Enter a 10-digit mobile number for turn alerts.';
    }
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const user = await register(form);
      slipToast.success(`Patient Pass Issued: ${user.name}`, 'You can now book OPD tokens.');
      navigate('/patient', { replace: true });
    } catch (err) {
      setErrors({ form: err.message || 'Registration failed.' });
      slipToast.error('Could Not Issue Pass', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PerforatedTicket
        printing
        headerLeft="NEW OUTPATIENT REGISTRATION · SELF SERVICE"
        headerRight="PATIENT PASS"
        footerStub={
          <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-sm">
            <span className="text-ink-soft">
              Hospital staff &amp; admins are provisioned by Admin.
            </span>
            <Link
              to="/login"
              data-cursor="Sign In"
              className="font-bold text-teal underline underline-offset-4"
            >
              Already registered? Sign in →
            </Link>
          </div>
        }
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-stamp text-signal">
              CITIZEN OPD CARD · BENGALURU
            </span>
            <h1 className="mt-1 font-display-variable text-3xl font-extrabold text-ink sm:text-4xl">
              Register your patient slip.
            </h1>
            <p className="mt-1 font-sans text-sm text-ink-soft">
              Book digital OPD tokens from home across all 5 participating Bengaluru government
              hospitals.
            </p>
          </div>
          <RubberStamp status="waiting" label="CITIZEN" size="xs" />
        </div>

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
            label="Patient Full Name"
            name="name"
            value={form.name}
            onChange={update('name')}
            error={errors.name}
            valid={form.name.trim().length >= 2}
            autoComplete="name"
            required
          />

          <FormField
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={update('email')}
            error={errors.email}
            valid={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())}
            autoComplete="email"
            required
          />

          <FormField
            label="Mobile Number (for SMS / Turn Vibration)"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={update('phone')}
            error={errors.phone}
            valid={form.phone.replace(/\D/g, '').length >= 10}
            autoComplete="tel"
            required
          />

          <FormField
            label="Create Password (min 6 chars)"
            name="password"
            type="password"
            value={form.password}
            onChange={update('password')}
            error={errors.password}
            valid={form.password.length >= 6}
            autoComplete="new-password"
            required
          />

          <div className="mt-6">
            <MagneticButton
              type="submit"
              variant="signal"
              size="lg"
              disabled={submitting}
              cursorText="Issue Pass"
              icon={<TicketSlipIcon className="h-5 w-5" />}
              iconRight={<ArrowRightIcon className="h-4 w-4" />}
              label={submitting ? 'Stamping Pass…' : 'Issue My Patient Pass'}
              className="w-full"
            />
          </div>
        </form>
      </PerforatedTicket>
    </div>
  );
}
