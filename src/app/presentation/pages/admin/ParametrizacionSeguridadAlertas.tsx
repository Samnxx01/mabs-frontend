import CatalogoTiemposSeguridadModal from './components/CatalogoTiemposSeguridadModal';
import SelectorTiempoSeguridad from './components/SelectorTiempoSeguridad';
import SeguridadAlertasAyudaModal from './components/SeguridadAlertasAyudaModal';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Activity, CircleHelp, Clock3, Loader2, Mail, RefreshCw, Save, ShieldAlert, ShieldOff, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  seguridadAlertasService,
  type AlertasConfig,
  type NewRelicConfig,
  type SeguridadAlertasConfig,
} from '@/app/services/seguridadAlertasService';

/** Oculta las flechas (spinners) nativas de los campos numéricos. */
const SIN_FLECHAS = '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';
const IP_RE = /^(?:(?:d{1,3}.){3}d{1,3}|[0-9a-fA-F:]+:[0-9a-fA-F:]*)$/;
const CORREO_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

const EVENTOS_NEW_RELIC: Array<{ clave: keyof NewRelicConfig; titulo: string; detalle: string; evento: string }> = [
  { clave: 'enviarEventosSeguridad', titulo: 'Rechazos de seguridad', detalle: 'CSRF, origen no autorizado, ruta sin registro, archivos fuera de límite.', evento: 'EventoSeguridad' },
  { clave: 'enviarEventosLimite', titulo: 'Límites excedidos', detalle: 'Cada vez que un limitador bloquea una petición.', evento: 'RateLimitExcedido' },
  { clave: 'enviarEventosAlerta', titulo: 'Alertas por accesos repetidos', detalle: 'Ráfagas de 401/403 desde una misma IP o usuario.', evento: 'SecurityAccessDeniedBurst' },
];

export default function ParametrizacionSeguridadAlertas() {
  const [tiemposOpen, setTiemposOpen] = useState(false);
  const [ayudaOpen, setAyudaOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [ventanas, setVentanas] = useState<Record<string, string>>({});
  const [config, setConfig] = useState<SeguridadAlertasConfig | null>(null);
  const [limites, setLimites] = useState<Record<string, string>>({});
  const [activos, setActivos] = useState<Record<string, boolean>>({});
  const [ips, setIps] = useState<string[]>([]);
  const [ipNueva, setIpNueva] = useState('');
  const [alertas, setAlertas] = useState<AlertasConfig | null>(null);
  const [newRelic, setNewRelic] = useState<NewRelicConfig | null>(null);
  const [correoNuevo, setCorreoNuevo] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const aplicar = useCallback((data: SeguridadAlertasConfig) => {
    setConfig(data);
    setDirty(false);
    setErrorCarga('');
    setVentanas(Object.fromEntries(data.limitadores.map((l) => [l.clave, l.ventanaMinutos == null ? '' : String(l.ventanaMinutos)])));
    setLimites(Object.fromEntries(data.limitadores.map((l) => [l.clave, l.valor == null ? '' : String(l.valor)])));
    setActivos(Object.fromEntries(data.limitadores.map((l) => [l.clave, l.activo])));
    setIps(data.ipsExcluidas ?? []);
    setAlertas(data.alertas);
    setNewRelic(data.newRelic);
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      aplicar(await seguridadAlertasService.obtener());
    } catch (error) {
      setErrorCarga((error as Error)?.message || 'No se pudo cargar la parametrizacion.');
      toast.error((error as Error)?.message || 'No se pudo cargar la parametrización de seguridad.');
    } finally {
      setCargando(false);
    }
  }, [aplicar]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useParametrizacionRealtime(['seguridad'], cargar, !guardando, dirty);
  const grupos = useMemo(() => {
    const porGrupo = new Map<string, NonNullable<typeof config>['limitadores']>();
    for (const l of config?.limitadores ?? []) porGrupo.set(l.grupo, [...(porGrupo.get(l.grupo) ?? []), l]);
    return [...porGrupo.entries()];
  }, [config]);

  const agregarCorreo = () => {
    const correo = correoNuevo.trim().toLowerCase();
    if (!correo || !alertas) return;
    if (!CORREO_RE.test(correo)) return toast.error('El correo no es válido.');
    if (alertas.correos.includes(correo)) return toast.info('Ese correo ya está en la lista.');
    setAlertas({ ...alertas, correos: [...alertas.correos, correo] });
    setCorreoNuevo('');
  };

  const agregarIp = () => {
    const ip = ipNueva.trim();
    if (!ip) return;
    if (!IP_RE.test(ip)) return toast.error('La IP no es válida.');
    if (ips.includes(ip)) return toast.info('Esa IP ya está en la lista.');
    setIps([...ips, ip]);
    setIpNueva('');
  };

  const guardar = async () => {
    if (!config || !alertas || !newRelic) return;
    const topes: Record<string, number | null> = {};
    const ventanasMinutos: Record<string, number | null> = {};
    for (const l of config.limitadores) {
      const raw = limites[l.clave]?.trim() || '';
      const plazo = ventanas[l.clave]?.trim() || '';
      const valor = raw ? Number(raw) : null;
      const ventana = plazo ? Number(plazo) : null;
      if ((valor != null && (!Number.isInteger(valor) || valor < config.limites.minimo || valor > config.limites.maximo)) || (activos[l.clave] && valor == null)) return toast.error(l.etiqueta + ': parametriza un tope valido.');
      if ((ventana != null && (!Number.isInteger(ventana) || ventana < 1 || ventana > 1440)) || (activos[l.clave] && ventana == null)) return toast.error(l.etiqueta + ': parametriza una ventana entre 1 y 1440 minutos.');
      topes[l.clave] = valor;
      ventanasMinutos[l.clave] = ventana;
    }
    setGuardando(true);
    try {
      aplicar(await seguridadAlertasService.guardar({ limitadores: topes, ventanasMinutos, limitadoresActivos: activos, ipsExcluidas: ips, alertas, newRelic }));
      toast.success('Parametrización de seguridad guardada.');
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo guardar la parametrización.');
    } finally {
      setGuardando(false);
    }
  };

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
