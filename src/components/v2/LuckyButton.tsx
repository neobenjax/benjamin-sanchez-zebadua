'use client';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { formatThemeAnnouncement } from '@/lib/feelingLucky';

/** Feeling Lucky v2 (SIDE-43): new palette + new font pairing, with a wipe and reset. */
export default function LuckyButton() {
  const { feelingLucky, hasSessionTheme, resetToDefaultTheme, activePresetId, typography, savedPresets } = useTheme();
  const [announcement, setAnnouncement] = useState('');
  const pendingAnnounceRef = useRef(false);
  const luckyBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!pendingAnnounceRef.current) return;
    pendingAnnounceRef.current = false;
    const preset = savedPresets.find((p) => p.id === activePresetId);
    const labelSource = preset?.name || activePresetId;
    setAnnouncement(formatThemeAnnouncement(labelSource, typography.pairing));
  }, [activePresetId, typography.pairing, savedPresets]);

  const handleLucky = () => {
    const alreadyPending = pendingAnnounceRef.current;
    pendingAnnounceRef.current = true;
    void feelingLucky()
      .then((ran) => {
        if (!ran && !alreadyPending) {
          pendingAnnounceRef.current = false;
        }
      })
      .catch(() => {
        if (!alreadyPending) {
          pendingAnnounceRef.current = false;
        }
      });
  };

  const handleReset = () => {
    pendingAnnounceRef.current = true;
    resetToDefaultTheme();
    luckyBtnRef.current?.focus();
  };

  return (
    <div className="v2-lucky-group">
      <button
        ref={luckyBtnRef}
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
