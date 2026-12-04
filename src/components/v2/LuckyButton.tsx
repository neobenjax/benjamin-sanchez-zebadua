'use client';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';

/** Feeling Lucky v2 (SIDE-43): new palette + new font pairing, with a wipe and reset. */
export default function LuckyButton() {
  const { feelingLucky, hasSessionTheme, resetToDefaultTheme, activePresetId, savedPresets } = useTheme();
  const [announcement, setAnnouncement] = useState('');
  const pendingLuckyRef = useRef(false);

  useEffect(() => {
    if (!pendingLuckyRef.current) return;
    pendingLuckyRef.current = false;
    const name = savedPresets.find((p) => p.id === activePresetId)?.name ?? activePresetId;
    setAnnouncement(`Theme: ${name}`);
  }, [activePresetId, savedPresets]);

  const handleLucky = () => {
    pendingLuckyRef.current = true;
    void feelingLucky();
  };

  const handleReset = () => {
    pendingLuckyRef.current = false;
    resetToDefaultTheme();
    setAnnouncement('Theme: Signal Paper (default)');
  };

  return (
    <div className="v2-lucky-group">
      <button
        type="button"
        className="v2-lucky"
        onClick={handleLucky}
        aria-label="Feeling lucky: try a random palette and font pairing"
      >
        <span className="v2-lucky-dot" aria-hidden="true" />
        <span className="v2-lucky-label">Feeling lucky</span>
      </button>
      {hasSessionTheme && (
        <button type="button" className="v2-lucky-reset" onClick={handleReset}>
          Back to default
        </button>
      )}
      <span role="status" aria-live="polite" className="v2-vh">
        {announcement}
      </span>
    </div>
  );
}
