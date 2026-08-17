'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { log } from '@/lib/logger';
import { Button } from './ui';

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
          className="my-6 max-w-2xl space-y-3 rounded-md border border-danger/30 bg-danger-wash p-5 text-sm"
        >
          <h2 className="font-display text-base font-semibold text-danger">
            Something went wrong
          </h2>
          <p className="text-ink-2">
            The app hit an unexpected error. Try clicking reset; if it keeps happening, open
            DevTools, copy the error from the console, and file an issue.
          </p>
          <details className="text-xs text-ink-2">
            <summary className="cursor-pointer">Error details</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap rounded-sm bg-paper-sunk p-2 font-mono">
              {this.state.error.name}: {this.state.error.message}
              {this.state.error.stack ? `\n\n${this.state.error.stack}` : ''}
            </pre>
          </details>
          <Button variant="primary" size="sm" onClick={this.reset}>
            Reset
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
