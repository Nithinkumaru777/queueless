# Market Research & Competitive Analysis — QueueLess

> **Project**: QueueLess · ಬೆಂಗಳೂರು OPD Token Dispatch  
> **Document Owner**: Pre-Development Lead (`@PRAJWAL-GS77`)  
> **Target Deadline**: 8 December 2026  

---

## 1. Problem Context: Bengaluru Government Hospital OPD Crowding

Bengaluru's major public tertiary and secondary hospitals serve as primary healthcare lifelines for low- and middle-income residents across the city as well as referral patients from neighbouring districts and states (Andhra Pradesh, Tamil Nadu).

### Key Operational Realities
- **High Daily OPD Footfall**:
  - **Victoria Hospital (KR Market / BMCRI)**: Routinely handles **650 to 1,200+ OPD patients daily** across General Medicine, Surgery, Orthopaedics, and speciality units ([Times of India](https://timesofindia.indiatimes.com/), [The Hindu](https://www.thehindu.com/)).
  - **Bowring & Lady Curzon Hospital (Shivajinagar)**: Averages **1,000 to 1,500 OPD patients** on regular weekdays ([The Hindu](https://www.thehindu.com/)).
  - **K.C. General Hospital (Malleshwaram)**, **Vani Vilas Hospital (Majestic)**, and **Jayanagar General Hospital**: Serve hundreds of daily outpatients across maternal/paediatric, general medicine, and trauma wings ([New Indian Express](https://www.newindianexpress.com/)).
- **Multi-Stage Waiting Bottlenecks**:
  1. **Registration Queue (30–60+ mins)**: Patients arrive as early as 7:30–8:00 AM to stand in physical lines for a ₹10 paper OPD slip before counters open at 8:30–9:00 AM.
  2. **Consultation Queue (1–3 hours)**: Outside departments like General Medicine and Orthopaedics, corridors become overcrowded because patients have **no live visibility** into which token is currently being served or how fast the queue is moving.
  3. **Cascading Delays**: Because patients cannot estimate wait times, they remain physically inside crowded waiting halls for hours, losing daily wages and increasing cross-infection risk.
- **Administrative Responses**: State health authorities have piloted extended/evening OPD clinics (4:00 PM–8:00 PM) at major hospitals like Victoria Hospital and promoted ABDM **Scan & Share** QR registration ([Times of India](https://timesofindia.indiatimes.com/), [ABDM Official](https://abdm.gov.in/)). However, morning peak rushes (8:30–11:30 AM) remain heavily congested.

---

## 2. Existing Solutions Analysis

### 2.1 ABDM / ABHA "Scan & Share" OPD Registration
- **How it works**: Rolled out by the National Health Authority (NHA) across Karnataka public hospitals including K.C. General, Jayanagar General, and C.V. Raman General ([Deccan Chronicle](https://www.deccanchronicle.com/), [ABDM](https://abdm.gov.in/)). Patients scan a printed QR code at the hospital entrance using an ABHA-enabled app (ABHA, Aarogya Setu, Paytm, EkaCare) to share demographic details and receive a token.
- **Strengths**: Free public digital infrastructure; eliminates manual demographic typing at registration; links records to 14-digit ABHA ID.
- **Limitations**:
  - Requires the patient to **physically be at the hospital** to scan the QR code.
  - Requires an active 14-digit ABHA ID + Aadhaar/OTP verification, creating friction for elderly or low-literacy users.
  - Focuses on **registration intake**, not **live remote ETA**, commute-aware alerts, or lightweight department-level nurse queue controls.

### 2.2 Practo / Qikwell Enterprise Queue Systems
- **How it works**: Commercial SaaS + physical touchscreen kiosks used in private hospitals and corporate chains ([Practo](https://www.practo.com/)). Combines online bookings with walk-in kiosk check-ins and waiting-room TV displays.
- **Strengths**: Polished UX, WhatsApp alerts, and deep HMIS/billing integration.
- **Limitations**: High SaaS licensing fees and proprietary kiosk hardware costs make it financially unviable for resource-constrained government hospitals.

### 2.3 Private Hospital Token Apps (e.g., Apollo, Manipal, Narayana)
- **How it works**: Proprietary hospital-chain mobile apps for appointment slot booking and tele-consultation.
- **Strengths**: Good slot predictability for scheduled private care.
- **Limitations**: Siloed per hospital chain; built around fixed appointment fees rather than high-volume walk-in government OPD token queues (`A-047`, `B-019`).

### 2.4 Physical Token Machines & Paper Slips
- **How it works**: Thermal slip dispensers or handwritten paper slips issued at the registration counter.
- **Strengths**: Zero smartphone dependency for walk-ins; familiar mental model.
- **Limitations**: No remote booking, no live "Now Serving" tracking from home, no rolling ETA calculation, and high physical crowding in corridors.

---

## 3. Competitive Comparison Table

| Capability | ABDM Scan & Share | Practo / Qikwell | Private Hospital Apps | Paper / Thermal Kiosk | **QueueLess** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Remote Token Booking (from home)** | No (on-site QR) | Partial (paid slots) | Yes (per chain) | No | **Yes** |
| **Live "Now Serving" Split-Flap TV Board** | Partial (HMIS-dependent) | Yes (paid) | No | Basic LED | **Yes (zero-login `/board/:id`)** |
| **Dynamic Rolling ETA (`peopleAhead × avgServiceMins`)** | No | Basic | Slot-based | No | **Yes (last 10 completions)** |
| **"Leave Home Now" Commute Alert** | No | No | No | No | **Yes (custom travel slider)** |
| **1-Keystroke Staff Console (`Space`, Skip, Recall, Pause)** | HMIS-tied | Yes (SaaS) | Doctor portal | Manual | **Yes (hospital-scoped)** |
| **Kannada + English Bilingual UI (`EN / ಕನ್ನಡ`)** | Limited | English-first | English-first | Paper only | **Yes (native toggle)** |
| **Zero Proprietary Hardware / Free Deployment** | Needs HMIS | No (kiosks + license) | High cost | Thermal hardware | **Yes (browser + free tier)** |

---

## 4. Gap Analysis: What QueueLess Does Differently

1. **Live Rolling ETA Engine**: Instead of static 15-minute appointment slots that collapse under government OPD rushes, QueueLess computes `etaMinutes = peopleAhead × avgServiceMins` using a rolling mean of the last 10 completed consultations (defaulting to `6` mins).
2. **Commute-Aware "Leave Home Now" Alert**: Patients set their Bengaluru commute time via a slider; when `etaMinutes` approaches their travel time (and pulses marigold + vibrates when `≤ 3` people are ahead), the patient leaves home just in time instead of waiting 2 hours in a corridor.
3. **Zero-Login Waiting-Hall TV Board (`/board/:hospitalId`)**: Any smart TV or monitor in an OPD hall opens a public URL displaying railway-style split-flap numerals and a synthesized Web Audio two-tone chime when tokens are called.
4. **Frictionless Staff Console (`/staff`)**: Designed for overworked OPD nurses—supports `Space` key for **Call Next**, **Skip** absent patients, **Recall** late arrivals, and **Pause / Resume** counters with strict hospital-level access isolation.
5. **Bilingual Accessibility (`EN / ಕನ್ನಡ`)**: Full English and Kannada labels (hospital names, department names, token status, and navigation) tailored for local Bengaluru patients.

---

## 5. SWOT Analysis

| Strengths | Weaknesses |
| :--- | :--- |
| - Zero hardware cost; runs on any browser/smart TV<br>- Real-time Socket.io rooms (`hospital:`, `dept:`, `user:`)<br>- Bilingual EN/ಕನ್ನಡ UI & intuitive paper-slip metaphor<br>- Strictly scoped RBAC (`patient`, `staff`, `admin`) | - Requires smartphone/internet for remote patient booking<br>- Relies on staff pressing `Space`/Call Next consistently<br>- No direct ABHA/e-Hospital database sync in v1 |
| **Opportunities** | **Threats** |
| - Scalable across all 5+ major Bengaluru government hospitals<br>- Future integration with ABDM Scan & Share as an intake channel<br>- SMS/WhatsApp fallback notifications for feature-phone users | - Intermittent hospital Wi-Fi affecting live TV board sync<br>- Resistance to workflow change among overloaded counter staff<br>- Free-tier hosting cold starts (Render) during peak 8 AM rush |

---

## 6. Target Users & Market Size Estimate

### Target User Segments
1. **OPD Patients & Caregivers**: Daily-wage workers, senior citizens, pregnant women, and parents across Bengaluru neighbourhoods (KR Market, Shivajinagar, Malleshwaram, Majestic, Jayanagar) who rely on free/subsidized public healthcare.
2. **OPD Counter Staff & Nurses**: Frontline staff managing 50–150+ patients per department counter each morning.
3. **Hospital & District Health Administrators**: Officials overseeing multi-hospital wait times, department load, and staff provisioning.

### Market Size Estimate (Bengaluru & Karnataka)
- **Immediate Pilot Scope (5 Seeded Bengaluru Hospitals)**: Victoria, Bowring & Lady Curzon, K.C. General, Vani Vilas, and Jayanagar General together handle an estimated **3,500–5,500+ OPD visits per day** (~1.0–1.6 million OPD visits annually across ~30+ core OPD counters).
- **Bengaluru Urban Public Health Network**: Expanding to BBMP referral hospitals, primary health centres (PHCs), and Namma Clinics scales the addressable urban footprint to **10,000+ daily OPD visits**.
- **Karnataka State Expansion**: Across 31 district hospitals and 140+ taluk hospitals under the Karnataka Health & Family Welfare Department, the addressable public-sector OPD market exceeds **100,000+ daily outpatient tokens**.

---

## 7. References & Sources

1. National Health Authority (ABDM) — *Scan and Share Service for OPD Registration*: https://abdm.gov.in/
2. The Hindu — *Bengaluru Government Hospital OPD Footfall & Public Healthcare Coverage*: https://www.thehindu.com/
3. Times of India — *Victoria Hospital OPD Crowding & Extended Evening Clinic Initiatives*: https://timesofindia.indiatimes.com/
4. Deccan Chronicle — *ABHA Scan & Share Rollout at K.C. General, Jayanagar & C.V. Raman Hospitals*: https://www.deccanchronicle.com/
5. New Indian Express — *Karnataka Government Hospital OPD Turnaround & Digital Queueing*: https://www.newindianexpress.com/
6. Practo / Qikwell — *Hospital Queue & OPD Management Overview*: https://www.practo.com/
