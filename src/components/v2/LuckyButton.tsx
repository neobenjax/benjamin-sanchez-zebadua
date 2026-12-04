'use client';
import { useTheme } from '@/context/ThemeContext';

/** Feeling Lucky v2 (SIDE-43): new palette + new font pairing, with a wipe. */
export default function LuckyButton() {
  const { feelingLucky } = useTheme();
  return (
    <button type="button" className="v2-lucky" onClick={() => void feelingLucky()} aria-label="Feeling lucky: try a random palette and font pairing">
      <span className="v2-lucky-dot" aria-hidden="true" />
      <span className="v2-lucky-label">Feeling lucky</span>
    </button>
  );
}
