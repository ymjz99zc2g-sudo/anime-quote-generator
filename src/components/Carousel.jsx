import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function Carousel({ images, interval = 4200, style }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images.length, interval]);
  return (
    <div style={{ position: 'relative', overflow: 'hidden', ...style }}>
      <AnimatePresence mode="popLayout">
        <motion.img
          key={i}
          src={images[i]}
          alt=""
          className="hero-img"
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          style={{ position: 'absolute', inset: 0 }}
        />
      </AnimatePresence>
      <div style={{ position: 'absolute', bottom: 12, right: 14, display: 'flex', gap: 6 }}>
        {images.map((_, j) => (
          <button
            key={j}
            onClick={() => setI(j)}
            aria-label={`Image ${j + 1}`}
            style={{
              width: 7,
              height: 7,
              borderRadius: 99,
              padding: 0,
              background: j === i ? '#c8f04b' : 'rgba(255,255,255,0.4)',
              transition: 'background .3s ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}
