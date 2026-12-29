import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ChunkErrorBoundaryState {
  hasError: boolean;
  message: string;
}

interface ChunkErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

/**
 * Catches runtime and lazy-chunk loading errors (e.g., offline navigation
 * or stale chunk URLs after a new Vercel deployment) without crashing the whole wiki.
 */
export class ChunkErrorBoundary extends React.Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ChunkErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro ao carregar este módulo.',
    };
  }

  componentDidCatch(error: Error): void {
    console.warn('Lazy chunk / view boundary caught error:', error);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      const isChunkError =
        /chunk|dynamically imported module|loading css|failed to fetch/i.test(
          this.state.message
        );

      return (
        <div className="my-6 p-5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-100 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
                {this.props.fallbackTitle || 'Não foi possível carregar este módulo'}
              </h2>
              <p className="leading-relaxed">
                {isChunkError
                  ? 'Pode ter ocorrido uma queda momentânea de conexão ou uma nova versão do site foi publicada. Recarregue a página para atualizar os arquivos.'
                  : 'Ocorreu um erro inesperado ao exibir esta seção. Você pode tentar novamente.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-3 py-1.5 rounded border border-amber-400 dark:border-amber-700 bg-white dark:bg-gray-900 text-amber-900 dark:text-amber-100 font-medium cursor-pointer"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recarregar página</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
