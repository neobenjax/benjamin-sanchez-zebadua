/**
 * Pure typing reducer for console transcripts (T503 / SIDE-46).
 * Progressive character-by-character output per tick; returns the full
 * transcript at tick 0 under reduced motion; stops cleanly at the end.
 */
export interface ScriptLine {
  text: string;
}

export interface TypedState {
  lines: string[];
  done: boolean;
}

export function totalTicks(lines: readonly ScriptLine[]): number {
  return lines.reduce((sum, line) => sum + line.text.length, 0);
}

export function typedAt(
  lines: readonly ScriptLine[],
  tick: number,
  options: { reducedMotion?: boolean } = {},
): TypedState {
  if (options.reducedMotion) {
    return {
      lines: lines.map((line) => line.text),
      done: true,
    };
  }

  const total = totalTicks(lines);
  const clamped = Math.max(0, Math.min(tick, total));

  if (clamped === 0) {
    return {
      lines: [],
      done: total === 0,
    };
  }

  let remaining = clamped;
  const visible: string[] = [];

  for (const line of lines) {
    if (remaining <= 0) break;
    if (remaining >= line.text.length) {
      visible.push(line.text);
      remaining -= line.text.length;
    } else {
      visible.push(line.text.slice(0, remaining));
      remaining = 0;
    }
  }

  return {
    lines: visible,
    done: clamped >= total,
  };
}
