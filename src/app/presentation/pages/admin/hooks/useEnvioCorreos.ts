import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { DEFAULT_COLORS, EmailPaleta, PaletaColores, TipoCorreo, ContenidoCorreo, activarPaleta, actualizarPaleta, asignarTiposPaleta, crearPaleta, eliminarPaleta, listarPaletas, previewEmail } from '@/app/services/emailPaletaService';
import { aplicarPaletaEnApp } from '@/app/utils/ColorUtils';
import { getEmailPaletaVigencia, putEmailPaletaVigencia } from '@/app/services/admin/envioCorreosService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { isValidHex, EMPTY_FORM } from './envioCorreosTipos';

/**
 * Estado, efectos y acciones de EnvioCorreos. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useEnvioCorreos() {
  const [vigenciaMinutos, setVigenciaMinutos] = useState('');

  const [guardandoVigencia, setGuardandoVigencia] = useState(false);

  // Último valor de vigencia recibido del servidor: sirve para saber si el usuario lo está editando.
  const vigenciaGuardadaRef = useRef('');

  useEffect(() => {
    getEmailPaletaVigencia()
      .then(res => {
        vigenciaGuardadaRef.current = String(res.config.recuperacionMinutos);
        setVigenciaMinutos(vigenciaGuardadaRef.current);
      })
      .catch((err: Error) => toast.error(err.message || 'No se pudo consultar la vigencia real.'));
  }, []);

  const [paletas, setPaletas] = useState<EmailPaleta[]>([]);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<{ nombre: string; colores: PaletaColores; tiposAsignados: TipoCorreo[] }>(EMPTY_FORM);

  const [hexDraft, setHexDraft] = useState<Partial<Record<keyof PaletaColores, string>>>({});

  const [tipoPreview, setTipoPreview] = useState<TipoCorreo>('activacion-membresia');

  const [previewHtml, setPreviewHtml] = useState<string>('');

  const [loadingPreview, setLoadingPreview] = useState(false);

  const [contenido, setContenido] = useState<ContenidoCorreo>({});

  const [highlightedKey, setHighlightedKey] = useState<keyof PaletaColores | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);


  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const previewGenRef = useRef(0);

  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const colorRowRefs = useRef<Partial<Record<keyof PaletaColores, HTMLDivElement | null>>>({});


  // Cargar lista
  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listarPaletas();
      const nuevasPaletas = (res.paletas ?? []).map(paleta => ({
        ...paleta,
        colores: { ...paleta.colores },
      }));
      setPaletas(nuevasPaletas);
      setRefreshKey(prev => prev + 1);
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Error al cargar paletas');
    } finally {
      setLoading(false);
    }
  }, []);


  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
  useEffect(() => { cargar(); }, [cargar]);


  // Paletas o vigencia cambiadas en otra sesión: se actualizan sin indicador de carga. El formulario de
  // paleta no se toca y la vigencia solo si el usuario no la está editando.
  useParametrizacionRealtime(['email-paleta', 'vigencia-correo'], async () => {
    const [lista, vigencia] = await Promise.allSettled([listarPaletas(), getEmailPaletaVigencia()]);
    if (lista.status === 'fulfilled') {
      setPaletas((lista.value.paletas ?? []).map(paleta => ({ ...paleta, colores: { ...paleta.colores } })));
    }
    if (vigencia.status === 'fulfilled') {
      const nueva = String(vigencia.value.config.recuperacionMinutos);
      const anterior = vigenciaGuardadaRef.current;
      vigenciaGuardadaRef.current = nueva;
      setVigenciaMinutos((actual) => (actual === anterior ? nueva : actual));
    }
  });


  // Escuchar postMessage del iframe
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type !== 'MABS_COLOR_ZONE') return;
      const key = event.data.key as keyof PaletaColores;
      if (!(key in DEFAULT_COLORS)) return;

      setHighlightedKey(key);
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
      highlightTimer.current = setTimeout(() => setHighlightedKey(null), 2500);

      setTimeout(() => {
        colorRowRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);


  // Preview con debounce
  const actualizarPreview = useCallback((colores: PaletaColores, tipo: TipoCorreo, cnt: ContenidoCorreo) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const gen = ++previewGenRef.current;
      setLoadingPreview(true);
      try {
        const html = await previewEmail(tipo, colores, cnt);
        if (gen !== previewGenRef.current) return;
        setPreviewHtml(html);
      } catch { /* silencioso */ }
      finally {
        if (gen === previewGenRef.current) setLoadingPreview(false);
      }
    }, 400);
  }, []);


  useEffect(() => {
    actualizarPreview(form.colores, tipoPreview, contenido);
  }, [form.colores, tipoPreview, contenido, actualizarPreview]);


  // Manejadores de color
  const handleColorPicker = (key: keyof PaletaColores, value: string) => {
    setForm(prev => ({ ...prev, colores: { ...prev.colores, [key]: value } }));
    setHexDraft(prev => ({ ...prev, [key]: value }));
  };


  const handleHexInput = (key: keyof PaletaColores, raw: string) => {
    const v = raw.trim() === '' ? '' : raw.startsWith('#') ? raw : `#${raw}`;
    setHexDraft(prev => ({ ...prev, [key]: v }));
    if (v === '' || isValidHex(v)) {
      setForm(prev => ({ ...prev, colores: { ...prev.colores, [key]: v } }));
    }
  };


  const handleHexBlur = (key: keyof PaletaColores) => {
    const draft = hexDraft[key] ?? '';
    if (!isValidHex(draft)) {
      setHexDraft(prev => ({ ...prev, [key]: form.colores[key] }));
    }
  };


  const handleResetColor = (key: keyof PaletaColores) => {
    const def = DEFAULT_COLORS[key];
    setForm(prev => ({ ...prev, colores: { ...prev.colores, [key]: def } }));
    setHexDraft(prev => ({ ...prev, [key]: def }));
  };


  const handleResetAll = () => {
    setForm(prev => ({ ...prev, colores: { ...DEFAULT_COLORS } }));
    setHexDraft({});
  };


  const draftOrReal = (key: keyof PaletaColores) => hexDraft[key] !== undefined ? hexDraft[key]! : form.colores[key];

  const isModified = (key: keyof PaletaColores) => form.colores[key].toLowerCase() !== DEFAULT_COLORS[key].toLowerCase();


  // Manejadores de lista
  const handleEdit = (paleta: EmailPaleta) => {
    setEditingId(paleta._id);
    const colores = Object.fromEntries(Object.keys(DEFAULT_COLORS).map(key => [key, String(paleta.colores?.[key as keyof PaletaColores] || '')])) as unknown as PaletaColores;
    setForm({ nombre: paleta.nombre, colores, tiposAsignados: paleta.tiposAsignados ?? [] });
    setHexDraft({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  const handleCancel = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, tiposAsignados: [] });
    setHexDraft({});
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) { toast.error('El nombre es obligatorio'); return; }
    setSaving(true);
    try {
      if (editingId) {
        await actualizarPaleta(editingId, {
          nombre: form.nombre,
          colores: form.colores,
          tiposAsignados: form.tiposAsignados,
        });
        toast.success('Paleta actualizada');
      } else {
        await crearPaleta({
          nombre: form.nombre,
          colores: form.colores,
          tiposAsignados: form.tiposAsignados,
        });
        toast.success('Paleta creada');
      }
      handleCancel();
      await cargar();
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };


  // Toggle de tipo en el formulario
  const handleToggleTipo = (tipo: TipoCorreo) => {
    setForm(prev => ({
      ...prev,
      tiposAsignados: prev.tiposAsignados.includes(tipo)
        ? prev.tiposAsignados.filter(t => t !== tipo)
        : [...prev.tiposAsignados, tipo],
    }));
  };


  // Asignación rápida de tipos desde la card (sin abrir el formulario de edición)
  const handleAsignarTipos = async (paleta: EmailPaleta, tipo: TipoCorreo) => {
    const tiposActuales = paleta.tiposAsignados ?? [];
    const nuevosTipos = tiposActuales.includes(tipo)
      ? tiposActuales.filter(t => t !== tipo)
      : [...tiposActuales, tipo];
    try {
      await asignarTiposPaleta(paleta._id, nuevosTipos);
      toast.success(`Tipos de "${paleta.nombre}" actualizados`);
      await cargar();
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Error al asignar tipos');
    }
  };


  /** Guarda la vigencia real del enlace de contraseña y repinta la previsualización. */
  const guardarVigencia = async () => {
    const minutos = Number(vigenciaMinutos);
    if (!Number.isSafeInteger(minutos) || minutos < 1 || minutos > 525600) { toast.error('Ingresa una duración válida en minutos.'); return; }
    setGuardandoVigencia(true);
    try {
      await putEmailPaletaVigencia(minutos);
      vigenciaGuardadaRef.current = vigenciaMinutos;
      toast.success('Vigencia real guardada para los tokens nuevos.');
      actualizarPreview(form.colores, tipoPreview, contenido);
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar la vigencia.'); }
    finally { setGuardandoVigencia(false); }
  };


  // Jerarquía efectiva para el tipo de correo en preview
  const paletaEfectivaParaPreview = (() => {
    const porTipo = paletas.find(p => (p.tiposAsignados ?? []).includes(tipoPreview));
    if (porTipo) return { paleta: porTipo, nivel: 'tipo' as const };
    const activa = paletas.find(p => p.activa);
    if (activa) return { paleta: activa, nivel: 'global' as const };
    return { paleta: null, nivel: 'default' as const };
  })();


  // Activar paleta — aplica colores en la app inmediatamente
  const handleActivar = async (paleta: EmailPaleta) => {
    try {
      await activarPaleta(paleta._id);

      // Aplicar los colores en la app React al instante,
      // sin necesidad de recargar la página
      aplicarPaletaEnApp(paleta.colores);

      toast.success(`Paleta "${paleta.nombre}" activada — colores aplicados`);
      await cargar();
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Error al activar');
    }
  };


  const handleEliminar = async (paleta: EmailPaleta) => {
    if (paleta.activa) { toast.error('No puedes eliminar la paleta activa'); return; }
    if (!window.confirm(`¿Eliminar la paleta "${paleta.nombre}"?`)) return;
    try {
      await eliminarPaleta(paleta._id);
      toast.success('Paleta eliminada');
      await cargar();
    } catch (err: unknown) {
      toast.error((err as Error).message ?? 'Error al eliminar');
    }
  };

  return {
    highlightTimer,
    colorRowRefs,
    actualizarPreview,
    handleColorPicker,
    handleHexInput,
    handleHexBlur,
    handleResetColor,
    handleResetAll,
    draftOrReal,
    isModified,
    handleEdit,
    handleCancel,
    handleSubmit,
    handleToggleTipo,
    handleAsignarTipos,
    paletaEfectivaParaPreview,
    handleActivar,
    handleEliminar,
    vigenciaMinutos,
    setVigenciaMinutos,
    guardandoVigencia,
    guardarVigencia,
    paletas,
    loading,
    saving,
    editingId,
    form,
    setForm,
    tipoPreview,
    setTipoPreview,
    previewHtml,
    loadingPreview,
    contenido,
    setContenido,
    highlightedKey,
    setHighlightedKey,
    refreshKey,
  };
}
