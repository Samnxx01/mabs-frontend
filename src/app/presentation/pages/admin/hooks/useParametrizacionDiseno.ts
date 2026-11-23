import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { getRouteCatalog, RouteCatalogItem } from '@/app/services/routeService';
import { AccionBackend, BrandingConfig, guardarBrandingPrivado, obtenerAccionesWidgetPrivado, obtenerBrandingPrivado, subirImagenFondoLogin } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { DesignFormState, DEFAULT_FORM, parseJsonTokens, parseAllowedPaths, ParametrizacionDisenoProps } from './parametrizacionDisenoTipos';

/**
 * Estado, efectos y acciones de ParametrizacionDiseno. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionDiseno(props: ParametrizacionDisenoProps) {
  const { initialRoute } = props;

  const [loading, setLoading] = useState<boolean>(true);

  const [saving, setSaving] = useState<boolean>(false);

  const [branding, setBranding] = useState<BrandingConfig | null>(null);

  const [routes, setRoutes] = useState<RouteCatalogItem[]>([]);

  const [selectedRoute, setSelectedRoute] = useState<string>(initialRoute || '*');

  const [form, setForm] = useState<DesignFormState>(DEFAULT_FORM);

  const [accionesTenant, setAccionesTenant] = useState<AccionBackend[]>([]);

  const [accionesSistema, setAccionesSistema] = useState<AccionBackend[]>([]);

  const [uploadingLoginBackground, setUploadingLoginBackground] = useState<boolean>(false);


  useEffect(() => {
    const loadData = async (): Promise<void> => {
      try {
        setLoading(true);
        const [catalog, brandingData] = await Promise.all([
          getRouteCatalog(),
          obtenerBrandingPrivado()
        ]);
        setRoutes(catalog);
        setBranding(brandingData || {});
        const acciones = await obtenerAccionesWidgetPrivado();
        setAccionesTenant(acciones.accionesTenant);
        setAccionesSistema(acciones.accionesSistema);
      } catch (error) {
        console.error(error);
        toast.error('No se pudo cargar la parametrización de diseño');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);


  const routeOptions = useMemo(() => {
    const dynamicRoutes = routes.map((route) => ({
      key: route.path,
      label: `${route.path} (${route.layout})`
    }));
    return [{ key: '*', label: 'Todas las rutas' }, ...dynamicRoutes];
  }, [routes]);


  useEffect(() => {
    if (initialRoute) {
      setSelectedRoute(initialRoute);
    }
  }, [initialRoute]);


  useEffect(() => {
    const routeConfigs = Array.isArray(branding?.widgets?.routes)
      ? (branding?.widgets?.routes as Array<Record<string, unknown>>)
      : [];

    const activeRouteConfig = routeConfigs.find((item) => String(item.route) === selectedRoute);
    const overrides = (activeRouteConfig?.overrides || {}) as Record<string, any>;
    const tokens = (overrides?.tokens || {}) as Record<string, string>;
    const navigation = (branding?.widgets?.navigation || {}) as Record<string, any>;
    const loginBackground = (branding?.widgets?.loginBackground || {}) as Record<string, any>;
    const allowedPaths = Array.isArray(navigation.allowedPaths) ? navigation.allowedPaths : [];

    setForm({
      fontFamilyBase: String(overrides?.tipografia?.fontFamilyBase || ''),
      fontFamilyHeading: String(overrides?.tipografia?.fontFamilyHeading || ''),
      lightPrimary: String(overrides?.paleta?.light?.primary || ''),
      darkPrimary: String(overrides?.paleta?.dark?.primary || ''),
      lightBackground: String(overrides?.paleta?.light?.background || ''),
      darkBackground: String(overrides?.paleta?.dark?.background || ''),
      buttonRadius: String(overrides?.botones?.radius || ''),
      buttonWeight: String(overrides?.botones?.fontWeight || ''),
      buttonHeight: String(tokens['button-height'] || ''),
      buttonShadow: String(tokens['button-shadow'] || ''),
      cardRadius: String(tokens['card-radius'] || ''),
      cardShadow: String(tokens['card-shadow'] || ''),
      cardBorder: String(tokens['card-border'] || ''),
      inputRadius: String(tokens['input-radius'] || ''),
      inputBorder: String(tokens['input-border'] || ''),
      inputBackground: String(tokens['input-bg'] || ''),
      tokensJson: JSON.stringify(tokens, null, 2),
      loginPath: String(navigation.login?.path || DEFAULT_FORM.loginPath),
      loginEnabled: navigation.login?.enabled !== false,
      postLoginPath: String(navigation.postLogin?.path || DEFAULT_FORM.postLoginPath),
      postLoginEnabled: navigation.postLogin?.enabled !== false,
      logoutPath: String(navigation.logout?.path || DEFAULT_FORM.logoutPath),
      logoutEnabled: navigation.logout?.enabled !== false,
      registerPath: String(navigation.register?.path || DEFAULT_FORM.registerPath),
      registerEnabled: navigation.register?.enabled !== false,
      forgotPasswordPath: String(navigation.forgotPassword?.path || DEFAULT_FORM.forgotPasswordPath),
      forgotPasswordEnabled: navigation.forgotPassword?.enabled !== false,
      publicHomePath: String(navigation.publicHome?.path || DEFAULT_FORM.publicHomePath),
      publicHomeEnabled: navigation.publicHome?.enabled !== false,
      loginBackgroundUrl: normalizeImageRenderUrl(loginBackground.imageUrl),
      loginBackgroundEnabled: loginBackground.enabled !== false,
      allowedPathsJson: JSON.stringify(
        allowedPaths.length > 0 ? allowedPaths : JSON.parse(DEFAULT_FORM.allowedPathsJson),
        null,
        2
      )
    });
  }, [branding, selectedRoute]);


  const updateForm = (key: keyof DesignFormState, value: string): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };


  const updateToggle = (key: keyof DesignFormState, value: boolean): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };


  const handleUploadLoginBackground = async (file?: File): Promise<void> => {
    if (!file) return;

    try {
      setUploadingLoginBackground(true);
      const uploaded = await subirImagenFondoLogin(file);
      if (!uploaded?.url) {
        throw new Error('No se recibio la URL de la imagen subida');
      }

      setForm((prev) => ({
        ...prev,
        loginBackgroundUrl: normalizeImageRenderUrl(uploaded.url),
        loginBackgroundEnabled: true
      }));
      toast.success('Imagen de fondo subida. Guarda el diseno para publicarla en login.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo subir la imagen de fondo';
      toast.error(message);
    } finally {
      setUploadingLoginBackground(false);
    }
  };


  const handleSave = async (): Promise<void> => {
    if (!branding) return;

    try {
      setSaving(true);
      const tokens = parseJsonTokens(form.tokensJson);
      const allowedPaths = parseAllowedPaths(form.allowedPathsJson);

      const routeConfigs = Array.isArray(branding.widgets?.routes)
        ? ([...branding.widgets?.routes] as Array<Record<string, unknown>>)
        : [];

      const tokensFusionados: Record<string, string> = {
        ...tokens,
        ...(form.buttonHeight ? { 'button-height': form.buttonHeight } : {}),
        ...(form.buttonShadow ? { 'button-shadow': form.buttonShadow } : {}),
        ...(form.cardRadius ? { 'card-radius': form.cardRadius } : {}),
        ...(form.cardShadow ? { 'card-shadow': form.cardShadow } : {}),
        ...(form.cardBorder ? { 'card-border': form.cardBorder } : {}),
        ...(form.inputRadius ? { 'input-radius': form.inputRadius } : {}),
        ...(form.inputBorder ? { 'input-border': form.inputBorder } : {}),
        ...(form.inputBackground ? { 'input-bg': form.inputBackground } : {})
      };

      const nextRouteConfig = {
        route: selectedRoute,
        overrides: {
          tipografia: {
            fontFamilyBase: form.fontFamilyBase || undefined,
            fontFamilyHeading: form.fontFamilyHeading || undefined
          },
          paleta: {
            light: {
              primary: form.lightPrimary || undefined,
              background: form.lightBackground || undefined
            },
            dark: {
              primary: form.darkPrimary || undefined,
              background: form.darkBackground || undefined
            }
          },
          botones: {
            radius: form.buttonRadius || undefined,
            fontWeight: form.buttonWeight || undefined
          },
          tokens: tokensFusionados
        }
      };

      const index = routeConfigs.findIndex((item) => String(item.route) === selectedRoute);
      if (index >= 0) {
        routeConfigs[index] = nextRouteConfig;
      } else {
        routeConfigs.push(nextRouteConfig);
      }

      const payload: BrandingConfig = {
        ...branding,
        widgets: {
          ...(branding.widgets || {}),
          routes: routeConfigs,
          loginBackground: {
            imageUrl: normalizeImageRenderUrl(form.loginBackgroundUrl.trim()),
            enabled: form.loginBackgroundEnabled
          },
          navigation: {
            login: {
              path: form.loginPath.trim(),
              enabled: form.loginEnabled
            },
            postLogin: {
              path: form.postLoginPath.trim(),
              enabled: form.postLoginEnabled
            },
            logout: {
              path: form.logoutPath.trim(),
              enabled: form.logoutEnabled
            },
            register: {
              path: form.registerPath.trim(),
              enabled: form.registerEnabled
            },
            forgotPassword: {
              path: form.forgotPasswordPath.trim(),
              enabled: form.forgotPasswordEnabled
            },
            publicHome: {
              path: form.publicHomePath.trim(),
              enabled: form.publicHomeEnabled
            },
            allowedPaths
          }
        }
      };

      const saved = await guardarBrandingPrivado(payload);
      setBranding(saved || payload);
      toast.success('Parametrización de diseño guardada correctamente');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al guardar diseño';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return {
    routeOptions,
    updateForm,
    updateToggle,
    handleUploadLoginBackground,
    handleSave,
    loading,
    saving,
    selectedRoute,
    setSelectedRoute,
    form,
    accionesTenant,
    accionesSistema,
    uploadingLoginBackground,
  };
}
