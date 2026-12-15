import { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';

function getTimeLeft(targetIso) {
  const target = new Date(`${targetIso}T18:00:00`).getTime();
  const diff = Math.max(0, target - Date.now());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, finished: diff === 0 };
}

export default function Countdown({
  targetDate = '2026-12-25',
  label = 'Countdown to Gift Exchange',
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

  return (
    <section className="countdown-box" aria-label={label}>
      <div className="flex-between">
        <span className="badge badge-gold">
          <CalendarClock size={14} aria-hidden="true" />
          <span>{label}</span>
        </span>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{targetDate}</span>
      </div>

      {timeLeft.finished ? (
        <p className="mt-2 mb-0" style={{ color: 'var(--gold-300)', fontWeight: 600 }}>
          It&apos;s Gift Exchange Day! Time to share the surprises.
        </p>
      ) : (
        <div className="countdown-grid">
          <div className="countdown-unit">
            <span className="countdown-num">{pad(timeLeft.days)}</span>
            <span className="countdown-label">Days</span>
          </div>
          <div className="countdown-unit">
            <span className="countdown-num">{pad(timeLeft.hours)}</span>
            <span className="countdown-label">Hours</span>
          </div>
          <div className="countdown-unit">
            <span className="countdown-num">{pad(timeLeft.minutes)}</span>
            <span className="countdown-label">Mins</span>
          </div>
          <div className="countdown-unit">
            <span className="countdown-num">{pad(timeLeft.seconds)}</span>
            <span className="countdown-label">Secs</span>
          </div>
        </div>
      )}
    </section>
  );
}
