import VistaPreviaMedia from '@/app/presentation/components/common/VistaPreviaMedia';
import ArchivoVistaPrevia from '@/app/presentation/components/common/ArchivoVistaPrevia';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Loader2, Image as ImageIcon, Upload, ChevronLeft, ChevronRight, Eye, X, CheckCircle2, Trash2, Ruler, Download } from 'lucide-react';
import { LOGO_DIMENSION_MAX, LOGO_DIMENSION_MIN } from '@/app/utils/logoDimensiones';
import { useLogosCorporativos } from './hooks/useLogosCorporativos';
import { DIMENSION_FIELDS, BREAKPOINT_FIELDS, getLogoId, type LogoRegistro } from './hooks/logosCorporativosTipos';

export default function LogosCorporativos() {
  const {
    isTenantSuperAdmin,
    isTenantGlobal,
    fileInputRef,
    canDeactivateLogo,
    canDeleteLogo,
    handleViewLogo,
    handleSetActiveLogo,
    handleDownloadLogo,
    handleDeleteLogo,
    handleDeleteLogoById,
    handleDeactivateLogo,
    handleDeactivateLogoById,
    handleToggleEstadoPublico,
    openDimensionesDialog,
    handleDimChange,
    dimsValid,
    handleSaveDimensiones,
    handleFileChange,
    handleSubmit,
    getFileExtension,
    formatDate,
    logosList,
    ultimosLogos,
    totalPages,
    logosPaginados,
    loading,
    viewLoading,
    submitting,
    updatingPublicoId,
    dimsDraft,
    savingDims,
    dimsLogo,
    setDimsLogo,
    file,
    tenantOptions,
    selectedPerfilCorporativoId,
    setSelectedPerfilCorporativoId,
    loadingTenantOptions,
    destinoLogoMeta,
    isListModalOpen,
    setIsListModalOpen,
    selectedLogo,
    setSelectedLogo,
    currentPage,
    setCurrentPage,
  } = useLogosCorporativos();

  const renderRow = (logo: LogoRegistro) => {
    const logoId = getLogoId(logo);
    return (
      <tr key={logoId || `${logo.nombre_documento || logo.nombre || 'logo'}-${logo.usuCreacion || ''}`} className="border-t hover:bg-muted/20 transition-colors">
        <td className="px-4 py-3 truncate max-w-[220px]" title={logo.nombre_documento || logo.nombre}>
          <div className="flex items-center gap-2">
            <span>{logo.nombre_documento || logo.nombre || 'Sin nombre'}</span>
            {logo.estadoActivo && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-success/30 bg-success text-success-foreground font-semibold">
                Activo
              </span>
            )}
          </div>
        </td>
        {isTenantSuperAdmin && (
          <td className="px-4 py-3 text-xs text-muted-foreground">
            <div className="space-y-1">
              <div className="font-medium text-foreground/90">tenantSuperAdmin (sesión)</div>
              {logo.perfilCorporativoLabel ? (
                <div className="text-[11px] text-muted-foreground/80">
                  Perfil corporativo: {logo.perfilCorporativoLabel}
                </div>
              ) : (
                <div className="text-[11px] text-warning/90">Sin perfil corporativo en el archivo</div>
              )}
            </div>
          </td>
        )}
        <td className="px-4 py-3">
          <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
            {getFileExtension(logo.mimetype)}
          </span>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <Switch
              checked={!!logo.estadoPublico}
              onCheckedChange={(checked) => handleToggleEstadoPublico(logoId, checked)}
              disabled={!logoId || updatingPublicoId === logoId}
            />
            <span
              className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                logo.estadoPublico
                  ? 'border border-info-foreground/20 bg-info text-info-foreground'
                  : 'border border-muted-foreground/20 bg-muted text-muted-foreground'
              }`}
            >
              {logo.estadoPublico ? 'Público' : 'Privado'}
            </span>
          </div>
        </td>
        <td className="px-4 py-3 text-muted-foreground text-xs">
          {formatDate(logo.usuCreacion || logo.createdAt)}
        </td>
        <td className="px-4 py-3 text-center">
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => handleViewLogo(logoId)}
              disabled={!logoId || viewLoading === logoId}
            >
              {viewLoading === logoId ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Eye className="h-4 w-4 text-primary" />
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs gap-1"
              onClick={() => openDimensionesDialog(logo)}
              disabled={!logoId}
              title="Parametrizar tamaño del logo en el navbar"
            >
              <Ruler className="h-3.5 w-3.5" /> Tamaño
            </Button>
            {canDeactivateLogo(logo) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDeactivateLogoById(logoId)}
                disabled={!logoId || submitting}
                className="h-8 px-2 text-xs"
              >
                Desactivar
              </Button>
            )}
            {canDeleteLogo() && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDeleteLogoById(logoId)}
                disabled={!logoId || submitting}
                className="h-8 px-2 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </td>
      </tr>
    );
  };


  return (
    <>
      <Card className="max-w-5xl mx-auto mt-8 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" /> Logos Corporativos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : (
            <div className="mb-6">
              {ultimosLogos.length > 0 ? (
                <>
                  <div className="overflow-x-auto border rounded-md">
                    <table className="min-w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="px-4 py-3 text-left font-semibold">Nombre</th>
                          {isTenantSuperAdmin && (
                            <th className="px-4 py-3 text-left font-semibold">Tenant SuperAdmin / Perfil</th>
                          )}
                          <th className="px-4 py-3 text-left font-semibold">Extension</th>
                          <th className="px-4 py-3 text-left font-semibold">Estado Publico</th>
                          <th className="px-4 py-3 text-left font-semibold">Fecha</th>
                          <th className="px-4 py-3 text-center font-semibold">Ver</th>
                        </tr>
                      </thead>
                      <tbody>{ultimosLogos.map(renderRow)}</tbody>
                    </table>
                  </div>
                  {logosList.length > 4 && (
                    <div className="mt-4 text-center">
                      <button
                        onClick={() => setIsListModalOpen(true)}
                        className="text-primary hover:underline font-medium text-sm inline-flex items-center gap-1"
                      >
                        Ver todos ({logosList.length}) <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-lg">
                  <ImageIcon className="h-10 w-10 mx-auto mb-2 opacity-20" />
                  <p>No hay logos registrados</p>
                </div>
              )}
            </div>
          )}

          <div className="pt-6 border-t bg-muted/10 -mx-6 px-6 pb-2">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Upload className="h-4 w-4" /> Subir nuevo logo
            </h3>
            {isTenantSuperAdmin && tenantOptions.length > 0 && (
              <div className="mb-3">
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Perfil corporativo (parametrización)
                </label>
                <p className="mb-2 text-[11px] text-muted-foreground">
                  {destinoLogoMeta?.sinJerarquiaCorporativoEnCounters
                    ? 'Sin filas previas en tenantjerarquiacounters con corporativo: elige un perfil del catálogo. El tenantSuperAdmin lo toma del JWT.'
                    : 'Perfiles acotados por tenantjerarquiacounters (y coporativo del tenantSuperAdmin). Si hay varios, elige uno; si hay uno solo, el servidor puede resolverlo al subir.'}
                </p>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={selectedPerfilCorporativoId}
                  onChange={(e) => setSelectedPerfilCorporativoId(e.target.value)}
                  disabled={loadingTenantOptions || submitting}
                >
                  <option value="">
                    {destinoLogoMeta?.corporativoSeResuelveEnServidor && tenantOptions.length === 1
                      ? 'Usar único perfil en jerarquía (automático)'
                      : 'Opcional — resolver en servidor si aplica'}
                  </option>
                  {tenantOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>
            )}
            <VistaPreviaMedia label="Archivo seleccionado">
              {file ? <ArchivoVistaPrevia file={file} alt={file.name} /> : null}
            </VistaPreviaMedia>
            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="w-full">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm cursor-pointer file:border-0 file:bg-transparent file:text-sm file:font-medium"
                />
              </div>
              <Button onClick={handleSubmit} disabled={submitting || !file} className="w-full sm:w-auto">
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                Subir
              </Button>
            </div>
            {isTenantSuperAdmin && tenantOptions.length === 0 && !loadingTenantOptions && (
              <p className="text-xs text-muted-foreground mt-2">
                {destinoLogoMeta?.modoParametrizacion === 'jerarquia_sin_perfil_resuelto'
                  ? 'No hay perfiles derivados de tenantjerarquiacounters; puedes subir el logo sin perfil o revisa counters / coporativo del tenantSuperAdmin.'
                  : 'El tenantSuperAdmin del JWT se usa solo; si tienes jerarquía con un corporativo, el servidor lo asignará al subir sin elegir aquí.'}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isListModalOpen} onOpenChange={setIsListModalOpen}>
        <DialogContent className="max-w-5xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Historial de Logos</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto border rounded-md">
            <table className="min-w-full text-sm">
              <thead className="bg-muted sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left">Nombre</th>
                  {isTenantSuperAdmin && <th className="px-4 py-3 text-left">Tenant SuperAdmin / Perfil</th>}
                  <th className="px-4 py-3 text-left">Extension</th>
                  <th className="px-4 py-3 text-left">Estado Publico</th>
                  <th className="px-4 py-3 text-left">Fecha</th>
                  <th className="px-4 py-3 text-center">Accion</th>
                </tr>
              </thead>
              <tbody>{logosPaginados.map(renderRow)}</tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-between items-center pt-4 border-t">
              <span className="text-xs text-muted-foreground">
                Pagina {currentPage} de {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!dimsLogo} onOpenChange={(open) => { if (!open) setDimsLogo(null); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-primary" /> Tamaño del logo en el navbar
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground truncate" title={dimsLogo?.nombre}>
            {dimsLogo?.nombre}
          </p>
          <p className="text-xs text-muted-foreground">
            Alto en px ({LOGO_DIMENSION_MIN}–{LOGO_DIMENSION_MAX}). El ancho se ajusta solo y el navbar se adapta a móvil y escritorio.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {DIMENSION_FIELDS.map(({ tipo, label }) => (
              <div key={tipo} className="rounded-md border p-3 space-y-2">
                <p className="text-xs font-semibold">{label}</p>
                {BREAKPOINT_FIELDS.map(({ bp, label: bpLabel }) => {
                  const value = dimsDraft[tipo][bp];
                  const invalid = value < LOGO_DIMENSION_MIN || value > LOGO_DIMENSION_MAX;
                  return (
                    <label key={bp} className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      {bpLabel}
                      <input
                        type="number"
                        min={LOGO_DIMENSION_MIN}
                        max={LOGO_DIMENSION_MAX}
                        value={value || ''}
                        onChange={(e) => handleDimChange(tipo, bp, e.target.value)}
                        aria-invalid={invalid}
                        className={`h-8 w-20 rounded-md border bg-background px-2 text-sm text-foreground ${invalid ? 'border-destructive' : 'border-input'}`}
                      />
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setDimsLogo(null)} disabled={savingDims}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSaveDimensiones} disabled={savingDims || !dimsValid}>
              {savingDims && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar dimensiones
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedLogo} onOpenChange={() => setSelectedLogo(null)}>
        <DialogContent className="max-w-4xl w-full max-h-[95vh] p-0 overflow-y-auto bg-button/90 border-none">
          <div className="absolute top-2 right-2 z-50">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedLogo(null)}
              className="rounded-full opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="w-full h-[40vh] flex items-center justify-center p-4">
            {selectedLogo ? (
              <ImagenDinamica src={selectedLogo.url} alt={selectedLogo.nombre} className="max-w-full max-h-full object-contain" />
            ) : (
              <Loader2 className="animate-spin text-button-foreground" />
            )}
          </div>
          <div className="p-4 bg-card text-center">
            <p className="font-medium text-sm">{selectedLogo?.nombre}</p>
            {selectedLogo?.id && (
              <div className="mt-3 flex items-center justify-center gap-3">
                <span className="text-xs font-medium text-muted-foreground">Estado publico</span>
                <Switch
                  checked={!!selectedLogo?.estadoPublico}
                  onCheckedChange={(checked) => handleToggleEstadoPublico(selectedLogo.id, checked)}
                  disabled={updatingPublicoId === selectedLogo.id}
                />
                <span
                  className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                    selectedLogo?.estadoPublico
                      ? 'bg-info/10 text-info'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {selectedLogo?.estadoPublico ? 'Publico' : 'Privado'}
                </span>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="outline"
                onClick={handleDownloadLogo}
                disabled={!selectedLogo?.url}
                className="inline-flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Descargar logo
              </Button>
              {selectedLogo?.estadoActivo ? (
                <>
                  <span className="inline-flex items-center gap-1 text-success text-sm font-medium">
                    <CheckCircle2 className="h-4 w-4" /> Logo activo en navbar
                  </span>
                  {isTenantGlobal && !isTenantSuperAdmin && (
                    <Button
                      variant="outline"
                      onClick={handleDeactivateLogo}
                      disabled={submitting}
                      className="inline-flex items-center gap-2"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                      Desactivar
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={handleSetActiveLogo} disabled={submitting} className="inline-flex items-center gap-2">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Seleccionar como activo
                </Button>
              )}
              {isTenantSuperAdmin && (
                <Button
                  variant="destructive"
                  onClick={handleDeleteLogo}
                  disabled={submitting}
                  className="inline-flex items-center gap-2"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Eliminar logo
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );

}
