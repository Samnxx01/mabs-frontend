/**
 * Explica de forma explícita el flujo hijo → padre: qué se lee, dónde se escribe
 * y qué NO se toca. El detalle por conexión está en el panel de destinos.
 */
export function CronosSyncJerarquiaIntro() {
  return (
    <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
      <h3 className="text-sm font-semibold text-foreground">Réplica automática hija → BD backup en el cluster del padre</h3>
      <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
        <li><strong>Origen:</strong> la BD operativa de cada conexión hija (su propio cluster).</li>
        <li><strong>Destino:</strong> el <strong>cluster del padre</strong> (misma URI Mongo del padre) pero en la base indicada en <span className="font-mono">backupReplicaDbName</span> de cada hija. Mongo crea esa BD en el primer envío si no existe.</li>
        <li><strong>No se toca:</strong> la BD operativa del padre. Debe usarse un nombre de base distinto.</li>
        <li><strong>Parametrización:</strong> el nombre de la BD backup se define por hija en Conexiones (campo «BD backup / réplica»); hora, zona horaria, modo y alcance se definen aquí. Sin BD backup, la hija se omite.</li>
      </ol>
    </div>
  );
}
