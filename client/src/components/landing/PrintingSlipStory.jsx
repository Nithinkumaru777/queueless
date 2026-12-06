import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../../context/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    code: 'STEP-SELECT-OPD',
    enTitle: 'Pick your hospital & OPD counter from home',
    knTitle: 'ಮನೆಯಿಂದಲೇ ಆಸ್ಪತ್ರೆ ಮತ್ತು ವಿಭಾಗ ಆಯ್ಕೆಮಾಡಿ',
    body: 'Check live waiting counts across Victoria, Bowring, K.C. General, Vani Vilas, and Jayanagar General before stepping onto a BMTC bus or Namma Metro.',
    meta: 'KR MARKET · SHIVAJINAGAR · MALLESHWARAM · JAYANAGAR',
  },
  {
    num: '02',
    code: 'STEP-PRINT-SLIP',
    enTitle: 'Tear a numbered digital token slip in two taps',
    knTitle: 'ಡಿಜಿಟಲ್ ಟೋಕನ್ ಚೀಟಿಯನ್ನು ತಕ್ಷಣ ಪಡೆಯಿರಿ',
    body: 'Your department-prefixed number (A-050, B-019) is stamped immediately with exact people-ahead count and rolling consultation pace.',
    meta: 'ONE ACTIVE TOKEN PER DEPARTMENT · ZERO REGISTRATION FEE',
  },
  {
    num: '03',
    code: 'STEP-ARRIVE-NEAR',
    enTitle: 'Leave home only when the marigold alert rings',
    knTitle: 'ನಿಮ್ಮ ಸರತಿ ಹತ್ತಿರವಾದಾಗ ಮಾತ್ರ ಆಸ್ಪತ್ರೆಗೆ ಹೊರಡಿ',
    body: 'Set your travel time across Bengaluru traffic. When your estimated wait drops inside your commute window, your slip pulses marigold and vibrates.',
    meta: 'LIVE SOCKET SYNC · RAILWAY SPLIT-FLAP HALL BOARDS',
  },
];

export default function PrintingSlipStory() {
  const sectionRef = useRef(null);
  const slipRef = useRef(null);
  const progressBarRef = useRef(null);
  const { lang } = useLanguage();

  useEffect(() => {
    const section = sectionRef.current;
    const slip = slipRef.current;
    if (!section || !slip) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const stepCards = gsap.utils.toArray('.print-step-item');
      const inkPaths = gsap.utils.toArray('.print-ink-path');

      gsap.set(slip, { yPercent: -58 });
      gsap.set(stepCards, { opacity: 0.18, y: 18 });
      inkPaths.forEach((p) => {
        const len = p.getTotalLength ? p.getTotalLength() : 120;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=190%',
          pin: true,
          scrub: 0.65,
          anticipatePin: 1,
        },
      });

      tl.to(
        slip,
        {
          yPercent: 0,
          ease: 'none',
          duration: 3,
        },
        0
      );

      if (progressBarRef.current) {
        tl.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, ease: 'none', duration: 3 },
          0
        );
      }

      stepCards.forEach((card, idx) => {
        tl.to(
          card,
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power2.out',
          },
          idx * 0.9 + 0.15
        );
      });

      inkPaths.forEach((p, idx) => {
        tl.to(
          p,
          {
            strokeDashoffset: 0,
            duration: 0.7,
            ease: 'power1.inOut',
          },
          idx * 0.9 + 0.25
        );
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="how-it-prints-heading"
      className="relative border-y border-line bg-paper-deep py-14 sm:py-20 overflow-hidden"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Sticky Editorial Dispatch Explanation */}
          <div className="lg:col-span-5">
            <span className="inline-block border border-ink bg-marigold px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-stamp text-ink">
              HOW THE COUNTER WORKS · 3 STEPS
            </span>
            <h2
              id="how-it-prints-heading"
              className="mt-4 font-display-variable text-3xl font-extrabold leading-[1.06] text-ink sm:text-5xl"
            >
              A paper OPD slip that prints{' '}
              <span className="italic text-signal">before</span> you leave home.
            </h2>
            <p className="mt-4 font-sans text-base leading-relaxed text-ink-soft">
              Scroll to feed the thermal slip through the counter slot. Every step mirrors the
              familiar government hospital registration desk—without standing in line at 6:30 AM.
            </p>

            {/* Feed Progress Meter */}
            <div className="mt-6 border border-line rounded-xl bg-paper-light p-3.5">
              <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                <span>THERMAL PAPER FEED</span>
                <span className="text-signal">FORM KAR-OPD-03</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden bg-line/70">
                <div
                  ref={progressBarRef}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-signal"
                />
              </div>
            </div>
          </div>

          {/* Right Thermal Dispenser Slot + Emerging Long Paper Slip */}
          <div className="lg:col-span-7">
            {/* Dark Cast-Metal Printer Housing */}
            <div className="relative z-20 rounded-t-slip border border-line rounded-xl bg-ink px-5 py-4 text-paper-light shadow-slip-lift">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-signal" />
                  <span className="h-2.5 w-2.5 rounded-full bg-marigold" />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-stamp text-paper/80">
                    BENGALURU OPD DISPATCH SLOT · UNIT 04
                  </span>
                </div>
                <span className="font-mono text-[11px] text-marigold">80mm ROLL</span>
              </div>
              {/* Physical Slot Mouth */}
              <div className="mt-3 h-3.5 w-full rounded-full border border-line-dark bg-ink shadow-inner" />
            </div>

            {/* Clipped Mask Window Below Printer Mouth */}
            <div className="relative -mt-2 overflow-hidden px-2 pb-6 pt-0 sm:px-4">
              <div
                ref={slipRef}
                className="perforated-bottom relative border-x-2 border-b border-line bg-paper-light px-5 pb-8 pt-6 shadow-slip-lift sm:px-8"
              >
                {/* Receipt Header */}
                <div className="flex items-center justify-between border-b-2 border-solid border-line pb-3 font-mono text-xs text-ink-muted">
                  <span>GOVT. HOSPITAL OPD QUEUE RECEIPT</span>
                  <span>ISSUED: ONLINE</span>
                </div>

                <div className="divide-y divide-dashed divide-line">
                  {STEPS.map((step) => (
                    <div key={step.num} className="print-step-item py-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-2xl font-extrabold text-signal sm:text-3xl">
                            {step.num}
                          </span>
                          <div>
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal">
                              {step.code}
                            </span>
                            <h3 className="mt-0.5 font-display-variable text-xl font-bold text-ink sm:text-2xl">
                              {lang === 'kn' ? step.knTitle : step.enTitle}
                            </h3>
                          </div>
                        </div>

                        {/* Animated SVG Ink Stamp Check */}
                        <svg
                          viewBox="0 0 36 36"
                          className="h-8 w-8 shrink-0 text-teal"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="18"
                            cy="18"
                            r="15"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeDasharray="3 2"
                          />
                          <path
                            className="print-ink-path"
                            d="M11 18.5l4.5 4.5 9.5-10"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      <p className="mt-2.5 pl-9 font-sans text-sm leading-relaxed text-ink-soft sm:text-base">
                        {step.body}
                      </p>
                      <p className="mt-2 pl-9 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        {step.meta}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Bottom Tear Barcode Graphic */}
                <div className="mt-3 border-t border-line pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-[2px]" aria-hidden="true">
                    {[3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 2, 3, 1, 2].map((w, i) => (
                      <span
                        key={i}
                        className="inline-block h-6 bg-ink"
                        style={{ width: `${w * 2}px` }}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-xs font-bold text-ink">
                    TEAR ALONG PERFORATION ✂
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
