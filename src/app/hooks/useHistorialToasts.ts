/**
 * Registra los toasts visibles en un historial persistido por identidad.
 */
import { isValidElement, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'react-toastify';
import { appendPublicToast, readPublicToastHistory, savePublicToastHistory } from '@/app/utils/publicToastHistory';

/** Texto plano de un nodo de React (cadenas, listas y elementos anidados). */
function toastText(content: ReactNode): string {
    if (typeof content === 'string' || typeof content === 'number') return String(content);
    if (Array.isArray(content)) return content.map(toastText).join(' ');
    if (isValidElement<{ children?: ReactNode }>(content)) return toastText(content.props.children);
    return '';
}

/** @param owner Identidad (visitante o cuenta) dueña del historial. */
export function useHistorialToasts(owner: string) {
    const storageKey = `mabs-public-toast-history:${owner}`;
    const [history, setHistory] = useState(() => readPublicToastHistory(storageKey));

    useEffect(() => {
        // Un prefijo por montaje evita confundir IDs reutilizados tras una recarga.
        const prefix = `${Date.now()}-${Math.random()}`;
        const activeIds = new Map<string, string>();
        let sequence = 0;
        return toast.onChange((item) => {
            const toastKey = `${item.containerId ?? ''}:${item.id}`;
            if (item.status === 'removed') {
                activeIds.delete(toastKey);
                return;
            }
            if (item.isLoading || typeof item.content === 'function') return;
            const message = toastText(item.content as ReactNode).trim();
            if (!message) return;
            if (!activeIds.has(toastKey)) activeIds.set(toastKey, `${prefix}:${++sequence}`);
            const id = activeIds.get(toastKey)!;
            const createdAt = Date.now();
            setHistory((current) => appendPublicToast(current, {
                id,
                message,
                type: item.type || 'default',
                createdAt,
            }));
        });
    }, []);

    useEffect(() => {
        savePublicToastHistory(storageKey, history);
    }, [history, storageKey]);

    return history;
}
