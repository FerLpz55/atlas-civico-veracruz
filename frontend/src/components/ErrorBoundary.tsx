import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  variant?: 'app' | 'map';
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

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isMap = this.props.variant === 'map';
    return (
      <section
        className={isMap ? 'error-boundary-stage' : 'error-boundary-shell'}
        role="alert"
        aria-live="assertive"
      >
        <div className="error-boundary-card">
          <h1>{isMap ? 'No se pudo iniciar el mapa interactivo' : 'Ocurrió un problema en el visor'}</h1>
          <p>
            {isMap
              ? 'Tu navegador no pudo abrir la vista cartográfica. Puedes seguir consultando los municipios y obras en el panel lateral.'
              : 'Recarga la página para restablecer la aplicación.'}
          </p>
          <div className="error-boundary-actions">
            {isMap && (
              <button
                type="button"
                className="error-boundary-btn"
                onClick={() => this.setState({ hasError: false })}
              >
                Reintentar mapa
              </button>
            )}
            <button
              type="button"
              className="error-boundary-btn is-secondary"
              onClick={() => window.location.reload()}
            >
              Recargar página
            </button>
          </div>
        </div>
      </section>
    );
  }
}
