import { Fragment, useEffect, useState } from 'react';
import { CalendarClock, Sparkles } from 'lucide-react';

function getTimeLeft(targetIso) {
  const target = new Date(`${targetIso}T18:00:00`).getTime();
  const diff = Math.max(0, target - Date.now());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, finished: diff === 0 };
}

function HollyCornerAccent() {
  return (
    <svg
      className="countdown-holly"
      viewBox="0 0 64 56"
      width="54"
      height="48"
      aria-hidden="true"
    >
      <path
        d="M35 28 C25 14, 15 14, 10 22 C16 24, 17 31, 12 36 C21 37, 29 33, 35 28 Z"
        fill="#2b6e4e"
        stroke="#1b4631"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M35 28 C41 12, 52 10, 58 17 C51 21, 52 29, 57 34 C48 36, 40 33, 35 28 Z"
        fill="#39875f"
        stroke="#1b4631"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M35 29 C38 40, 47 46, 55 44 C51 39, 49 34, 52 28 C44 27, 38 28, 35 29 Z"
        fill="#256144"
        stroke="#1b4631"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="31" cy="28" r="5" fill="#c92a37" stroke="#851722" strokeWidth="1.4" />
      <circle cx="38" cy="25" r="4.8" fill="#dc3545" stroke="#851722" strokeWidth="1.4" />
      <circle cx="36" cy="33" r="4.8" fill="#b82330" stroke="#851722" strokeWidth="1.4" />
      <circle cx="29.5" cy="26.5" r="1.4" fill="#ffccd2" />
      <circle cx="36.5" cy="23.5" r="1.3" fill="#ffccd2" />
    </svg>
  );
}

function formatDisplayDate(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || ''))) return isoDate;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export default function Countdown({
  targetDate = '2026-12-25',
  label = 'Countdown to Gift Exchange',
  pillStyle = false,
}) {
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(targetDate));

  useEffect(() => {
    setTimeLeft(getTimeLeft(targetDate));
    const timer = setInterval(() => {
      setTimeLeft(getTimeLeft(targetDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const pad = (val) => String(val).padStart(2, '0');
  const units = [
    { key: 'days', value: pad(timeLeft.days), unitLabel: 'DAYS' },
    { key: 'hours', value: pad(timeLeft.hours), unitLabel: 'HOURS' },
    { key: 'mins', value: pad(timeLeft.minutes), unitLabel: 'MINS' },
    { key: 'secs', value: pad(timeLeft.seconds), unitLabel: 'SECS' },
  ];

  return (
    <section
      className={`countdown-box${pillStyle ? ' countdown-box-pill' : ''}`}
      aria-label={label}
    >
      {pillStyle && <HollyCornerAccent />}

      <div className="flex-between">
        <span className="badge badge-gold">
          {pillStyle ? (
            <Sparkles size={15} aria-hidden="true" />
          ) : (
            <CalendarClock size={14} aria-hidden="true" />
          )}
          <span>{label}</span>
        </span>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {formatDisplayDate(targetDate)}
        </span>
      </div>

      {timeLeft.finished ? (
        <p className="mt-2 mb-0" style={{ color: 'var(--gold-300)', fontWeight: 600 }}>
          It&apos;s Gift Exchange Day! Time to share the surprises.
        </p>
      ) : (
        <div className="countdown-grid">
          {units.map((unit, index) => (
            <Fragment key={unit.key}>
              {pillStyle && index > 0 && (
                <span className="countdown-colon" aria-hidden="true">
                  :
                </span>
              )}
              <div className="countdown-unit">
                <span className="countdown-num">{unit.value}</span>
                <span className="countdown-label">{unit.unitLabel}</span>
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </section>
  );
}
