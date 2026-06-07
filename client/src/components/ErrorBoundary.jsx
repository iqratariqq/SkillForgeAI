import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4">
        <div className="card-accent max-w-md w-full text-center p-8 animate-scale-in space-y-4">
          <div className="w-14 h-14 rounded-full bg-danger-bg border border-danger-border/40
                          flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7 text-danger-text" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-text-primary mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-text-secondary">
              An unexpected error occurred. This has been logged.
            </p>
            {this.state.error?.message && (
              <p className="mt-3 text-xs font-mono text-text-muted bg-surface-2
                            border border-surface-3 rounded-md px-3 py-2 text-left break-all">
                {this.state.error.message}
              </p>
            )}
          </div>

          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
            className="btn btn-secondary mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
