import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Bell, CheckCircle2, Info, AlertCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { appendPublicToast, readPublicToastHistory } from '@/app/utils/publicToastHistory';

function toastText(content: React.ReactNode): string {
    if (typeof content === 'string' || typeof content === 'number') return String(content);
    if (Array.isArray(content)) return content.map(toastText).join(' ');
    if (React.isValidElement<{ children?: React.ReactNode }>(content)) return toastText(content.props.children);
    return '';
}

/** Se monta por identidad desde el navbar para separar visitante y cuentas. */
export default function PublicToastNotifications({ owner }: { owner: string }): React.ReactElement {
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
            const message = toastText(item.content).trim();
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
        try { sessionStorage.setItem(storageKey, JSON.stringify(history)); } catch { /* Sigue funcionando sin almacenamiento. */ }
    }, [history, storageKey]);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-9 w-9 shrink-0" aria-label={`Notificaciones, ${history.count} acciones`}>
                    <Bell className="h-5 w-5" />
                    {history.count > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-button px-1 text-[10px] font-bold text-button-foreground">{history.count}</span>}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
                <div className="border-b px-4 py-3">
                    <p className="font-semibold">Notificaciones</p>
                    <p className="text-xs text-muted-foreground">Últimos 10 avisos · El contador se reinicia después de 10.</p>
                </div>
                {history.entries.length ? (
                    <ol className="max-h-[min(24rem,60dvh)] overflow-y-auto divide-y" aria-label="Historial de avisos">
                        {history.entries.map((entry) => {
                            const Icon = entry.type === 'success' ? CheckCircle2 : entry.type === 'error' ? AlertCircle : entry.type === 'warning' ? AlertTriangle : Info;
                            return (
                                <li key={entry.id} className="flex gap-3 px-4 py-3">
                                    <Icon aria-label={entry.type === 'success' ? 'Éxito' : entry.type === 'error' ? 'Error' : entry.type === 'warning' ? 'Advertencia' : 'Información'} className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                    <div className="min-w-0">
                                        <p className="break-words text-sm">{entry.message}</p>
                                        <time dateTime={new Date(entry.createdAt).toISOString()} className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}</time>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                ) : <p className="px-4 py-8 text-center text-sm text-muted-foreground">Aún no tienes notificaciones.</p>}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
