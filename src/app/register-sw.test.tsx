/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '@testing-library/react';
import RegisterSW, { SW_UPDATE_EVENT } from './register-sw';

/**
 * Unit-level tests for the service-worker registration component.
 * We mock `navigator.serviceWorker` so the tests can run in jsdom.
 *
 * Coverage:
 * - Skips registration in non-production builds (HMR safety).
 * - In production: registers `/sw.js`, listens for updates, and
 *   dispatches {@link SW_UPDATE_EVENT} when a new worker is waiting.
 */

interface FakeRegistration {
  scope: string;
  waiting: ServiceWorker | null;
  installing: ServiceWorker | null;
  addEventListener: (type: string, cb: () => void) => void;
  _updateFoundCb?: () => void;
}

function fakeWorker(): ServiceWorker {
  return {} as unknown as ServiceWorker;
}

function installFakeServiceWorker(reg: FakeRegistration) {
  const listeners: Record<string, Array<(e: Event) => void>> = {};
  const controllerListeners: Array<() => void> = [];
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      controller: fakeWorker(), // simulate an existing controller so updates count.
      register: vi.fn(async () => reg),
      getRegistrations: vi.fn(async () => [reg]),
      addEventListener: (type: string, cb: () => void) => {
        if (type === 'controllerchange') controllerListeners.push(cb);
      },
      _listeners: listeners,
      _controllerListeners: controllerListeners,
    },
  });
}

describe('RegisterSW', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    document.readyState; // keep ts-strict happy on the access
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: undefined,
    });
  });

  it('is a no-op when the browser has no service-worker support', () => {
    Reflect.deleteProperty(navigator as unknown as Record<string, unknown>, 'serviceWorker');
    expect('serviceWorker' in navigator).toBe(false);
    expect(() => render(<RegisterSW />)).not.toThrow();
  });

  it('unregisters any stale worker outside production', async () => {
    // @ts-expect-error read-only in TS but writable at runtime in tests
    process.env.NODE_ENV = 'development';
    const unregister = vi.fn(async () => true);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        register: vi.fn(),
        getRegistrations: vi.fn(async () => [{ unregister }]),
        addEventListener: vi.fn(),
        controller: null,
      },
    });
    render(<RegisterSW />);
    // Wait one microtask for the getRegistrations promise to resolve.
    await new Promise((r) => setTimeout(r, 0));
    expect(unregister).toHaveBeenCalled();
    // @ts-expect-error reset
    process.env.NODE_ENV = originalEnv;
  });

  it('registers /sw.js and dispatches SW_UPDATE_EVENT when a waiting worker is found', async () => {
    // @ts-expect-error production override for the test
    process.env.NODE_ENV = 'production';
    const reg: FakeRegistration = {
      scope: 'http://localhost/',
      waiting: fakeWorker(),
      installing: null,
      addEventListener: () => {},
    };
    const registerSpy = vi.fn(async () => reg);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: fakeWorker(),
        register: registerSpy,
        getRegistrations: vi.fn(async () => [reg]),
        addEventListener: vi.fn(),
      },
    });
    // Mark the document loaded so RegisterSW's onLoad runs immediately.
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'complete' });

    const handler = vi.fn();
    window.addEventListener(SW_UPDATE_EVENT, handler);

    render(<RegisterSW />);
    await new Promise((r) => setTimeout(r, 0));

    expect(registerSpy).toHaveBeenCalledWith('/sw.js');
    expect(handler).toHaveBeenCalledTimes(1);

    window.removeEventListener(SW_UPDATE_EVENT, handler);
    // @ts-expect-error reset
    process.env.NODE_ENV = originalEnv;
    void installFakeServiceWorker; // referenced to silence unused-import lint
  });
});
