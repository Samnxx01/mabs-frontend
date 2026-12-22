import { useState } from 'react';
import { useCatalogoTipoPago } from '@/app/hooks/membresia/useCatalogoTipoPago';
import { Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBeneficioPipelineA } from '@/app/hooks/useBeneficioPipelineA';
import EvaluacionExistentesBeneficio from './EvaluacionExistentesBeneficio';
import CatalogoBeneficioDialog from './CatalogoBeneficioDialog';
import BeneficiosOtorgadosDialog from './BeneficiosOtorgadosDialog';
import AyudaSecciones from '@/app/presentation/components/common/AyudaSecciones';
import { AYUDA_BENEFICIO } from './ayudaBeneficio';
export default function BeneficioPipelineAModal() {
  const [open, setOpen] = useState(false);
  const { vista, verPipeline, form, catalogos, completo, loading, busy, dirty, configurado, error, lectura, porActivar, resultado, cambiar, alternar, guardar, consultarExistentes, confirmar, cancelarLectura, refrescarCatalogos, recargar } = useBeneficioPipelineA(open);
  const { beneficios, cargando, error: errorTipos, recargar: reintentar } = useCatalogoTipoPago(open);
  const [seleccion, setSeleccion] = useState('');
  const compatibles = beneficios.filter(tipo => tipo.disponible && tipo.duracion === form.duracionHoras);
  const actual = compatibles.find(tipo => tipo.codigo === seleccion) ?? compatibles[0];
  const nombreVista = catalogos.pipelines.find(p => p.id === vista)?.nombre || 'PIPELINE_A';
  const efectosVista = catalogos.efectos.filter(e => (e.pipeline || 'PIPELINE_A') === nombreVista);
  // Lo marcado en otro pipeline también se valida: se nombra para que no quede oculto.
  const otrosMarcados = catalogos.efectos.filter(e => form.efectos.includes(e.codigo) && !efectosVista.includes(e))
    .map(e => e.codigo === 'META_VENTAS' ? `${e.label}: más de $${Number(form.montoMinimoVentas || 0).toLocaleString('es-CO')}` : e.label);
  return <>
    <Button type="button" variant="outline" className="gap-2" onClick={() => setOpen(true)}><Gift className="h-4 w-4" />Beneficio</Button>
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto" ayuda={<AyudaSecciones secciones={AYUDA_BENEFICIO} />}>
        <DialogHeader><DialogTitle>Beneficio de membresía · Pipeline A</DialogTitle><DialogDescription>Activa membresías caducadas al cumplir una meta de referidos y, si se marca, de ventas. Esta activación no realiza cobros ni genera comisiones.</DialogDescription></DialogHeader>
        <div className="flex flex-wrap justify-end gap-2"><BeneficiosOtorgadosDialog disabled={busy} />{(['condiciones', 'efectos'] as const).map(catalogo =>
          <CatalogoBeneficioDialog key={catalogo} catalogo={catalogo} disabled={busy} onCambio={() => void refrescarCatalogos()} />)}</div>
        {loading ? <p role="status">Cargando beneficio...</p> : error ? <p role="alert">{error}</p> : <fieldset disabled={busy} className="space-y-4">
          <label className="flex items-center gap-2"><Checkbox checked={form.activo} onCheckedChange={v => cambiar('activo', v === true)} />Beneficio habilitado</label>
          <div className="space-y-2"><Label htmlFor="beneficio-pipeline">Pipeline del catálogo</Label><Select value={vista} onValueChange={verPipeline} disabled={busy}><SelectTrigger id="beneficio-pipeline"><SelectValue placeholder="Selecciona un pipeline" /></SelectTrigger><SelectContent>{catalogos.pipelines.map(p => <SelectItem key={p.id} value={p.id}>{p.nombre} · {p.label}</SelectItem>)}</SelectContent></Select>{!catalogos.pipelines.length && <p role="alert" className="text-sm">No llegaron pipelines del backend. Reinícialo y pulsa Recargar.</p>}</div>
          <div className="space-y-2"><Label htmlFor="beneficio-nombre">Nombre</Label><Input id="beneficio-nombre" maxLength={120} value={form.nombre} onChange={e => cambiar('nombre', e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="beneficio-meta">Meta de usuarios distintos</Label><Input id="beneficio-meta" type="number" min={1} max={500} step={1} value={form.meta} onChange={e => cambiar('meta', Number(e.target.value))} /></div>
            <div className="space-y-2"><Label htmlFor="beneficio-alcance">Referidor directo (nivel)</Label><Select value={form.alcance} onValueChange={v => cambiar('alcance', v)} disabled={busy}><SelectTrigger id="beneficio-alcance"><SelectValue placeholder="Selecciona un nivel" /></SelectTrigger><SelectContent>{catalogos.niveles.map(nivel => <SelectItem key={nivel.id} value={nivel.id}>{nivel.nombre}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Gen1 cuenta los referidos que el usuario insertó; los niveles siguientes cuentan los de esa generación.</p></div>
            <div className="space-y-2">
              <Label htmlFor="beneficio-vigencia">Tipo de pago</Label>
              <Select value={actual?.codigo ?? ''} disabled={busy || cargando || !beneficios.length} onValueChange={codigo => {
                const tipo = beneficios.find(t => t.codigo === codigo && t.disponible);
                if (tipo) { setSeleccion(codigo); cambiar('duracionHoras', tipo.duracion); }
              }}>
                <SelectTrigger id="beneficio-vigencia"><SelectValue placeholder={cargando ? 'Cargando catálogo…' : 'Selecciona un tipo de pago'} /></SelectTrigger>
                <SelectContent>{beneficios.map(tipo =>
                  <SelectItem key={tipo.codigo} value={tipo.codigo} disabled={!tipo.disponible}>{tipo.etiqueta}</SelectItem>
                )}</SelectContent>
              </Select>
              {errorTipos ? <div role="alert" className="text-sm">{errorTipos} <Button type="button" variant="outline" size="sm" onClick={reintentar}>Reintentar</Button></div>
                : !cargando && <p className="text-xs text-muted-foreground">{!beneficios.some(t => t.disponible)
                  ? 'No hay tipos de pago activos con vigencia entre 30 minutos y 10 años.'
                  : actual ? 'El beneficio usa la duración del tipo de pago sin generar un cobro.'
                  : 'La vigencia actual no aparece en el catálogo. Elige un tipo de pago para guardar.'}</p>}
            </div>
          </div>
          <div role="group" aria-label="Condiciones de los referidos" className="space-y-2"><p className="text-sm font-medium">Usuarios que cuentan (deben cumplir todas las marcadas)</p>{catalogos.condiciones.map(condicion => <label key={condicion.codigo} className="flex items-center gap-2 text-sm"><Checkbox checked={form.condiciones.includes(condicion.codigo)} onCheckedChange={v => alternar('condiciones', condicion.codigo, v === true)} />{condicion.label}</label>)}{!catalogos.condiciones.length && <p role="alert" className="text-sm">El catálogo de condiciones está vacío; se siembra al reiniciar el backend.</p>}</div>
          <div role="group" aria-label="Efectos del beneficio" className="space-y-2"><p className="text-sm font-medium">Efectos del beneficio · {nombreVista}</p>{nombreVista === 'PIPELINE_B' && <p className="text-xs text-muted-foreground">La meta de referidos del Pipeline A se exige siempre; lo que marques aquí se valida además.</p>}{efectosVista.map(efecto => <div key={efecto.codigo} className="space-y-2"><label className="flex items-start gap-2 text-sm"><Checkbox checked={form.efectos.includes(efecto.codigo)} onCheckedChange={v => alternar('efectos', efecto.codigo, v === true)} /><span>{efecto.label}{efecto.descripcion && <span className="block text-xs text-muted-foreground">{efecto.descripcion}</span>}</span></label>{efecto.codigo === 'REPETIR_AL_VENCER' && form.efectos.includes(efecto.codigo) && <div className="ml-6 space-y-1 sm:max-w-xs"><Label htmlFor="beneficio-renovaciones">Máximo de renovaciones por usuario</Label><Input id="beneficio-renovaciones" type="number" min={1} max={1000} step={1} placeholder="Sin límite" value={form.maxRenovaciones ?? ''} onChange={e => cambiar('maxRenovaciones', e.target.value === '' ? null : Number(e.target.value))} /><p className="text-xs text-muted-foreground">No cuenta la primera activación: con 2, puede recibirlo 3 veces en total. Vacío es sin límite.</p></div>}{efecto.codigo === 'META_VENTAS' && form.efectos.includes(efecto.codigo) && <div className="ml-6 space-y-1 sm:max-w-md"><Label htmlFor="beneficio-ventas">Debe haber vendido más de (COP)</Label><Input id="beneficio-ventas" type="number" min={1} step={1} onWheel={e => e.currentTarget.blur()} value={form.montoMinimoVentas ?? ''} onChange={e => cambiar('montoMinimoVentas', e.target.value === '' ? null : Number(e.target.value))} /><p className="text-xs text-muted-foreground">Suma productos, servicios y cursos vendidos por su enlace con pago aprobado, incluidas sus propias compras. Cuenta desde la activación de la regla, o todo el historial si cuentan los ya vinculados. Con la membresía inactiva solo puede generar enlaces si una política del Pipeline B lo permite.</p></div>}</div>)}{!catalogos.efectos.length && <p role="alert" className="text-sm">El catálogo de efectos está vacío; se siembra al reiniciar el backend.</p>}{catalogos.efectos.length > 0 && !efectosVista.length && <p className="text-sm">Este pipeline no tiene efectos en este beneficio.</p>}{otrosMarcados.length > 0 && <p className="text-xs text-muted-foreground">También se valida, desde el otro pipeline: {otrosMarcados.join('; ')}.</p>}</div>
          <p className="text-xs text-muted-foreground">Solo aplica a cuentas activas y verificadas con una membresía caducada. No sustituye una membresía vigente ni activa las que un administrador bloqueó. Las compras reales de los referidos conservan sus reglas de comisión.</p>
          <EvaluacionExistentesBeneficio bloqueado={busy || dirty || !configurado || !form.activo} busy={busy} lectura={lectura}
            porActivar={porActivar} resultado={resultado} onConsultar={consultarExistentes} onConfirmar={confirmar} onCancelar={cancelarLectura} />
        </fieldset>}
        <DialogFooter><Button variant="outline" disabled={busy || loading} onClick={recargar}>Recargar</Button><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cerrar</Button><Button disabled={loading || busy || Boolean(error) || !completo || cargando || !actual} onClick={() => void guardar()}>{busy ? 'Procesando...' : 'Guardar beneficio'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
