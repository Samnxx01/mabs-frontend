import React from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useClavesSistema } from '@/app/modules/claves-sistema/hooks/useClavesSistema';
import { useEstadoWhatsApp } from '../hooks/useEstadoWhatsApp';

const AYUDA: Record<string, string> = {
  WHATSAPP_ACCESS_TOKEN: 'API key: token de System User (Business Settings). El temporal del panel vence en horas.',
  WHATSAPP_PHONE_NUMBER_ID: 'ID del número (App Dashboard > WhatsApp > API Setup). No es el teléfono.',
  WHATSAPP_BUSINESS_ACCOUNT_ID: 'ID de la cuenta de WhatsApp Business (WABA).',
  WHATSAPP_APP_SECRET: 'App Dashboard > Configuración básica. Valida la firma del webhook.',
  WHATSAPP_VERIFY_TOKEN: 'Texto que tú inventas; se repite en el campo «Verify token» de Meta.',
};

const ejecutar = async (accion: () => Promise<void>, exito: string) => {
  try {
    await accion();
    toast.success(exito);
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'No se pudo completar la operación.');
  }
};

/** API keys de WhatsApp (se guardan cifradas en las claves del sistema) y prueba de conexión con Meta. */
export function PanelConfiguracionWhatsApp(): React.ReactElement {
  const claves = useClavesSistema();
  const meta = useEstadoWhatsApp();
  const propias = claves.claves.filter((clave) => clave.nombre in AYUDA);

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-base font-semibold">Configuración (API keys)</h3>
        <p className="text-sm text-muted-foreground">
          Los valores se guardan cifrados y no se vuelven a mostrar. Después de guardar hay que activar cada clave.
        </p>
      </div>

      {claves.error ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las claves</AlertTitle>
          <AlertDescription>{claves.error}</AlertDescription>
        </Alert>
      ) : null}

      <ul className="divide-y rounded-md border">
        {propias.map((clave) => (
          <li key={clave.nombre} className="space-y-2 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="break-all font-mono text-sm font-medium">{clave.nombre}</p>
                <p className="text-xs text-muted-foreground">{AYUDA[clave.nombre]}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={clave.origen === 'SIN_CONFIGURAR' ? 'destructive' : 'secondary'}>
                  {clave.origen === 'COLECCION' ? 'Activa' : clave.origen === 'ENTORNO' ? 'Desde .env' : 'Sin configurar'}
                </Badge>
                <Button size="sm" variant="outline" disabled={claves.ocupada !== null} onClick={() => claves.editar(clave.nombre)}>
                  {clave.parametrizada ? 'Reemplazar' : 'Configurar'}
                </Button>
                {clave.parametrizada ? (
                  <Button
                    size="sm"
                    variant={clave.estado ? 'ghost' : 'default'}
                    disabled={claves.ocupada !== null}
                    onClick={() => void ejecutar(
                      () => claves.cambiarEstado(clave.nombre, !clave.estado),
                      `${clave.nombre} ${clave.estado ? 'desactivada' : 'activada'}.`,
                    )}
                  >
                    {clave.estado ? 'Desactivar' : 'Activar'}
                  </Button>
                ) : null}
              </div>
            </div>

            {claves.editando === clave.nombre ? (
              <form
                className="flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  void ejecutar(claves.guardar, `${clave.nombre} guardada.`);
                }}
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  autoFocus
                  aria-label={`Nuevo valor de ${clave.nombre}`}
                  placeholder="Pega el valor"
                  value={claves.valor}
                  onChange={(e) => claves.setValor(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={!claves.valor.trim() || claves.ocupada !== null}>Guardar</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => claves.editar(null)}>Cancelar</Button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={meta.ocupado} onClick={() => void ejecutar(meta.probar, 'Consulta completada.')}>
          {meta.ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Probar conexión
        </Button>
        <Button size="sm" variant="outline" disabled={meta.ocupado} onClick={() => void ejecutar(meta.suscribir, 'App suscrita a la cuenta.')}>
          Suscribir webhook
        </Button>
      </div>

      {meta.estado ? (
        <Alert variant={meta.estado.errorConexion || meta.estado.faltantes.length ? 'destructive' : 'default'}>
          <AlertTitle>
            {meta.estado.numero
              ? `Conectado: ${meta.estado.numero.verified_name ?? ''} ${meta.estado.numero.display_phone_number ?? ''}`
              : 'Sin conexión con Meta'}
          </AlertTitle>
          <AlertDescription className="space-y-1 break-all">
            {meta.estado.errorConexion ? <p>{meta.estado.errorConexion}</p> : null}
            {meta.estado.faltantes.length ? <p>Faltan: {meta.estado.faltantes.join(', ')}</p> : null}
            <p>Callback URL para Meta: {meta.estado.webhookUrl || 'define PUBLIC_BASE_URL en el backend'}</p>
          </AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}
