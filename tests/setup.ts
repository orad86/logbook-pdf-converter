import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  // Each test starts with a clean localStorage.
  if (typeof window !== 'undefined') window.localStorage.clear();
});
