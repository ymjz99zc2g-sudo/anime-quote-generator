import { useRef, useState } from 'react';
import { cx } from '../lib/utils.js';

export default function PullToRefresh({ onRefresh, children, className }) {
  const ref = useRef(null);
  const startY = useRef(null);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);

  const onTouchStart = (e) => {
    if (ref.current && ref.current.scrollTop <= 0) startY.current = e.touches[0].clientY;
  };

  const onTouchMove = (e) => {
    if (startY.current == null || !ref.current) return;
    if (ref.current.scrollTop > 0) {
      setPull(0);
      return;
    }
    const dy = e.touches[0].clientY - startY.current;
    if (dy > 0) setPull(Math.min(dy * 0.45, 110));
  };

  const onTouchEnd = async () => {
    const triggered = pull > 64 && !busy;
    if (triggered) {
      setBusy(true);
      setPull(52);
      try {
        await onRefresh?.();
      } finally {
        setBusy(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
    startY.current = null;
  };

  return (
    <div
      className={cx('ptr-wrap', className)}
      ref={ref}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div
        style={{
          height: pull,
          opacity: pull ? 1 : 0,
          transition: pull ? 'none' : 'height .25s ease, opacity .25s ease',
        }}
      >
        <div
          className="spin"
          style={{ margin: '10px auto 0', opacity: busy ? 1 : 0.4, width: 24, height: 24, borderWidth: 3 }}
        />
      </div>
      {children}
    </div>
  );
}
