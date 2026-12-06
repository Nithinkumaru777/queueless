import React from 'react';
import PerforatedTicket from '../components/ui/PerforatedTicket';
import MagneticButton from '../components/ui/MagneticButton';
import FlapNumber from '../components/ui/FlapNumber';
import RubberStamp from '../components/ui/RubberStamp';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <PerforatedTicket
        headerLeft="COUNTER ROUTING NOTICE"
        headerRight="ERR-404"
        footerStub={
          <div className="flex justify-end">
            <MagneticButton to="/" variant="signal" size="md" label="Return to Main Counter" />
          </div>
        }
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="font-mono text-xs font-bold uppercase text-teal">
              UNLISTED CORRIDOR
            </span>
            <h1 className="mt-1 font-display-variable text-3xl font-extrabold text-ink">
              Counter window not found.
            </h1>
          </div>
          <RubberStamp status="skipped" label="VOID SLIP" />
        </div>

        <div className="my-6">
          <FlapNumber value="E-404" size="lg" variant="dark" />
        </div>

        <p className="font-sans text-sm text-ink-soft">
          The OPD counter route you entered does not exist. Head back to the main dispatch desk or
          browse the Bengaluru hospital directory.
        </p>
      </PerforatedTicket>
    </div>
  );
}
