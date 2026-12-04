import { NextResponse } from 'next/server';
import {
  getCurrentDesignThemeFromFile,
  getAllConfigFileThemes,
  saveCurrentDesignThemeToFile,
  saveConfigFileTheme,
} from '@/lib/themeFileServer';

export async function GET() {
  const currentTheme = getCurrentDesignThemeFromFile();
  const configThemes = getAllConfigFileThemes();
  return NextResponse.json({
    currentTheme,
    configThemes,
  });
}

/**
 * Vercel's filesystem is read-only at runtime (SIDE-42). Saving there is a no-op that
 * used to fail silently. On Vercel we refuse with 409 and tell the UI what to do instead:
 * keep the theme in this browser (localStorage) and export design.md to commit it via a PR.
 */
export const READ_ONLY_HINT =
  'Saved in this browser only. To keep it on the site, export design.md and commit it to config/themes/ in a pull request.';

export async function POST(request: Request) {
  if (process.env.VERCEL) {
    return NextResponse.json({ success: false, readOnly: true, hint: READ_ONLY_HINT }, { status: 409 });
  }
  try {
    const body = await request.json();
    const { preset, action } = body;

    if (!preset) {
      return NextResponse.json({ error: 'Preset payload missing' }, { status: 400 });
    }

    if (action === 'saveConfig') {
      const savedConfig = saveConfigFileTheme(preset);
      const savedCurrent = saveCurrentDesignThemeToFile(preset);
      return NextResponse.json({ success: savedConfig && savedCurrent });
    }

    // Default action: update root currentdesigntheme.md
    const success = saveCurrentDesignThemeToFile(preset);
    return NextResponse.json({ success });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
