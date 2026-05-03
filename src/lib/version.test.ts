import { describe, it, expect } from 'vitest';
import { APP_VERSION, MODEL_VERSION } from './version';

describe('version', () => {
  it('exposes a semver-ish app version', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });
  it('exposes a semver-ish model version', () => {
    expect(MODEL_VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });
});
