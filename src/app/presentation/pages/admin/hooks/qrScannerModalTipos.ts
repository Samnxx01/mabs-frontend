

/** Tipos, constantes y utilidades de QrScannerModal, separados del componente y de su hook. */
export const today = new Date().toISOString().slice(0, 10);

export const nowTime = new Date().toTimeString().slice(0, 8);


export const PAYLOAD_INICIAL = {
  numFac: 'SETP990000001',
  fecFac: today,
  horFac: nowTime,
  valFac: 1000000,
  valIva: 190000,
  valTot: 1190000,
  ofe: {
    nit: '1003800902',
    nombre: 'SANCHEZ RIVEROS JUAN DIEGO',
    ciudad: 'Bogotá',
    departamento: 'Cundinamarca',
    pais: 'CO',
    direccion: 'Carrera 7 No. 1-20',
    email: 'srjuandi800@gmail.com',
  },
  adq: {
    nit: '222222222',
    nombre: 'Consumidor Final',
    ciudad: 'Bogotá',
    pais: 'CO',
    direccion: 'Dirección cliente',
    email: '',
  },
  lineas: [
    { id: 1, descripcion: 'Producto de prueba DIAN', cantidad: 1, precioUnitario: 1000000, subtotal: 1000000, iva: 190000 },
  ],
};


export function extraerCufeDeQr(valor: string): string | null {
  const v = valor.trim();
  // CUFE directo: 96 chars hex
  if (/^[a-f0-9]{96}$/i.test(v)) return v.toLowerCase();
  // URL DIAN: ?documentkey=CUFE o /searchqr?documentkey=CUFE
  try {
    const url = new URL(v);
    const key = url.searchParams.get('documentkey') ?? url.searchParams.get('DocumentKey');
    if (key && /^[a-f0-9]{96}$/i.test(key.trim())) return key.trim().toLowerCase();
  } catch {
    // no es URL válida
  }
  // Buscar patrón hex de 96 chars en cualquier parte del string
  const match = v.match(/[a-f0-9]{96}/i);
  return match ? match[0].toLowerCase() : null;
}

// ── QR Scanner via BarcodeDetector API ───────────────────────────────────────


export interface QrScannerModalProps {
  onCufeDetectado: (cufe: string) => void;
  onClose: () => void;
}
