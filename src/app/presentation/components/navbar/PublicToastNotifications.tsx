import { usePublicToastNotifications } from "@/app/hooks/publicas/usePublicToastNotifications";
import React from "react";
import { Bell, CheckCircle2, Info, AlertCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";


/** Se monta por identidad desde el navbar para separar visitante y cuentas. */
export default function PublicToastNotifications({ owner }: { owner: string }): React.ReactElement {
  const {
    history,
  } = usePublicToastNotifications(owner);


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