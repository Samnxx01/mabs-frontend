/** Convierte Mongo Extended JSON antes del transporte HTTP, sin admitir operadores Mongo. */
export function normalizarPoliticasJson(value: unknown, profundidad = 0): unknown {
  if (profundidad > 20) throw new Error('El JSON supera la profundidad permitida.');
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => normalizarPoliticasJson(item, profundidad + 1));
  const objeto = value as Record<string, unknown>;
  const keys = Object.keys(objeto);
  if (keys.length === 1 && keys[0] === '$oid') {
    if (typeof objeto.$oid !== 'string' || !/^[a-f\d]{24}$/i.test(objeto.$oid)) throw new Error('El archivo contiene un $oid inválido.');
    return objeto.$oid;
  }
  if (keys.length === 1 && keys[0] === '$date') {
    const raw = objeto.$date;
    let timestamp: unknown = raw;
    if (raw && typeof raw === 'object' && Object.keys(raw).length === 1 && '$numberLong' in raw) {
      const long = (raw as { $numberLong: unknown }).$numberLong;
      if (typeof long !== 'string' || !/^-?\d+$/.test(long)) throw new Error('El archivo contiene un $date inválido.');
      timestamp = Number(long);
    }
    if (typeof timestamp !== 'string' && typeof timestamp !== 'number') throw new Error('El archivo contiene un $date inválido.');
    const fecha = new Date(timestamp);
    if (!Number.isFinite(fecha.getTime())) throw new Error('El archivo contiene un $date inválido.');
    return fecha.toISOString();
  }
  return Object.fromEntries(Object.entries(objeto).map(([key, item]) => {
    const normalizada = key.trim().toLowerCase();
    if (!normalizada || normalizada.includes('$') || normalizada.includes('\0')
      || normalizada.split(/[.\[\]]+/).some((parte) => ['__proto__', 'constructor', 'prototype'].includes(parte))) {
      throw new Error(`Campo JSON no permitido: ${key}`);
    }
    return [key, normalizarPoliticasJson(item, profundidad + 1)];
  }));
}
