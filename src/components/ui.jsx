import React from 'react';
import { motion } from 'framer-motion';
import { cx } from '../lib/utils.js';
import { useApp } from '../context/AppContext.jsx';

/* ---------- page wrapper (animated transitions) ---------- */

export function Page({ children, className }) {
  return (
    <motion.div
      className={cx('page', className)}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- primitives ---------- */

export function Button({ variant = 'primary', size, className, children, ...props }) {
  return (
    <button className={cx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className)} {...props}>
      {children}
    </button>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cx('card', className)} {...props}>
      {children}
    </div>
  );
}

export function Chip({ className, children }) {
  return <span className={cx('chip', className)}>{children}</span>;
}

export function Progress({ value, tint = '', className, style }) {
  return (
    <div className={cx('bar', tint, className)} style={style}>
      <i style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 88, tint = '#c8f04b', track = '#1d2939', children }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, Math.max(0, value));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg className="ring" width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={tint}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function Stat({ k, v, className, style }) {
  return (
    <div className={cx('stat', className)} style={style}>
      <span className="k">{k}</span>
      <span className="v">{v}</span>
    </div>
  );
}

export function Empty({ icon, title, sub, action }) {
  return (
    <div className="empty">
      <div className="empty-ic">{icon}</div>
      <h3>{title}</h3>
      <p className="small">{sub}</p>
      {action && <div style={{ marginTop: 18 }}>{action}</div>}
    </div>
  );
}

export function SectionTitle({ title, linkText, onLink }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {linkText && (
        <button className="link" onClick={onLink} style={{ color: 'var(--lime)', fontWeight: 700, fontSize: 12.5 }}>
          {linkText}
        </button>
      )}
    </div>
  );
}

export function Avatar({ name = '', color = '#c8f04b', size = 44, style }) {
  const initial = (name.trim()[0] || '?').toUpperCase();
  return (
    <div
      className="avatar"
      style={{ background: color, width: size, height: size, fontSize: size * 0.4, borderRadius: size * 0.34, ...style }}
    >
      {initial}
    </div>
  );
}

export function Spinner({ className }) {
  return <div className={cx('spin-slow', className)} />;
}

/* ---------- markdown-ish renderer ---------- */

function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4)
      return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2)
      return <em key={i}>{p.slice(1, -1)}</em>;
    if (p.startsWith('`') && p.endsWith('`') && p.length > 2)
      return <code key={i}>{p.slice(1, -1)}</code>;
    return <React.Fragment key={i}>{p}</React.Fragment>;
  });
}

function MdTable({ rows }) {
  const header = rows[0];
  const body = rows.slice(1);
  return (
    <div className="mdtable">
      <div className="mdtable-row mdtable-head">
        {header.map((h, i) => (
          <div key={i}>{renderInline(h)}</div>
        ))}
      </div>
      {body.map((r, i) => (
        <div className="mdtable-row" key={i}>
          {r.map((c, j) => (
            <div key={j}>{renderInline(c)}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Md({ text, className }) {
  const blocks = String(text || '').split(/\n{2,}/);
  return (
    <div className={cx('md', className)}>
      {blocks.map((b, i) => {
        const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
        if (!lines.length) return null;
        if (lines.every((l) => l.startsWith('|'))) {
          const rows = lines
            .filter((l) => !/^\|[\s\-|]+\|$/.test(l))
            .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
          return <MdTable key={i} rows={rows} />;
        }
        if (lines.every((l) => /^[-•]/.test(l)))
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.replace(/^[-•]\s*/, ''))}</li>
              ))}
            </ul>
          );
        if (lines.every((l) => /^\d+\./.test(l)))
          return (
            <ol key={i}>
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.replace(/^\d+\.\s*/, ''))}</li>
              ))}
            </ol>
          );
        if (lines[0].startsWith('### '))
          return (
            <div key={i}>
              <h4>{renderInline(lines[0].slice(4))}</h4>
              {lines.slice(1).map((l, j) => (
                <p key={j}>{renderInline(l)}</p>
              ))}
            </div>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <React.Fragment key={j}>
                {renderInline(l)}
                {j < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/* ---------- toast host ---------- */

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <motion.div
          key={t.id}
          className={cx('toast', t.type)}
          initial={{ opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.96 }}
          transition={{ duration: 0.22 }}
        >
          {t.message}
        </motion.div>
      ))}
    </div>
  );
}
