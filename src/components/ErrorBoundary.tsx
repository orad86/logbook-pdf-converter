'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { log } from '@/lib/logger';

interface Props {
  children: ReactNode;
  /** Override the fallback UI; default renders the built-in panel. */
  fallback?: (err: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches uncaught render-time exceptions in the subtree and renders a
 * recovery panel instead of leaving the user with a blank page.
 *
 * Closes the production-readiness gap: a single bug in any leaf
 * component used to take the whole app to white.
 *
 * Class component because React 19 still requires class components for
 * error boundaries — there's no hook equivalent.
 */
export default class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // Privacy-safe: in-memory log + console mirror. Surfaces in the
    // debug pane and can be copied via 'Copy diagnostics' for issue
    // reports. Never uploaded.
    log.error('ui.error_boundary.caught', { componentStack: info.componentStack ?? null }, error);
  }

  reset = () => this.setState({ error: null });

  override render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback(this.state.error, this.reset);
      return (
        <div
          role="alert"
          className="m-6 rounded-lg border border-rose-700 bg-rose-900/20 p-5 text-sm space-y-3 max-w-2xl"
        >
          <h2 className="text-base font-medium text-rose-200">Something went wrong</h2>
          <p className="opacity-90">
            The app hit an unexpected error. Try clicking reset; if it keeps happening, open DevTools, copy
            the error from the console, and file an issue.
          </p>
          <details className="opacity-80 text-xs">
            <summary className="cursor-pointer">Error details</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap font-mono">
              {this.state.error.name}: {this.state.error.message}
              {this.state.error.stack ? `\n\n${this.state.error.stack}` : ''}
            </pre>
          </details>
          <button
            type="button"
            onClick={this.reset}
            className="rounded bg-sky-600 hover:bg-sky-500 px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Reset
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
