import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import type { ColombiaBankCatalogItem } from "@/types/common";
import { getPerfilSeguridadListarBancosColombia, postPerfilSeguridadSincronizacionBancosColombia } from "@/app/services/perfil/bancosCatalogoAdminService";

/** Estado y efectos de BancosCatalogoAdmin; conserva orden, consultas y mensajes de la vista original. */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
export function useBancosCatalogoAdmin(token?: string) {
    const [bancos, setBancos] = useState<ColombiaBankCatalogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);

    const loadBancos = async () => {
        try {
            setLoading(true);
            const res = await getPerfilSeguridadListarBancosColombia(API_BASE_URL);

            if (res?.ok) {
                setBancos(Array.isArray(res.bancos) ? res.bancos : []);
                return;
            }

            toast.error(res?.msg || 'No se pudo cargar el catálogo de bancos');
        } catch (error) {
            console.error('Error cargando catalogo de bancos:', error);
            toast.error('Error cargando el catálogo de bancos');
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async () => {
        try {
            setSyncing(true);
            const res = await postPerfilSeguridadSincronizacionBancosColombia(API_BASE_URL);

            if (!res?.ok) {
                toast.error(res?.msg || 'No se pudo sincronizar el catálogo');
                return;
            }

            // La sincronización oficial es válida aunque Wompi falle (sin credenciales o sin respuesta): se avisa del motivo.
            if (res?.wompi && res.wompi.sincronizado === false) {
                toast.warning(`Catálogo oficial actualizado. IDs de Wompi sin sincronizar: ${res.wompi.msg || 'sin detalle'}`);
            } else {
                toast.success(res?.msg || 'Catálogo de bancos sincronizado');
            }
            setBancos(Array.isArray(res.bancos) ? res.bancos : []);
        } catch (error) {
            console.error('Error sincronizando catalogo de bancos:', error);
            toast.error('Error sincronizando el catálogo de bancos');
        } finally {
            setSyncing(false);
        }
    };

    useEffect(() => {
        loadBancos();
    }, [token]);
  return { bancos, loading, syncing, handleSync };
}

export { API_BASE_URL };
