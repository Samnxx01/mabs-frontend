export interface PublicToastEntry {
    id: string;
    message: string;
    type: string;
    createdAt: number;
}

export interface PublicToastHistory {
    count: number;
    entries: PublicToastEntry[];
}

export const emptyToastHistory = (): PublicToastHistory => ({ count: 0, entries: [] });

/** Las actualizaciones del mismo toast no cuentan como una acción nueva. */
export function appendPublicToast(history: PublicToastHistory, entry: PublicToastEntry): PublicToastHistory {
    const existing = history.entries.find((item) => item.id === entry.id);
    if (existing) {
        return {
            ...history,
            entries: history.entries.map((item) => item.id === entry.id ? { ...entry, createdAt: item.createdAt } : item),
        };
    }
    return {
        count: history.count >= 10 ? 1 : history.count + 1,
        entries: [entry, ...history.entries].slice(0, 10),
    };
}

export function readPublicToastHistory(storageKey: string): PublicToastHistory {
    try {
        const value = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
        if (!value || !Number.isInteger(value.count) || value.count < 0 || value.count > 10 || !Array.isArray(value.entries)) return emptyToastHistory();
        const entries = value.entries.filter((item: PublicToastEntry) => item
            && typeof item.id === 'string' && typeof item.message === 'string'
            && typeof item.type === 'string' && Number.isFinite(item.createdAt)).slice(0, 10);
        return { count: value.count, entries };
    } catch {
        return emptyToastHistory();
    }
}

export function savePublicToastHistory(storageKey: string, history: PublicToastHistory): void {
    try { sessionStorage.setItem(storageKey, JSON.stringify(history)); } catch { /* Sigue funcionando sin almacenamiento. */ }
}
