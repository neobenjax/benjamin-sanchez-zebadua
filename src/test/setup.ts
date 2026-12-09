import '@testing-library/jest-dom';
import 'vitest-axe/extend-expect';
import { expect, vi } from 'vitest';
import * as matchers from 'vitest-axe/matchers';

expect.extend(matchers);

vi.mock('next/font/local', () => ({
  default: (opts: { variable?: string }) => ({
    variable: opts?.variable ?? '--ff-mock',
    className: 'mock-font',
    style: { fontFamily: 'mock-font' },
  }),
}));
