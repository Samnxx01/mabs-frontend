/**
 * @module
 * Modelo de presentacion de Comisiones.
 * Mantiene el filtro y consulta al servicio la visibilidad del buscador; ante error lo oculta.
 */
import { useEffect, useState } from 'react';
import { puedeBuscarComisiones } from '@/app/services/admin/comisionesService';

export function useComisionesMembresia() {

    const [filtro, setFiltro] = useState('');
    const [puedeBuscar, setPuedeBuscar] = useState(false);

    useEffect(() => {
        const cargarScopeActor = async () => {
            try {
                setPuedeBuscar(await puedeBuscarComisiones());
            } catch {
                setPuedeBuscar(false);
            }
        };

        void cargarScopeActor();
    }, []);

    
    return { filtro, setFiltro, puedeBuscar };
}
