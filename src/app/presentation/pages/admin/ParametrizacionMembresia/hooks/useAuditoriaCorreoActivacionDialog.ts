import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getSocket } from '@/app/socket/socketService';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { patchCorreo, postReenviar, getApi } from '@/app/services/admin/auditoriaCorreoActivacionDialogService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { REGEX_CORREO, POR_PAGINA, FiltroEstado, FilaAuditoria, Respuesta, Props } from './auditoriaCorreoActivacionDialogTipos';

/**
 * Estado, efectos y acciones de AuditoriaCorreoActivacionDialog. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAuditoriaCorreoActivacionDialog(props: Props) {
  const { open } = props;

  const [filtro, setFiltro] = useState<FiltroEstado>('');

  const [busqueda, setBusqueda] = useState('');

  const [busquedaAplicada, setBusquedaAplicada] = useState('');

  const [pagina, setPagina] = useState(1);

  const [data, setData] = useState<Respuesta | null>(null);

  const [cargando, setCargando] = useState(false);

  const [error, setError] = useState('');

  const [recarga, setRecarga] = useState(0);

  const [reenviando, setReenviando] = useState<string | null>(null);

  const [editando, setEditando] = useState<FilaAuditoria | null>(null);

  const [correoNuevo, setCorreoNuevo] = useState('');

  const [reenviarAlGuardar, setReenviarAlGuardar] = useState(true);

  const [guardando, setGuardando] = useState(false);


  const abrirEdicion = useCallback((fila: FilaAuditoria) => {
    setEditando(fila);
    setCorreoNuevo(fila.usuario?.correo || fila.emailCliente || '');
    setReenviarAlGuardar(true);
  }, []);


  const guardarCorreo = useCallback(async () => {
    const id = editando ? resolveEntityPublicId(editando) : '';
    const correo = correoNuevo.trim().toLowerCase();
    if (!id || guardando) return;
    if (!REGEX_CORREO.test(correo)) { toast.error('Indica un correo electrónico válido.'); return; }
    setGuardando(true);
    try {
      const json = await patchCorreo(id, correo, reenviarAlGuardar);
      toast.success(json?.msg || 'Correo actualizado.');
      setEditando(null);
      setRecarga((n) => n + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el correo.');
    } finally {
      setGuardando(false);
    }
  }, [editando, correoNuevo, reenviarAlGuardar, guardando]);


  const reenviar = useCallback(async (fila: FilaAuditoria) => {
    const id = resolveEntityPublicId(fila);
    if (!id || reenviando) return;
    setReenviando(id);
    try {
      const json = await postReenviar(id);
      toast.success(json?.msg || 'Correo de activación reenviado.');
      setRecarga((n) => n + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo reenviar el correo.');
    } finally {
      setReenviando(null);
    }
  }, [reenviando]);


  useEffect(() => {
    const id = setTimeout(() => { setBusquedaAplicada(busqueda.trim()); setPagina(1); }, 350);
    return () => clearTimeout(id);
  }, [busqueda]);


  // Al abrir o cambiar la consulta: marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, pagina, filtro, busquedaAplicada, recarga], () => {
    if (open) { setCargando(true); setError(''); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    const params = new URLSearchParams({ pagina: String(pagina), limite: String(POR_PAGINA) });
    if (filtro) params.set('estado', filtro);
    if (busquedaAplicada) params.set('q', busquedaAplicada);
    getApi(params)
      .then((json) => {
        if (!vigente) return;
        setData({
          filas: Array.isArray(json?.filas) ? json.filas : [],
          total: Number(json?.total) || 0,
          totales: { ENVIADO: 0, PENDIENTE: 0, ERROR: 0, ...(json?.totales || {}) },
        });
      })
      .catch((err) => { if (vigente) setError(err instanceof Error ? err.message : 'No se pudo cargar la auditoría.'); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [open, pagina, filtro, busquedaAplicada, recarga]);


  // Traza en tiempo real: el backend avisa por socket cuando Brevo reporta un evento de entrega y se recarga en silencio.
  useEffect(() => {
    if (!open) return undefined;
    const alEvento = (): void => setRecarga((n) => n + 1);
    let detach: (() => void) | undefined;
    const tick = (): void => {
      const s = getSocket();
      if (s && !detach) {
        s.on('correo-activacion-actualizado', alEvento);
        detach = () => { s.off('correo-activacion-actualizado', alEvento); detach = undefined; };
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => { window.clearInterval(id); detach?.(); };
  }, [open]);


  const cambiarFiltro = useCallback((valor: FiltroEstado) => { setFiltro(valor); setPagina(1); }, []);

  const totalPaginas = Math.max(1, Math.ceil((data?.total || 0) / POR_PAGINA));

  const totales = data?.totales;

  const resumen: Array<{ valor: FiltroEstado; texto: string; cantidad?: number }> = [
    { valor: '', texto: 'Todos', cantidad: totales ? totales.ENVIADO + totales.PENDIENTE + totales.ERROR : undefined },
    { valor: 'ENVIADO', texto: 'Enviados', cantidad: totales?.ENVIADO },
    { valor: 'PENDIENTE', texto: 'Pendientes', cantidad: totales?.PENDIENTE },
    { valor: 'ERROR', texto: 'Con error', cantidad: totales?.ERROR },
  ];

  return {
    abrirEdicion,
    guardarCorreo,
    reenviar,
    cambiarFiltro,
    totalPaginas,
    resumen,
    filtro,
    busqueda,
    setBusqueda,
    pagina,
    setPagina,
    data,
    cargando,
    error,
    setRecarga,
    reenviando,
    editando,
    setEditando,
    correoNuevo,
    setCorreoNuevo,
    reenviarAlGuardar,
    setReenviarAlGuardar,
    guardando,
  };
}
