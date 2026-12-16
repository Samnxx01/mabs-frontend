import { type PublicidadScopeTipo } from '@/app/presentation/components/admin/publicidadFormTypes';
import PublicidadBannerSettings from '@/app/presentation/components/admin/PublicidadBannerSettings';
import VistaPreviaMedia from '@/app/presentation/components/common/VistaPreviaMedia';
import ArchivoVistaPrevia from '@/app/presentation/components/common/ArchivoVistaPrevia';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUp, Loader2, Pencil, Plus, Save, X } from 'lucide-react';
import RichTextInput from '@/app/presentation/components/admin/RichTextInput';
import { GovernedButton, PUBLICIDAD_ACTION_IDS } from '@/app/presentation/actions';
import { MAX_IMAGENES_PUBLICIDAD, MAX_DIAPOSITIVAS_PUBLICIDAD } from '@/app/services/contenidoDestacadoService';
import { NONE_VALUE, NUEVA_ETIQUETA_VALUE, MEDIDAS_BANNER_CARRUSEL } from '../../hooks/publicidadPanelTipos';
import type { PublicidadPanelEstado } from '@/app/presentation/pages/admin/hooks/usePublicidadPanel';

type Props = Pick<PublicidadPanelEstado, 'etiquetasExistentes' | 'tenantGlobalOptions' | 'currentFormRoutes' | 'filteredSecurityRoutes' | 'filteredDiapoRoutes' | 'filteredSeccionRoutes' | 'filteredTenantGlobalOptions' | 'filteredFormRoutes' | 'handleChange' | 'handleFileChange' | 'quitarImagenSeleccionada' | 'agregarDiapositiva' | 'actualizarDiapositiva' | 'quitarDiapositiva' | 'usaDiapositivas' | 'esSoloTexto' | 'selectedRouteValue' | 'selectRoute' | 'selectSeccionRuta' | 'selectButtonLinkRoute' | 'cancelarEdicion' | 'handleRenombrarEtiqueta' | 'handleSubmit' | 'setSuccess' | 'form' | 'setForm' | 'submitting' | 'securityRoutes' | 'tenantSuperAdmins' | 'tenantCorporativos' | 'buttonRouteSearch' | 'setButtonRouteSearch' | 'seccionRouteSearch' | 'setSeccionRouteSearch' | 'diapoRouteSearch' | 'setDiapoRouteSearch' | 'tiposPublicidad' | 'renombrandoEtiqueta' | 'formularioAbierto' | 'etiquetaNueva' | 'setEtiquetaNueva' | 'editandoId' | 'imagenesActuales' | 'tenantGlobalSearch' | 'setTenantGlobalSearch' | 'formRouteSearch' | 'setFormRouteSearch'>;

/** Sección de Publicidad (PublicidadFormularioDialog); solo pinta con el estado que le entrega `usePublicidadPanel`. */
export function PublicidadFormularioDialog({ etiquetasExistentes, tenantGlobalOptions, currentFormRoutes, filteredSecurityRoutes, filteredDiapoRoutes, filteredSeccionRoutes, filteredTenantGlobalOptions, filteredFormRoutes, handleChange, handleFileChange, quitarImagenSeleccionada, agregarDiapositiva, actualizarDiapositiva, quitarDiapositiva, usaDiapositivas, esSoloTexto, selectedRouteValue, selectRoute, selectSeccionRuta, selectButtonLinkRoute, cancelarEdicion, handleRenombrarEtiqueta, handleSubmit, setSuccess, form, setForm, submitting, securityRoutes, tenantSuperAdmins, tenantCorporativos, buttonRouteSearch, setButtonRouteSearch, seccionRouteSearch, setSeccionRouteSearch, diapoRouteSearch, setDiapoRouteSearch, tiposPublicidad, renombrandoEtiqueta, formularioAbierto, etiquetaNueva, setEtiquetaNueva, editandoId, imagenesActuales, tenantGlobalSearch, setTenantGlobalSearch, formRouteSearch, setFormRouteSearch }: Props) {
  return (
      <Dialog
        open={formularioAbierto}
        onOpenChange={(abierto) => {
          if (!abierto && !submitting) cancelarEdicion();
        }}
      >
        <DialogContent className="min-w-0 max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-3xl overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:max-h-[calc(100dvh-2rem)] sm:p-6 [&>*]:min-w-0">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              {editandoId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editandoId ? 'Editar publicidad' : 'Nueva publicidad'}
            </DialogTitle>
            <DialogDescription>
              {editandoId
                ? 'Estas modificando un registro existente. La imagen actual se conserva si no eliges otra.'
                : 'Completa los campos principales del mensaje.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="min-w-0 space-y-5 [overflow-wrap:anywhere] [&>*]:min-w-0 [&_button[role=combobox]]:min-w-0 [&_button[role=combobox]>span]:truncate [&_input]:min-w-0">
            {/* Con diapositivas, cada una lleva su imagen; el encabezado es solo texto: la galeria sobra. */}
            {usaDiapositivas || esSoloTexto ? null : (
            <div className="space-y-2">
              <Label htmlFor="img">
                Imagenes opcionales (maximo {MAX_IMAGENES_PUBLICIDAD})
              </Label>

              <VistaPreviaMedia label="Imagen de publicidad">
                {form.imgs.length ? form.imgs.map((archivo, indice) => (
                  <div key={archivo.name + '-' + indice} className="relative">
                    <ArchivoVistaPrevia file={archivo} alt={archivo.name} />
                    <button type="button" onClick={() => quitarImagenSeleccionada(indice)} aria-label={'Quitar ' + archivo.name} className="absolute right-1 top-1 rounded bg-destructive p-2 text-destructive-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )) : imagenesActuales.map((url, indice) => (
                  <ImagenDinamica key={url} src={url} alt={'Imagen ' + (indice + 1)} className="h-full w-full object-contain" />
                ))}
              </VistaPreviaMedia>

              <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/30 px-4 py-5 text-center text-sm text-muted-foreground transition hover:border-primary/50">
                <ImageUp className="h-5 w-5" />
                <span>
                  {form.imgs.length
                    ? `${form.imgs.length} de ${MAX_IMAGENES_PUBLICIDAD} seleccionadas`
                    : editandoId
                      ? 'Seleccionar otras imagenes (opcional)'
                      : 'Seleccionar imagenes JPG o PNG (opcional)'}
                </span>
                <Input
                  id="img"
                  type="file"
                  aria-describedby={form.presentacion === 'CARRUSEL' ? 'medidas-banner-carrusel' : undefined}
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              {form.presentacion === 'CARRUSEL' ? (
                <p id="medidas-banner-carrusel" className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                  {MEDIDAS_BANNER_CARRUSEL}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                {form.presentacion === 'CARRUSEL'
                  ? 'En carrusel cada imagen es una diapositiva, con los mismos textos y boton.'
                  : 'La primera imagen es la principal del contenido.'}
              </p>
            </div>
            )}

            <div className="space-y-2">
              <Label>Seccion asociada (ruta de seguridad)</Label>
              <Select
                value={form.seccionRutaId || NONE_VALUE}
                onValueChange={(value) => selectSeccionRuta(value === NONE_VALUE ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Modal de inicio (sin ruta asociada)" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <div className="p-2">
                    <Input
                      value={seccionRouteSearch}
                      onChange={(event) => setSeccionRouteSearch(event.target.value)}
                      onKeyDown={(event) => event.stopPropagation()}
                      placeholder="Buscar ruta por nombre..."
                      className="h-8"
                    />
                  </div>
                  <SelectItem value={NONE_VALUE}>Modal de inicio (sin ruta asociada)</SelectItem>
                  {filteredSeccionRoutes.map((route) => (
                    <SelectItem key={route.iud} value={route.iud}>
                      {route.name} - {route.path}
                    </SelectItem>
                  ))}
                  {securityRoutes.length > 0 && !filteredSeccionRoutes.length ? (
                    <SelectItem value="__no_seccion_route_match__" disabled>
                      No hay rutas con ese nombre
                    </SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {form.seccionRutaId
                  ? `El contenido alimentara la seccion "Nosotros" de la ruta ${form.seccionPath || 'seleccionada'}.`
                  : 'Sin ruta asociada: el contenido se mostrara en el modal publicitario de inicio.'}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Tipo de publicidad *</Label>
              <Select
                value={form.presentacion}
                onValueChange={(value) => {
                  setSuccess('');
                  setForm((prev) => ({ ...prev, presentacion: value }));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona el tipo" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {tiposPublicidad.map((tipo) => (
                    <SelectItem key={tipo.codigo} value={tipo.codigo}>
                      {tipo.nombre}
                    </SelectItem>
                  ))}
                  {!tiposPublicidad.length ? (
                    <SelectItem value="__sin_tipos__" disabled>
                      No hay tipos parametrizados
                    </SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {tiposPublicidad.find((tipo) => tipo.codigo === form.presentacion)?.descripcion
                  || 'Los tipos se administran en el catalogo de tipos de publicidad.'}
              </p>
            </div>

            {form.presentacion === 'CARRUSEL' ? (
              <div className="space-y-2">
                <Label htmlFor="ajuste-imagen-carrusel">Imagen del carrusel</Label>
                <Select value={form.ajusteImagen} onValueChange={(value) => setForm((prev) => ({ ...prev, ajusteImagen: value === 'CONTAIN' ? 'CONTAIN' : 'COVER' }))}>
                  <SelectTrigger id="ajuste-imagen-carrusel"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="COVER">Ampliar a todo el carrusel</SelectItem>
                    <SelectItem value="CONTAIN">Centrar imagen completa</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Ampliar llena el banner y puede recortar bordes. Centrar muestra la imagen completa y puede dejar franjas. Aplica a todas las diapositivas de este registro.</p>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="etiqueta">Etiqueta (identificador interno) *</Label>

              {!etiquetaNueva ? (
                <div className="flex gap-2">
                <Select
                  value={form.etiqueta || NONE_VALUE}
                  onValueChange={(value) => {
                    setSuccess('');
                    if (value === NUEVA_ETIQUETA_VALUE) {
                      setEtiquetaNueva(true);
                      setForm((prev) => ({ ...prev, etiqueta: '' }));
                      return;
                    }
                    setForm((prev) => ({ ...prev, etiqueta: value === NONE_VALUE ? '' : value }));
                  }}
                >
                  <SelectTrigger id="etiqueta">
                    <SelectValue placeholder="Selecciona una etiqueta" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value={NUEVA_ETIQUETA_VALUE}>+ Crear etiqueta nueva</SelectItem>
                    {etiquetasExistentes.map((etiqueta) => (
                      <SelectItem key={etiqueta} value={etiqueta}>
                        {etiqueta}
                      </SelectItem>
                    ))}
                    {!etiquetasExistentes.length ? (
                      <SelectItem value={NONE_VALUE} disabled>
                        Aun no hay etiquetas registradas
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>

                {form.etiqueta ? (
                  <Button
                    id="btn-renombrar-etiqueta"
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleRenombrarEtiqueta()}
                    disabled={renombrandoEtiqueta}
                    title="Renombrar esta etiqueta en todos los registros que la usan"
                  >
                    {renombrandoEtiqueta ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Pencil className="h-4 w-4" />
                    )}
                  </Button>
                ) : null}
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    id="etiqueta"
                    name="etiqueta"
                    value={form.etiqueta}
                    onChange={handleChange}
                    placeholder="Ej. Carrusel-home / Programa-de-Afiliados"
                    autoFocus
                  />
                  {etiquetasExistentes.length ? (
                    <Button
                      id="btn-usar-etiqueta-existente"
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEtiquetaNueva(false);
                        setForm((prev) => ({ ...prev, etiqueta: '' }));
                      }}
                      title="Elegir una etiqueta existente"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                Identifica el registro en el listado y en la vista previa. Varios registros pueden
                compartir etiqueta (por ejemplo, las diapositivas de un mismo carrusel).
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prioridad">Orden de aparicion</Label>
              <Input
                id="prioridad"
                name="prioridad"
                type="number"
                value={form.prioridad}
                onChange={handleChange}
                placeholder="0"
              />
              <p className="text-xs text-muted-foreground">
                Cuando varios contenidos comparten ruta y tipo, el de mayor numero se muestra
                primero. A igual numero manda el mas reciente.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tittle">Titulo *</Label>
              <RichTextInput
                id="tittle"
                value={form.tittle}
                onChange={(html) => {
                  setSuccess('');
                  setForm((prev) => ({ ...prev, tittle: html }));
                }}
                placeholder="Ej. Oferta de temporada"
                minHeight={72}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subtittle">{esSoloTexto ? 'Subtitulo (opcional, no se muestra)' : form.seccionRutaId ? 'Texto del chip / badge (opcional)' : 'Subtitulo (opcional)'}</Label>
              <Input
                id="subtittle"
                name="subtittle"
                value={form.subtittle}
                onChange={handleChange}
                placeholder={form.seccionRutaId ? 'Ej. Programa de Afiliados' : 'Mensaje corto para destacar'}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="body">Descripcion *</Label>
              <RichTextInput
                id="body"
                value={form.body}
                onChange={(html) => {
                  setSuccess('');
                  setForm((prev) => ({ ...prev, body: html }));
                }}
                placeholder="Detalle de la publicidad"
                minHeight={130}
              />
            </div>

            {form.presentacion === 'CARRUSEL' ? (
              <div className="space-y-3 rounded-md border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-sm">
                    Diapositivas ({form.diapositivas.length} de {MAX_DIAPOSITIVAS_PUBLICIDAD})
                  </Label>
                  <Button
                    id="btn-agregar-diapositiva"
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={agregarDiapositiva}
                    disabled={form.diapositivas.length >= MAX_DIAPOSITIVAS_PUBLICIDAD}
                  >
                    <Plus className="h-4 w-4" />
                    Agregar
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  Cada diapositiva tiene su propio contenido e imagen. Si no agregas ninguna, el
                  carrusel usa los campos principales del registro.
                </p>

                {form.diapositivas.map((diapo, indice) => (
                  <div key={indice} className="space-y-2 rounded-md border border-border/70 bg-muted/20 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Diapositiva {indice + 1}
                      </span>
                      <Button
                        id={`btn-quitar-diapositiva-${indice}`}
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:text-destructive"
                        onClick={() => quitarDiapositiva(indice)}
                        aria-label={`Quitar diapositiva ${indice + 1}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    <Input
                      value={diapo.tittle}
                      onChange={(event) => actualizarDiapositiva(indice, { tittle: event.target.value })}
                      placeholder="Titulo"
                    />
                    <Input
                      value={diapo.subtittle}
                      onChange={(event) => actualizarDiapositiva(indice, { subtittle: event.target.value })}
                      placeholder="Chip / badge (ej. Top Ventas)"
                    />
                    <Textarea
                      value={diapo.body}
                      onChange={(event) => actualizarDiapositiva(indice, { body: event.target.value })}
                      placeholder="Texto de apoyo"
                      rows={2}
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        value={diapo.price}
                        onChange={(event) => actualizarDiapositiva(indice, { price: event.target.value })}
                        placeholder="Descuento (ej. 30% OFF)"
                      />
                      <Input
                        value={diapo.buttonText}
                        onChange={(event) => actualizarDiapositiva(indice, { buttonText: event.target.value })}
                        placeholder="Texto del boton"
                      />
                    </div>

                    <Select
                      value={securityRoutes.find((route) => route.path === diapo.buttonLink)?.iud || NONE_VALUE}
                      onValueChange={(value) => {
                        const route = securityRoutes.find((item) => item.iud === value);
                        actualizarDiapositiva(indice, { buttonLink: route ? route.path : '' });
                      }}
                    >
                      <SelectTrigger><SelectValue placeholder="Link del boton" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        <div className="p-2">
                          <Input
                            value={diapoRouteSearch}
                            onChange={(event) => setDiapoRouteSearch(event.target.value)}
                            onKeyDown={(event) => event.stopPropagation()}
                            placeholder="Buscar ruta por nombre..."
                            className="h-8"
                          />
                        </div>
                        <SelectItem value={NONE_VALUE}>Sin asignar</SelectItem>
                        {filteredDiapoRoutes.map((route) => (
                          <SelectItem key={route.iud} value={route.iud}>
                            {route.name} - {route.path}
                          </SelectItem>
                        ))}
                        {securityRoutes.length > 0 && !filteredDiapoRoutes.length ? (
                          <SelectItem value="__no_diapo_route_match__" disabled>
                            No hay rutas con ese nombre
                          </SelectItem>
                        ) : null}
                      </SelectContent>
                    </Select>

                    <div className="flex items-center gap-2">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded border border-border">
                        <ArchivoVistaPrevia file={diapo.archivo} url={diapo.imgUrl} alt={'Diapositiva ' + (indice + 1)} />
                      </div>
                      <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground hover:border-primary/50">
                        <ImageUp className="h-4 w-4" />
                        {diapo.archivo ? diapo.archivo.name : diapo.imgUrl ? 'Cambiar imagen' : 'Imagen de la diapositiva'}
                        <Input
                          type="file"
                          aria-describedby={`medidas-banner-diapositiva-${indice}`}
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(event) => actualizarDiapositiva(indice, { archivo: event.target.files?.[0] || null })}
                        />
                      </label>
                    </div>
                    <p id={`medidas-banner-diapositiva-${indice}`} className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                      {MEDIDAS_BANNER_CARRUSEL}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {form.seccionRutaId ? (
              <div className="space-y-2">
                <Label htmlFor="puntosClave">Puntos clave (uno por linea)</Label>
                <Textarea
                  id="puntosClave"
                  name="puntosClave"
                  value={form.puntosClave}
                  onChange={handleChange}
                  placeholder={'Maquillaje de alta calidad\nRealza tu belleza natural'}
                  rows={5}
                />
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              {!form.seccionRutaId ? (
                <div className="space-y-2">
                  <Label htmlFor="price">Precio</Label>
                  <Input
                    id="price"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="$0"
                  />
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="buttonText">Texto boton</Label>
                <Input
                  id="buttonText"
                  name="buttonText"
                  value={form.buttonText}
                  onChange={handleChange}
                  placeholder="Comprar ahora"
                />
              </div>
            </div>

            <PublicidadBannerSettings form={form} onChange={cambios => setForm(prev => ({ ...prev, ...cambios }))}
              imagenActual={imagenesActuales[0]}
              securityRoutes={securityRoutes} filteredSecurityRoutes={filteredSecurityRoutes}
              buttonRouteSearch={buttonRouteSearch} setButtonRouteSearch={setButtonRouteSearch}
              selectButtonLinkRoute={selectButtonLinkRoute} />

            <div className="space-y-2">
              <Label>Alcance</Label>
              <Select
                value={form.scopeTipo}
                onValueChange={(value) => setForm((prev) => ({
                  ...prev,
                  scopeTipo: value as PublicidadScopeTipo,
                  tenantSuperAdminId: value === 'GENERAL' ? '' : prev.tenantSuperAdminId,
                  tenantGlobalId: value === 'GENERAL' ? '' : prev.tenantGlobalId,
                  tenantCorporativoId: value === 'GENERAL' ? '' : prev.tenantCorporativoId,
                  routeIds: value === 'GENERAL' ? [] : prev.routeIds,
                  routePaths: value === 'GENERAL' ? [] : prev.routePaths,
                }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GENERAL">General</SelectItem>
                  <SelectItem value="TENANT_RUTA">Tenant + rutas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {form.scopeTipo === 'TENANT_RUTA' ? (
              <div className="space-y-2">
                <Label>Tenant SuperAdmin</Label>
                <Select
                  value={form.tenantSuperAdminId || NONE_VALUE}
                  onValueChange={(value) => {
                    setTenantGlobalSearch('');
                    setFormRouteSearch('');
                    setForm((prev) => ({
                      ...prev,
                      tenantSuperAdminId: value === NONE_VALUE ? '' : value,
                      tenantGlobalId: '',
                      tenantCorporativoId: '',
                      routeIds: [],
                      routePaths: [],
                    }));
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Selecciona tenant SuperAdmin" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Sin asignar</SelectItem>
                    {tenantSuperAdmins.map((tenant) => (
                      <SelectItem key={tenant.iud} value={tenant.iud}>
                        {tenant.codigoJerarquia ? `${tenant.codigoJerarquia} - ${tenant.label}` : tenant.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {form.scopeTipo === 'TENANT_RUTA' ? (
              <div className="space-y-2">
                <Label>Tenant global</Label>
                <Select
                  value={form.tenantGlobalId || NONE_VALUE}
                  onValueChange={(value) => setForm((prev) => ({
                    ...prev,
                    tenantGlobalId: value === NONE_VALUE ? '' : value,
                    tenantCorporativoId: '',
                  }))}
                >
                  <SelectTrigger><SelectValue placeholder="Selecciona tenant global" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    <div className="p-2">
                      <Input
                        value={tenantGlobalSearch}
                        onChange={(event) => setTenantGlobalSearch(event.target.value)}
                        onKeyDown={(event) => event.stopPropagation()}
                        placeholder="Buscar tenant global..."
                        className="h-8"
                      />
                    </div>
                    <SelectItem value={NONE_VALUE}>Sin asignar</SelectItem>
                    {filteredTenantGlobalOptions.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.label}
                      </SelectItem>
                    ))}
                    {tenantGlobalOptions.length > 0 && !filteredTenantGlobalOptions.length ? (
                      <SelectItem value="__no_tenant_global_match__" disabled>
                        No hay tenant global con ese nombre
                      </SelectItem>
                    ) : null}
                    {form.tenantSuperAdminId && !tenantGlobalOptions.length ? (
                      <SelectItem value="__no_tenant_global_for_sa__" disabled>
                        Este Tenant SuperAdmin no tiene tenant global disponible
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {form.scopeTipo === 'TENANT_RUTA' ? (
              <div className="space-y-2">
                <Label>Tenant corporativo</Label>
                <Select
                  value={form.tenantCorporativoId || NONE_VALUE}
                  onValueChange={(value) => setForm((prev) => ({
                    ...prev,
                    tenantCorporativoId: value === NONE_VALUE ? '' : value,
                  }))}
                >
                  <SelectTrigger><SelectValue placeholder="Selecciona corporativo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Sin asignar</SelectItem>
                    {tenantCorporativos.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {form.scopeTipo === 'TENANT_RUTA' ? (
              <div className="space-y-2">
                <Label>Formularios y subformularios</Label>
                {!form.routePaths.length && form.seccionPath ? (
                  <p className="text-xs text-muted-foreground">Se usara la ruta de la seccion asociada: {form.seccionPath}. Puedes seleccionar otra ruta para el alcance.</p>
                ) : null}
                <Select value={selectedRouteValue} onValueChange={selectRoute}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona formulario o subformulario" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <div className="p-2">
                      <Input
                        value={formRouteSearch}
                        onChange={(event) => setFormRouteSearch(event.target.value)}
                        onKeyDown={(event) => event.stopPropagation()}
                        placeholder="Buscar formulario por nombre..."
                        className="h-8"
                      />
                    </div>
                    <SelectItem value={NONE_VALUE}>Sin asignar</SelectItem>
                    {filteredFormRoutes.map((route) => (
                      <SelectItem key={route.iud} value={route.iud}>
                        {route.name} - {route.path}
                      </SelectItem>
                    ))}
                    {currentFormRoutes.length > 0 && !filteredFormRoutes.length ? (
                      <SelectItem value="__no_form_route_match__" disabled>
                        No hay formularios con ese nombre
                      </SelectItem>
                    ) : null}
                    {form.tenantSuperAdminId && !currentFormRoutes.length ? (
                      <SelectItem value="__no_form_route_for_sa__" disabled>
                        Este Tenant SuperAdmin no tiene formularios disponibles
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                {!currentFormRoutes.length ? (
                  <p className="text-sm text-muted-foreground">No hay formularios o subformularios disponibles.</p>
                ) : null}
              </div>
            ) : null}

            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <Label htmlFor="estado" className="text-sm">
                Publicar como activa
              </Label>
              <Switch
                id="estado"
                checked={form.estado}
                onCheckedChange={(checked) => setForm((prev) => ({ ...prev, estado: checked }))}
              />
            </div>

            {/* Alta y edicion son operaciones distintas: cada una con su propio alcance. */}
            <GovernedButton
              actionId={editandoId ? PUBLICIDAD_ACTION_IDS.UPDATE_RECORD : PUBLICIDAD_ACTION_IDS.CREATE_RECORD}
              id={editandoId ? `btn-guardar-cambios-${editandoId}` : 'btn-agregar-publicidad'}
              type="submit"
              disabled={submitting}
              title={editandoId ? 'Guardar los cambios del registro' : 'Crear la publicidad'}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : editandoId ? (
                <>
                  <Save className="h-4 w-4" />
                  Guardar cambios
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Agregar publicidad
                </>
              )}
            </GovernedButton>

            <Button
              id="btn-cancelar-edicion"
              type="button"
              variant="outline"
              onClick={cancelarEdicion}
              disabled={submitting}
              className="w-full"
            >
              <X className="h-4 w-4" />
              Cancelar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
  );
}
