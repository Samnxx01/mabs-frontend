import { Button } from '@/components/ui/button';
import type { AlertaRenovacion, FilaLecturaBeneficio, LecturaBeneficio, PerfilLecturaBeneficio } from '@/app/services/beneficioPipelineAService';
import { pesos } from './formatoBeneficio';

const ALERTAS: Record<AlertaRenovacion, (maximo: number) => string> = {
  CUMPLE: () => 'cumple el beneficio',
  ULTIMA_RENOVACION: maximo => `cumple y con esta activación llega al máximo de ${maximo}`,
};

/** En qué activación va el usuario respecto al máximo de renovaciones. */
const historial = ({ recibidos, repetible, maxRenovaciones }: FilaLecturaBeneficio) => {
  if (recibidos === null) return '';
  if (!recibidos) return 'Sería su primera activación';
  const recibido = `Lo ha recibido ${recibidos} ${recibidos === 1 ? 'vez' : 'veces'}`;
  if (!repetible) return recibido;
  const usadas = `renovaciones usadas: ${recibidos - 1}${maxRenovaciones ? ` de ${maxRenovaciones}` : ' (sin límite)'}`;
  return `${recibido} · ${usadas} · esta sería la renovación ${recibidos}`;
};

const nombres = (perfiles: PerfilLecturaBeneficio[] = []) => perfiles.length
  ? perfiles.map(perfil => `${perfil.nombre || 'Sin nombre'} (${perfil.tipo})`).join(', ')
  : 'sin perfil registrado';

type Props = {
  bloqueado: boolean; busy: boolean; lectura: LecturaBeneficio | null; porActivar: FilaLecturaBeneficio[];
  resultado: { evaluados: number; otorgados: number } | null;
  onConsultar: (pagina?: number) => void; onConfirmar: () => void; onCancelar: () => void;
};

/** Lectura previa de usuarios existentes y confirmación de las activaciones. */
export default function EvaluacionExistentesBeneficio({ bloqueado, busy, lectura, porActivar, resultado, onConsultar, onConfirmar, onCancelar }: Props) {
  return <div className="rounded-md border p-3 space-y-2">
    <p className="text-sm">Evaluar usuarios existentes</p>
    <p className="text-xs text-muted-foreground">Guarda primero la regla. La consulta revisa las membresías caducadas, 50 por página, y muestra solo a quienes cumplen. No cambia nada; las membresías se activan solo al confirmar.</p>
    {resultado && <p role="status" className="text-sm">Membresías activadas: {resultado.otorgados} de {resultado.evaluados} confirmadas.</p>}
    {lectura && <div className="space-y-2">
      <p role="status" className="text-sm">Cumplen: {porActivar.length} de {lectura.revisados} revisadas en esta página ({lectura.total} con membresía caducada en total).</p>
      {porActivar.some(fila => fila.alerta) && <div role="alert" className="rounded-md border border-amber-500 p-2 text-xs">
        <p className="font-semibold">Avisos de renovaciones</p>
        <ul className="max-h-32 overflow-y-auto break-all">{porActivar.map(fila => fila.alerta && <li key={fila.usuarioId}>{fila.correo || 'Usuario sin correo'}: {ALERTAS[fila.alerta](fila.maxRenovaciones ?? 0)}.</li>)}</ul>
      </div>}
      {porActivar.length === 0 && <p className="text-xs text-muted-foreground">Nadie cumple las metas en esta página.{lectura.pagina < lectura.paginas && ' Pulsa «Siguiente» para revisar las demás.'}</p>}
      <ul className="max-h-60 overflow-y-auto divide-y text-xs">
        {porActivar.map(fila => <li key={fila.usuarioId} className="py-2 space-y-0.5 break-all">
          <p className="font-semibold">{fila.correo || 'Usuario sin correo'}</p>
          <p>Perfil: {nombres(fila.perfiles)}</p>
          <p>Cumple{fila.conteo !== null && ` (${fila.conteo} de ${fila.meta})`}</p>
          {fila.vendido !== null && <p>Ventas por su enlace: {pesos(fila.vendido)} (debe superar {pesos(fila.montoMinimo ?? 0)})</p>}
          {historial(fila) && <p className="text-muted-foreground">{historial(fila)}</p>}
          {fila.referidos.length > 0 && <ul className="pl-3 text-muted-foreground">
            {fila.referidos.map((referido, indice) => <li key={referido.correo || indice}>Cuenta: {referido.correo || 'sin correo'} · {nombres(referido.perfiles)}</li>)}
          </ul>}
        </li>)}
      </ul>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" disabled={bloqueado || lectura.pagina <= 1} onClick={() => onConsultar(lectura.pagina - 1)}>Anterior</Button>
        <span className="text-xs">Página {lectura.pagina} de {lectura.paginas}</span>
        <Button type="button" variant="outline" size="sm" disabled={bloqueado || lectura.pagina >= lectura.paginas} onClick={() => onConsultar(lectura.pagina + 1)}>Siguiente</Button>
      </div>
    </div>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={bloqueado} onClick={() => onConsultar(1)}>{busy ? 'Procesando...' : 'Consultar existentes'}</Button>
      {porActivar.length > 0 && <Button type="button" disabled={bloqueado} onClick={onConfirmar}>Confirmar activación de esta página ({porActivar.length})</Button>}
      {lectura && <Button type="button" variant="ghost" disabled={busy} onClick={onCancelar}>Cancelar</Button>}
    </div>
  </div>;
}
