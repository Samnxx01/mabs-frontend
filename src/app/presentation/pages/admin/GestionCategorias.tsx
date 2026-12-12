import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { useGestionCategorias } from '@/app/presentation/pages/admin/hooks/useGestionCategorias';

// Shadcn UI components
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/components/ui/table';

// Lucide icons
import { Pencil, Trash2, Search, Plus, ImageUp } from 'lucide-react';

export default function GestionCategorias(): React.ReactElement {
    const {
        query,
        setQuery,
        openDialog,
        setOpenDialog,
        selectedCategory,
        handleNombreChange,
        handleNivelChange,
        dialogType,
        filteredCategorias,
        handleAdd,
        handleEdit,
        handleDelete,
        handleToggleDestacado,
        handleSave,
        handleClose,
        handleImageChange,
    } = useGestionCategorias();

    return (
        <div className="p-4 md:p-6 lg:p-8">

            {/* Header y Botón de Acción */}
            <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                    Gestión de Categorías
                </h1>
                <Button
                    onClick={handleAdd}
                    className="flex items-center gap-2 rounded-lg"
                >
                    <Plus className="h-5 w-5" />
                    Agregar Categoría
                </Button>
            </div>

            {/* Buscador */}
            <div className="mb-6 max-w-lg">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                        placeholder="Buscar categoría por nombre..."
                        value={query}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                        className="pl-10 h-10 rounded-lg shadow-sm"
                    />
                </div>
            </div>

            {/* Tabla de categorías */}
            <div className="rounded-lg border shadow-sm overflow-x-auto bg-card">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="w-[100px]">ID</TableHead>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Imagen</TableHead>
                            <TableHead>Nivel</TableHead>
                            <TableHead>Destacado</TableHead>
                            <TableHead className="text-right">Acción</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredCategorias.map((categoria) => (
                            <TableRow key={categoria.id} className="hover:bg-accent/50">
                                <TableCell className="font-mono text-xs text-muted-foreground">{categoria.id}</TableCell>
                                <TableCell className="font-medium">{categoria.nombre}</TableCell>
                                <TableCell>
                                    <ImagenDinamica
                                        src={typeof categoria.imagen === 'string' ? categoria.imagen : ''}
                                        alt={categoria.nombre}
                                        className="w-10 h-10 rounded object-cover border"
                                        onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { 
                                            const target = e.target as HTMLImageElement;
                                            target.onerror = null; 
                                            target.src = "https://placehold.co/40x40/f3f4f6/a3a3a3?text=N/A"; 
                                        }}
                                    />
                                </TableCell>
                                <TableCell>{categoria.nivel}</TableCell>
                                <TableCell>
                                    <Switch
                                        checked={categoria.destacado}
                                        onCheckedChange={() => handleToggleDestacado(categoria.id, categoria.destacado)}
                                        className="data-[state=checked]:bg-primary"
                                    />
                                </TableCell>
                                <TableCell className="text-right space-x-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-primary hover:bg-primary/10"
                                        onClick={() => handleEdit(categoria)}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                        onClick={() => handleDelete(categoria)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Paginación simple */}
            <div className="flex justify-center mt-6">
                <div className="flex gap-2">
                    <Button variant="outline" size="icon" className="w-10 h-10 rounded-full">&lt;</Button>
                    <Button className="w-10 h-10 rounded-full" variant="default">1</Button>
                    <Button variant="outline" size="icon" className="w-10 h-10 rounded-full">&gt;</Button>
                </div>
            </div>

            {/* Diálogo para agregar/editar categoría */}
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {dialogType === 'add' ? 'Agregar Nueva Categoría' : 'Editar Categoría'}
                        </DialogTitle>
                    </DialogHeader>

                    {/* Formulario del Diálogo */}
                    <div className="py-4 space-y-4">
                        {/* Carga de Imagen */}
                        <div className="space-y-2">
                            <Label htmlFor="categoria-imagen">Imagen de la Categoría</Label>
                            <div
                                className="w-full h-48 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer relative overflow-hidden group"
                                onClick={() => document.getElementById('categoria-imagen-input')?.click()}
                            >
                                {selectedCategory?.imagenPreview ? (
                                    <>
                                        <ImagenDinamica
                                            src={selectedCategory.imagenPreview}
                                            alt={selectedCategory.nombre}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-background/80 text-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="text-sm font-medium">Cambiar imagen</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center text-muted-foreground">
                                        <ImageUp className="h-10 w-10 mx-auto mb-1" />
                                        <p className="text-sm">Haga clic para subir una imagen</p>
                                    </div>
                                )}
                                <input
                                    id="categoria-imagen-input"
                                    type="file"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={handleImageChange}
                                />
                            </div>
                        </div>

                        {/* Campo Nombre */}
                        <div className="space-y-2">
                            <Label htmlFor="nombre">Nombre</Label>
                            <Input
                                id="nombre"
                                value={selectedCategory?.nombre || ''}
                                onChange={handleNombreChange}
                            />
                        </div>

                        {/* Campo Nivel */}
                        <div className="space-y-2">
                            <Label htmlFor="nivel">Nivel</Label>
                            <Input
                                id="nivel"
                                type="number"
                                value={selectedCategory?.nivel || 1}
                                onChange={handleNivelChange}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleClose}>Cancelar</Button>
                        <Button
                            onClick={handleSave}
                            disabled={!selectedCategory?.nombre.trim()}
                        >
                            {dialogType === 'add' ? 'Agregar' : 'Guardar Cambios'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
