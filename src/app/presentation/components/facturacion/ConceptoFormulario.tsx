/** Formulario de concepto de facturación. El borrador es estado de presentación; la validación vive en utils. */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useCatalogosConcepto } from '@/app/hooks/facturacion/useCatalogosConcepto';
import { BannerError, Campo, CampoCheck, CampoInput, CampoSelect, ListaMensajes, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { borradorDeConcepto, erroresConcepto, LIMITES_CONCEPTO, TRATAMIENTOS_IVA } from '@/app/utils/facturacionServicios';
import type { BorradorConcepto, ConceptoFacturacion, TratamientoIva } from '@/app/types/facturacionServicios';

interface Props {
  concepto: ConceptoFacturacion | null;
  guardando: boolean;
  onGuardar: (id: string | null, borrador: BorradorConcepto) => Promise<boolean>;
  onCerrar: () => void;
}

export default function ConceptoFormulario({ concepto, guardando, onGuardar, onCerrar }: Props): React.ReactElement {
  const catalogos = useCatalogosConcepto();
  const [b, setB] = useState(() => borradorDeConcepto(concepto));
  const [errores, setErrores] = useState<string[]>([]);
  const poner = (cambios: Partial<BorradorConcepto>): void => setB((x) => ({ ...x, ...cambios }));
  const alternarRegla = (codigo: string, marcada: boolean): void =>
    poner({ reglasContables: marcada ? [...b.reglasContables, codigo] : b.reglasContables.filter((c) => c !== codigo) });
  const enviar = (): void => {
    const encontrados = erroresConcepto(b);
    setErrores(encontrados);
    if (encontrados.length === 0) void onGuardar(concepto?.id ?? null, b).then((ok) => { if (ok) onCerrar(); });
  };
  // Reglas ya asignadas que no están entre las activas: se muestran para poder quitarlas.
  const huerfanas = catalogos.cargando ? [] : b.reglasContables.filter((c) => !catalogos.reglas.some((r) => r.codigo === c));

  return (
    <div className="space-y-3 rounded-md border border-border p-4">
      <h2 className="font-semibold">{concepto ? `Editar ${concepto.codigo}` : 'Nuevo concepto'}</h2>
      <BannerError mensaje={catalogos.error} />
      <div className="grid gap-3 md:grid-cols-2">
        <CampoInput etiqueta="Código *" valor={b.codigo} deshabilitado={concepto !== null} ayuda={concepto ? 'El código no se modifica.' : undefined} onCambio={(v) => poner({ codigo: v.toUpperCase() })} />
        <CampoInput etiqueta="Nombre *" valor={b.nombre} onCambio={(v) => poner({ nombre: v })} />
        <Campo etiqueta="Descripción">
          <Textarea rows={3} maxLength={LIMITES_CONCEPTO.descripcion} value={b.descripcion} onChange={(e) => poner({ descripcion: e.target.value })} />
        </Campo>
        <CampoInput etiqueta="Precio de referencia" tipo="number" valor={b.precioReferencia} onCambio={(v) => poner({ precioReferencia: v })} ayuda="Opcional. Solo precarga el valor de la línea." />
        <CampoSelect etiqueta="Tratamiento de IVA" valor={b.tratamientoIva} opciones={TRATAMIENTOS_IVA} onCambio={(v) => poner({ tratamientoIva: (v || 'SIN_DEFINIR') as TratamientoIva })} />
        <CampoSelect etiqueta="Unidad de medida" valor={b.unidadMedidaId} opciones={catalogos.unidades} onCambio={(v) => poner({ unidadMedidaId: v })} />
        <CampoInput etiqueta="Código de unidad DIAN" valor={b.codigoUnidadDian} onCambio={(v) => poner({ codigoUnidadDian: v })} ayuda="Por defecto 94 (unidad)." />
      </div>
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">Reglas contables{b.tratamientoIva === 'GRAVADO' ? ' *' : ''}</legend>
        {catalogos.cargando ? <SkeletonFilas filas={2} /> : null}
        {!catalogos.cargando && catalogos.reglas.length === 0 ? <p className="text-sm text-muted-foreground">No hay reglas contables activas.</p> : null}
        <div className="grid max-h-48 gap-1 overflow-y-auto md:grid-cols-2">
          {catalogos.reglas.map((r) => (
            <CampoCheck key={r.codigo} etiqueta={`${r.codigo} · ${r.nombre}`} valor={b.reglasContables.includes(r.codigo)} onCambio={(m) => alternarRegla(r.codigo, m)} />
          ))}
          {huerfanas.map((codigo) => (
            <CampoCheck key={codigo} etiqueta={`${codigo} (no activa)`} valor onCambio={(m) => alternarRegla(codigo, m)} />
          ))}
        </div>
      </fieldset>
      <ListaMensajes mensajes={errores} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
        <Button type="button" onClick={enviar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </div>
  );
}
