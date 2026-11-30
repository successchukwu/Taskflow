import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("TaskFlow crashed:", error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleDashboard = () => {
    window.location.hash = "#/dashboard";
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-sm">
          <span
            className="material-symbols-rounded text-4xl text-danger"
            aria-hidden="true"
          >
            error
          </span>
          <h1 className="mt-3 text-lg font-semibold text-text">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted">
            TaskFlow hit an unexpected error. Your tasks are still saved in this browser and are not
            affected. Reloading usually fixes it.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                refresh
              </span>
              Reload
            </button>
            <button
              type="button"
              onClick={this.handleDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text transition-colors hover:bg-elevated"
            >
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                home
              </span>
              Go to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }
}
