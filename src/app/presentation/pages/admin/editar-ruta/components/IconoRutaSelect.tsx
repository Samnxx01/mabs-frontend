import {
  Home, User, Users, ShieldCheck, Settings, LayoutDashboard, Route, Folder,
  FileText, ShoppingCart, Package, CreditCard, Landmark, Crown, KeyRound,
  CheckCircle2, Mail, Bell, ChartNoAxesCombined, Store, Circle,
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/** El valor persistido es solo la clase; las vistas previas no forman parte del payload. */
const ICONOS = [
  { clase: 'fa-solid fa-route', Icon: Route },
  { clase: 'fa-solid fa-house', Icon: Home },
  { clase: 'fa-solid fa-user', Icon: User },
  { clase: 'fa-solid fa-users', Icon: Users },
  { clase: 'fa-solid fa-shield-halved', Icon: ShieldCheck },
  { clase: 'fa-solid fa-gear', Icon: Settings },
  { clase: 'fa-solid fa-table-columns', Icon: LayoutDashboard },
  { clase: 'fa-solid fa-folder', Icon: Folder },
  { clase: 'fa-solid fa-file-lines', Icon: FileText },
  { clase: 'fa-solid fa-cart-shopping', Icon: ShoppingCart },
  { clase: 'fa-solid fa-box', Icon: Package },
  { clase: 'fa-solid fa-credit-card', Icon: CreditCard },
  { clase: 'fa-solid fa-landmark', Icon: Landmark },
  { clase: 'fa-solid fa-crown', Icon: Crown },
  { clase: 'fa-solid fa-key', Icon: KeyRound },
  { clase: 'fa-solid fa-circle-check', Icon: CheckCircle2 },
  { clase: 'fa-solid fa-envelope', Icon: Mail },
  { clase: 'fa-solid fa-bell', Icon: Bell },
  { clase: 'fa-solid fa-chart-line', Icon: ChartNoAxesCombined },
  { clase: 'fa-solid fa-store', Icon: Store },
];

export default function IconoRutaSelect({ value, onChange, disabled = false }: {
  value: string;
  onChange: (clase: string) => void;
  disabled?: boolean;
}) {
  const existente = value && !ICONOS.some((icono) => icono.clase === value);
  const opciones = existente ? [{ clase: value, Icon: Circle }, ...ICONOS] : ICONOS;
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id="editar-ruta-icono" className="min-w-0 [&>span]:truncate">
        <SelectValue placeholder="Selecciona un icono" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {opciones.map(({ clase, Icon }) => (
          <SelectItem key={clase} value={clase}>
            <span className="inline-flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-mono text-xs">{clase}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
