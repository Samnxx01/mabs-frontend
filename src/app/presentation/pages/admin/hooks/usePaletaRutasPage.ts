import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { socketListeners, socketCleanup } from '@/app/socket/socketEvents';
import { aplicarPaletaEnApp } from '@/app/utils/ColorUtils';
import { type ColoresPaleta } from '@/app/utils/ColorUtils';
import { obtenerColoresPublico, guardarColoresApp, fusionarColoresApp } from '@/app/services/coloresAppService';
import { type ColoresApp } from '@/app/services/coloresAppService';
import { guardarBrandingPrivado, eliminarImagenFondo, listarImagenesFondo, obtenerBrandingPrivado, reemplazarImagenFondo, subirImagenFondoLogin, normalizeConfiguredHomeImageUrl, type ImagenFondo, type BrandingConfig } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { fetchSplashLogo, resolveSplashLogoUrl, invalidateSplashLogoCache } from '@/app/services/splashLogoService';
import { getAuthToken } from '@/app/services/sesionService';
import { postConfigParametrizacionGuardarLogosCoporativa } from '@/app/services/admin/paletaRutasPageService';
import { PaletaColores } from './paletaRutasPageTipos';
import { fondosDeBranding } from './paletaRutasPageFondos';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

/**
 * Estado, efectos y acciones de PaletaRutasPage. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePaletaRutasPage() {
  const [paletaModalOpen, setPaletaModalOpen] = useState(false);

  const [ayudaPaletaOpen, setAyudaPaletaOpen] = useState(false);

  const [paletaColores, setPaletaColores] = useState<PaletaColores>(() => fusionarColoresApp());

  const [paletaLoading, setPaletaLoading] = useState(false);

  const [paletaSaving, setPaletaSaving] = useState(false);

  const [branding, setBranding] = useState<BrandingConfig | null>(null);

  const [loginBackgroundUrl, setLoginBackgroundUrl] = useState('');

  const [loginBackgroundEnabled, setLoginBackgroundEnabled] = useState(true);

  const [loadingBackgroundUrl, setLoadingBackgroundUrl] = useState('');

  const [loadingBackgroundEnabled, setLoadingBackgroundEnabled] = useState(true);
  const [loadingTextos, setLoadingTextos] = useState({ title: '', publicMessage: '', privateMessage: '' });

  const [backgroundTarget, setBackgroundTarget] = useState<'login' | 'loading' | 'home'>('login');

  const [imagenesFondo, setImagenesFondo] = useState<ImagenFondo[]>([]);

  const [imagenesLoading, setImagenesLoading] = useState(false);

  const [imagenAEliminar, setImagenAEliminar] = useState<ImagenFondo | null>(null);

  const [imagenEliminando, setImagenEliminando] = useState(false);

  const [loginBackgroundUploading, setLoginBackgroundUploading] = useState(false);

  const [loginBackgroundSaving, setLoginBackgroundSaving] = useState(false);

  const [homeImageUrl, setHomeImageUrl] = useState('');

  const [homeImageEnabled, setHomeImageEnabled] = useState(false);

  const [homeImagePickerOpen, setHomeImagePickerOpen] = useState(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [logoFetchDone, setLogoFetchDone] = useState(false);

  const [logoUploading, setLogoUploading] = useState(false);


  // ── Socket: actualización de paleta en tiempo real ────────────────────────
  useEffect(() => {
    const handler = (data: { colores?: Partial<ColoresPaleta> }): void => {
      if (!data?.colores) return;
      const nuevos = fusionarColoresApp(data.colores as Partial<ColoresApp>);
      setPaletaColores(nuevos);
      aplicarPaletaEnApp(nuevos as ColoresPaleta);
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    socketListeners.onPaletaColoresActualizada(handler as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { socketCleanup.offPaletaColoresActualizada(handler as any); };
  }, []);


  useEffect(() => {
    void (async () => {
      try {
        const res = await obtenerColoresPublico();
        setPaletaColores(fusionarColoresApp(res?.colores));
      } catch {
        /* se mantiene la paleta sin definir (sin colores por defecto) */
      }
    })();
  }, []);


  useEffect(() => {
    const cargarFondoLogin = async (): Promise<void> => {
      try {
        const brandingData = await obtenerBrandingPrivado();
        const fondos = fondosDeBranding(brandingData);

        setBranding(brandingData || {});
        setLoginBackgroundUrl(fondos.loginBackgroundUrl);
        setLoginBackgroundEnabled(fondos.loginBackgroundEnabled);
        setLoadingBackgroundUrl(fondos.loadingBackgroundUrl);
        setLoadingBackgroundEnabled(fondos.loadingBackgroundEnabled);
        setLoadingTextos(fondos.loadingTextos);
        setHomeImageUrl(fondos.homeImageUrl);
        setHomeImageEnabled(fondos.homeImageEnabled);
      } catch (error) {
        console.error(error);
        toast.error('No se pudo cargar la configuracion del fondo de login.');
      }
    };

    void cargarFondoLogin();
  }, []);


  const cargarImagenesFondo = async (): Promise<void> => {
    setImagenesLoading(true);
    try {
      setImagenesFondo(await listarImagenesFondo());
    } catch (error) {
      console.error(error);
      toast.error('No se pudo listar las imagenes de fondo.');
    } finally {
      setImagenesLoading(false);
    }
  };


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargarImagenesFondo();
  }, []);


  /**
   * Cambió el branding en otra sesión: cada campo se actualiza solo si el usuario no lo había modificado
   * respecto de lo último guardado, y no se muestran avisos ni cargas.
   */
  const recargarFondos = async (): Promise<void> => {
    if (!branding || loginBackgroundSaving) return;
    const anteriores = fondosDeBranding(branding);
    const brandingData = await obtenerBrandingPrivado();
    const nuevos = fondosDeBranding(brandingData);
    const conservarEditado = <T,>(anterior: T, nuevo: T) => (actual: T): T => (actual === anterior ? nuevo : actual);

    setBranding(brandingData || {});
    setLoginBackgroundUrl(conservarEditado(anteriores.loginBackgroundUrl, nuevos.loginBackgroundUrl));
    setLoginBackgroundEnabled(conservarEditado(anteriores.loginBackgroundEnabled, nuevos.loginBackgroundEnabled));
    setLoadingBackgroundUrl(conservarEditado(anteriores.loadingBackgroundUrl, nuevos.loadingBackgroundUrl));
    setLoadingBackgroundEnabled(conservarEditado(anteriores.loadingBackgroundEnabled, nuevos.loadingBackgroundEnabled));
    setLoadingTextos((actual) => ({
      title: conservarEditado(anteriores.loadingTextos.title, nuevos.loadingTextos.title)(actual.title),
      publicMessage: conservarEditado(anteriores.loadingTextos.publicMessage, nuevos.loadingTextos.publicMessage)(actual.publicMessage),
      privateMessage: conservarEditado(anteriores.loadingTextos.privateMessage, nuevos.loadingTextos.privateMessage)(actual.privateMessage),
    }));
    setHomeImageUrl(conservarEditado(anteriores.homeImageUrl, nuevos.homeImageUrl));
    setHomeImageEnabled(conservarEditado(anteriores.homeImageEnabled, nuevos.homeImageEnabled));
  };

  useParametrizacionRealtime(['branding-widget'], recargarFondos);
  useContenidoPublicoEnVivo('branding-widget', () => { recargarFondos().catch(() => { /* se conserva lo visible */ }); });

  // Se subió, reemplazó o eliminó una imagen de fondo: se relee la galería sin indicador de carga.
  useEventoRealtime('imagenesFondo', () => {
    void listarImagenesFondo().then(setImagenesFondo).catch(() => { /* se conserva lo visible */ });
  });

  // El logo corporativo cambió: se vuelve a pedir sin ocultar el actual.
  useContenidoPublicoEnVivo('logos-corporativos', () => {
    invalidateSplashLogoCache();
    const tieneToken = typeof window !== 'undefined' && Boolean(String(getAuthToken() || '').trim());
    fetchSplashLogo(tieneToken, { forceRefresh: true })
      .then((res) => setLogoUrl(resolveSplashLogoUrl(res?.logo)))
      .catch(() => { /* se conserva el logo visible */ });
  });


  // ── Abrir modal y cargar colores actuales ─────────────────────────────────
  const abrirModalPaleta = async (): Promise<void> => {
    setPaletaModalOpen(true);
    setPaletaLoading(true);
    try {
      const res = await obtenerColoresPublico();
      setPaletaColores(fusionarColoresApp(res?.colores));
    } catch { toast.error('No se pudo cargar los colores actuales.'); }
    finally { setPaletaLoading(false); }
  };


  const cerrarModalPaleta = (): void => { setPaletaModalOpen(false); };


  // ── Preview en vivo sin guardar ───────────────────────────────────────────
  /** Valor actual de un color (cadena vacía si es opcional y no está definido). */
  const valorDe = (key: keyof PaletaColores): string => paletaColores[key] || '';


  const handleColorChange = (key: keyof PaletaColores, value: string): void => {
    const nuevos = { ...paletaColores, [key]: value };
    setPaletaColores(nuevos);
    aplicarPaletaEnApp(nuevos as ColoresPaleta);
  };


  // ── Guardar y aplicar ─────────────────────────────────────────────────────
  const guardarYActivarPaleta = async (): Promise<void> => {
    setPaletaSaving(true);
    try {
      await guardarColoresApp(paletaColores);
      aplicarPaletaEnApp(fusionarColoresApp(paletaColores) as ColoresPaleta);
      toast.success('Colores guardados y aplicados en toda la app.');
      cerrarModalPaleta();
    } catch (error: unknown) { toast.error((error as Error)?.message || 'No se pudo guardar los colores.'); }
    finally { setPaletaSaving(false); }
  };


  const cargarLogo = async (): Promise<void> => {
    setLogoFetchDone(false);
    try {
      const tieneToken = typeof window !== 'undefined' && Boolean(String(getAuthToken() || '').trim());
      const res = await fetchSplashLogo(tieneToken, { forceRefresh: true });
      setLogoUrl(resolveSplashLogoUrl(res?.logo));
    } catch {
      setLogoUrl(null);
    } finally {
      setLogoFetchDone(true);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargarLogo();
  }, []);


  const subirLogo = async (file?: File): Promise<void> => {
    if (!file) return;
    setLogoUploading(true);
    try {
      const formData = new FormData();
      formData.append('archivo', file);
      const res = await postConfigParametrizacionGuardarLogosCoporativa(formData) as { ok?: boolean; msg?: string } | null;
      if (!res?.ok) throw new Error(res?.msg || 'No se pudo subir el logo');
      invalidateSplashLogoCache();
      await cargarLogo();
      toast.success('Logo subido correctamente.');
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No se pudo subir el logo.');
    } finally {
      setLogoUploading(false);
    }
  };


  const subirFondoLogin = async (file?: File): Promise<void> => {
    if (!file) return;

    setLoginBackgroundUploading(true);
    try {
      const uploaded = await subirImagenFondoLogin(file);
      if (!uploaded?.url) {
        throw new Error('No se recibio la URL de la imagen subida.');
      }

      if (backgroundTarget === 'loading') {
        setLoadingBackgroundUrl(uploaded.url);
        setLoadingBackgroundEnabled(true);
      } else if (backgroundTarget === 'home') {
        setHomeImageUrl(uploaded.url);
        setHomeImageEnabled(true);
      } else {
        setLoginBackgroundUrl(uploaded.url);
        setLoginBackgroundEnabled(true);
      }
      await cargarImagenesFondo();
      toast.success('Imagen subida. Guarda los fondos para publicarla.');
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No se pudo subir la imagen de fondo.');
    } finally {
      setLoginBackgroundUploading(false);
    }
  };


  const guardarFondoLogin = async (): Promise<void> => {
    setLoginBackgroundSaving(true);
    try {
      const normalizedHomeImageUrl = normalizeConfiguredHomeImageUrl(homeImageUrl.trim());
      const payload: BrandingConfig = {
        ...(branding || {}),
        widgets: {
          ...(branding?.widgets || {}),
          loginBackground: {
            imageUrl: normalizeImageRenderUrl(loginBackgroundUrl.trim()),
            enabled: loginBackgroundEnabled,
          },
          loadingBackground: {
            imageUrl: normalizeImageRenderUrl(loadingBackgroundUrl.trim()),
            enabled: loadingBackgroundEnabled,
            title: loadingTextos.title.trim(),
            publicMessage: loadingTextos.publicMessage.trim(),
            privateMessage: loadingTextos.privateMessage.trim(),
          },
          homeImage: {
            imageUrl: normalizedHomeImageUrl,
            enabled: homeImageEnabled && Boolean(normalizedHomeImageUrl),
          },
        },
      };

      const saved = await guardarBrandingPrivado(payload);
      setBranding(saved || payload);
      toast.success('Fondos guardados correctamente.');
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No se pudieron guardar los fondos.');
    } finally {
      setLoginBackgroundSaving(false);
    }
  };


  const seleccionarImagenFondo = (url: string): void => {
    if (backgroundTarget === 'loading') {
      setLoadingBackgroundUrl(url);
      setLoadingBackgroundEnabled(true);
      return;
    }
    if (backgroundTarget === 'home') {
      setHomeImageUrl(url);
      setHomeImageEnabled(true);
      return;
    }

    setLoginBackgroundUrl(url);
    setLoginBackgroundEnabled(true);
  };


  const eliminarFondo = async (imagen: ImagenFondo): Promise<void> => {
    setImagenEliminando(true);
    try {
      await eliminarImagenFondo(imagen.id);
      if (loginBackgroundUrl === imagen.url) setLoginBackgroundUrl('');
      if (loadingBackgroundUrl === imagen.url) setLoadingBackgroundUrl('');
      if (homeImageUrl === imagen.url) {
        setHomeImageUrl('');
        setHomeImageEnabled(false);
      }
      await cargarImagenesFondo();
      setImagenAEliminar(null);
      toast.success('Imagen eliminada correctamente.');
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No se pudo eliminar la imagen.');
    } finally {
      setImagenEliminando(false);
    }
  };


  const reemplazarFondo = async (imagen: ImagenFondo, file?: File): Promise<void> => {
    if (!file) return;

    try {
      const updated = await reemplazarImagenFondo(imagen.id, file);
      if (!updated?.url) {
        throw new Error('No se recibio la URL de la imagen actualizada.');
      }

      if (loginBackgroundUrl === imagen.url) setLoginBackgroundUrl(updated.url);
      if (loadingBackgroundUrl === imagen.url) setLoadingBackgroundUrl(updated.url);
      if (homeImageUrl === imagen.url) setHomeImageUrl(updated.url);
      await cargarImagenesFondo();
      toast.success('Imagen reemplazada correctamente.');
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No se pudo reemplazar la imagen.');
    }
  };

  return {
    cargarImagenesFondo,
    abrirModalPaleta,
    cerrarModalPaleta,
    valorDe,
    handleColorChange,
    guardarYActivarPaleta,
    cargarLogo,
    subirLogo,
    subirFondoLogin,
    guardarFondoLogin,
    seleccionarImagenFondo,
    eliminarFondo,
    reemplazarFondo,
    paletaModalOpen,
    ayudaPaletaOpen,
    setAyudaPaletaOpen,
    paletaColores,
    paletaLoading,
    paletaSaving,
    loginBackgroundUrl,
    setLoginBackgroundUrl,
    loginBackgroundEnabled,
    setLoginBackgroundEnabled,
    loadingBackgroundUrl,
    setLoadingBackgroundUrl,
    loadingBackgroundEnabled,
    setLoadingBackgroundEnabled,
    loadingTextos,
    setLoadingTextos,
    backgroundTarget,
    setBackgroundTarget,
    imagenesFondo,
    imagenesLoading,
    imagenAEliminar,
    setImagenAEliminar,
    imagenEliminando,
    loginBackgroundUploading,
    loginBackgroundSaving,
    homeImageUrl,
    setHomeImageUrl,
    homeImageEnabled,
    setHomeImageEnabled,
    homeImagePickerOpen,
    setHomeImagePickerOpen,
    logoUrl,
    logoFetchDone,
    logoUploading,
  };
}
