/**
 * Sección «Evidencias» del detalle de la devolución: lista de archivos (ver / quitar) y carga de PNG, JPG o PDF.
 * Sin lógica: todo llega del hook `useEvidenciasDevolucion` y del modelo de vista de la devolución.
 * EN: Purchase-return evidence section (presentational).
 */
import { Eye, FileText, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { EvidenciaDevolucionVista } from '@/app/services/compras/devolucionCompraService';
import { ACCEPT_EVIDENCIA, MAX_EVIDENCIAS } from '@/app/utils/compras/evidenciaDevolucion';
import { BannerError, BannerInfo } from './CompraUi';

interface Props {
  evidencias: EvidenciaDevolucionVista[];
  editable: boolean;
  procesando: string | null;
  error?: string | null;
  mensaje?: string;
  onAdjuntar: (archivo: File | null) => void;
  onVer: (id: string) => void;
  onQuitar: (id: string) => void;
}

export function EvidenciasDevolucionView(p: Props): React.ReactElement {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Evidencias ({p.evidencias.length}/{MAX_EVIDENCIAS})</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">Fotos PNG/JPG o PDF de hasta 5 MB. Se adjuntan mientras la devolución está en borrador; si el motivo exige evidencia, adjúntela antes de enviar.</p>
        <BannerError mensaje={p.error} />
        <BannerInfo mensaje={p.mensaje} />
        {p.evidencias.length ? (
          <ul className="space-y-2">
            {p.evidencias.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm">
                {e.esPdf ? <FileText className="h-4 w-4 shrink-0" /> : <ImageIcon className="h-4 w-4 shrink-0" />}
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{e.nombre}</span><span className="text-xs text-muted-foreground">{e.tamanoTexto} · {e.fechaTexto}{e.cargadoPor ? ` · por ${e.cargadoPor}` : ''}</span></span>
                <Button type="button" size="sm" variant="outline" onClick={() => p.onVer(e.id)}><Eye className="mr-1 h-4 w-4" />Ver</Button>
                {p.editable ? <Button type="button" size="sm" variant="outline" disabled={p.procesando === e.id} onClick={() => p.onQuitar(e.id)}><Trash2 className="mr-1 h-4 w-4" />Quitar</Button> : null}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">Sin evidencias adjuntas.</p>}
        {p.editable && p.evidencias.length < MAX_EVIDENCIAS ? (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 py-2 text-sm hover:border-primary">
            <Upload className="h-4 w-4" />{p.procesando === 'adjuntar' ? 'Subiendo…' : 'Adjuntar evidencia (PNG, JPG o PDF)'}
            <input
              type="file" className="hidden" accept={ACCEPT_EVIDENCIA} disabled={p.procesando === 'adjuntar'}
              onChange={(ev) => { p.onAdjuntar(ev.target.files?.[0] ?? null); ev.target.value = ''; }}
            />
          </label>
        ) : null}
      </CardContent>
    </Card>
  );
}
