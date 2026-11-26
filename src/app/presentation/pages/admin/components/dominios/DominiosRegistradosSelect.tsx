import Precarga from '@/app/presentation/components/common/Precarga';
import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listarDominios, type Dominio } from '@/app/services/contenedorParametrizacionService';
import { dominioId } from './dominioFormulario';

export default function DominiosRegistradosSelect({ value, onSelect, disabled = false, revision = 0 }: {
  value: string; onSelect: (dominio: Dominio) => void; disabled?: boolean; revision?: number;
}) {
  const [items, setItems] = useState<Dominio[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    let activo = true;
    setCargando(true); setError('');
    listarDominios().then((response) => {
      if (!activo) return;
      if (!response.success || !Array.isArray(response.data)) throw new Error('No se pudo cargar el catálogo de dominios.');
      setItems(response.data.filter((item) => dominioId(item)));
    }).catch((err) => { if (activo) { setItems([]); setError(err.message || 'No se pudieron cargar los dominios.'); } })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision, recarga]);

  const consulta = busqueda.trim().toLowerCase();
  const filtrados = items.filter((item) => dominioId(item) === value || `${item.etiquetas} ${item.dominio} ${item.proovedor || ''}`.toLowerCase().includes(consulta));
  return <div className="space-y-2">
    <div className="flex gap-2"><Input aria-label="Buscar dominio registrado" placeholder="Buscar por etiqueta, URL o proveedor" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} disabled={disabled || cargando} />
      <Button type="button" variant="outline" size="icon" aria-label="Actualizar dominios registrados" disabled={disabled || cargando} onClick={() => setRecarga((value) => value + 1)}><RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} /></Button></div>
    <Select value={items.some((item) => dominioId(item) === value) ? value : ''} disabled={disabled || cargando || Boolean(error) || !items.length} onValueChange={(id) => { const item = items.find((row) => dominioId(row) === id); if (item) onSelect(item); }}>
      <SelectTrigger aria-label="Dominio registrado"><SelectValue placeholder={cargando ? <Precarga variante="linea" mensaje="Cargando dominios" /> : 'Selecciona un dominio registrado'} /></SelectTrigger>
      <SelectContent>{filtrados.map((item) => <SelectItem key={dominioId(item)} value={dominioId(item)}>{item.etiquetas || item.dominio} · {item.dominio} · {item.estadoDominio ? 'Activo' : 'Inactivo'}</SelectItem>)}</SelectContent>
    </Select>
    {cargando && <p role="status" className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Consultando dominios registrados" /></p>}
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    {!cargando && !error && !items.length && <p className="text-xs text-muted-foreground">No hay dominios disponibles en tu alcance.</p>}
    {!cargando && !error && items.length > 0 && !filtrados.length && <p className="text-xs text-muted-foreground">No hay coincidencias con la búsqueda.</p>}
  </div>;
}
