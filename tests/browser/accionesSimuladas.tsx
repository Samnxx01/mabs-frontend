/** Simula solo la decision de permisos del boton; renderiza el Button real. El servidor de prueba carece de BD. */
import { Button } from '@/components/ui/button';
export function GovernedButton({ actionId: _accion, ...props }: any) { return <Button {...props} />; }
