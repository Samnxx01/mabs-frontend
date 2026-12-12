// src/app/router/componentRegistry.ts
import { lazy, type ComponentType } from 'react';

// Páginas lazy por nombre de archivo. Excluye `**/components/**`: son subcomponentes (p. ej. pestañas)
// que no deben registrarse como ruta; si se montan solos, no reciben props ni `loadData` del padre.
const modules = import.meta.glob<{ default: ComponentType<object> }>(
  ['../presentation/pages/**/*.tsx', '!../presentation/pages/**/components/**'],
  { eager: false },
);

// Función para obtener el componente lazy por nombre
export function getLazyComponent(componentName: string): React.LazyExoticComponent<ComponentType<object>> | null {
    const path = Object.keys(modules).find(p => {
        const fileName = p.split('/').pop()?.replace('.tsx', '');
        return fileName === componentName;
    });

    if (!path) return null;

    return lazy(() => modules[path]());
}

// Para debugging: lista de componentes disponibles
export function getAvailableComponents(): string[] {
    return Object.keys(modules).map(p => p.split('/').pop()?.replace('.tsx', '') || '').filter(Boolean);
}

/** Etiquetas que distinguen los dos flujos al buscar o parametrizar formularios. */
export function getComponentLabel(componentName: unknown): string {
    const name = String(componentName || '').replace(/\.(tsx?|jsx?)$/i, '');
    if (name === 'MembershipPayment') return 'Checkout de membresía · MembershipPayment';
    if (name === 'Checkout') return 'Checkout de productos';
    return name;
}
