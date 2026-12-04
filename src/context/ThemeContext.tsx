'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { pickLucky, runWithWipe } from '@/lib/feelingLucky';
import preInstalledManifest from '@/app/pre-installed-themes/manifest.json';
import {
  generateThemeFromPrimary,
  generateRandomAccessibleTheme,
  analyzeThemeAccessibility,
  AccessibilityReport,
} from '@/lib/colorEngine';
import {
  exportDesignSystemToMarkdown,
  importDesignSystemFromMarkdown,
  nameToKebabId,
} from '@/lib/designSystemMd';
import {
  ThemeTypography,
  DEFAULT_TYPOGRAPHY,
  resolveTypography,
  toV2Vars,
  typographyVars,
  applyVars,
} from '@/lib/tokens';

export interface ThemeTokens {
  primary_bg: string;
  secondary_bg: string;
  surface_card: string;
  text_primary: string;
  text_secondary: string;
  text_muted: string;
  accent: string;
  slate_steel: string;
  border_subtle: string;
  border_accent: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  tokens: ThemeTokens;
  primarySeed?: string;
  isCustom?: boolean;
  /** v2 typography (SIDE-42). Missing on v1 presets: resolveTypography() falls back per preset. */
  typography?: ThemeTypography;
}

// Baseline default fallback theme (Signal Paper, v2 default)
export const DEFAULT_SIGNAL_PAPER: ThemePreset = {
  id: 'signal-paper',
  name: 'Signal Paper',
  primarySeed: '#2446C8',
  typography: DEFAULT_TYPOGRAPHY,
  tokens: {
    primary_bg: '#F6F7F5',
    secondary_bg: '#ECEFF2',
    surface_card: '#FBFCFB',
    text_primary: '#111318',
    text_secondary: '#525866',
    text_muted: '#646A78',
    accent: '#2446C8',
    slate_steel: '#BCC2CC',
    border_subtle: 'rgba(17, 19, 24, 0.13)',
    border_accent: 'rgba(36, 70, 200, 0.35)',
  },
};

// Legacy v1 default preset (kept exported for existing tests and preset remap)
export const DEFAULT_FINTECH_MIDNIGHT: ThemePreset = {
  id: 'fintech-midnight',
  name: 'FinTech Midnight',
  primarySeed: '#10B981',
  tokens: {
    primary_bg: '#0A192F',
    secondary_bg: '#081426',
    surface_card: '#0C1E38',
    text_primary: '#F8FAFC',
    text_secondary: '#CBD5E1',
    text_muted: '#94A3B8',
    accent: '#10B981',
    slate_steel: '#334155',
    border_subtle: 'rgba(255, 255, 255, 0.10)',
    border_accent: 'rgba(16, 185, 129, 0.20)',
  },
};

export interface ThemeContextType {
  tokens: ThemeTokens;
  activePresetId: string;
  savedPresets: ThemePreset[];
  primarySeedColor: string;
  isDraft: boolean;
  setPrimarySeedColor: (hex: string) => void;
  generateRandomTheme: () => void;
  applyPreset: (preset: ThemePreset, syncToFileSystem?: boolean) => void;
  saveCustomTheme: (name: string) => void;
  overwriteCustomTheme: (presetId: string, name?: string) => void;
  deleteCustomTheme: (presetId: string) => void;
  importDesignMD: (markdownContent: string) => { preset: ThemePreset; report: AccessibilityReport };
  exportCurrentDesignMD: () => string;
  updateToken: (key: keyof ThemeTokens, value: string) => void;
  /** v2 typography (SIDE-42) */
  typography: ThemeTypography;
  setTypography: (t: ThemeTypography) => void;
  /** v2 Feeling Lucky (SIDE-43): session-only palette + font pairing with a wipe; returns false if skipped while in-flight */
  feelingLucky: () => Promise<boolean>;
  /** True when a session-only Feeling Lucky theme is currently active */
  hasSessionTheme: boolean;
  /** Clears the session-only theme and restores the default/saved theme */
  resetToDefaultTheme: () => void;
  /** Message to show after a save attempt (e.g. read-only on Vercel) */
  saveNotice: string | null;
}

const STORAGE_KEY = 'benjaminsz_theme_config';
const SAVED_PRESETS_KEY = 'benjaminsz_saved_theme_presets';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const PRE_INSTALLED_PRESETS: ThemePreset[] = (
  preInstalledManifest as Array<{
    id: string;
    name: string;
    tokens: ThemeTokens;
    primarySeed?: string;
  }>
).map(({ id, name, tokens, primarySeed }) => ({
  id,
  name,
  tokens,
  primarySeed,
}));

const INITIAL_PRESETS: ThemePreset[] = Array.from(
  new Map(
    [DEFAULT_SIGNAL_PAPER, DEFAULT_FINTECH_MIDNIGHT, ...PRE_INSTALLED_PRESETS].map((p) => [p.id, p]),
  ).values(),
);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [tokens, setTokens] = useState<ThemeTokens>(DEFAULT_SIGNAL_PAPER.tokens);
  const [activePresetId, setActivePresetId] = useState<string>(DEFAULT_SIGNAL_PAPER.id);
  const [savedPresets, setSavedPresets] = useState<ThemePreset[]>(INITIAL_PRESETS);
  const [primarySeedColor, setPrimarySeedColorState] = useState<string>(DEFAULT_SIGNAL_PAPER.primarySeed || '#2446C8');
  const [isDraft, setIsDraft] = useState<boolean>(false);
  const [typography, setTypographyState] = useState<ThemeTypography>(DEFAULT_TYPOGRAPHY);
  const typographyRef = useRef<ThemeTypography>(DEFAULT_TYPOGRAPHY);
  const luckyInFlightRef = useRef<boolean>(false);
  const transitionGenRef = useRef<number>(0);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [hasSessionTheme, setHasSessionTheme] = useState<boolean>(false);

  const applyTypographyToDOM = (t: ThemeTypography) => {
    typographyRef.current = t;
    setTypographyState(t);
    if (typeof document === 'undefined') return;
    applyVars(document.documentElement, typographyVars(t));
    document.documentElement.dataset.pairing = t.pairing;
  };

  // Apply CSS custom properties to DOM
  const applyTokensToDOM = (currentTokens: ThemeTokens) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    root.style.setProperty('--color-primary', currentTokens.primary_bg);
    root.style.setProperty('--color-secondary-bg', currentTokens.secondary_bg);
    root.style.setProperty('--color-surface', currentTokens.surface_card);
    root.style.setProperty('--color-text-primary', currentTokens.text_primary);
    root.style.setProperty('--color-text-secondary', currentTokens.text_secondary);
    root.style.setProperty('--color-text-muted', currentTokens.text_muted);
    root.style.setProperty('--color-accent', currentTokens.accent);
    root.style.setProperty('--color-secondary', currentTokens.slate_steel);
    root.style.setProperty('--border-subtle', currentTokens.border_subtle);
    root.style.setProperty('--border-accent', currentTokens.border_accent);
    // v2 semantic tokens (OKLCH, AA-clamped), SIDE-41
    applyVars(root, toV2Vars(currentTokens));
  };

  // Helper to sync theme to root currentdesigntheme.md and config/themes/
  const syncThemeToFileSystem = (preset: ThemePreset, action: 'saveCurrent' | 'saveConfig' = 'saveCurrent') => {
    if (typeof window === 'undefined') return;
    fetch('/api/theme/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset: { ...preset, typography: typographyRef.current }, action }),
    })
      .then(async (res) => {
        if (res.status === 409) {
          const data = await res.json().catch(() => ({}));
          setSaveNotice(data.hint || 'Saved in this browser only.');
        } else if (res.ok) {
          setSaveNotice(null);
        }
      })
      .catch(() => {
      // ignore network errors in static deploy
    });
  };

  // Deduplicate themes array by ID and Name
  const deduplicatePresets = (presets: ThemePreset[]): ThemePreset[] => {
    const map = new Map<string, ThemePreset>();
    for (const p of presets) {
      if (p && p.id) {
        map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  };

  // Load configuration from server files & currentdesigntheme.md on mount
  useEffect(() => {
    const loadInitialThemes = async () => {
      let fileCurrentTheme: ThemePreset | null = null;
      let configFileThemes: ThemePreset[] = [];
      let isApiAvailable = false;

      try {
        const res = await fetch('/api/theme/sync');
        if (res.ok) {
          const data = await res.json();
          fileCurrentTheme = data.currentTheme;
          configFileThemes = data.configThemes || [];
          isApiAvailable = true;
        }
      } catch {
        // static deploy fallback
      }

      let localSaved: ThemePreset[] = [];
      const savedPresetsJson = localStorage.getItem(SAVED_PRESETS_KEY);
      if (savedPresetsJson) {
        try {
          const parsed = JSON.parse(savedPresetsJson);
          if (Array.isArray(parsed)) localSaved = parsed;
        } catch {
          // ignore
        }
      }

      const combinedMap = new Map<string, ThemePreset>();
      combinedMap.set(DEFAULT_SIGNAL_PAPER.id, DEFAULT_SIGNAL_PAPER);

      if (isApiAvailable) {
        // When server API is available, config/themes/ is the authority on disk-backed themes.
        // Prune any theme from localStorage that was deleted from config/themes/.
        const configFileIds = new Set(configFileThemes.map((p) => p.id));
        for (const p of configFileThemes) {
          combinedMap.set(p.id, p);
        }
        for (const p of localSaved) {
          if (configFileIds.has(p.id) || p.id === DEFAULT_SIGNAL_PAPER.id) {
            combinedMap.set(p.id, p);
          }
        }
      } else {
        for (const p of INITIAL_PRESETS) {
          combinedMap.set(p.id, p);
        }
        for (const p of configFileThemes) {
          combinedMap.set(p.id, p);
        }
        for (const p of localSaved) {
          combinedMap.set(p.id, p);
        }
      }

      const mergedPresets = Array.from(combinedMap.values());
      setSavedPresets(mergedPresets);
      localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(mergedPresets));

      type StoredThemeConfig = {
        tokens?: ThemeTokens;
        activePresetId?: string;
        primarySeedColor?: string;
        typography?: ThemeTypography;
      };

      const readStoredConfig = (store: Storage | null): StoredThemeConfig | null => {
        if (!store) return null;
        try {
          const raw = store.getItem(STORAGE_KEY);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          if (parsed && parsed.tokens) return parsed as StoredThemeConfig;
        } catch {
          // ignore
        }
        return null;
      };

      let sessionActiveConfig: StoredThemeConfig | null = null;
      try {
        sessionActiveConfig = readStoredConfig(window.sessionStorage);
      } catch {
        // ignore storage errors
      }
      const localActiveConfig = readStoredConfig(localStorage);
      const preferredConfig = sessionActiveConfig ?? localActiveConfig;

      if (preferredConfig && preferredConfig.tokens) {
        setTokens(preferredConfig.tokens);
        if (preferredConfig.activePresetId) {
          setActivePresetId(preferredConfig.activePresetId);
        }
        if (preferredConfig.primarySeedColor) {
          setPrimarySeedColorState(preferredConfig.primarySeedColor);
        } else {
          setPrimarySeedColorState(preferredConfig.tokens.accent);
        }
        applyTokensToDOM(preferredConfig.tokens);
        applyTypographyToDOM(
          resolveTypography(preferredConfig.activePresetId || '', preferredConfig.typography),
        );
        setHasSessionTheme(Boolean(sessionActiveConfig));
        setIsDraft(false);
      } else if (fileCurrentTheme) {
        setTokens(fileCurrentTheme.tokens);
        const matched = mergedPresets.find(
          (p) => p.id === fileCurrentTheme?.id || p.name.toLowerCase() === fileCurrentTheme?.name.toLowerCase()
        );
        const resolvedId = matched ? matched.id : fileCurrentTheme.id;

        setActivePresetId(resolvedId);
        if (fileCurrentTheme.primarySeed) {
          setPrimarySeedColorState(fileCurrentTheme.primarySeed);
        } else {
          setPrimarySeedColorState(fileCurrentTheme.tokens.accent);
        }
        applyTokensToDOM(fileCurrentTheme.tokens);
        applyTypographyToDOM(resolveTypography(resolvedId, fileCurrentTheme.typography));
        setHasSessionTheme(false);
        setIsDraft(false);
      }
    };

    loadInitialThemes();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed.tokens) setTokens(parsed.tokens);
          if (parsed.activePresetId) setActivePresetId(parsed.activePresetId);
          if (parsed.primarySeedColor) setPrimarySeedColorState(parsed.primarySeedColor);
          applyTokensToDOM(parsed.tokens || DEFAULT_SIGNAL_PAPER.tokens);
          applyTypographyToDOM(resolveTypography(parsed.activePresetId || '', parsed.typography));
        } catch {
          // ignore
        }
      } else if (e.key === SAVED_PRESETS_KEY && e.newValue) {
        try {
          const parsedPresets = JSON.parse(e.newValue);
          if (Array.isArray(parsedPresets)) {
            setSavedPresets(deduplicatePresets(parsedPresets));
          }
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const saveConfig = (
    currentTokens: ThemeTokens,
    presetId: string,
    seedColor: string,
    syncToFileSystem: boolean = true
  ) => {
    const payload = {
      tokens: currentTokens,
      activePresetId: presetId,
      primarySeedColor: seedColor,
      typography: typographyRef.current,
    };
    // Explicit theme changes supersede any session-only Feeling Lucky override
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasSessionTheme(false);
    // Always save to localStorage so client browser retains temporary theme choices across page navigation
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    applyTokensToDOM(currentTokens);

    // Only write to root currentdesigntheme.md when syncToFileSystem is true (e.g. ThemeTuner)
    if (syncToFileSystem) {
      const activePresetObj: ThemePreset = {
        id: presetId,
        name: savedPresets.find((p) => p.id === presetId)?.name || 'Active Design System',
        tokens: currentTokens,
        primarySeed: seedColor,
      };
      syncThemeToFileSystem(activePresetObj, 'saveCurrent');
    }
  };

  const persistSavedPresets = (presets: ThemePreset[]) => {
    const unique = deduplicatePresets(presets);
    setSavedPresets(unique);
    localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(unique));
  };

  const setPrimarySeedColor = (hex: string) => {
    setPrimarySeedColorState(hex);
    const computedTokens = generateThemeFromPrimary(hex);
    setTokens(computedTokens);
    setActivePresetId('custom-seed');
    setIsDraft(true);
    saveConfig(computedTokens, 'custom-seed', hex, false);
  };

  const generateRandomTheme = () => {
    const randomResult = generateRandomAccessibleTheme();
    setPrimarySeedColorState(randomResult.primaryHex);
    setTokens(randomResult.tokens);
    setActivePresetId('random-seed');
    setIsDraft(true);
    saveConfig(randomResult.tokens, 'random-seed', randomResult.primaryHex, false);
  };

  const applyPreset = (preset: ThemePreset, syncToFileSystem: boolean = true) => {
    applyTypographyToDOM(resolveTypography(preset.id, preset.typography));
    setActivePresetId(preset.id);
    setIsDraft(false);
    setTokens(preset.tokens);
    if (preset.primarySeed) {
      setPrimarySeedColorState(preset.primarySeed);
    } else {
      setPrimarySeedColorState(preset.tokens.accent);
    }
    saveConfig(preset.tokens, preset.id, preset.primarySeed || preset.tokens.accent, syncToFileSystem);
  };

  const saveCustomTheme = (name: string) => {
    const id = nameToKebabId(name);
    const newPreset: ThemePreset = {
      id,
      name,
      tokens,
      primarySeed: primarySeedColor,
      isCustom: true,
      typography: typographyRef.current,
    };

    const updated = [...savedPresets, newPreset];
    persistSavedPresets(updated);
    setIsDraft(false);
    syncThemeToFileSystem(newPreset, 'saveConfig');
    applyPreset(newPreset);
  };

  const overwriteCustomTheme = (presetId: string, name?: string) => {
    const updated = savedPresets.map((preset) => {
      if (preset.id === presetId) {
        return {
          ...preset,
          name: name || preset.name,
          tokens,
          primarySeed: primarySeedColor,
          typography: typographyRef.current,
        };
      }
      return preset;
    });
    persistSavedPresets(updated);
    const overwrittenPreset = updated.find((p) => p.id === presetId);
    if (overwrittenPreset) {
      setIsDraft(false);
      syncThemeToFileSystem(overwrittenPreset, 'saveConfig');
      applyPreset(overwrittenPreset);
    }
  };

  const deleteCustomTheme = (presetId: string) => {
    const updated = savedPresets.filter((p) => p.id !== presetId);
    persistSavedPresets(updated);
    if (activePresetId === presetId) {
      applyPreset(DEFAULT_SIGNAL_PAPER);
    }
  };

  const importDesignMD = (markdownContent: string): { preset: ThemePreset; report: AccessibilityReport } => {
    const importedPreset = importDesignSystemFromMarkdown(markdownContent);
    importedPreset.isCustom = true;
    const report = analyzeThemeAccessibility(importedPreset.tokens);
    return { preset: importedPreset, report };
  };

  const exportCurrentDesignMD = (): string => {
    const currentPreset = savedPresets.find((p) => p.id === activePresetId) || {
      id: activePresetId,
      name: 'Custom Active Theme',
      tokens,
    };

    return exportDesignSystemToMarkdown({ ...currentPreset, typography: typographyRef.current });
  };

  const updateToken = (key: keyof ThemeTokens, value: string) => {
    const newTokens = { ...tokens, [key]: value };
    setTokens(newTokens);
    setActivePresetId('custom');
    setIsDraft(true);
    saveConfig(newTokens, 'custom', primarySeedColor, false);
  };

  const setTypography = (t: ThemeTypography) => {
    applyTypographyToDOM(t);
    setIsDraft(true);
    saveConfig(tokens, activePresetId, primarySeedColor, false);
  };

  const feelingLucky = async (): Promise<boolean> => {
    if (luckyInFlightRef.current) return false;
    luckyInFlightRef.current = true;
    const gen = ++transitionGenRef.current;
    let guardTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const { preset, pairing } = pickLucky(savedPresets, activePresetId, typographyRef.current.pairing);
      const nextTypography = { ...resolveTypography(preset.id, preset.typography), pairing };
      const seedColor = preset.primarySeed || preset.tokens.accent;
      const wipePromise = runWithWipe(() => {
        if (gen !== transitionGenRef.current) return;
        applyTypographyToDOM(nextTypography);
        setActivePresetId(preset.id);
        setIsDraft(false);
        setTokens(preset.tokens);
        setPrimarySeedColorState(seedColor);
        applyTokensToDOM(preset.tokens);
        const payload = {
          tokens: preset.tokens,
          activePresetId: preset.id,
          primarySeedColor: seedColor,
          typography: nextTypography,
        };
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
          // ignore private mode / quota errors
        }
        setHasSessionTheme(true);
      });
      const timeoutPromise = new Promise<void>((resolve) => {
        guardTimer = setTimeout(resolve, 1500);
      });
      await Promise.race([wipePromise, timeoutPromise]);
      return true;
    } finally {
      if (guardTimer !== undefined) clearTimeout(guardTimer);
      if (gen === transitionGenRef.current) {
        luckyInFlightRef.current = false;
      }
    }
  };

  const resetToDefaultTheme = () => {
    transitionGenRef.current += 1;
    luckyInFlightRef.current = false;
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasSessionTheme(false);
    const defaultPreset =
      savedPresets.find((p) => p.id === 'signal-paper') ?? DEFAULT_SIGNAL_PAPER;
    applyPreset(defaultPreset, false);
  };

  return (
    <ThemeContext.Provider
      value={{
        tokens,
        activePresetId,
        savedPresets,
        primarySeedColor,
        isDraft,
        setPrimarySeedColor,
        generateRandomTheme,
        applyPreset,
        saveCustomTheme,
        overwriteCustomTheme,
        deleteCustomTheme,
        importDesignMD,
        exportCurrentDesignMD,
        updateToken,
        typography,
        setTypography,
        feelingLucky,
        hasSessionTheme,
        resetToDefaultTheme,
        saveNotice,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
