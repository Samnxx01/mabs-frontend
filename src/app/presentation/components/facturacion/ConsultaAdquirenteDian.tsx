/**
 * Panel «Consultar adquirente DIAN» del formulario de facturación: tipo y número de documento, resultado de la DIAN y
 * acciones (usar el tercero del catálogo, registrarlo con los datos de la DIAN o registrarlo manualmente).
 * Sin lógica: el estado y las llamadas viven en `useConsultaAdquirenteDian`.
 * EN: Presentational panel of the DIAN acquirer lookup.
 */
import { lazy, Suspense } from 'react';
import { CheckCircle2, Loader2, SearchCheck, UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BannerError, CampoInput, CampoSelect } from '@/app/presentation/components/compras/CompraUi';
import { useConsultaAdquirenteDian } from '@/app/hooks/facturacion/useConsultaAdquirenteDian';
import { TIPOS_DOCUMENTO_ADQUIRENTE_DIAN } from '@/app/utils/facturacion/adquirenteDian';
import type { Adquirente } from '@/app/types/facturacionServicios';

const TercerosCrudModal = lazy(() => import('@/app/presentation/pages/admin/components/TercerosCrudModal'));

const OPCIONES = TIPOS_DOCUMENTO_ADQUIRENTE_DIAN.map((t) => ({ valor: t.codigo, etiqueta: `${t.codigo} · ${t.nombre}` }));

export default function ConsultaAdquirenteDian({ onSeleccion }: { onSeleccion: (a: Adquirente) => void }): React.ReactElement {
  const c = useConsultaAdquirenteDian(onSeleccion);
  const r = c.resultado;
  const existente = r?.terceroExistente ?? null;

  return (
    <>
      {!c.abierto ? (
        <Button type="button" size="sm" variant="outline" onClick={() => c.setAbierto(true)}>
          <SearchCheck className="mr-1 h-4 w-4" />Consultar adquirente DIAN
        </Button>
      ) : (
        <section className="space-y-3 rounded-md border border-border bg-muted/30 p-3" aria-label="Consultar adquirente DIAN">
          <header className="flex items-center justify-between">
            <h4 className="text-sm font-semibold">Consultar adquirente DIAN</h4>
            <Button type="button" size="icon" variant="ghost" className="h-6 w-6" aria-label="Cerrar consulta" onClick={() => c.setAbierto(false)}><X className="h-4 w-4" /></Button>
          </header>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <CampoSelect etiqueta="Tipo de documento" valor={c.tipo} opciones={OPCIONES} onCambio={c.setTipo} deshabilitado={c.cargando} />
            <CampoInput etiqueta="Número de documento" valor={c.numero} onCambio={c.setNumero} placeholder={c.tipo === '31' ? 'NIT sin dígito de verificación' : 'Número'} deshabilitado={c.cargando} />
            <Button type="button" onClick={() => void c.consultar()} disabled={c.cargando || !c.numero.trim()}>
              {c.cargando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <SearchCheck className="mr-1 h-4 w-4" />}Consultar
            </Button>
          </div>
          <BannerError mensaje={c.error} />

          {r ? (
            <div className={`space-y-2 rounded-md border p-3 text-sm ${r.encontrado ? 'border-success/40 bg-success/5' : 'border-warning/40 bg-warning/5'}`}>
              <p className="flex items-center gap-2 font-medium">
                {r.encontrado ? <CheckCircle2 className="h-4 w-4 text-success" /> : null}
                {r.encontrado ? 'Datos encontrados en la DIAN' : 'La DIAN no tiene datos de este adquirente'}
                <span className="ml-auto rounded bg-background px-2 py-0.5 text-[11px] text-muted-foreground">{r.ambiente === 'PRODUCCION' ? 'Producción' : 'Habilitación'}</span>
              </p>
              {r.encontrado ? (
                <dl className="grid gap-1 sm:grid-cols-2">
                  <div><dt className="text-[11px] uppercase text-muted-foreground">Nombre o razón social</dt><dd>{r.nombre || '—'}</dd></div>
                  <div><dt className="text-[11px] uppercase text-muted-foreground">Correo de recepción</dt><dd className="break-all">{r.email || '—'}</dd></div>
                </dl>
              ) : <p className="text-xs text-muted-foreground">{r.mensaje || 'Puedes registrarlo manualmente.'}</p>}

              {existente ? (
                existente.activo ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-background p-2">
                    <span className="text-xs">Ya está en el catálogo: <strong>{existente.nombre}</strong> · {existente.documento}</span>
                    <Button type="button" size="sm" onClick={c.usarExistente}>Usar este adquirente</Button>
                  </div>
                ) : <p className="text-xs text-warning">El tercero existe en el catálogo pero está inactivo. Reactívalo en Terceros para facturarle.</p>
              ) : (
                <Button type="button" size="sm" onClick={c.registrar}>
                  <UserPlus className="mr-1 h-4 w-4" />{r.encontrado ? 'Confirmar y registrar en el catálogo' : 'Registrar manualmente'}
                </Button>
              )}
            </div>
          ) : null}

          {!r && c.error ? (
            <Button type="button" size="sm" variant="outline" onClick={c.registrar}><UserPlus className="mr-1 h-4 w-4" />Registrar manualmente</Button>
          ) : null}
          <p className="text-[11px] text-muted-foreground">Consulta el servicio oficial de la DIAN con la configuración DIAN activa. Solo para facturar; los datos no se guardan hasta registrar el tercero.</p>
        </section>
      )}

      {c.alta ? (
        <Suspense fallback={null}>
          <TercerosCrudModal open renderMode="editor" prefill={c.alta} onOpenChange={(v) => { if (!v) c.cerrarAlta(); }} onGuardado={c.terceroCreado} />
        </Suspense>
      ) : null}
    </>
  );
}
