import CatalogoTiemposSeguridadModal from './components/CatalogoTiemposSeguridadModal';
import SelectorTiempoSeguridad from './components/SelectorTiempoSeguridad';
import SeguridadAlertasAyudaModal from './components/SeguridadAlertasAyudaModal';
import { Activity, CircleHelp, Clock3, Loader2, Mail, RefreshCw, Save, ShieldAlert, ShieldOff, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useParametrizacionSeguridadAlertas } from './hooks/useParametrizacionSeguridadAlertas';
import { SIN_FLECHAS, EVENTOS_NEW_RELIC } from './hooks/parametrizacionSeguridadAlertasTipos';

/** Oculta las flechas (spinners) nativas de los campos numéricos. */

export default function ParametrizacionSeguridadAlertas() {
  const {
    cargar,
    grupos,
    agregarCorreo,
    agregarIp,
    guardar,
    tiemposOpen,
    setTiemposOpen,
    ayudaOpen,
    setAyudaOpen,
    setDirty,
    errorCarga,
    ventanas,
    setVentanas,
    config,
    setConfig,
    limites,
    setLimites,
    activos,
    setActivos,
    ips,
    setIps,
    ipNueva,
    setIpNueva,
    alertas,
    setAlertas,
    newRelic,
    setNewRelic,
    correoNuevo,
    setCorreoNuevo,
    cargando,
    guardando,
  } = useParametrizacionSeguridadAlertas();

  if (cargando && !config) {
    return (
      <div className="flex items-center justify-center gap-2 p-10 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Cargando parametrización…
      </div>
    );
  }
  if (!config || !alertas || !newRelic) return <div role="alert" className="space-y-3 p-6"><p>{errorCarga || 'No fue posible cargar la parametrización.'}</p><Button onClick={() => void cargar()}>Reintentar</Button></div>;

  const ocupado = cargando || guardando;
  const nr = config.estadoNewRelic;

  return (
    <div className="space-y-6 p-4" onChangeCapture={() => setDirty(true)}>
      <SeguridadAlertasAyudaModal open={ayudaOpen} onOpenChange={setAyudaOpen} />
      <CatalogoTiemposSeguridadModal open={tiemposOpen} onOpenChange={setTiemposOpen} onSaved={(items) => setConfig((prev) => prev ? { ...prev, catalogoTiempos: items } : prev)} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ShieldAlert className="h-5 w-5" /> Limitadores y alertas de seguridad
          </h2>
          <p className="text-sm text-muted-foreground">
            Los cambios rigen de inmediato en el servidor y cada modificación queda en la auditoría.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setAyudaOpen(true)}><CircleHelp className="mr-2 h-4 w-4" />Ayuda</Button>
          <Button type="button" variant="outline" disabled={ocupado} onClick={() => setTiemposOpen(true)}><Clock3 className="mr-2 h-4 w-4" />Parametrizar tiempos</Button>
          <Button variant="outline" onClick={() => void cargar()} disabled={ocupado}>
            <RefreshCw className="mr-2 h-4 w-4" /> Recargar
          </Button>
          <Button onClick={() => void guardar()} disabled={ocupado}>
            {guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Guardar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Limitadores de tráfico</CardTitle>
          <CardDescription>
            Activa o desactiva cada limitador y define el máximo de peticiones dentro de su ventana. Un limitador desactivado no bloquea a nadie. Sin tope y ventana guardados no se aplica ningún límite.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {grupos.map(([grupo, items]) => (
            <div key={grupo} className="space-y-3">
              <h3 className="text-sm font-semibold">{grupo}</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((l) => (
                  <div key={l.clave} className="space-y-2">
                    <Label htmlFor={`lim-${l.clave}`} className="flex items-center gap-2">
                      <Switch
                        checked={activos[l.clave] ?? false}
                        disabled={ocupado}
                        aria-label={`Activar ${l.etiqueta}`}
                        onCheckedChange={(valor) => { setDirty(true); setActivos((prev) => ({ ...prev, [l.clave]: valor })); }}
                      />
                      {l.etiqueta}
                      {l.personalizado && <Badge variant="secondary">Parametrizado</Badge>}
                      {!activos[l.clave] && <Badge variant="outline">Sin límite</Badge>}
                    </Label>
                    <Input
                      id={`lim-${l.clave}`}
                      type="number"
                      className={SIN_FLECHAS}
                      min={config.limites.minimo}
                      max={config.limites.maximo}
                      disabled={ocupado || !activos[l.clave]}
                      value={limites[l.clave] ?? ''}
                      onChange={(e) => setLimites((prev) => ({ ...prev, [l.clave]: e.target.value }))}
                    />
                    <Label htmlFor={'ventana-' + l.clave}>Ventana de tiempo</Label>
                    <SelectorTiempoSeguridad id={'ventana-' + l.clave} disabled={ocupado || !activos[l.clave]} value={ventanas[l.clave] ?? ''} opciones={config.catalogoTiempos || []} onChange={(value) => { setDirty(true); setVentanas((prev) => ({ ...prev, [l.clave]: value })); }} />
                    <p className="text-xs text-muted-foreground">Solo se activa con tope y ventana parametrizados.</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldOff className="h-4 w-4" /> IP sin límite
          </CardTitle>
          <CardDescription>
            Estas IP no se cuentan ni se bloquean en ningún limitador. Úsalo solo para redes de confianza (oficina, monitoreo).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              id="ip-excluida"
              placeholder="181.50.10.20"
              disabled={ocupado}
              value={ipNueva}
              onChange={(e) => setIpNueva(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  agregarIp();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={agregarIp} disabled={ocupado}>
              Agregar
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ips.length === 0 && <p className="text-xs text-muted-foreground">Ninguna IP excluida.</p>}
            {ips.map((ip) => (
              <Badge key={ip} variant="secondary" className="gap-1">
                {ip}
                <button
                  type="button"
                  aria-label={`Quitar ${ip}`}
                  disabled={ocupado}
                  onClick={() => setIps(ips.filter((i) => i !== ip))}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4" /> Alertas por correo
          </CardTitle>
          <CardDescription>
            Se avisa cuando una IP o un usuario acumula respuestas 401/403 dentro de la ventana.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-3">
            <Switch
              id="alertas-activo"
              checked={alertas.activo}
              disabled={ocupado}
              onCheckedChange={(activo) => setAlertas({ ...alertas, activo })}
            />
            <Label htmlFor="alertas-activo">Alertas activas</Label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {([
              ['umbral', 'Rechazos para alertar', 1, 1000],
              ['ventanaMinutos', 'Ventana de tiempo', 1, 1440],
              ['cooldownMinutos', 'Tiempo entre alertas', 1, 10080],
            ] as const).map(([campo, etiqueta, min, max]) => (
              <div key={campo} className="space-y-2">
                <Label htmlFor={`al-${campo}`}>{etiqueta}</Label>
                {campo === 'umbral' ? (<Input
                  id={`al-${campo}`}
                  type="number"
                  className={SIN_FLECHAS}
                  min={min}
                  max={max}
                  disabled={ocupado}
                  value={alertas[campo]}
                  onChange={(e) => setAlertas({ ...alertas, [campo]: Number(e.target.value) })}
                />) : (<SelectorTiempoSeguridad id={`al-${campo}`} value={String(alertas[campo])} opciones={config.catalogoTiempos || []} permitirVacio={false} maximo={campo === 'cooldownMinutos' ? 10080 : 1440} disabled={ocupado} onChange={(value) => { setDirty(true); setAlertas((prev) => prev ? { ...prev, [campo]: Number(value) } : prev); }} />)}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="al-correo">Correos que reciben la alerta</Label>
            <div className="flex gap-2">
              <Input
                id="al-correo"
                type="email"
                placeholder="seguridad@empresa.com"
                disabled={ocupado}
                value={correoNuevo}
                onChange={(e) => setCorreoNuevo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    agregarCorreo();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={agregarCorreo} disabled={ocupado}>
                Agregar
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {alertas.correos.length === 0 && (
                <p className="text-xs text-muted-foreground">Sin destinatarios: las alertas solo quedan en el registro del servidor.</p>
              )}
              {alertas.correos.map((correo) => (
                <Badge key={correo} variant="secondary" className="gap-1">
                  {correo}
                  <button
                    type="button"
                    aria-label={`Quitar ${correo}`}
                    disabled={ocupado}
                    onClick={() => setAlertas({ ...alertas, correos: alertas.correos.filter((c) => c !== correo) })}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4" /> New Relic
            <Badge variant={nr.conectado ? 'default' : 'destructive'}>
              {!nr.habilitado ? 'Desactivado' : nr.conectado ? 'Conectado' : 'Sin conexión'}
            </Badge>
          </CardTitle>
          <CardDescription>
            Eventos que se envían a New Relic{nr.aplicacion ? ` (aplicación ${nr.aplicacion})` : ''}. No incluyen tokens, cookies ni cuerpos de petición.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {EVENTOS_NEW_RELIC.map(({ clave, titulo, detalle, evento }) => (
            <div key={clave} className="flex items-start gap-3">
              <Switch
                id={`nr-${clave}`}
                checked={newRelic[clave]}
                disabled={ocupado}
                onCheckedChange={(valor) => setNewRelic({ ...newRelic, [clave]: valor })}
              />
              <div className="space-y-0.5">
                <Label htmlFor={`nr-${clave}`}>{titulo}</Label>
                <p className="text-xs text-muted-foreground">{detalle}</p>
                <code className="text-xs text-muted-foreground">
                  SELECT count(*) FROM {evento} SINCE 1 day ago
                </code>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );

}
