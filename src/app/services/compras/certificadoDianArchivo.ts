/** Lee el certificado local para el adaptador DIAN; sin red, logs ni almacenamiento del navegador. */
export async function leerCertificadoDian(file: File): Promise<{ referencia: string; archivo: string }> {
  if (!/\.(p12|pfx)$/i.test(file.name) || !file.size || file.size > 1024 * 1024) throw new Error('Selecciona un certificado .p12 o .pfx de hasta 1 MiB.');
  const bytes = new Uint8Array(await file.arrayBuffer()); let binario = '';
  for (let i = 0; i < bytes.length; i += 8192) binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { referencia: file.name, archivo: btoa(binario) };
}
