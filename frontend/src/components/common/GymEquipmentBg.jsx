// Decorative background of slowly moving gym equipment (admin login).
// Outline drawings in soft colours; each piece has its own motion (see "Gym equipment" in index.css).

const STROKE = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' };

const Dumbbell = () => (
  <svg viewBox="0 0 64 32" {...STROKE}>
    <rect x="4" y="8" width="7" height="16" rx="2" /><rect x="11" y="5" width="6" height="22" rx="2" />
    <line x1="17" y1="16" x2="47" y2="16" />
    <rect x="47" y="5" width="6" height="22" rx="2" /><rect x="53" y="8" width="7" height="16" rx="2" />
  </svg>
);

const Kettlebell = () => (
  <svg viewBox="0 0 48 52" {...STROKE}>
    <path d="M15 20 C13 8 35 8 33 20" />
    <path d="M13 20 H35 C43 25 45 34 41 42 C38 48 31 50 24 50 C17 50 10 48 7 42 C3 34 5 25 13 20 Z" />
    <line x1="17" y1="38" x2="31" y2="38" />
  </svg>
);

const Barbell = () => (
  <svg viewBox="0 0 120 36" {...STROKE}>
    <line x1="2" y1="18" x2="118" y2="18" />
    <rect x="14" y="4" width="8" height="28" rx="2" /><rect x="23" y="8" width="6" height="20" rx="2" />
    <rect x="91" y="8" width="6" height="20" rx="2" /><rect x="98" y="4" width="8" height="28" rx="2" />
  </svg>
);

const Plate = () => (
  <svg viewBox="0 0 48 48" {...STROKE}>
    <circle cx="24" cy="24" r="21" /><circle cx="24" cy="24" r="13" /><circle cx="24" cy="24" r="4" />
    <line x1="24" y1="3" x2="24" y2="9" /><line x1="24" y1="39" x2="24" y2="45" />
  </svg>
);

const Bike = () => (
  <svg viewBox="0 0 64 48" {...STROKE}>
    <path d="M12 44 H52" /><path d="M20 44 L26 22 H40 L46 44" />
    <circle cx="33" cy="30" r="6" /><path d="M26 22 L22 10 H30" /><path d="M40 22 L44 12 H50" />
  </svg>
);

const Rope = () => (
  <svg viewBox="0 0 64 48" {...STROKE}>
    <rect x="4" y="4" width="6" height="14" rx="3" /><rect x="54" y="4" width="6" height="14" rx="3" />
    <path d="M7 18 C7 48 57 48 57 18" />
  </svg>
);

// [shape, left %, top %, size px, motion, colour, delay s]
const ITEMS = [
  [Dumbbell,   6, 10, 92,  'gym-lift',  'text-cyan-300',    0],
  [Plate,     78,  6, 70,  'gym-spin',  'text-emerald-300', 1.5],
  [Kettlebell,82, 40, 64,  'gym-swing', 'text-sky-300',     0.8],
  [Barbell,    4, 46, 150, 'gym-drift', 'text-white',       2],
  [Bike,      12, 76, 84,  'gym-roll',  'text-emerald-200', 0.4],
  [Rope,      70, 78, 76,  'gym-sway',  'text-cyan-200',    1.2],
  [Plate,     40,  2, 44,  'gym-spin',  'text-sky-200',     3],
  [Dumbbell,  48, 88, 60,  'gym-lift',  'text-emerald-200', 2.4],
  [Kettlebell,30, 30, 40,  'gym-swing', 'text-white',       3.4],
  [Plate,     90, 64, 38,  'gym-spin',  'text-cyan-200',    0.6],
];

export default function GymEquipmentBg({ className = '' }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {ITEMS.map(([Shape, left, top, size, motion, color, delay], i) => (
        <div key={i} className={`gym-item ${motion} ${color}`}
          style={{ left: `${left}%`, top: `${top}%`, width: size, animationDelay: `${delay}s, ${delay * 0.5}s` }}>
          <Shape />
        </div>
      ))}
    </div>
  );
}
