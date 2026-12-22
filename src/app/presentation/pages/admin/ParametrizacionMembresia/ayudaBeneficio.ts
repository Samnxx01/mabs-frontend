import type { SeccionAyuda } from '@/app/presentation/components/common/AyudaSecciones';
import type { NombreCatalogoBeneficio } from '@/app/services/beneficioPipelineAService';

/** Ayuda de la ventana «Beneficio de membresía». */
export const AYUDA_BENEFICIO: SeccionAyuda[] = [
  { titulo: 'Para qué sirve', puntos: [
    'Reactiva sin cobro una membresía caducada cuando la persona cumple las metas que definas aquí. No genera comisiones.',
    'Aplica solo a cuentas activas y verificadas. No toca membresías vigentes, ni las que nunca se activaron, ni las que un administrador bloqueó.',
  ] },
  { titulo: 'Cómo configurarlo, en orden', puntos: [
    '«Beneficio habilitado»: mientras esté sin marcar, no se activa nada.',
    '«Pipeline del catálogo»: elige qué efectos ves. Lo marcado en cualquiera de los dos pipelines se valida.',
    '«Meta de usuarios distintos»: cuántos referidos diferentes debe reunir.',
    '«Referidor directo (nivel)»: Gen1 son los que la persona insertó; Gen2, los que insertaron esos, y así sucesivamente.',
    'Elige un tipo de pago del catálogo para definir la vigencia del beneficio. Se guarda la duración vigente al seleccionarlo.',
    '«Usuarios que cuentan»: cada referido debe cumplir todas las condiciones marcadas.',
  ] },
  { titulo: 'Qué hace cada efecto', puntos: [
    'Contar referidos ya vinculados: cuentan también los de antes. Sin marcar, solo los vinculados desde que la regla empezó a contar.',
    'Permitir otro beneficio al vencer: puede recibirlo otra vez, con referidos que no se hayan usado. «Máximo de renovaciones» no cuenta la primera activación; vacío es sin límite.',
    'Ventas por enlace (Pipeline B): además de los referidos, debe vender por su enlace más del monto indicado, con pago aprobado. También cuentan sus propias compras hechas por ese enlace. Una venta ya usada no vuelve a contar.',
  ] },
  { titulo: 'Guardar y probar', puntos: [
    '«Guardar beneficio» guarda los cambios. Si está deshabilitado, falta el nombre, el nivel, una condición o hay un número fuera de rango.',
    '«Recargar» descarta lo que no hayas guardado.',
    'Con la regla guardada y habilitada, se evalúa sola cuando hay un referido nuevo o que cambia, o una venta aprobada por enlace.',
    '«Consultar existentes» revisa las membresías caducadas, 50 por página, muestra solo a quienes cumplen y no cambia nada. «Confirmar activación» activa a quienes cumplen en esa página.',
    'Cada activación queda en la pestaña Membresía del perfil de la persona, y le llega un aviso si tiene la sesión abierta.',
  ] },
];

/** Ayuda de la ventana «Listar beneficios». */
export const AYUDA_LISTADO_BENEFICIOS: SeccionAyuda[] = [
  { titulo: 'Parámetros', puntos: [
    'Es la regla guardada. Los cambios del formulario aparecen aquí después de «Guardar beneficio».',
  ] },
  { titulo: 'Beneficiarios', puntos: [
    'Cada fila es una activación hecha por el beneficio, de la más reciente a la más antigua.',
    'Vigente: la membresía sigue activa gracias a esa activación.',
    'Vencido: ya pasó la fecha de vencimiento de esa activación.',
    'Sin efecto: no ha llegado la fecha, pero la membresía fue desactivada o reemplazada.',
    'Cancelado: un administrador lo canceló y la membresía quedó inactiva.',
  ] },
  { titulo: 'Botones', puntos: [
    '«Ver ventas» muestra el valor de las ventas que se usaron para cumplir: solo las que bastaron para superar el monto.',
    '«Cancelar» aparece en los vigentes: apaga la membresía y conserva el registro. No se puede deshacer.',
    '«Anterior» y «Siguiente» cambian de página.',
  ] },
];

const PASOS_CATALOGO: SeccionAyuda = { titulo: 'Botones', puntos: [
  '«Agregar» suma una opción que el sistema admite y aún no está en el catálogo; si está deshabilitado, ya están todas.',
  'El lápiz cambia nombre, descripción, orden y si está activa. El código no se cambia.',
  'La caneca elimina; está deshabilitada si la regla guardada usa la opción.',
] };

/** Ayuda de los submodales de catálogo. */
export const AYUDA_CATALOGO_BENEFICIO: Record<NombreCatalogoBeneficio, SeccionAyuda[]> = {
  condiciones: [{ titulo: 'Qué es una condición', puntos: [
    'Un requisito que debe cumplir cada referido para contar en la meta.',
    'Solo las opciones activas se ofrecen en el formulario del beneficio.',
  ] }, PASOS_CATALOGO],
  efectos: [{ titulo: 'Qué es un efecto', puntos: [
    'Un comportamiento que puedes encender o apagar en la regla del beneficio.',
    'Solo las opciones activas se ofrecen en el formulario del beneficio.',
  ] }, PASOS_CATALOGO],
};
