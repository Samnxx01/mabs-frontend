import Precarga from '@/app/presentation/components/common/Precarga';
import { useComprarMembresia } from '@/app/hooks/useComprarMembresia';
import React from 'react';
import { useCobroComisiones } from '@/app/hooks/membresia/useCobroComisiones';
import { useMembresiaPerfil } from '@/app/hooks/membresia/useMembresiaPerfil';
import type { BeneficioMembresiaPropia, MiMembresiaData } from '@/app/services/membershipService';
import { Loader2, ShoppingBag, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BotonCobrarComisiones, HistorialCobros } from './CobroComisiones';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const formatearFecha = (valor?: string | null, conHora = false): string => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? '—'
    : fecha.toLocaleString('es-CO', {
      timeZone: 'America/Bogota', day: '2-digit', month: 'long', year: 'numeric',
      ...(conHora ? { hour: 'numeric', minute: '2-digit' } : {}),
    });
};

function Dato({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }): React.ReactElement {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{etiqueta}</p>
      <p className="text-sm font-medium text-foreground">{valor}</p>
    </div>
  );
}

const formatearValor = (valor: number, moneda: string | null): string =>
  `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(valor)} ${moneda || ''}`.trim();

function FilaPago({ concepto, detalle, valor }: { concepto: string; detalle: string; valor: string }): React.ReactElement {
  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <div>
        <p className="text-sm font-medium text-foreground">{concepto}</p>
        <p className="text-xs text-muted-foreground">{detalle}</p>
      </div>
      <p className="whitespace-nowrap text-sm font-semibold text-foreground">{valor}</p>
    </li>
  );
}

/** Precio de la compra inicial y, debajo, cada renovación con su fecha. */
function PagosMembresia({ pagos }: { pagos: NonNullable<MiMembresiaData['pagos']> }): React.ReactElement | null {
  const { inicial, renovaciones } = pagos;
  if (!inicial && !renovaciones.length) return null;
  return (
    <div className="mt-4 border-t border-border pt-4">
      <p className="text-xs text-muted-foreground">Pagos de tu membresía</p>
      <ul className="divide-y divide-border">
        {inicial && (
          <FilaPago concepto="Membresía inicial" detalle={`Pagada el ${formatearFecha(inicial.fecha, true)}`} valor={formatearValor(inicial.valor, inicial.moneda)} />
        )}
        {renovaciones.map((renovacion, indice) => (
          <FilaPago
            key={renovacion.referencia || indice}
            concepto={`Renovación ${indice + 1}`}
            detalle={`Pagada el ${formatearFecha(renovacion.fecha, true)}${renovacion.vigenteHasta ? ` · vigente hasta el ${formatearFecha(renovacion.vigenteHasta, true)}` : ''}`}
            valor={formatearValor(renovacion.valor, renovacion.moneda)}
          />
        ))}
      </ul>
    </div>
  );
}

const cantidad = (total: number, singular: string, plural: string): string => `${total} ${total === 1 ? singular : plural}`;

/** Trazabilidad de las activaciones por beneficio: cuándo se aplicó, hasta cuándo y con qué se cumplió. */
function BeneficiosMembresia({ beneficios }: { beneficios: BeneficioMembresiaPropia[] }): React.ReactElement | null {
  if (!beneficios.length) return null;
  return (
    <div className="mt-4 border-t border-border pt-4">
      <p className="text-xs text-muted-foreground">Beneficios aplicados a tu membresía</p>
      <ul className="divide-y divide-border">
        {beneficios.map((beneficio, indice) => (
          <FilaPago
            key={beneficio.fecha || indice}
            concepto={beneficio.nombre || `Beneficio ${indice + 1}`}
            detalle={[
              `Aplicado el ${formatearFecha(beneficio.fecha, true)}`,
              beneficio.canceladoEn ? `cancelado el ${formatearFecha(beneficio.canceladoEn, true)}` : `vigente hasta el ${formatearFecha(beneficio.vigenteHasta, true)}`,
              cantidad(beneficio.referidos, 'referido', 'referidos'),
              ...(beneficio.ventas ? [cantidad(beneficio.ventas, 'venta por tu enlace', 'ventas por tu enlace')] : []),
            ].join(' · ')}
            valor="Sin cobro"
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * Pestaña Membresía del perfil: estado de la membresía y quién refirió al usuario.
 * Capas y carga:
 * - Carga: directa dentro de la pagina de perfil.
 * - Componente -> hooks (hooks/membresia/useMembresiaPerfil.ts, hooks/useComprarMembresia.ts) -> services (membershipService#getMiMembresia, referralAttributionService) -> cliente HTTP.
 * - Una consulta al montar; recarga silenciosa por aviso de membresia en tiempo real. Comprar solo pide el acceso de afiliacion al pulsar.
 * - Cache: 4 s en getMiMembresia.
 */
export default function MembresiaPerfil(): React.ReactElement {
  const { datos, cargando, error } = useMembresiaPerfil();

  const { comprar, comprando, correoDisponible } = useComprarMembresia(datos);
  const cobro = useCobroComisiones();

  if (cargando) {
    return (
      <Card className="shadow-sm border-border bg-card p-6 flex items-center justify-center gap-2 text-muted-foreground"><Precarga variante="linea" mensaje="Cargando membresía" /></Card>
    );
  }
  if (error || !datos) {
    return <Card className="shadow-sm border-border bg-card p-6 text-sm text-muted-foreground">{error || 'Sin datos de membresía.'}</Card>;
  }

  const { membresia, referidor, pagos } = datos;
  return (
    <div className="space-y-4">
      <Card className="shadow-sm border-border bg-card">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            Membresía
            {membresia ? (
              <Badge variant={membresia.activa ? 'default' : 'secondary'}>{membresia.activa ? 'Activa' : 'Inactiva'}</Badge>
            ) : (
              <Badge variant="secondary">Sin membresía</Badge>
            )}
          </CardTitle>
          <div className="flex flex-col gap-3 sm:items-end">
          <BotonCobrarComisiones resumen={cobro.resumen} solicitando={cobro.solicitando} onSolicitar={() => void cobro.solicitar()} />
          {!membresia?.activa && (
            <Button className="gap-2 self-start sm:self-auto" disabled={comprando || !correoDisponible} onClick={() => void comprar()}>
              {comprando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
              {comprando ? 'Preparando…' : 'Comprar'}
            </Button>
          )}
          </div>
        </CardHeader>
        <CardContent>
          {membresia ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Referencia" valor={membresia.referencia || '—'} />
              <Dato etiqueta="Tipo" valor={membresia.tipo === 'membresia-venta' ? 'Membresía de venta' : 'Membresía'} />
              <Dato etiqueta="Activada el" valor={formatearFecha(membresia.fechaActivacion)} />
              <Dato etiqueta="Vence el" valor={membresia.fechaVencimiento ? formatearFecha(membresia.fechaVencimiento, true) : 'Sin vencimiento'} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Aún no tienes una membresía.</p>
          )}
          {pagos && <PagosMembresia pagos={pagos} />}
          {pagos?.beneficios && <BeneficiosMembresia beneficios={pagos.beneficios} />}
          {cobro.resumen && <HistorialCobros cobros={cobro.resumen.cobros} />}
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
