import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getApi, putApi, postRegenerarToken } from '@/app/services/admin/configWebhookBrevoPanelService';
import { Config, mensaje, ConfigWebhookBrevoPanelProps } from './configWebhookBrevoPanelTipos';

/**
 * Estado, efectos y acciones de ConfigWebhookBrevoPanel. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useConfigWebhookBrevoPanel(props: ConfigWebhookBrevoPanelProps) {
  const { open } = props;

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
    getApi()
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
      const json = await putApi(habilitado, eventos, maxTraza, remitenteNombre, remitenteForzar, replyToEmail, replyToNombre);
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
      const json = await postRegenerarToken();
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

  return {
    alternarEvento,
    guardar,
    regenerar,
    copiar,
    config,
    visible,
    expandido,
    setExpandido,
    habilitado,
    setHabilitado,
    eventos,
    maxTraza,
    setMaxTraza,
    remitenteNombre,
    setRemitenteNombre,
    remitenteForzar,
    setRemitenteForzar,
    replyToEmail,
    setReplyToEmail,
    replyToNombre,
    setReplyToNombre,
    guardando,
    regenerando,
    urlNueva,
  };
}
