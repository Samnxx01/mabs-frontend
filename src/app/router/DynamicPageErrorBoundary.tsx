import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportarErrorFrontend } from '@/app/observability/newRelicBrowser';

/** Aísla el fallo de una pantalla dinámica para que el resto de la aplicación siga navegable. */
export default class DynamicPageErrorBoundary extends Component<
    { children: ReactNode; routePath: string; componentName: string },
    { error: Error | null }
> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error): { error: Error } {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        reportarErrorFrontend(error, {
            errorBoundary: 'DynamicPageErrorBoundary',
            reactErrorType: 'dynamic-route-render',
            routePath: this.props.routePath,
            componentName: this.props.componentName || 'sin-componente',
            browserPathname: window.location.pathname,
            browserUrl: window.location.href,
            reactComponentStack: info.componentStack || 'no-disponible',
        });
        console.error('[MABS][ROUTER][ERROR-RENDER] Pagina dinamica fallo', {
            routePath: this.props.routePath,
            componentName: this.props.componentName,
            message: error.message,
            stack: error.stack,
            componentStack: info.componentStack,
        });
    }

    render(): ReactNode {
        if (!this.state.error) return this.props.children;
        return (
            <div className="m-6 rounded-lg border border-destructive bg-destructive/10 p-6 text-destructive">
                <h2 className="text-lg font-semibold">Error renderizando la pagina</h2>
                <p className="mt-2 text-sm">{this.state.error.message}</p>
                <p className="mt-2 text-xs">Componente: {this.props.componentName || 'sin componente'}</p>
            </div>
        );
    }
}
