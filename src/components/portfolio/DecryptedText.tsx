'use client';

import { useEffect, useState } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  className?: string;
  encryptedClassName?: string;
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';

export default function DecryptedText({
  text,
  speed = 35,
  className = '',
  encryptedClassName = 'opacity-60',
}: DecryptedTextProps) {
  const [revealed, setRevealed] = useState(0);
  const [scrambled, setScrambled] = useState(text);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setRevealed(text.length);
      setScrambled(text);
      return;
    }

    let count = 0;
    setRevealed(0);
    const id = window.setInterval(() => {
      count += 1;
      setRevealed(count);
      const next = text
        .split('')
        .map((ch, i) => {
          if (ch === ' ' || ch === '.') return ch;
          if (i < count) return ch;
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        })
        .join('');
      setScrambled(next);
      if (count >= text.length) {
        window.clearInterval(id);
        setScrambled(text);
      }
    }, speed);

    return () => window.clearInterval(id);
  }, [text, speed]);

  return (
    <span className="inline-block">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {scrambled.split('').map((ch, i) => (
          <span key={i} className={i < revealed ? className : encryptedClassName}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
