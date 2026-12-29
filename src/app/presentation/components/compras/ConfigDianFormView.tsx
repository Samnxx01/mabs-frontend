/**
 * Formulario de configuración DIAN (§10 y §12.3 punto 5): emisor, software, certificado, resoluciones con alertas y
 * parámetros de recepción. Se carga de forma diferida (lazy) desde la pantalla. Sin lógica de negocio: el borrador y
 * sus cambios viven en el hook; los secretos se muestran enmascarados y solo se reemplazan si el usuario escribe.
 * EN: DIAN configuration form view (lazy-loaded).
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MODOS_NUMERACION_DIAN, TIPOS_DOCUMENTO_DIAN, type AlertaResolucion, type ModoNumeracionDian, type ConfigDianForm, type ResolucionForm, type ResultadoNumero, type TipoDocumentoDian } from '@/app/services/compras/dianConfigService';
import { BannerError, BannerInfo, CampoCheck, CampoInput, CampoSelect, ListaMensajes } from './CompraUi';
import { resumenCertificadoDian, type CertificadoDian } from '@/app/services/dianService';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';

interface Props {
  form: ConfigDianForm;
  alertas: AlertaResolucion[];
  guardando: boolean;
  sucio: boolean;
  cambioRemoto: boolean;
  error?: string | null;
  detallesError: string[];
  exito?: string;
  resultadoNumero: ResultadoNumero | null;
  onEditar: (fn: (f: ConfigDianForm) => ConfigDianForm) => void;
  onAgregarResolucion: () => void;
  onQuitarResolucion: (i: number) => void;
  onEditarResolucion: (i: number, cambios: Partial<ResolucionForm>) => void;
  onProbarNumero: (tipo: string, numero: number) => void;
  onGuardar: () => void;
  onDescartar: () => void;
  leyendoCertificado: boolean;
  archivoSeleccionado: string;
  onCargarCertificado: (file?: File) => void;
  onCancelarCertificado: () => void;
  /** Lo que el servidor lee del certificado guardado (emisor, autofirmado, llave, vigencia, huella). */
  certificadoServidor?: CertificadoDian | null;
  /** Abre «Consultar resoluciones DIAN» (GetNumberingRange). */
  onConsultarResolucionesDian?: () => void;
  /** Abre «Consultar clave técnica DIAN» (prefijos DIST y DS, producción). */
  onConsultarClaveTecnicaDian?: () => void;
}

function FilaResolucion({ r, i, p }: { r: ResolucionForm; i: number; p: Props }): React.ReactElement {
  const [numero, setNumero] = useState('');
  const e = (cambios: Partial<ResolucionForm>): void => p.onEditarResolucion(i, cambios);
  return (
    <div className="space-y-3 rounded-md border border-border p-3">
      {/* La configuracion de numeracion no implica que la nota ya pueda emitirse. */}
      {r.tipoDocumento === 'NOTA_CREDITO' || r.tipoDocumento === 'NOTA_DEBITO' ? (
        <BannerInfo tipo="info" mensaje="Configure el prefijo y la secuencia propios de esta nota. La emision requiere relacionar la factura original, indicar el motivo y generar el XML firmado de la nota." />
      ) : null}
      <div className="grid gap-3 md:grid-cols-4">
        <CampoSelect etiqueta="Tipo de documento" valor={r.tipoDocumento} opciones={TIPOS_DOCUMENTO_DIAN.map((t) => ({ valor: t, etiqueta: t }))} onCambio={(v) => e({ tipoDocumento: v as TipoDocumentoDian })} />
        <CampoInput etiqueta="N.º de resolución" valor={r.numeroResolucion} onCambio={(v) => e({ numeroResolucion: v })} />
        <CampoInput etiqueta="Prefijo" valor={r.prefijo} onCambio={(v) => e({ prefijo: v.toUpperCase() })} />
        <CampoInput etiqueta="Fecha de resolución" tipo="date" valor={r.fechaResolucion} onCambio={(v) => e({ fechaResolucion: v })} />
        <CampoInput etiqueta="Rango desde" tipo="number" valor={r.rangoDesde} onCambio={(v) => e({ rangoDesde: v })} />
        <CampoInput etiqueta="Rango hasta" tipo="number" valor={r.rangoHasta} onCambio={(v) => e({ rangoHasta: v })} />
        <CampoInput etiqueta="Vigente desde" tipo="date" valor={r.vigenciaDesde} onCambio={(v) => e({ vigenciaDesde: v })} />
        <CampoInput etiqueta="Vigente hasta" tipo="date" valor={r.vigenciaHasta} onCambio={(v) => e({ vigenciaHasta: v })} />
        <CampoInput etiqueta="Clave técnica" tipo="password" valor={r.claveTecnica} onCambio={(v) => e({ claveTecnica: v })} ayuda={r.claveTecnicaConfigurada ? 'Configurada: déjela como está para conservarla.' : undefined} />
        <CampoInput etiqueta="Código de secuencia" valor={r.secuenciaCodigo} onCambio={(v) => e({ secuenciaCodigo: v.toUpperCase() })} ayuda="Secuencia propia del tipo de documento. Facturas, notas credito y notas debito deben manejar consecutivos independientes." />
        <CampoSelect etiqueta="Modo de numeración" valor={r.modoNumeracion} opciones={MODOS_NUMERACION_DIAN.map((m) => ({ valor: m.valor, etiqueta: m.etiqueta }))} onCambio={(v) => e({ modoNumeracion: v as ModoNumeracionDian })} />
        <CampoInput etiqueta="Alerta por rango (%)" tipo="number" valor={r.alertaPorcentajeRango} onCambio={(v) => e({ alertaPorcentajeRango: v })} />
        <CampoInput etiqueta="Alerta por vencimiento (días)" tipo="number" valor={r.alertaDiasVencimiento} onCambio={(v) => e({ alertaDiasVencimiento: v })} />
        <CampoCheck etiqueta="Activa" valor={r.activa} onCambio={(v) => e({ activa: v })} />
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <CampoInput etiqueta="Probar un número" tipo="number" valor={numero} onCambio={setNumero} />
        <Button size="sm" variant="outline" disabled={!numero} onClick={() => p.onProbarNumero(r.tipoDocumento, Number(numero))}>Probar</Button>
        <Button size="sm" variant="destructive" onClick={() => p.onQuitarResolucion(i)}>Quitar resolución</Button>
      </div>
    </div>
  );
}

export default function ConfigDianFormView(p: Props): React.ReactElement {
  const { form } = p;
  const em = (cambios: Partial<ConfigDianForm['emisor']>): void => p.onEditar((f) => ({ ...f, emisor: { ...f.emisor, ...cambios } }));
  const sw = (cambios: Partial<ConfigDianForm['software']>): void => p.onEditar((f) => ({ ...f, software: { ...f.software, ...cambios } }));
  const ce = (cambios: Partial<ConfigDianForm['certificado']>): void => p.onEditar((f) => ({ ...f, certificado: { ...f.certificado, ...cambios } }));
  const re = (cambios: Partial<ConfigDianForm['recepcion']>): void => p.onEditar((f) => ({ ...f, recepcion: { ...f.recepcion, ...cambios } }));
  return (
    <div className="space-y-4">
      {p.cambioRemoto ? <BannerInfo tipo="warning" mensaje="Otra sesión guardó una versión nueva mientras editaba. Sus cambios siguen intactos; descártelos para ver la versión vigente." /> : null}
      {p.alertas.map((a) => <BannerInfo key={a.clave} tipo="warning" mensaje={`${a.tipoDocumento} ${a.prefijo}${a.numeroResolucion}: ${a.mensajes.join(' ')}`} />)}

      <Card>
        <CardHeader><CardTitle className="text-base">Emisor y ambiente</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <CampoSelect etiqueta="Ambiente" valor={form.ambiente} vacio="Seleccione" opciones={[{ valor: 'HABILITACION', etiqueta: 'Habilitación (pruebas)' }, { valor: 'PRODUCCION', etiqueta: 'Producción' }]} onCambio={(v) => p.onEditar((f) => ({ ...f, ambiente: v === 'PRODUCCION' ? 'PRODUCCION' : 'HABILITACION' }))} />
          <CampoInput etiqueta="Vigente desde" tipo="date" valor={form.vigenteDesde} onCambio={(v) => p.onEditar((f) => ({ ...f, vigenteDesde: v }))} />
          <CampoInput etiqueta="Versión del anexo técnico" valor={form.versionAnexoTecnico} onCambio={(v) => p.onEditar((f) => ({ ...f, versionAnexoTecnico: v }))} />
          <CampoInput etiqueta="NIT *" valor={form.emisor.nit} onCambio={(v) => em({ nit: v })} />
          <CampoInput etiqueta="DV *" valor={form.emisor.dv} onCambio={(v) => em({ dv: v })} />
          <CampoInput etiqueta="Razón social *" valor={form.emisor.razonSocial} onCambio={(v) => em({ razonSocial: v })} />
          <CampoSelect etiqueta="Tipo de persona" valor={form.emisor.tipoPersona} vacio="Seleccione" opciones={[{ valor: 'JURIDICA', etiqueta: 'Jurídica' }, { valor: 'NATURAL', etiqueta: 'Natural' }]} onCambio={(v) => em({ tipoPersona: v === 'NATURAL' ? 'NATURAL' : 'JURIDICA' })} />
          <CampoInput etiqueta="Régimen" valor={form.emisor.regimen} onCambio={(v) => em({ regimen: v })} />
          <CampoInput etiqueta="Responsabilidades fiscales (separadas por coma)" valor={form.emisor.responsabilidadesFiscales} onCambio={(v) => em({ responsabilidadesFiscales: v })} />
          <CampoInput etiqueta="Dirección" valor={form.emisor.direccion} onCambio={(v) => em({ direccion: v })} />
          <CampoInput etiqueta="Código de municipio DANE (5 dígitos)" valor={form.emisor.municipioCodigo} onCambio={(v) => em({ municipioCodigo: v })} />
          <CampoInput etiqueta="Ciudad" valor={form.emisor.ciudad} onCambio={(v) => em({ ciudad: v })} />
          <CampoInput etiqueta="Código postal" valor={form.emisor.codigoPostal} onCambio={(v) => em({ codigoPostal: v })} />
          <CampoInput etiqueta="Correo de recepción" tipo="email" valor={form.emisor.correoRecepcion} onCambio={(v) => em({ correoRecepcion: v })} />
          <CampoInput etiqueta="Nombre del software" valor={form.software.nombre} onCambio={(v) => sw({ nombre: v })} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Software y certificado</CardTitle><ModuleHelpButton id="ayuda-certificado-dian" title="Cargar certificado .p12" description="Archivo y contraseña se configuran por separado." details={['Selecciona un archivo .p12 o .pfx de hasta 1 MiB y escribe su contraseña en Clave del certificado.', 'Guardar configuración verifica el contenedor, contraseña y vigencia en el servidor y obtiene vencimiento y huella del certificado real.', 'Archivo y contraseña se cifran antes de guardar; las respuestas solo devuelven máscaras y metadatos.', 'Cancelar reemplazo conserva el certificado anterior. Seleccionar un archivo no lo guarda hasta guardar la configuración.', 'La carga configura el certificado; la firma XML y transmisión a DIAN dependen de sus proveedores respectivos.']} /></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <CampoInput etiqueta="Software ID" valor={form.software.softwareId} onCambio={(v) => sw({ softwareId: v })} />
          <CampoInput etiqueta="PIN del software" tipo="password" valor={form.software.pin} onCambio={(v) => sw({ pin: v })} ayuda={form.software.pinConfigurado ? 'Configurado: déjelo como está para conservarlo.' : undefined} />
          <CampoInput etiqueta="TestSetId (para habilitación)" valor={form.software.testSetId} onCambio={(v) => sw({ testSetId: v })} />
          <CampoInput etiqueta="URL del servicio" valor={form.software.urlServicio} onCambio={(v) => sw({ urlServicio: v })} />
          <CampoInput etiqueta="Fabricante del software: nombres y apellidos" valor={form.software.fabricanteNombre} onCambio={(v) => sw({ fabricanteNombre: v })} ayuda="Obligatorio para el tiquete POS electrónico (grupo FabricanteSoftware del XML)." />
          <CampoInput etiqueta="Fabricante del software: razón social" valor={form.software.fabricanteRazonSocial} onCambio={(v) => sw({ fabricanteRazonSocial: v })} ayuda="Opcional. Empresa que desarrolló el software." />
          <CampoInput etiqueta="Proveedor tecnológico" valor={form.software.proveedorTecnologico} onCambio={(v) => sw({ proveedorTecnologico: v })} />
          <CampoInput etiqueta="Referencia del certificado" valor={form.certificado.referencia} onCambio={(v) => ce({ referencia: v })} />
          <CampoInput etiqueta="Vence" tipo="date" valor={form.certificado.vence} onCambio={(v) => ce({ vence: v })} />
          <CampoInput etiqueta="Huella" valor={form.certificado.huella} onCambio={(v) => ce({ huella: v })} />
          <CampoInput etiqueta="Clave del certificado" tipo="password" valor={form.certificado.clave} onCambio={(v) => ce({ clave: v })} ayuda={form.certificado.configurado ? 'Certificado configurado: déjelo como está para conservarlo.' : undefined} />
          <label className="space-y-2 text-sm"><span>Archivo del certificado (.p12 o .pfx)</span><input key={p.archivoSeleccionado || 'certificado'} aria-label="Archivo del certificado .p12" type="file" accept=".p12,.pfx,application/x-pkcs12" disabled={p.guardando || p.leyendoCertificado} onChange={(e) => p.onCargarCertificado(e.target.files?.[0])} /><span className="block text-xs text-muted-foreground">{p.archivoSeleccionado}</span></label>
          {p.archivoSeleccionado ? <Button type="button" variant="outline" disabled={p.guardando || p.leyendoCertificado} onClick={p.onCancelarCertificado}>Cancelar reemplazo del certificado</Button> : null}
          {p.leyendoCertificado ? <p role="status">Leyendo certificado…</p> : null}
          {p.certificadoServidor ? <p className="text-xs text-muted-foreground md:col-span-3">Certificado leído por el servidor: {resumenCertificadoDian(p.certificadoServidor)}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center justify-between text-base">Resoluciones de numeración <span className="flex gap-2">{p.onConsultarResolucionesDian ? <Button size="sm" variant="outline" disabled={p.sucio || p.guardando} title={p.sucio ? 'Guarde o descarte los cambios antes de consultar.' : undefined} onClick={p.onConsultarResolucionesDian}>Consultar resoluciones DIAN</Button> : null}{p.onConsultarClaveTecnicaDian ? <Button size="sm" variant="outline" disabled={p.sucio || p.guardando} title={p.sucio ? 'Guarde o descarte los cambios antes de consultar.' : undefined} onClick={p.onConsultarClaveTecnicaDian}>Consultar clave técnica DIAN</Button> : null}<Button size="sm" onClick={p.onAgregarResolucion}>Agregar</Button></span></CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {form.resoluciones.map((r, i) => <FilaResolucion key={`${i}-${r.numeroResolucion}`} r={r} i={i} p={p} />)}
          {!form.resoluciones.length ? <p className="text-sm text-muted-foreground">Sin resoluciones configuradas.</p> : null}
          {p.resultadoNumero ? (
            <>
              <BannerInfo tipo={p.resultadoNumero.valido ? 'success' : 'warning'} mensaje={p.resultadoNumero.valido ? 'El número es válido para la resolución.' : 'El número no es válido:'} />
              <ListaMensajes mensajes={p.resultadoNumero.errores.map((x) => x.mensaje)} />
              <ListaMensajes tipo="warning" mensajes={p.resultadoNumero.alertas.map((x) => x.mensaje)} />
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Recepción de documentos</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <CampoCheck etiqueta="Validar firma" valor={form.recepcion.validarFirma} onCambio={(v) => re({ validarFirma: v })} />
          <CampoCheck etiqueta="Validar NIT del receptor" valor={form.recepcion.validarNitReceptor} onCambio={(v) => re({ validarNitReceptor: v })} />
          <CampoCheck etiqueta="Validar CUFE/CUDE" valor={form.recepcion.validarCufeCude} onCambio={(v) => re({ validarCufeCude: v })} />
          <CampoCheck etiqueta="Exigir factura referenciada en notas" valor={form.recepcion.exigirFacturaReferenciadaEnNotas} onCambio={(v) => re({ exigirFacturaReferenciadaEnNotas: v })} />
          <CampoCheck etiqueta="Bloquear notas si la factura está aceptada" valor={form.recepcion.bloquearNotasSiFacturaAceptada} onCambio={(v) => re({ bloquearNotasSiFacturaAceptada: v })} />
          <CampoInput etiqueta="Tolerancia de valores" tipo="number" valor={form.recepcion.toleranciaValores} onCambio={(v) => re({ toleranciaValores: v })} />
          <CampoInput etiqueta="Antigüedad máxima (días)" tipo="number" valor={form.recepcion.diasMaximosAntiguedadDocumento} onCambio={(v) => re({ diasMaximosAntiguedadDocumento: v })} />
        </CardContent>
      </Card>

      <BannerError mensaje={p.error} />
      <ListaMensajes mensajes={p.detallesError} />
      <BannerInfo mensaje={p.exito} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={p.guardando || !p.sucio} onClick={p.onDescartar}>Descartar cambios</Button>
        <Button disabled={p.guardando || !p.sucio} onClick={p.onGuardar}>{p.guardando ? 'Guardando configuración…' : 'Guardar configuración'}</Button>
      </div>
    </div>
  );
}
