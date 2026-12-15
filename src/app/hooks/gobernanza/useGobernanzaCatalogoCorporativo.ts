import { getCorporativoListarCatalogoTenantCorporativo,postConfigPermisosCorporativoInicializarCatalogo } from "@/app/services/admin/parametrosGobernanzaService";
import { useState } from "react";
import { toast } from "react-toastify";

export function useGobernanzaCatalogoCorporativo() {

    const [catalogSeedRunning, setCatalogSeedRunning] = useState(false);

    const [catalogItems, setCatalogItems] = useState<{
        iud: string;
        tipo_comprador: string;
        sigla: string;
        esDefault: boolean;
    }[]>([]);

    const [catalogItemsLoaded, setCatalogItemsLoaded] = useState(false);

    const [deltaByEndpoint, setDeltaByEndpoint] = useState<Record<string, any>>({});

    const [loadingDeltaByEndpoint, setLoadingDeltaByEndpoint] = useState<Record<string, boolean>>({});

    const [tenantFilterByEndpoint, setTenantFilterByEndpoint] = useState<Record<string, string>>({});

    const [saFilterByEndpoint, setSaFilterByEndpoint] = useState<Record<string, string>>({});

    const loadCatalogItems = async () => {
        try {
            const res = await getCorporativoListarCatalogoTenantCorporativo();
            setCatalogItems(Array.isArray(res?.data) ? res.data : []);
        }
        catch {
            // ignore
        }
        finally {
            setCatalogItemsLoaded(true);
        }
    };

    const handleCatalogSeedDefaults = async () => {
        setCatalogSeedRunning(true);
        try {
            const res = await postConfigPermisosCorporativoInicializarCatalogo();
            if (res?.sembrados?.length) {
                toast.success(`${res.sembrados.length} catálogo(s) por defecto creados`);
            }
            else {
                toast.info(res?.msg || 'Los catálogos por defecto ya existen');
            }
            await loadCatalogItems();
        }
        catch (err: any) {
            toast.error(err?.message || 'Error al inicializar');
        }
        finally {
            setCatalogSeedRunning(false);
        }
    };
  return { catalogSeedRunning, catalogItems, catalogItemsLoaded, setCatalogItemsLoaded, deltaByEndpoint, setDeltaByEndpoint, loadingDeltaByEndpoint, setLoadingDeltaByEndpoint, tenantFilterByEndpoint, setTenantFilterByEndpoint, saFilterByEndpoint, setSaFilterByEndpoint, loadCatalogItems, handleCatalogSeedDefaults };
}
