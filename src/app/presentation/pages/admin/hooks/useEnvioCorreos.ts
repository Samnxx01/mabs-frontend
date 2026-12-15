import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { DEFAULT_COLORS, EmailPaleta, PaletaColores, TipoCorreo, ContenidoCorreo, activarPaleta, actualizarPaleta, asignarTiposPaleta, crearPaleta, eliminarPaleta, listarPaletas, previewEmail } from '@/app/services/emailPaletaService';
import { getEmailPaletaVigencia, putEmailPaletaVigencia } from '@/app/services/admin/envioCorreosService';
import { isValidHex, EMPTY_FORM } from './envioCorreosTipos';
const CONTENIDO_VACIO: ContenidoCorreo = {};

/**
 * Estado, efectos y acciones de EnvioCorreos. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useEnvioCorreos() {
  const [vigenciaMinutos, setVigenciaMinutos] = useState('');

  const [guardandoVigencia, setGuardandoVigencia] = useState(false);

  useEffect(() => {
    getEmailPaletaVigencia()
      .then(res => setVigenciaMinutos(String(res.config.recuperacionMinutos)))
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

  const [contenidos, setContenidos] = useState<Partial<Record<TipoCorreo, ContenidoCorreo>>>({});
  const contenido = contenidos[tipoPreview] || CONTENIDO_VACIO;
  const setContenido = (valor: React.SetStateAction<ContenidoCorreo>) => setContenidos(prev => ({ ...prev,
    [tipoPreview]: typeof valor === 'function' ? valor(prev[tipoPreview] || CONTENIDO_VACIO) : valor,
  }));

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
    } catch (err: any) {
      toast.error(err.message ?? 'Error al cargar paletas');
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => { cargar(); }, [cargar]);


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
    setContenidos(paleta.contenidoPlantillas || {});
    setEditingId(paleta._id);
    const colores = Object.fromEntries(Object.keys(DEFAULT_COLORS).map(key => [key, String(paleta.colores?.[key as keyof PaletaColores] || '')])) as unknown as PaletaColores;
    setForm({ nombre: paleta.nombre, colores, tiposAsignados: paleta.tiposAsignados ?? [] });
    setHexDraft({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  const handleCancel = () => {
    setContenidos({});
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
          contenidoPlantillas: contenidos,
        });
        toast.success('Paleta actualizada');
      } else {
        await crearPaleta({
          nombre: form.nombre,
          colores: form.colores,
          tiposAsignados: form.tiposAsignados,
          contenidoPlantillas: contenidos,
        });
        toast.success('Paleta creada');
      }
      handleCancel();
      await cargar();
    } catch (err: any) {
      toast.error(err.message ?? 'Error al guardar');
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
    } catch (err: any) {
      toast.error(err.message ?? 'Error al asignar tipos');
    }
  };


  // Jerarquía efectiva para el tipo de correo en preview
  const paletaEfectivaParaPreview: { paleta: EmailPaleta | null; nivel: 'tipo' | 'global' | 'default' } = (() => {
    const activa = paletas.find(p => p.activa);
    if (activa) return { paleta: activa, nivel: 'global' as const };
    return { paleta: null, nivel: 'default' as const };
  })();


  // Activar una paleta de correo solo cambia la selección de las plantillas.
  const handleActivar = async (paleta: EmailPaleta) => {
    try {
      await activarPaleta(paleta._id);

      toast.success(`Paleta "${paleta.nombre}" activada para las plantillas de correo`);
      await cargar();
    } catch (err: any) {
      toast.error(err.message ?? 'Error al activar');
    }
  };


  const handleEliminar = async (paleta: EmailPaleta) => {
    if (paleta.activa) { toast.error('No puedes eliminar la paleta activa'); return; }
    if (!window.confirm(`¿Eliminar la paleta "${paleta.nombre}"?`)) return;
    try {
      await eliminarPaleta(paleta._id);
      toast.success('Paleta eliminada');
      await cargar();
    } catch (err: any) {
      toast.error(err.message ?? 'Error al eliminar');
    }
  };

  const guardarVigencia = async () => {
    const minutos = Number(vigenciaMinutos);
    if (!Number.isSafeInteger(minutos) || minutos < 1 || minutos > 525600) { toast.error('Ingresa una duración válida en minutos.'); return; }
    setGuardandoVigencia(true);
    try {
      await putEmailPaletaVigencia(minutos);
      toast.success('Vigencia real guardada para los tokens nuevos.');
      actualizarPreview(form.colores, tipoPreview, contenido);
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar la vigencia.'); }
    finally { setGuardandoVigencia(false); }
  };
  return {
    guardarVigencia,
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
    setGuardandoVigencia,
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
