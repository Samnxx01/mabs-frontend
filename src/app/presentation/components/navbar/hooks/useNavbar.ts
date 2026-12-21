import React, { useState, useEffect } from 'react';
import { themeColor } from '@/app/utils/themeColors';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { useCart } from '@/app/providers/CartProvider';
import { User, ShieldCheck, LogOut, Crown, Home, LayoutDashboard, Settings, Landmark, Circle } from 'lucide-react';
import { useMiniCartConfig } from '@/app/hooks/useMiniCartConfig';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useMenuSostenido } from '@/app/hooks/useMenuSostenido';
import { groupCartItemsByProduct } from '@/app/presentation/components/carrito/cartColorQtyCache';
import { type CartItem as CartItemType } from '@/types/common';
import { fetchSplashLogo, invalidateSplashLogoCache, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { normalizeLogoDimensiones } from '@/app/utils/logoDimensiones';
import { confirmarCerrarSesion } from '@/app/utils/confirmarCerrarSesion';
import { clearSessionCaches, getNavbarNavigationRoutes, getMenuUsuarioRoutes, MenuUsuarioItem } from '@/app/services/routeService';
import { GOBERNANZA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { getGovernedLogoutPath } from '@/app/services/governedNavigation';
import { resolveUserDisplayName, resolveUserInitial } from '@/app/presentation/utils/resolveUserDisplayName';
import { getAuthToken } from '@/app/services/sesionService';
import { MenuItem } from './navbarTipos';

/**
 * Estado, efectos y acciones de Navbar. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useNavbar() {
  const navigate = useNavigate();

  const location = useLocation();

  const { user, logout } = useAuth();

  const { cartItems, removeFromCart, updateVariantQuantity, updateQuantity } = useCart();

  const cartGroups = groupCartItemsByProduct(cartItems as CartItemType[]);

  const { config: miniCartConfig } = useMiniCartConfig();

  const useSidePanel = cartGroups.length > miniCartConfig.sidePanelThreshold;

  const [cartPanelOpen, setCartPanelOpen] = useState(false);

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const cartTotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const [perfilMenuOpen, handlePerfilMenuOpenChange] = useMenuSostenido();


  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [logoError, setLogoError] = useState<boolean>(false);

  const [logoLoading, setLogoLoading] = useState<boolean>(true);

  const [logoDims, setLogoDims] = useState(() => normalizeLogoDimensiones());

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  const [menuUsuarioItems, setMenuUsuarioItems] = useState<MenuUsuarioItem[]>([]);

  const menuItemsWithoutCart = menuItems.filter((item) => {
    const normalizedLabel = String(item.label || '').trim().toLowerCase();
    const normalizedPath = String(item.path || '').trim().toLowerCase();
    return normalizedLabel !== 'carrito' && normalizedPath !== '/carrito';
  });


  /** Consulta el logo con promesas (los setState quedan en callbacks); `logoLoading` lo enciende quien llama. */
  const consultarLogo = (forceRefresh = false): Promise<void> => {
    const useAuthLogo = Boolean(getAuthToken());
    return fetchSplashLogo(useAuthLogo, { forceRefresh })
      .then((logoRes) => {
        const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
        setLogoDims(normalizeLogoDimensiones(logoRes?.logo?.dimensiones));
        if (nextLogoUrl) {
          setLogoUrl(nextLogoUrl);
          setLogoError(false);
        } else {
          setLogoUrl(null);
          setLogoError(false);
        }
      })
      .catch((err: unknown) => {
        console.error('Error al cargar logo del header:', err);
        setLogoError(true);
        setLogoUrl(null);
      })
      .finally(() => setLogoLoading(false));
  };




  // Al montar y al cambiar de usuario el indicador del logo se enciende durante el render (no en el efecto).
  useAjustarAlCambiar([user], () => setLogoLoading(true), { incluirMontaje: true });

  useEffect(() => {
    const fetchHeaderData = (): Promise<void> => Promise.all([
      getNavbarNavigationRoutes(!!user),
      user ? getMenuUsuarioRoutes() : Promise.resolve([])
    ])
      .then(([dynamicRoutes, usuarioItems]) => {
        setMenuItems(dynamicRoutes.map((route) => ({
          label: route.label,
          path: route.path
        })));

        setMenuUsuarioItems(usuarioItems);
      })
      .catch((err: unknown) => {
        console.error('Error en el flujo de header dinamico:', err);
        setMenuItems([]);
      });

    // Usa la caché compartida: el servicio la descarta solo cuando el servidor avisa de un cambio.
    void consultarLogo();
    void fetchHeaderData();
  }, [user]);


  useEffect(() => {
    const onAuthChanged = (): void => {
      invalidateSplashLogoCache();
      setLogoLoading(true);
      void consultarLogo(true);
    };
    // Cambio de logo avisado en vivo (la caché ya se descartó): se vuelve a leer una vez.
    const onLogoUpdated = (): void => {
      setLogoLoading(true);
      void consultarLogo();
    };
    window.addEventListener('mabs-auth-changed', onAuthChanged);
    window.addEventListener('mabs-corporate-logo-updated', onLogoUpdated);
    return () => {
      window.removeEventListener('mabs-auth-changed', onAuthChanged);
      window.removeEventListener('mabs-corporate-logo-updated', onLogoUpdated);
    };
  }, [user]);


  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const refreshMenus = (): void => {
      clearSessionCaches();
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        void Promise.all([
          getNavbarNavigationRoutes(Boolean(user)),
          user ? getMenuUsuarioRoutes() : Promise.resolve([]),
        ]).then(([dynamicRoutes, usuarioItems]) => {
          setMenuItems(dynamicRoutes.map((route) => ({
            label: route.label,
            path: route.path,
          })));
          setMenuUsuarioItems(usuarioItems);
        }).catch((error) => {
          console.error('Error actualizando menu en tiempo real:', error);
        });
      }, 150);
    };

    window.addEventListener(GOBERNANZA_BROWSER_EVENT, refreshMenus);
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      window.removeEventListener(GOBERNANZA_BROWSER_EVENT, refreshMenus);
    };
  }, [user]);


  useEffect(() => {
    const handleScroll = (): void => {
      setIsScrolled(window.pageYOffset > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);


  const handleRemoveGroup = async (lines: CartItemType[]): Promise<void> => {
    const name = lines[0]?.name || 'este producto';
    const { swalFire: Swal } = await import('@/lib/sweetalert');
    const result = await Swal({
      title: '¿Eliminar producto?',
      text: `¿Estás seguro de que quieres eliminar ${name} del carrito?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: themeColor('destructive'),
      cancelButtonColor: themeColor('primary'),
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (result.isConfirmed) {
      try {
        for (const line of lines) {
          await removeFromCart(line.id, line.color?.pantone, line.backendItemId);
        }
        toast.success('Producto eliminado del carrito');
      } catch (err: unknown) {
        const msg = err instanceof Error
          ? err.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudo eliminar el producto';
        toast.error(msg);
      }
    }
  };


  const handleVariantQuantityChange = async (
    line: CartItemType,
    color: CartItemType['color'],
    newQuantity: number,
  ): Promise<void> => {
    try {
      if (color) {
        await updateVariantQuantity(line, color, newQuantity);
      } else {
        // Línea sin tono asociado: se actualiza directo por su id de ítem en backend.
        await updateQuantity(line.id, undefined, newQuantity, line.backendItemId);
      }
      if (newQuantity < 1) {
        toast.success(color ? 'Tono eliminado del carrito' : 'Producto eliminado del carrito', { autoClose: 1000 });
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo actualizar la cantidad');
    }
  };


  const handleLogout = async (): Promise<void> => {
    if (await confirmarCerrarSesion()) {
      logout();
      navigate(getGovernedLogoutPath());
      toast.success('Sesión cerrada correctamente');
    }
  };


  const isLinkActive = (path: string): boolean => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };


  const getUserInitials = (): string => resolveUserInitial(user);


  const getUserName = (): string => resolveUserDisplayName(user);


  const getUserEmail = (): string => {
    if (!user) return '';
    return user.correo || '';
  };


  const getUserRoleLabel = (): string => {
    if (!user) return '';
    const tenantRole = user.auth?.tenantScope?.rol?.nombre;
    return String(user.rolInfo?.nombre || tenantRole || user.rol || user.role || '').trim();
  };


  const getUserProfileLabel = (): string => {
    if (!user?.perfil) return '';
    const profileTypeLabels: Record<string, string> = {
      SUPER_ADMIN: 'Perfil SuperAdmin',
      TENANT_GLOBAL: 'Perfil TenantGlobal',
      TENANT_CORPORATIVO: 'Perfil corporativo',
      CLIENTE: 'Perfil cliente',
    };
    const tipo = String(user.perfil.tipo || '').trim().toUpperCase();
    const base = profileTypeLabels[tipo] || 'Perfil';
    const detalle = user.perfil.cargo || user.perfil.cc || '';
    return [base, detalle].filter(Boolean).join(' | ');
  };


  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
    const target = e.target as HTMLImageElement;
    target.onerror = null;
    target.src = "https://placehold.co/48x48/f3f4f6/a3a3a3?text=IMG";
  };


  const handleLogoError = (): void => {
    if (!logoError && logoUrl) {
      console.warn('⚠️ Error al renderizar imagen del logo, usando fallback');
      setLogoError(true);
      setLogoUrl(null);
    }
  };


  const miniCartBodyProps = {
    groups: cartGroups,
    cartTotal,
    config: miniCartConfig,
    onRemoveGroup: (lines: CartItemType[]) => { void handleRemoveGroup(lines); },
    onQuantityChange: (
      line: CartItemType,
      color: CartItemType['color'],
      qty: number,
    ) => { void handleVariantQuantityChange(line, color, qty); },
    onImageError: handleImageError,
  };


  const ICON_MAP: Record<string, React.ElementType> = {
    USER: User,
    SHIELD_CHECK: ShieldCheck,
    CROWN: Crown,
    LOG_OUT: LogOut,
    HOME: Home,
    LAYOUT_DASHBOARD: LayoutDashboard,
    SETTINGS: Settings,
    LANDMARK: Landmark,
    CIRCLE: Circle,
  };


  const resolveIconComponent = (icon: string | null): React.ElementType => {
    const key = String(icon || '').toUpperCase();
    return ICON_MAP[key] || Circle;
  };

  return {
    navigate,
    useSidePanel,
    totalItems,
    menuItemsWithoutCart,
    handleLogout,
    isLinkActive,
    getUserInitials,
    getUserName,
    getUserEmail,
    getUserRoleLabel,
    getUserProfileLabel,
    handleLogoError,
    miniCartBodyProps,
    resolveIconComponent,
    cartPanelOpen,
    setCartPanelOpen,
    isScrolled,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    perfilMenuOpen,
    handlePerfilMenuOpenChange,
    logoUrl,
    logoError,
    logoLoading,
    logoDims,
    menuUsuarioItems,
    user,
    cartItems,
  };
}
