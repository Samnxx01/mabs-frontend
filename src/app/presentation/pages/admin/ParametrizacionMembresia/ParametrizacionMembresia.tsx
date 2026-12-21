import { useState } from 'react';
import BeneficioPipelineAModal from './BeneficioPipelineAModal';
import CobrosComisionesModal from './CobrosComisionesModal';
import RenovacionesClientesModal from './RenovacionesClientesModal';
import { ClipboardList, MailCheck, Settings } from 'lucide-react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { MEMBERSHIP_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import ConfiguracionMembresia from './Configuracionmembresia';
import TiemposWompiModal from '@/app/presentation/components/pagos/TiemposWompiModal';
import GestionMonedas from './Gestionmonedas';
import ZonaCritica from './Zonacritica';
import AuditoriaCorreoActivacionDialog from './AuditoriaCorreoActivacionDialog';
import AuditoriaPagosMembresiaDialog from './AuditoriaPagosMembresiaDialog';

/**
 * Capas y carga:
 * - Carga de la pantalla: lazy por nombre de archivo (router/componentRegistry#getLazyComponent), segun la ruta dinamica del backend.
 * - Hijos importados de forma directa (mismo chunk): Configuracionmembresia, Gestionmonedas, Zonacritica y los dos dialogos de auditoria.
 * - Componente -> hook (NO EXISTE; esta pagina solo guarda que dialogo esta abierto) -> services: NO EXISTE.
 * - Orden de peticiones: las hacen los hijos al montar, en paralelo entre si. Los dialogos piden al abrirse.
 * - Peticiones repetidas al montar: monedas (3 consumidores) y lista de precios (2); apiFetch comparte los GET identicos en vuelo.
 * - Recarga y cache: ver cada hijo; cache NO EXISTE.
 */
export default function ParametrizacionMembresia() {
    const [auditoriaAbierta, setAuditoriaAbierta] = useState(false);
    const [auditoriaPagosAbierta, setAuditoriaPagosAbierta] = useState(false);

    return (
        <div className="min-h-screen bg-background py-8 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-wrap items-center gap-3 border-b border-border/40 pb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Settings className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground tracking-tight">
                            Gestión de Membresías
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Administra la parametrización, monedas y precios del sistema de membresías
                        </p>
                    </div>
                    <div className="ml-auto flex flex-wrap gap-2">
                        <CobrosComisionesModal configurar />
                        <RenovacionesClientesModal />
                        <BeneficioPipelineAModal />
                        <CobrosComisionesModal />
                        <TiemposWompiModal dominio="membresia" />
                        <GovernedButton
                            actionId={MEMBERSHIP_ACTION_IDS.OPEN_PAYMENT_AUDIT}
                            type="button"
                            variant="outline"
                            className="gap-2"
                            onClick={() => setAuditoriaPagosAbierta(true)}
                        >
                            <ClipboardList className="h-4 w-4" />
                            Auditoría de pagos
                        </GovernedButton>
                        <GovernedButton
                            actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
                            type="button"
                            variant="outline"
                            className="gap-2"
                            onClick={() => setAuditoriaAbierta(true)}
                        >
                            <MailCheck className="h-4 w-4" />
                            Auditoría de correos
                        </GovernedButton>
                    </div>
                </div>

                {/* Grid de componentes hijos */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Configuración de Membresías — ocupa ancho completo en lg */}
                    <div className="lg:col-span-2">
                        <ConfiguracionMembresia />

                    </div>

                    {/* Administración de Monedas */}
                    <GestionMonedas />

                    {/* Zona Crítica */}
                    <ZonaCritica />
                </div>
            </div>

            <AuditoriaCorreoActivacionDialog open={auditoriaAbierta} onClose={() => setAuditoriaAbierta(false)} />
            <AuditoriaPagosMembresiaDialog open={auditoriaPagosAbierta} onClose={() => setAuditoriaPagosAbierta(false)} />
        </div>
    );
}
