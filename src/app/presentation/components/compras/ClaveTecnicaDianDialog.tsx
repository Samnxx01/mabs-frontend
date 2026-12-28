/**
 * Diálogo «Consultar clave técnica DIAN»: resoluciones de producción con prefijo DIST (factura electrónica) y DS (documento
 * soporte), el estado de su clave técnica y la acción de guardarla. Sin lógica: estado y acciones vienen de `useClaveTecnicaDian`.
 * La clave nunca llega al navegador.
 * EN: "Query DIAN technical key" dialog (presentational).
 */
import { KeyRound, Loader2, Save, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import { useClaveTecnicaDian } from '@/app/hooks/compras/useClaveTecnicaDian';
import { AYUDA_FLUJOS_DIAN, ETIQUETA_ESTADO_CLAVE, etiquetaPrefijo } from '@/app/utils/dian/flujosConsultaDian';
import { BannerError, BannerInfo } from './CompraUi';

interface Props {
  abierto: boolean;
  onCerrar: () => void;
}

const AYUDA = AYUDA_FLUJOS_DIAN.claveTecnica;

export default function ClaveTecnicaDianDialog({ abierto, onCerrar }: Props): React.ReactElement {
  const d = useClaveTecnicaDian();
  const ocupado = d.consultando || d.guardando !== null;
  return (
    <Dialog open={abierto} onOpenChange={(v) => { if (!v) onCerrar(); }}>
      <DialogContent className="max-w-4xl bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5" />Consultar clave técnica DIAN</DialogTitle>
          <DialogDescription>Producción · prefijos DIST (factura electrónica) y DS (documento soporte), con la Configuración DIAN activa.</DialogDescription>
        </DialogHeader>
        <ModuleHelpButton id="ayuda-clave-tecnica-dian" title={AYUDA.titulo} description={AYUDA.descripcion} details={[...AYUDA.pasos]} />

        <Button className="w-fit" disabled={ocupado} onClick={() => void d.consultar()}>
          {d.consultando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          {d.consultando ? 'Consultando…' : 'Consultar en la DIAN'}
        </Button>

        <BannerError mensaje={d.error?.message} />
        <BannerInfo tipo="warning" mensaje={d.consulta?.aviso} />
        <BannerInfo mensaje={d.exito} />

        {d.consulta ? (
          d.consulta.rangos.length ? (
            <div className="max-h-[50vh] overflow-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left">
                  <tr>
                    <th className="p-2">Prefijo</th><th className="p-2">Tipo</th><th className="p-2">Resolución</th><th className="p-2">Rango</th>
                    <th className="p-2">Vigencia</th><th className="p-2">Clave técnica</th><th className="p-2" />
                  </tr>
                </thead>
                <tbody>
                  {d.consulta.rangos.map((r) => (
                    <tr key={r.clave} className="border-t">
                      <td className="p-2 font-semibold">{r.prefijo}</td>
                      <td className="p-2">{etiquetaPrefijo(r.prefijo)}{r.registradaComo.length ? <span className="block text-xs text-muted-foreground">Registrada como {r.registradaComo.join(', ')}</span> : null}</td>
                      <td className="p-2">{r.numeroResolucion}</td>
                      <td className="p-2">{r.rangoDesde} – {r.rangoHasta}</td>
                      <td className="p-2">{r.vigenciaDesde} a {r.vigenciaHasta}</td>
                      <td className="p-2">{ETIQUETA_ESTADO_CLAVE[r.estado]}</td>
                      <td className="p-2">
                        {r.estado === 'PENDIENTE' ? (
                          <Button size="sm" disabled={!d.consulta?.guardable || ocupado} onClick={() => void d.guardar(r)}>
                            {d.guardando === r.clave ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                            Guardar clave técnica
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-muted-foreground">La DIAN no devolvió resoluciones con prefijo {d.consulta.prefijos.join(' ni ')} para este software en producción.</p>
        ) : null}

        <div className="flex justify-end"><Button variant="outline" disabled={d.guardando !== null} onClick={onCerrar}>Cerrar</Button></div>
      </DialogContent>
    </Dialog>
  );
}
