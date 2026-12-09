import Precarga from '@/app/presentation/components/common/Precarga';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserIcon, Edit, Save, X } from 'lucide-react';
import { usePerfilClienteForm } from './hooks/usePerfilClienteForm';
import { TipoDocumento, DEPARTAMENTO_NOMBRES, PerfilClienteFormProps, catalogItemId } from './hooks/perfilClienteFormTipos';

export default function PerfilClienteForm(props: PerfilClienteFormProps) {
  const { profile, profileLoading = false } = props;
  const {
    formatDateForInput,
    departamentosFiltrados,
    ciudadesFiltradas,
    nacionalidadesFiltradas,
    nombreRef,
    apellidoRef,
    documentoRef,
    telefonoRef,
    fechaNacimientoRef,
    profileFormKey,
    handleEdit,
    handleSave,
    handleCancel,
    isEditing,
    saving,
    tiposDocumento,
    generos,
    nacionalidades,
    prefijos,
    paises,
    ciudades,
    filtroDepartamento,
    setFiltroDepartamento,
    filtroCiudad,
    setFiltroCiudad,
    selectedTipoDoc,
    setSelectedTipoDoc,
    selectedGenero,
    setSelectedGenero,
    selectedNacionalidad,
    setSelectedNacionalidad,
    filtroNacionalidad,
    setFiltroNacionalidad,
    selectedPrefijo,
    setSelectedPrefijo,
    selectedPais,
    setSelectedPais,
    selectedDepartamento,
    setSelectedDepartamento,
    selectedCiudad,
    setSelectedCiudad,
  } = usePerfilClienteForm(props);

  if (profileLoading) {
    return <Precarga variante="seccion" mensaje="Cargando perfil" />;
  }

  return (
    <Card className="shadow-sm border-border bg-card">
      <CardHeader className="flex flex-col md:flex-row md:items-center justify-between pb-2 space-y-2 md:space-y-0">
        <CardTitle className="text-lg md:text-xl font-semibold flex items-center gap-2 text-foreground">
          <UserIcon className="h-5 w-5 text-primary" /> Información del Perfil
          {!profile && <span className="text-sm font-normal text-muted-foreground ml-2">(Nuevo)</span>}
          {profile?.terceroId && (
            <span className="text-xs font-normal text-muted-foreground ml-2">
              Tercero relacionado
            </span>
          )}
        </CardTitle>
        {!isEditing ? (
          <Button variant="outline" size="sm" onClick={handleEdit} disabled={saving}>
            <Edit className="h-4 w-4 mr-2" /> Editar
          </Button>
        ) : (
          <div className="flex gap-2">
            {profile && (
              <Button variant="outline" size="sm" onClick={handleCancel} disabled={saving}>
                <X className="h-4 w-4 mr-2" /> Cancelar
              </Button>
            )}
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4 mr-2" /> {saving ? 'Guardando…' : profile?._id ? 'Guardar' : 'Crear Perfil'}
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <fieldset disabled={saving} className="min-w-0 space-y-4 border-0 p-0 m-0">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="nombre_cliente" className="text-foreground">Nombre</Label>
            <Input
              ref={nombreRef}
              id="nombre_cliente"
              name="nombre_cliente"
              type="text"
              defaultValue={profile?.nombre_cliente || ''}
              readOnly={!isEditing}
              key={`nombre_cliente-${profileFormKey}-${isEditing}`}
              className={isEditing
                ? "text-base bg-background border-border text-foreground"
                : "border-none shadow-none text-base pl-0 h-auto bg-transparent focus-visible:ring-0 text-foreground"
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="apellido" className="text-foreground">Apellido</Label>
            <Input
              ref={apellidoRef}
              id="apellido"
              name="apellido"
              type="text"
              defaultValue={profile?.apellido || ''}
              readOnly={!isEditing}
              key={`apellido-${profileFormKey}-${isEditing}`}
              className={isEditing
                ? "text-base bg-background border-border text-foreground"
                : "border-none shadow-none text-base pl-0 h-auto bg-transparent focus-visible:ring-0 text-foreground"
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tipoDocumento" className="text-foreground">Tipo de Documento</Label>
            {isEditing ? (
              <Select value={selectedTipoDoc} onValueChange={setSelectedTipoDoc} disabled={Boolean(profile?.terceroId)}>
                <SelectTrigger className="text-base">
                  <SelectValue placeholder="Selecciona tipo" />
                </SelectTrigger>
                <SelectContent>
                  {tiposDocumento.map((tipo) => {
                    const tipoId = tipo.iud || (tipo as TipoDocumento & { _id?: string })._id || '';
                    return (
                      <SelectItem key={tipoId} value={tipoId}>
                        {tipo.nombreDocumento}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {tiposDocumento.find(t => catalogItemId(t) === selectedTipoDoc)?.nombreDocumento || selectedTipoDoc}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="documentoIntentidad" className="text-foreground">Número de Documento</Label>
            <Input
              ref={documentoRef}
              id="documentoIntentidad"
              name="documentoIntentidad"
              type="text"
              defaultValue={profile?.documentoIntentidad || ''}
              readOnly={!isEditing || Boolean(profile?.terceroId)}
              title={profile?.terceroId ? 'El documento no se puede modificar porque está relacionado con un tercero.' : undefined}
              key={`documentoIntentidad-${profileFormKey}-${isEditing}`}
              className={isEditing
                ? "text-base bg-background border-border text-foreground [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                : "border-none shadow-none text-base pl-0 h-auto bg-transparent focus-visible:ring-0 text-foreground"
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="telefono" className="text-foreground">Teléfono</Label>
            <Input
              ref={telefonoRef}
              id="telefono"
              name="telefono"
              type="tel"
              defaultValue={profile?.telefono || ''}
              readOnly={!isEditing}
              key={`telefono-${profileFormKey}-${isEditing}`}
              className={isEditing
                ? "text-base bg-background border-border text-foreground"
                : "border-none shadow-none text-base pl-0 h-auto bg-transparent focus-visible:ring-0 text-foreground"
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="prefijo" className="text-foreground">Prefijo Telefónico</Label>
            {isEditing ? (
              <Select value={selectedPrefijo} onValueChange={setSelectedPrefijo}>
                <SelectTrigger className="text-base">
                  <SelectValue placeholder="Selecciona prefijo" />
                </SelectTrigger>
                <SelectContent>
                  {prefijos.map((prefijo) => (
                    <SelectItem key={prefijo.iud} value={prefijo.iud}>
                      {prefijo.prefijoTelefonicoPais}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {prefijos.find(p => p.iud === selectedPrefijo)?.prefijoTelefonicoPais || selectedPrefijo}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="genero" className="text-foreground">Género</Label>
            {isEditing ? (
              <Select value={selectedGenero} onValueChange={setSelectedGenero}>
                <SelectTrigger className="text-base">
                  <SelectValue placeholder="Selecciona género" />
                </SelectTrigger>
                <SelectContent>
                  {generos.map((genero) => (
                    <SelectItem key={genero.iud} value={genero.iud}>
                      {genero.nombre_genero}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {generos.find(g => g.iud === selectedGenero)?.nombre_genero || profile?.genero || ''}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="nacionalidad" className="text-foreground">Nacionalidad</Label>
            {isEditing ? (
              <Select
                value={selectedNacionalidad}
                onValueChange={setSelectedNacionalidad}
                onOpenChange={(abierto) => { if (!abierto) setFiltroNacionalidad(''); }}
              >
                <SelectTrigger className="text-base">
                  <SelectValue placeholder="Selecciona nacionalidad" />
                </SelectTrigger>
                <SelectContent>
                  <div className="sticky top-0 z-10 bg-popover p-1">
                    <Input
                      autoFocus
                      value={filtroNacionalidad}
                      onChange={(e) => setFiltroNacionalidad(e.target.value)}
                      // Evita que el typeahead del Select robe las teclas mientras se escribe.
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Buscar nacionalidad..."
                      className="h-8"
                    />
                  </div>
                  {nacionalidadesFiltradas.map((nacionalidad) => (
                    <SelectItem key={nacionalidad.iud} value={nacionalidad.iud}>
                      {nacionalidad.naciondalidadss}
                    </SelectItem>
                  ))}
                  {nacionalidadesFiltradas.length === 0 && (
                    <div className="px-2 py-3 text-center text-sm text-muted-foreground">
                      Sin resultados
                    </div>
                  )}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {nacionalidades.find(n => n.iud === selectedNacionalidad)?.naciondalidadss || selectedNacionalidad}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="fecha_nacimiento" className="text-foreground">Fecha de Nacimiento </Label>
            <Input
              ref={fechaNacimientoRef}
              id="fecha_nacimiento"
              name="fecha_nacimiento"
              type="date"
              defaultValue={formatDateForInput(profile?.fecha_nacimiento)}
              readOnly={!isEditing}
              key={`fecha_nacimiento-${profileFormKey}-${isEditing}`}
              className={isEditing
                ? "text-base bg-background border-border text-foreground"
                : "border-none shadow-none text-base pl-0 h-auto bg-transparent focus-visible:ring-0 text-foreground"
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="paisId" className="text-foreground">País</Label>
            {isEditing ? (
              <Select value={selectedPais} onValueChange={setSelectedPais}>
                <SelectTrigger className="text-base">
                  <SelectValue placeholder="Selecciona país" />
                </SelectTrigger>
                <SelectContent>
                  {paises.map((pais) => (
                    <SelectItem key={pais.Id} value={pais.Id}>
                      {pais.nombre_pais}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {paises.find(p => p.Id === selectedPais)?.nombre_pais || 'Colombia'}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="departamentoId" className="text-foreground">Departamento</Label>
            {isEditing ? (
              <Select onOpenChange={(abierto) => { if (!abierto) setFiltroDepartamento(''); }} value={selectedDepartamento} onValueChange={(value) => {
                setSelectedDepartamento(value);
                setSelectedCiudad(''); setFiltroCiudad(''); // Reset ciudad cuando cambia departamento
              }}>
                <SelectTrigger id="departamentoId" className="text-base">
                  <SelectValue placeholder="Selecciona departamento" />
                </SelectTrigger>
                <SelectContent>
                  <div className="sticky top-0 z-10 bg-popover p-1">
                    <Input
                      autoFocus
                      value={filtroDepartamento}
                      onChange={(e) => setFiltroDepartamento(e.target.value)}
                      onKeyDown={(e) => {
                        if (!['ArrowDown', 'ArrowUp', 'Escape', 'Tab'].includes(e.key)) e.stopPropagation();
                      }}
                      placeholder="Buscar departamento..."
                      aria-label="Buscar departamento"
                      className="h-8"
                    />
                  </div>
                  {departamentosFiltrados.map((dept) => (
                    <SelectItem key={dept.departamentoId} value={dept.departamentoId}>
                      {DEPARTAMENTO_NOMBRES[dept.departamentoId] || `Departamento ${dept.departamentoId}`}
                    </SelectItem>
                  ))}
                  {departamentosFiltrados.length === 0 && (
                    <div role="status" className="px-2 py-3 text-center text-sm text-muted-foreground">
                      Sin resultados
                    </div>
                  )}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {DEPARTAMENTO_NOMBRES[selectedDepartamento] || selectedDepartamento}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="ciudadId" className="text-foreground">Ciudad</Label>
            {isEditing ? (
              <Select onOpenChange={(abierto) => { if (!abierto) setFiltroCiudad(''); }} value={selectedCiudad} onValueChange={setSelectedCiudad} disabled={!selectedDepartamento}>
                <SelectTrigger id="ciudadId" className="text-base">
                  <SelectValue placeholder="Selecciona ciudad" />
                </SelectTrigger>
                <SelectContent>
                  <div className="sticky top-0 z-10 bg-popover p-1">
                    <Input
                      autoFocus
                      value={filtroCiudad}
                      onChange={(e) => setFiltroCiudad(e.target.value)}
                      onKeyDown={(e) => {
                        if (!['ArrowDown', 'ArrowUp', 'Escape', 'Tab'].includes(e.key)) e.stopPropagation();
                      }}
                      placeholder="Buscar ciudad..."
                      aria-label="Buscar ciudad"
                      className="h-8"
                    />
                  </div>
                  {ciudadesFiltradas.map((ciudad) => (
                    <SelectItem key={ciudad.ciudadId} value={ciudad.ciudadId}>
                      {ciudad.nombre_ciudad}
                    </SelectItem>
                  ))}
                  {ciudadesFiltradas.length === 0 && (
                    <div role="status" className="px-2 py-3 text-center text-sm text-muted-foreground">
                      Sin resultados
                    </div>
                  )}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-base text-foreground">
                {ciudades.find(c => c.ciudadId === selectedCiudad)?.nombre_ciudad || selectedCiudad}
              </div>
            )}
          </div>
        </div>
        </fieldset>
      </CardContent>
    </Card>
  );

}
