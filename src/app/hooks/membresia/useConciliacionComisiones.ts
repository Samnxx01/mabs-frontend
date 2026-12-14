import { useMemo, useState } from 'react';
import { presentarFilaConciliacion } from '@/app/utils/conciliacionComisionesVista';
import { revisarConciliacionComisiones, procesarConciliacionComisiones, type FilaConciliacion } from '@/app/services/admin/conciliacionComisionesService';

export function useConciliacionComisiones(onProcesado: () => void | Promise<void>) {
    const [abierto, setAbierto] = useState(false);
    const [filas, setFilas] = useState<FilaConciliacion[]>([]);
    const [seleccionadas, setSeleccionadas] = useState<string[]>([]);
    const [resultados, setResultados] = useState<FilaConciliacion[]>([]);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState('');
    const [hayMas, setHayMas] = useState(false);
    const revisar = async () => {
        setOcupado(true); setError(''); setSeleccionadas([]); setResultados([]);
        try { const data = await revisarConciliacionComisiones(); setFilas(data.filas); setHayMas(Boolean(data.hayMas)); }
        catch (err) { setFilas([]); setError(err instanceof Error ? err.message : 'No se pudo revisar la red.'); }
        finally { setOcupado(false); }
    };
    const procesar = async () => {
        setOcupado(true); setError('');
        try {
            const data = await procesarConciliacionComisiones(seleccionadas);
            setResultados(data.filas); setSeleccionadas([]);
            const [, revision] = await Promise.all([onProcesado(), revisarConciliacionComisiones()]);
            setFilas(revision.filas); setHayMas(Boolean(revision.hayMas));
        } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo procesar la conciliación.'); }
        finally { setOcupado(false); }
    };
    const seleccionar = (ref: string) => setSeleccionadas(actual => actual.includes(ref)
        ? actual.filter(item => item !== ref) : actual.length < 20 ? [...actual, ref] : actual);
    const filasVista = useMemo(() => filas.map(fila => presentarFilaConciliacion(fila, seleccionadas, ocupado)), [filas, seleccionadas, ocupado]);
    const abrir = () => { setAbierto(true); void revisar(); };
    const cambiarAbierto = (valor: boolean) => { if (!ocupado) setAbierto(valor); };
    return { filas: filasVista, seleccionadas, resultados, ocupado, error, hayMas, revisar, procesar, seleccionar, abierto, abrir, cambiarAbierto };
}
