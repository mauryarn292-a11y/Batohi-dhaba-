import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class RoyalErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Royal Table ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080706] text-[#F5EFE4] flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center space-y-5 border border-[#D6AD60]/40 bg-[#120F0C] p-8">
            <p className="text-xs tracking-[0.2em] uppercase text-[#D6AD60] font-semibold">
              BATOHI DHABA
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#F5EFE4]">
              We hit an unexpected pause
            </h1>
            <p className="text-sm text-[#66635C] leading-relaxed">
              Please reload the page to restore your dining experience. Your saved
              cart items remain safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] text-white text-sm font-medium hover:bg-[#232323] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
