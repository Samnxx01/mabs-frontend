import { useCallback, useEffect, useState } from 'react';
import { Copy, KeyRound, Loader2, Save, Webhook } from 'lucide-react';
import { toast } from 'react-toastify';
import { apiFetch } from '@/app/services/api';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { MEMBERSHIP_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { Input } from '@/components/ui/input';

const CONFIG_URL = '/api/membresia/seguridad/parametrizacion/webhook-brevo';

type Config = {
  habilitado: boolean;
  eventosActivos: string[];
  eventosDisponibles: string[];
  maxEventosTraza: number;
  remitenteNombre: string;
  remitenteForzar: boolean;
  replyToEmail: string | null;
  replyToNombre: string | null;
  limitesTraza: { minimo: number; maximo: number };
  tokenConfigurado: boolean;
  tokenOrigen: 'BD' | 'ENV' | null;
  tokenUltimos: string | null;
  tokenGeneradoAt: string | null;
  rutaWebhook: string;
};

const mensaje = (err: unknown, porDefecto: string) =>
  err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : porDefecto;

/** Parametrización del webhook de Brevo (solo superusuario). Si el backend responde 403 el panel no se muestra. */
export default function ConfigWebhookBrevoPanel({ open }: { open: boolean }) {
  const [config, setConfig] = useState<Config | null>(null);
  const [visible, setVisible] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const [habilitado, setHabilitado] = useState(true);
  const [eventos, setEventos] = useState<string[]>([]);
  const [maxTraza, setMaxTraza] = useState('30');
  const [remitenteNombre, setRemitenteNombre] = useState('');
  const [remitenteForzar, setRemitenteForzar] = useState(true);
  const [replyToEmail, setReplyToEmail] = useState('');
  const [replyToNombre, setReplyToNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [regenerando, setRegenerando] = useState(false);
  const [urlNueva, setUrlNueva] = useState('');

  const aplicar = useCallback((data: Config) => {
    setConfig(data);
    setHabilitado(data.habilitado);
    setEventos(data.eventosActivos);
    setMaxTraza(String(data.maxEventosTraza));
    setRemitenteNombre(data.remitenteNombre || '');
    setRemitenteForzar(data.remitenteForzar !== false);
    setReplyToEmail(data.replyToEmail || '');
    setReplyToNombre(data.replyToNombre || '');
  }, []);

  useEffect(() => {
    if (!open) return;
    let vigente = true;
    apiFetch(CONFIG_URL, { method: 'GET' })
      .then((json) => { if (vigente && json?.data) { aplicar(json.data); setVisible(true); } })
      .catch(() => { if (vigente) setVisible(false); });
    return () => { vigente = false; };
  }, [open, aplicar]);

  const alternarEvento = (evento: string) =>
    setEventos((previos) => (previos.includes(evento) ? previos.filter((e) => e !== evento) : [...previos, evento]));

  const guardar = useCallback(async () => {
    if (guardando) return;
    setGuardando(true);
    try {
      const json = await apiFetch(CONFIG_URL, {
        method: 'PUT',
        body: {
          habilitado,
          eventosActivos: eventos,
          maxEventosTraza: Number(maxTraza),
          remitenteNombre,
          remitenteForzar,
          replyToEmail,
          replyToNombre,
        },
      });
      if (json?.data) aplicar(json.data);
      toast.success('Parametrización del webhook guardada.');
    } catch (err) {
      toast.error(mensaje(err, 'No se pudo guardar la parametrización.'));
    } finally {
      setGuardando(false);
    }
  }, [guardando, habilitado, eventos, maxTraza, remitenteNombre, remitenteForzar, replyToEmail, replyToNombre, aplicar]);

  const regenerar = useCallback(async () => {
    if (regenerando) return;
    if (!window.confirm('Se generará un token nuevo y el actual dejará de funcionar. Tendrás que actualizar la URL del webhook en Brevo. ¿Continuar?')) return;
    setRegenerando(true);
    try {
      const json = await apiFetch(`${CONFIG_URL}/regenerar-token`, { method: 'POST' });
      const data = json?.data;
      if (data) {
        const { token, ...resto } = data as Config & { token: string };
        aplicar(resto as Config);
        setUrlNueva(`${window.location.origin}${data.rutaWebhook}?token=${token}`);
      }
      toast.success('Token regenerado. Cópialo ahora: no se vuelve a mostrar.');
    } catch (err) {
      toast.error(mensaje(err, 'No se pudo regenerar el token.'));
    } finally {
      setRegenerando(false);
    }
  }, [regenerando, aplicar]);

  const copiar = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(urlNueva);
      toast.success('URL copiada.');
    } catch {
      toast.error('No se pudo copiar; selecciónala manualmente.');
    }
  }, [urlNueva]);

  if (!visible || !config) return null;

  return (
    <div className="rounded-md border">
      <button
        type="button"
        onClick={() => setExpandido((v) => !v)}
        aria-expanded={expandido}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium"
      >
        <Webhook className="h-4 w-4" />
        Configuración del webhook de Brevo
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {config.habilitado ? 'Activo' : 'Deshabilitado'} · {config.tokenConfigurado ? 'token configurado' : 'sin token'}
        </span>
      </button>

      {expandido && (
        <div className="space-y-4 border-t px-3 py-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={habilitado} onChange={(e) => setHabilitado(e.target.checked)} disabled={guardando} />
            Procesar los eventos que envía Brevo
          </label>

          <fieldset className="space-y-1.5">
            <legend className="mb-1 font-medium">Eventos que se registran</legend>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {config.eventosDisponibles.map((evento) => (
                <label key={evento} className="flex items-center gap-2 font-mono text-xs">
                  <input type="checkbox" checked={eventos.includes(evento)} onChange={() => alternarEvento(evento)} disabled={guardando} />
                  {evento}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center gap-2">
            <label htmlFor="webhook-brevo-max-traza" className="font-medium">Historial por correo</label>
            <Input
              id="webhook-brevo-max-traza"
              type="number"
              min={config.limitesTraza.minimo}
              max={config.limitesTraza.maximo}
              value={maxTraza}
              onChange={(e) => setMaxTraza(e.target.value)}
              disabled={guardando}
              className="h-8 w-24"
            />
            <span className="text-xs text-muted-foreground">eventos ({config.limitesTraza.minimo}–{config.limitesTraza.maximo})</span>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-1 font-medium">Remitente de los correos</legend>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="brevo-remitente-nombre" className="w-40">Nombre del remitente</label>
              <Input
                id="brevo-remitente-nombre" maxLength={70} value={remitenteNombre} placeholder="MABS BY GABS"
                onChange={(e) => setRemitenteNombre(e.target.value)} disabled={guardando} className="h-8 max-w-xs"
              />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={remitenteForzar} onChange={(e) => setRemitenteForzar(e.target.checked)} disabled={guardando} />
              Usar este nombre en todos los envíos (ignora el nombre de cada empresa)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="brevo-reply-email" className="w-40">Responder a (opcional)</label>
              <Input
                id="brevo-reply-email" type="email" maxLength={254} value={replyToEmail} placeholder="soporte@mabsbygabs.com"
                onChange={(e) => setReplyToEmail(e.target.value)} disabled={guardando} className="h-8 max-w-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="brevo-reply-nombre" className="w-40">Nombre de respuesta</label>
              <Input
                id="brevo-reply-nombre" maxLength={70} value={replyToNombre} placeholder="Soporte MABS"
                onChange={(e) => setReplyToNombre(e.target.value)} disabled={guardando} className="h-8 max-w-xs"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              La dirección de envío la define MAIL_USER del servidor y debe ser del dominio autenticado en Brevo.
            </p>
          </fieldset>

          <div className="space-y-1.5">
            <div className="font-medium">Token del webhook</div>
            <p className="text-xs text-muted-foreground">
              {config.tokenOrigen === 'BD' && `Generado desde aquí (termina en …${config.tokenUltimos}).`}
              {config.tokenOrigen === 'ENV' && 'Usando BREVO_WEBHOOK_TOKEN del entorno. Al regenerar, el de aquí lo reemplaza.'}
              {!config.tokenOrigen && 'Sin token: el webhook rechaza todo hasta que generes uno.'}
            </p>
            <p className="text-xs text-muted-foreground">
              URL para Brevo: <span className="font-mono">{window.location.origin}{config.rutaWebhook}?token=&lt;token&gt;</span>
            </p>
            {urlNueva && (
              <div className="flex items-center gap-2 rounded-md bg-muted/40 p-2">
                <span className="break-all font-mono text-xs">{urlNueva}</span>
                <GovernedButton
                  actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT}
                  type="button" size="icon" variant="outline" aria-label="Copiar URL" onClick={() => void copiar()}
                ><Copy className="h-4 w-4" /></GovernedButton>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT}
              type="button" size="sm" disabled={guardando} onClick={() => void guardar()} className="gap-1.5"
            >
              {guardando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Guardar
            </GovernedButton>
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT}
              type="button" size="sm" variant="outline" disabled={regenerando} onClick={() => void regenerar()} className="gap-1.5"
            >
              {regenerando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
              Regenerar token
            </GovernedButton>
          </div>
        </div>
      )}
    </div>
  );
}
