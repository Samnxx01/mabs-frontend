import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const LIMITADORES = [
  ['Lecturas por IP', 'Cuenta consultas GET y HEAD realizadas desde una misma IP. Una red compartida puede agrupar a varios usuarios.'],
  ['Escrituras por IP', 'Cuenta solicitudes distintas de GET y HEAD desde una misma IP, como crear, editar o eliminar.'],
  ['Lecturas por usuario', 'Cuenta GET y HEAD del mismo usuario autenticado, aunque use varias IP.'],
  ['Escrituras por usuario', 'Cuenta operaciones de escritura del mismo usuario autenticado.'],
  ['Inicios de sesión por IP', 'Cuenta solicitudes de inicio de sesión desde una IP, tanto correctas como fallidas.'],
  ['Intentos fallidos por cuenta', 'Cuenta fallos para el mismo correo de acceso, aunque provengan de varias IP. Los inicios de sesión exitosos no suman a este contador.'],
  ['Intentos fallidos por IP y cuenta', 'Cuenta fallos de la misma combinación de IP y correo de acceso.'],
  ['Recuperación de contraseña', 'Limita por IP las solicitudes de recuperación.'],
  ['Registro de usuarios', 'Limita por IP los intentos de registro.'],
  ['Verificación de cuenta', 'Limita por IP los intentos de verificación.'],
  ['Solicitudes de pago', 'Limita por IP las solicitudes de las rutas de pago protegidas. El webhook de Wompi está excluido de este limitador.'],
];
const ALERTAS = [
  ['Alertas activas', 'Activa o desactiva los avisos por acumulación de respuestas 401 (sin sesión válida) y 403 (acceso denegado). Estas alertas avisan; no bloquean solicitudes por sí mismas.'],
  ['Rechazos para alertar', 'Cantidad de respuestas 401/403 que debe acumular una misma IP o un mismo usuario para emitir una alerta. Entero de 1 a 1.000.'],
  ['Ventana de alertas (minutos)', 'Intervalo dentro del cual se suman los rechazos. Selecciona un tiempo del catálogo de hasta 24 horas. Es independiente de las ventanas de los limitadores.'],
  ['Tiempo entre alertas (minutos)', 'Espera mínima antes de repetir una alerta para esa IP o usuario. Evita correos repetidos por el mismo incidente. Selecciona un tiempo del catálogo de hasta 168 horas.'],
  ['Correos que reciben la alerta', 'Escribe cada dirección y pulsa Agregar; se permiten hasta 20 correos únicos. La X quita un destinatario. Sin destinatarios, el incidente queda en el registro del servidor y puede enviarse a New Relic si está habilitado. El correo requiere que el servicio de envío del servidor funcione.'],
];
const NEW_RELIC = [
  ['Rechazos de seguridad', 'Permite enviar eventos de seguridad, por ejemplo origen no autorizado, CSRF o ruta sin registro.'],
  ['Límites excedidos', 'Permite enviar un evento cuando un limitador devuelve 429 por exceso de solicitudes.'],
  ['Alertas por accesos repetidos', 'Permite enviar los incidentes de acumulación de respuestas 401/403.'],
  ['Estado de conexión y aplicación', 'Son informativos: muestran el estado del agente del servidor. Los interruptores seleccionan eventos; no instalan ni conectan el agente de New Relic.'],
];
function Campos({ items }: { items: string[][] }) {
  return <dl className="space-y-4">{items.map(([campo, detalle]) => <div key={campo}><dt className="font-medium">{campo}</dt><dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{detalle}</dd></div>)}</dl>;
}
export default function SeguridadAlertasAyudaModal({ open, onOpenChange }: { open: boolean; onOpenChange: (value: boolean) => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="w-[calc(100%-2rem)] sm:max-w-3xl max-h-[85dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Ayuda: limitadores y alertas de seguridad</DialogTitle><DialogDescription>Qué hace cada campo y cómo guardar su parametrización. Esta configuración es global para la plataforma y solo puede administrarla DIOS.</DialogDescription></DialogHeader>
      <div className="space-y-4 text-sm">
        <details open className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">Cómo configurar un limitador</summary><div className="mt-4 space-y-4">
          <ol className="list-decimal space-y-2 pl-5"><li>Enciende el interruptor del limitador que deseas configurar.</li><li>En el primer campo indica el máximo de peticiones: un entero de 1 a 100.000.</li><li>En Ventana selecciona un tiempo del catálogo. Puedes buscar por cantidad, minutos u horas. Las ventanas admiten hasta 24 horas.</li><li>Pulsa Guardar para aplicar la configuración. Cambiar un campo sin guardar no modifica el servidor.</li></ol>
          <p>Ejemplo ilustrativo: un tope de 100 y una ventana de 10 minutos permiten 100 solicitudes por la clave elegida (IP, usuario o cuenta) durante esa ventana. Al superar el tope, el servidor responde 429 hasta que venza la ventana del contador.</p>
          <p className="font-medium">El ejemplo no se aplica automáticamente. Sin tope y ventana guardados, o con el interruptor apagado, no se aplica ese limitador. No se aceptan cero, negativos ni decimales.</p>
          <p>Si una solicitud pasa por varios limitadores activos, cualquiera puede bloquearla al alcanzar su tope. Una IP excluida queda exenta de todos.</p>
        </div></details>
        <details className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">Parametrizar tiempos y buscar opciones</summary><div className="mt-4 space-y-3"><p>Abre Parametrizar tiempos, escribe la cantidad y elige Minutos u Horas. Pulsa Agregar tiempo y después Guardar tiempos. También puedes editar o quitar opciones.</p><p>El selector permite buscar, por ejemplo, 5 minutos o 1 hora. Una hora equivale a 60 minutos y no puede duplicarse con otra opción equivalente. No se crean opciones ni se selecciona un tiempo por defecto.</p><p>Guardar tiempos modifica solo el catálogo. Después selecciona la ventana y pulsa Guardar en la pantalla principal. Los valores anteriores se conservan hasta que los cambies. Un tiempo en uso no puede retirarse sin reemplazarlo primero en sus ventanas.</p></div></details>
        <details className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">Para qué sirve cada limitador</summary><div className="mt-4"><Campos items={LIMITADORES} /></div></details>
        <details className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">IPs excluidas</summary><div className="mt-4 space-y-3"><p>Introduce una IP exacta y pulsa Agregar. Se permiten hasta 50 IP únicas; la X retira una excepción. Se admiten direcciones IPv4 e IPv6, no rangos CIDR.</p><p>Las peticiones de esa IP no se cuentan ni se bloquean por estos limitadores. La exclusión no elimina los permisos, la validación de entradas ni las alertas 401/403.</p><p>Agregar o quitar una IP requiere pulsar Guardar para aplicarse.</p></div></details>
        <details className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">Alertas por correo</summary><div className="mt-4"><Campos items={ALERTAS} /></div></details>
        <details className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">Eventos de New Relic</summary><div className="mt-4"><Campos items={NEW_RELIC} /></div></details>
        <details className="rounded-md border p-4"><summary className="cursor-pointer font-semibold">Guardar, recargar y tiempo real</summary><div className="mt-4 space-y-3"><p>Guardar valida todos los campos, registra la auditoría y aplica los cambios sin reiniciar el servidor. Cambiar el tope o la ventana reinicia el contador de ese limitador en la instancia que procesa las solicitudes.</p><p>Recargar vuelve a leer lo guardado y reemplaza tus cambios pendientes. Las otras sesiones reciben un aviso por socket y actualizan la vista; si hay cambios sin guardar, se avisa para evitar sobrescribirlos.</p><p>Los contadores de peticiones e incidentes son locales a cada proceso del servidor. No equivalen a un contador compartido entre varias instancias.</p><p>Los limitadores controlan frecuencia. No sustituyen la validación contra inyecciones NoSQL ni los permisos de acceso.</p></div></details>
      </div>
      <DialogFooter><Button type="button" onClick={() => onOpenChange(false)}>Entendido</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
