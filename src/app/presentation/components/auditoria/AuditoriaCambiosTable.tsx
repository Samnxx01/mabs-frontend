import type { AuditoriaCrudRegistro } from '@/app/services/auditoriaCrudService';

const OMITIDOS = new Set(['_id', '__v', 'auditoriaResumen', 'updatedAt']);
const texto = (valor: unknown): string => {
  if (valor === undefined) return '—';
  if (valor === null) return 'null';
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
};

export default function AuditoriaCambiosTable({ registro }: { registro: AuditoriaCrudRegistro }): React.ReactElement {
  const anterior = registro.anterior || {};
  const nuevo = registro.nuevo || {};
  const campos = Array.from(new Set([...Object.keys(anterior), ...Object.keys(nuevo)]))
    .filter((campo) => !OMITIDOS.has(campo) && texto(anterior[campo]) !== texto(nuevo[campo]));
  if (!campos.length) return <p className="text-xs text-foreground/70">No hay diferencias de campos para mostrar.</p>;
  return (
    <div className="overflow-x-auto rounded-md border border-primary/20">
      <table className="w-full min-w-[34rem] text-left text-xs text-foreground">
        <thead className="bg-primary/10 text-primary"><tr><th className="p-2">Campo</th><th className="p-2">Anterior</th><th className="p-2">Nuevo</th></tr></thead>
        <tbody>{campos.map((campo) => <tr key={campo} className="border-t border-primary/15 align-top"><td className="p-2 font-semibold">{campo}</td><td className="max-w-xs break-all p-2">{texto(anterior[campo])}</td><td className="max-w-xs break-all p-2">{texto(nuevo[campo])}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
