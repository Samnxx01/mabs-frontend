/**
 * @module
 * Vista contenedora del panel de comisiones.
 * Compone widgets y conecta el filtro y la visibilidad del buscador con useComisionesMembresia.
 */
import { useComisionesMembresia } from '@/app/hooks/useComisionesMembresia';
import { BarChart3 } from 'lucide-react';
import KPIGlobal from './KPIGlobal';
import KPIUsuarioMembresia from './KPIUsuarioMembresia';

export default function Comisiones() {
    const { filtro, setFiltro, puedeBuscar } = useComisionesMembresia();
    return (
        <div className="min-h-screen bg-background">
            <div className="border-b border-border/50 bg-card/60 backdrop-blur-sm sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm shrink-0">
                            <BarChart3 className="w-4 h-4 text-primary-foreground" />
                        </div>
                        <div>
                            <h1 className="text-sm font-semibold text-foreground leading-none">
                                Panel de Comisiones
                            </h1>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Rendimiento global de membresías y detalle de comisiones por referidor
                            </p>
                        </div>
                    </div>

                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
                <KPIGlobal />
                <KPIUsuarioMembresia
                    filtro={filtro}
                    showSearch={puedeBuscar}
                    onFiltroChange={setFiltro}
                />
            </div>
        </div>
    );
}

