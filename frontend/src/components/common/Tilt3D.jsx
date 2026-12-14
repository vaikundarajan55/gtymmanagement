import { useRef } from 'react';

// Pointer-following 3D tilt with a glare highlight (styles: .tilt-3d in index.css).
// Only on mouse/trackpad devices, and never when the user prefers reduced motion.
const canTilt = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Tilt3D({ as: Tag = 'div', max = 10, className = '', children, ...rest }) {
  const ref = useRef(null);

  const move = (e) => {
    const el = ref.current;
    if (!el || !canTilt()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    el.dataset.tilting = '';
  };

  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    delete el.dataset.tilting;
  };

  return (
    <Tag ref={ref} onPointerMove={move} onPointerLeave={leave} className={`tilt-3d ${className}`} {...rest}>
      {children}
      <span className="tilt-glare" aria-hidden="true" />
    </Tag>
  );
}
