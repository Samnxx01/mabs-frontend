// src/app/router/DynamicRouter.tsx
import React, { Suspense, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { getLazyComponent } from './componentRegistry';
import { setComponenteActual } from '@/app/services/grabadoraEndpoints';
import { RouteCatalogItem } from '../services/routeService';
import DynamicRouteFallback from '@/app/presentation/pages/admin/DynamicRouteFallback';
import Precarga from '@/app/presentation/components/common/Precarga';

interface DynamicRouterProps {
    routes: RouteCatalogItem[];
    fallback?: React.ReactNode;
}

/**
 * Publica qué componente (página) se está mostrando para que el sincronizador de endpoints sepa qué entrada del
 * manifiesto estático corresponde a la vista abierta.
 */
function MarcadorVista({ componente, children }: { componente: string; children: React.ReactNode }) {
    useEffect(() => {
        setComponenteActual(componente);
        return () => setComponenteActual(null);
    }, [componente]);
    return <>{children}</>;
}

export function DynamicRouter({ routes, fallback = <Precarga mensaje="Preparando tu pantalla" /> }: DynamicRouterProps) {
    return (
        <Routes>
            {routes.map((route) => {
                const LazyComponent = getLazyComponent(route.component);

                if (!LazyComponent) {
                    console.warn(`Componente "${route.component}" no encontrado para la ruta "${route.path}"`);
                    return (
                        <Route
                            key={route.iud || route.path}
                            path={route.path}
                            element={<DynamicRouteFallback routePath={route.path} componentName={route.component} />}
                        />
                    );
                }

                return (
                    <Route
                        key={route.iud || route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={fallback}>
                                <MarcadorVista componente={route.component}>
                                    <LazyComponent />
                                </MarcadorVista>
                            </Suspense>
                        }
                    />
                );
            })}
        </Routes>
    );
}
