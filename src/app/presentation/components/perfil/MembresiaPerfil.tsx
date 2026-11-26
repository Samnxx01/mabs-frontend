import Precarga from '@/app/presentation/components/common/Precarga';
import { useComprarMembresia } from '@/app/hooks/useComprarMembresia';
import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, ShoppingBag, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getMiMembresia, type MiMembresiaData } from '@/app/services/membershipService';
import { useMembresiaRealtime } from '@/app/realtime/useMembresiaRealtime';

const formatearFecha = (valor?: string | null): string => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? '—'
    : fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });
};

function Dato({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }): React.ReactElement {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{etiqueta}</p>
      <p className="text-sm font-medium text-foreground">{valor}</p>
    </div>
  );
}

/** Pestaña Membresía del perfil: estado de la membresía y quién refirió al usuario. */
export default function MembresiaPerfil(): React.ReactElement {
  const [datos, setDatos] = useState<MiMembresiaData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    getMiMembresia()
      .then((resp) => { if (activo) setDatos(resp); })
      .catch(() => { if (activo) setError('No se pudo cargar tu membresía. Intenta de nuevo.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  // Tiempo real: si cambia la membresía del usuario (pago aprobado, renovación, vencimiento) se vuelve a consultar en
  // silencio, sin spinner, y se conserva lo ya mostrado si la consulta falla.
  const refrescar = useCallback(async () => {
    try {
      setDatos(await getMiMembresia(true));
      setError('');
    } catch {
      /* se deja lo que ya se ve */
    }
  }, []);
  useMembresiaRealtime(refrescar);

  const { comprar, comprando, correoDisponible } = useComprarMembresia(datos);

  if (cargando) {
    return (
      <Card className="shadow-sm border-border bg-card p-6 flex items-center justify-center gap-2 text-muted-foreground"><Precarga variante="linea" mensaje="Cargando membresía" /></Card>
    );
  }
  if (error || !datos) {
    return <Card className="shadow-sm border-border bg-card p-6 text-sm text-muted-foreground">{error || 'Sin datos de membresía.'}</Card>;
  }

  const { membresia, referidor } = datos;
  return (
    <div className="space-y-4">
      <Card className="shadow-sm border-border bg-card">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            Membresía
            {membresia ? (
              <Badge variant={membresia.activa ? 'default' : 'secondary'}>{membresia.activa ? 'Activa' : 'Inactiva'}</Badge>
            ) : (
              <Badge variant="secondary">Sin membresía</Badge>
            )}
          </CardTitle>
          {!membresia?.activa && (
            <Button className="gap-2 self-start sm:self-auto" disabled={comprando || !correoDisponible} onClick={() => void comprar()}>
              {comprando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
              {comprando ? 'Preparando…' : 'Comprar'}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {membresia ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Referencia" valor={membresia.referencia || '—'} />
              <Dato etiqueta="Tipo" valor={membresia.tipo === 'membresia-venta' ? 'Membresía de venta' : 'Membresía'} />
              <Dato etiqueta="Activada el" valor={formatearFecha(membresia.fechaActivacion)} />
              <Dato etiqueta="Vence el" valor={membresia.fechaVencimiento ? formatearFecha(membresia.fechaVencimiento) : 'Sin vencimiento'} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Aún no tienes una membresía.</p>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><UserCheck className="h-5 w-5 text-primary" /> Tu referidor</CardTitle>
        </CardHeader>
        <CardContent>
          {referidor ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Nombre" valor={referidor.nombre} />
              <Dato etiqueta="Correo" valor={referidor.correo} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No llegaste por un referidor.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
