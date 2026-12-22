import React, { useState } from 'react';

export default function RippleButton({
  children,
  className = '',
  onClick,
  darkRipple = false,
  type = 'button',
  disabled = false,
  ...rest
}) {
  const [ripples, setRipples] = useState([]);

  function handleClick(e) {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    const id = Date.now() + Math.random();

    setRipples((prev) => [...prev, { id, x, y, size }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 620);

    onClick?.(e);
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={`btn-press ${className}`}
      {...rest}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`ripple-wave ${darkRipple ? 'ripple-wave-dark' : ''}`}
          style={{
            width: r.size,
            height: r.size,
            left: r.x,
            top: r.y,
          }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
