/**
 * Diálogo «Consultar resoluciones DIAN» (GetNumberingRange): elige Producción o QA, consulta con la Configuración DIAN
 * activa y permite seleccionar qué resoluciones importar. Sin lógica: estado y acciones vienen de `useResolucionesDian`.
 * La clave técnica nunca llega al navegador: solo se indica si la DIAN la entregó.
 * EN: "Query DIAN resolutions" dialog (presentational).
 */
import { Download, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TIPOS_DOCUMENTO_DIAN } from '@/app/services/compras/dianConfigService';
import { useResolucionesDian } from '@/app/hooks/compras/useResolucionesDian';
import { AMBIENTES_CONSULTA_DIAN, type AmbienteDian } from '@/app/utils/compras/seleccionResolucionesDian';
import { BannerError, BannerInfo } from './CompraUi';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import { AYUDA_FLUJOS_DIAN } from '@/app/utils/dian/flujosConsultaDian';

const AYUDA = AYUDA_FLUJOS_DIAN.resoluciones;

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  /** Ambiente de la Configuración DIAN activa (valor inicial del selector). */
  ambienteConfiguracion: AmbienteDian;
}

export default function ResolucionesDianDialog({ abierto, onCerrar, ambienteConfiguracion }: Props): React.ReactElement {
  const d = useResolucionesDian(ambienteConfiguracion);
  const rangos = d.consulta?.rangos ?? [];
  const ocupado = d.consultando || d.importando;
  return (
    <Dialog open={abierto} onOpenChange={(v) => { if (!v) onCerrar(); }}>
      <DialogContent className="max-w-5xl bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Search className="h-5 w-5" />Consultar resoluciones DIAN</DialogTitle>
          <DialogDescription>
            Usa la Configuración DIAN activa: NIT del emisor, proveedor tecnológico, Software ID y certificado. Las resoluciones
            importadas quedan inactivas y sin secuencia enlazada; actívelas y enlace su secuencia antes de emitir.
          </DialogDescription>
        </DialogHeader>
        <ModuleHelpButton id="ayuda-resoluciones-dian" title={AYUDA.titulo} description={AYUDA.descripcion} details={[...AYUDA.pasos]} />

        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-sm">
            <span className="block">Ambiente</span>
            <select aria-label="Ambiente DIAN" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={d.ambiente} disabled={ocupado} onChange={(e) => d.elegirAmbiente(e.target.value === 'HABILITACION' ? 'HABILITACION' : 'PRODUCCION')}>
              {AMBIENTES_CONSULTA_DIAN.map((a) => <option key={a.valor} value={a.valor}>{a.etiqueta}</option>)}
            </select>
          </label>
          <Button disabled={ocupado} onClick={() => void d.consultar()}>
            {d.consultando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            {d.consultando ? 'Consultando…' : 'Consultar'}
          </Button>
        </div>

        <BannerError mensaje={d.error?.message} />
        <BannerInfo tipo="warning" mensaje={d.consulta?.aviso} />
        <BannerInfo mensaje={d.exito} />

        {d.consulta ? (
          rangos.length ? (
            <div className="max-h-[50vh] overflow-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left">
                  <tr>
                    <th className="p-2"><input type="checkbox" aria-label="Seleccionar todas" disabled={!d.consulta.importable || ocupado} onChange={d.alternarTodos} checked={d.todosMarcados} /></th>
                    <th className="p-2">Tipo de documento</th>
                    <th className="p-2">Resolución</th>
                    <th className="p-2">Prefijo</th>
                    <th className="p-2">Desde</th>
                    <th className="p-2">Hasta</th>
                    <th className="p-2">Fecha resolución</th>
                    <th className="p-2">Vigencia</th>
                    <th className="p-2">Clave técnica</th>
                    <th className="p-2">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {rangos.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="p-2"><input type="checkbox" aria-label={`Seleccionar ${r.prefijo} ${r.numeroResolucion}`} disabled={r.yaRegistrada || !d.consulta?.importable || ocupado} checked={Boolean(d.seleccion[r.id]?.marcado)} onChange={() => d.alternar(r)} /></td>
                      <td className="p-2">
                        <select aria-label="Tipo de documento" className="h-8 rounded-md border border-input bg-background px-1 text-xs" disabled={r.yaRegistrada || ocupado} value={r.yaRegistrada ? (r.registradaComo ?? '') : (d.seleccion[r.id]?.tipoDocumento ?? 'FACTURA_VENTA')} onChange={(e) => d.cambiarTipo(r.id, e.target.value)}>
                          {r.yaRegistrada && !r.registradaComo ? <option value="">—</option> : null}
                          {TIPOS_DOCUMENTO_DIAN.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </td>
                      <td className="p-2">{r.numeroResolucion}</td>
                      <td className="p-2">{r.prefijo || '—'}</td>
                      <td className="p-2">{r.rangoDesde}</td>
                      <td className="p-2">{r.rangoHasta}</td>
                      <td className="p-2">{r.fechaResolucion || '—'}</td>
                      <td className="p-2">{r.vigenciaDesde} a {r.vigenciaHasta}</td>
                      <td className="p-2">{r.claveTecnicaDisponible ? 'Disponible' : 'No aplica'}</td>
                      <td className="p-2">{r.yaRegistrada ? 'Ya registrada' : 'Nueva'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-muted-foreground">La DIAN no devolvió resoluciones para este software en {d.consulta.ambiente === 'PRODUCCION' ? 'Producción' : 'QA (habilitación)'}.</p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={d.importando} onClick={onCerrar}>Cerrar</Button>
          <Button disabled={!d.consulta?.importable || !d.cantidadSeleccionada || ocupado} onClick={() => void d.importar()}>
            {d.importando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            {d.importando ? 'Importando…' : `Importar seleccionadas (${d.cantidadSeleccionada})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
