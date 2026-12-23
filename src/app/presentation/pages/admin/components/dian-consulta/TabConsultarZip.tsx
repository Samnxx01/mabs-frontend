/** Formulario independiente para consultar el identificador devuelto por DIAN. */
import { Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RespuestaJson } from './RespuestaJson';
import { useTabConsultarZip } from './hooks/useTabConsultarZip';
import { BotonAyudaDian, ReglasDianConAyuda } from '@/app/presentation/components/dian/AyudaDian';
import { ayudaCodigoRespuestaDian, codigoRespuestaDeRaw, reglasDeRaw } from '@/app/utils/ayudaDian';
export function TabConsultarZip() {
  const { zipKey, cambiarZipKey, loading, resultado, error, consultar } = useTabConsultarZip();
  const codigo = resultado ? codigoRespuestaDeRaw(resultado.data.raw) : null;
  return <div className="space-y-4">
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); void consultar(); }}>
      <Label htmlFor="dian-zipkey">ZipKey del envio</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id="dian-zipkey" value={zipKey} onChange={e => cambiarZipKey(e.target.value)}
          placeholder="Pega aqui el ZipKey recibido de la DIAN" className="font-mono" disabled={loading} />
        <Button type="submit" disabled={loading || !zipKey.trim()}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          {loading ? 'Consultando...' : 'Consultar ZipKey'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Encontraras el ZipKey en Ver detalle del historial del envio. Consultarlo no vuelve a enviar la factura.</p>
    </form>
    {error && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
    {resultado && <div aria-live="polite" className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-semibold">Resultado de la consulta del envio</p>
      <div className="flex items-center gap-2 text-sm">
        {codigo ? <span className="font-mono text-xs text-muted-foreground">StatusCode {codigo}</span> : null}
        <span>{resultado.data.status || 'La DIAN no devolvio una descripcion del estado.'}</span>
        <BotonAyudaDian ayuda={ayudaCodigoRespuestaDian(codigo)} etiqueta="Ayuda del código de respuesta" />
      </div>
      <ReglasDianConAyuda fuente={reglasDeRaw(resultado.data.raw) ?? resultado.data.errores ?? []} />
      <RespuestaJson data={resultado.data.raw ?? resultado.data} label="Respuesta completa DIAN" />
    </div>}
  </div>;
}
