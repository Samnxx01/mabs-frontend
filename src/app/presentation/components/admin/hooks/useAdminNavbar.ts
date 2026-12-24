import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/app/providers/TemaProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { useMenuSostenido } from '@/app/hooks/useMenuSostenido';
import { invalidateResolvedMenuTagsCache } from '@/app/services/menuTagsRequest';
import { GOBERNANZA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { getMenuUsuarioRoutes, getPrivateHomeRoute, readCachedPrivateHomeRoute, type MenuUsuarioItem } from '@/app/services/routeService';
import { getGovernedLogoutPath } from '@/app/services/governedNavigation';
import { resolveUserDisplayName, resolveUserInitial } from '@/app/presentation/utils/resolveUserDisplayName';
import { User as UserIcon } from 'lucide-react';
import { type AdminNavbarProps } from '@/types/components';
import { confirmarCerrarSesion } from '@/app/utils/confirmarCerrarSesion';
import { ADMIN_BAR_MIN, getNavbarLogoStyle, normalizeLogoDimensiones } from '@/app/utils/logoDimensiones';
import { getParametrizacionListarLogosCoporativoAdmin } from '@/app/services/admin/adminNavbarService';
import { MENU_ICON_MAP } from './adminNavbarTipos';

/**
 * Estado, efectos y acciones de AdminNavbar. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAdminNavbar(props: AdminNavbarProps) {
  const { mobileOpen, setMobileOpen } = props;

  const navigate = useNavigate()

  const { user, logout } = useAuth()

  const { theme, setTheme } = useTheme()

  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  const [logoLoading, setLogoLoading] = useState<boolean>(true)

  const [logoDims, setLogoDims] = useState(() => normalizeLogoDimensiones())

  const [adminHomePath, setAdminHomePath] = useState<string>('/admin')

  const [dynamicMenuItems, setDynamicMenuItems] = useState<MenuUsuarioItem[]>([])

  const [menuOpen, setMenuOpen] = useMenuSostenido()


  // Se vuelve a pedir el logo cuando el admin lo cambia, sin indicador de carga.
  const versionLogo = useVersionContenidoPublico('logos-corporativos')
  const versionLogoAplicada = useRef(versionLogo)

  useEffect(() => {
    let active = true
    const recargaEnVivo = versionLogoAplicada.current !== versionLogo
    versionLogoAplicada.current = versionLogo

    const cargarLogoAdmin = async (): Promise<void> => {
      if (!recargaEnVivo) setLogoLoading(true)
      try {
        const resContextual = await getParametrizacionListarLogosCoporativoAdmin()

        if (!active) return

        setLogoDims(normalizeLogoDimensiones(resContextual?.logo?.dimensiones))

        if (resContextual?.ok && resContextual?.logo?.dataUrl) {
          setLogoUrl(resContextual.logo.dataUrl)
          return
        }

        if (resContextual?.ok && resContextual?.logo?.base64 && resContextual?.logo?.mimetype) {
          setLogoUrl(`data:${resContextual.logo.mimetype};base64,${resContextual.logo.base64}`)
          return
        }
        setLogoUrl(null)
      } catch {
        if (!active) return
        // No fallback sin JWT: evita mostrar un logo publico global (otra marca) en rutas admin.
        if (!recargaEnVivo) setLogoUrl(null)
      } finally {
        if (active) setLogoLoading(false)
      }
    }

    cargarLogoAdmin()
    return () => {
      active = false
    }
  }, [user?.iud, user?._id, user?.correo, user?.rol, versionLogo])


  // El espaciador de AdminLayout lee estas variables para igualar el alto del header fijo.
  useEffect(() => {
    const style = getNavbarLogoStyle(logoDims.privado, ADMIN_BAR_MIN) as Record<string, string>
    const root = document.documentElement
    root.style.setProperty('--admin-bar-h-m', style['--bar-h-m'])
    root.style.setProperty('--admin-bar-h-d', style['--bar-h-d'])
    return () => {
      root.style.removeProperty('--admin-bar-h-m')
      root.style.removeProperty('--admin-bar-h-d')
    }
  }, [logoDims])


  useEffect(() => {
    let active = true

    const cargarShortcuts = async (): Promise<void> => {
      try {
        const privateHome = await getPrivateHomeRoute()

        if (!active) return
        setAdminHomePath(privateHome || readCachedPrivateHomeRoute() || '/public/render/home')
      } catch {
        if (!active) return
        setAdminHomePath(readCachedPrivateHomeRoute() || '/public/render/home')
      }
    }

    cargarShortcuts()
    return () => {
      active = false
    }
  }, [user?.iud, user?._id, user?.correo])


  // Con promesas (no async/await) para que los setState queden dentro de callbacks y no cuenten como síncronos en el efecto.
  const cargarMenuDinamico = useCallback((): Promise<void> => getMenuUsuarioRoutes()
    .then((resolvedItems) => {
      setDynamicMenuItems(Array.isArray(resolvedItems) ? resolvedItems : [])
    })
    .catch((error: unknown) => {
      console.error('Error cargando menu dinamico del avatar:', error)
      setDynamicMenuItems([])
    }), [])


  useEffect(() => {
    void cargarMenuDinamico()

    // Cambio local o aviso en vivo del servidor: se descarta la respuesta cacheada y se vuelve a leer.
    const handleMenuUpdated = (): void => {
      invalidateResolvedMenuTagsCache()
      void cargarMenuDinamico()
    }

    window.addEventListener('user-menu-tags-updated', handleMenuUpdated)
    window.addEventListener(GOBERNANZA_BROWSER_EVENT, handleMenuUpdated)
    return () => {
      window.removeEventListener('user-menu-tags-updated', handleMenuUpdated)
      window.removeEventListener(GOBERNANZA_BROWSER_EVENT, handleMenuUpdated)
    }
  }, [cargarMenuDinamico, user?._id])


  useEffect(() => {
    if (!menuOpen) return
    void cargarMenuDinamico()
  }, [menuOpen, cargarMenuDinamico])


  const toggleTheme = (): void => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }


  const handleLogout = async (): Promise<void> => {
    if (!(await confirmarCerrarSesion())) return
    logout()
    navigate(getGovernedLogoutPath())
  }


  const handleMenuToggle = (): void => {
    if (setMobileOpen) {
      setMobileOpen(!mobileOpen)
    }
  }


  const getUserInitials = (): string => resolveUserInitial(user)


  const getUserName = (): string => resolveUserDisplayName(user)


  const getUserEmail = (): string => {
    if (!user) return ''
    return user.correo || ''
  }


  const getUserRoleLabel = (): string => {
    if (!user) return ''
    const tenantRole = user.auth?.tenantScope?.rol?.nombre
    return String(user.rolInfo?.nombre || tenantRole || user.rol || user.role || '').trim()
  }


  const menuItems = [...dynamicMenuItems]
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.label || '').localeCompare(String(b.label || '')))
    .map((item) => ({
      key: item.key,
      label: item.label,
      path: item.path,
      Icon: MENU_ICON_MAP[String(item.icon || '').toUpperCase()] || UserIcon,
      visible: true,
    }))


  const visibleMenuItems = menuItems.filter((item) => item.visible && item.path)

  return {
    navigate,
    toggleTheme,
    handleLogout,
    handleMenuToggle,
    getUserInitials,
    getUserName,
    getUserEmail,
    getUserRoleLabel,
    visibleMenuItems,
    logoUrl,
    setLogoUrl,
    logoLoading,
    logoDims,
    adminHomePath,
    menuOpen,
    setMenuOpen,
    theme,
  };
}
