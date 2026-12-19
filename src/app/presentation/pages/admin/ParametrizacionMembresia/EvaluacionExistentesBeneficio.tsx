import { Button } from '@/components/ui/button';
import type { AlertaRenovacion, FilaLecturaBeneficio, LecturaBeneficio, PerfilLecturaBeneficio } from '@/app/services/beneficioPipelineAService';

const MOTIVOS: Record<string, string> = {
  DESHABILITADO: 'el beneficio está deshabilitado',
  CUENTA_NO_HABILITADA: 'cuenta inactiva o sin verificar',
  SIN_MEMBRESIA_CADUCADA: 'sin membresía caducada',
  DESACTIVACION_ADMINISTRATIVA: 'desactivada por un administrador',
  BENEFICIO_YA_OTORGADO: 'ya recibió el beneficio',
  META_PENDIENTE: 'no alcanza la meta',
  LIMITE_RENOVACIONES: 'ya usó todas sus renovaciones',
  VENTAS_PENDIENTES: 'no supera el monto de ventas',
};

const pesos = (valor: number) => `$${Math.round(valor).toLocaleString('es-CO')}`;

const ALERTAS: Record<AlertaRenovacion, (maximo: number) => string> = {
  CUMPLE: () => 'cumple el beneficio',
  ULTIMA_RENOVACION: maximo => `cumple y con esta activación llega al máximo de ${maximo}`,
  CERCA_DEL_LIMITE: maximo => `le queda 1 renovación para llegar al máximo de ${maximo}`,
  LIMITE_ALCANZADO: maximo => `ya llegó al máximo de ${maximo} renovaciones: no puede recibirlo más`,
};

/** En qué activación va el usuario respecto al máximo de renovaciones. */
const historial = ({ recibidos, repetible, maxRenovaciones, elegible }: FilaLecturaBeneficio) => {
  if (recibidos === null) return '';
  if (!recibidos) return elegible ? 'Sería su primera activación' : 'Nunca lo ha recibido';
  const recibido = `Lo ha recibido ${recibidos} ${recibidos === 1 ? 'vez' : 'veces'}`;
  if (!repetible) return recibido;
  const usadas = `renovaciones usadas: ${recibidos - 1}${maxRenovaciones ? ` de ${maxRenovaciones}` : ' (sin límite)'}`;
  return `${recibido} · ${usadas}${elegible ? ` · esta sería la renovación ${recibidos}` : ''}`;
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
    <p className="text-xs text-muted-foreground">Guarda primero la regla. La consulta lista solo las membresías caducadas, 10 por página, y no cambia nada; las membresías se activan solo al confirmar.</p>
    {resultado && <p role="status" className="text-sm">Membresías activadas: {resultado.otorgados} de {resultado.evaluados} confirmadas.</p>}
    {lectura && <div className="space-y-2">
      <p role="status" className="text-sm">Con membresía caducada: {lectura.total}. En esta página cumplen: {porActivar.length} de {lectura.revisados}.</p>
      {lectura.filas.some(fila => fila.alerta) && <div role="alert" className="rounded-md border border-amber-500 p-2 text-xs">
        <p className="font-semibold">Avisos de renovaciones</p>
        <ul className="max-h-32 overflow-y-auto break-all">{lectura.filas.map(fila => fila.alerta && <li key={fila.usuarioId}>{fila.correo || 'Usuario sin correo'}: {ALERTAS[fila.alerta](fila.maxRenovaciones ?? 0)}.</li>)}</ul>
      </div>}
      <ul className="max-h-60 overflow-y-auto divide-y text-xs">
        {lectura.filas.map(fila => <li key={fila.usuarioId} className="py-2 space-y-0.5 break-all">
          <p className="font-semibold">{fila.correo || 'Usuario sin correo'}</p>
          <p>Perfil: {nombres(fila.perfiles)}</p>
          <p className={fila.elegible ? '' : 'text-muted-foreground'}>
            {fila.elegible ? 'Cumple' : `No: ${MOTIVOS[fila.motivo || ''] || fila.motivo}`}
            {fila.conteo !== null && ` (${fila.conteo} de ${fila.meta})`}
          </p>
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
