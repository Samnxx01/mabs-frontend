import Precarga from '@/app/presentation/components/common/Precarga';
import React, { Suspense, useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import AdminNavbar from '@/app/presentation/components/admin/AdminNavbar'
import AdminSidebar from '@/app/presentation/components/admin/AdminSidebar'
import { shouldShowAdminHerenciaSinPermisoAlert } from '@/app/services/routeService'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { AlertTriangle } from 'lucide-react'
import { GovernanceButtonScopeProvider } from '@/app/presentation/actions'
import ContenidoRuta from '@/app/presentation/components/contenido/ContenidoRuta'
import MembresiaRenovacionModal from '@/app/presentation/components/perfil/MembresiaRenovacionModal'

export default function AdminLayout() {
    const { user } = useAuth()
    const location = useLocation()
    const [mobileOpen, setMobileOpen] = useState(false)
    const [sinPermisoPorHerencia, setSinPermisoPorHerencia] = useState(null)

    useEffect(() => {
        setSinPermisoPorHerencia(null)
        let active = true
        void (async () => {
            try {
                const show = await shouldShowAdminHerenciaSinPermisoAlert(location.pathname)
                if (active) setSinPermisoPorHerencia(show)
            } catch (error) {
                console.error('[MABS][AdminLayout] Error verificando permisos', {
                    pathname: location.pathname,
                    error,
                })
                if (active) setSinPermisoPorHerencia(false)
            }
        })()
        return () => {
            active = false
        }
    }, [location.pathname])

    if (!user) {
        return (
            <Precarga mensaje="Restaurando tu sesión" />
        )
    }

    return (
        <div className="flex">
            <AdminNavbar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
            <AdminSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
            <MembresiaRenovacionModal />
            <main
                className="min-w-0 flex-1 p-3 bg-background min-h-screen"
            >
                <div className="h-[var(--admin-bar-h-m,64px)] md:h-[var(--admin-bar-h-d,64px)]" /> {/* Spacer for fixed navbar */}

                {sinPermisoPorHerencia === true && (
                    <Alert variant="destructive" className="mb-4 border-destructive/60">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Sin permisos para esta vista</AlertTitle>
                        <AlertDescription>
                            Tu herencia de vistas no autoriza el acceso a esta pantalla según la parametrización actual.
                            Si la necesitas, solicita permisos al administrador del tenant.
                        </AlertDescription>
                    </Alert>
                )}

                {sinPermisoPorHerencia === null ? (
                    <Precarga mensaje="Verificando permisos de la vista" />
                ) : sinPermisoPorHerencia === true ? (
                    <div className="rounded-lg border border-dashed border-border bg-muted/20 px-6 py-12 text-center text-sm text-muted-foreground">
                        No puedes usar acciones de esta pantalla (editar colores, usuarios, parametrización, etc.)
                        hasta que tu herencia incluya esta vista y las acciones correspondientes.
                    </div>
                ) : (
                    <GovernanceButtonScopeProvider>
                        <Suspense fallback={<Precarga mensaje="Cargando vista" />}>
                            <Outlet />
                        </Suspense>
                        {/* Contenido administrado asociado a la ruta actual: se
                            muestra solo si existe un registro activo para ella. */}
                        <ContenidoRuta />
                    </GovernanceButtonScopeProvider>
                )}

            </main>
        </div>
    )
}
