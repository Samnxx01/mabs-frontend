import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import ProductCard from '../../components/common/ProductCard';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

import { getCategoriaId } from '../../../services/productosService';
import { OPCIONES_ORDEN_CATALOGO as sortOptions } from '@/app/services/catalogoProductosVista';
import { useProductosPantalla } from './hooks/useProductosPantalla';
import CategoryCard from '../../components/common/CategoryCard';

function ProductCardSkeleton(): React.ReactElement {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="w-full h-[320px] rounded-lg bg-muted" />
      <div className="w-3/4 h-4 mx-auto rounded bg-muted" />
      <div className="w-1/2 h-4 mx-auto rounded bg-muted" />
    </div>
  );
}

/** Catálogo público; filtros, orden, paginación y carrito viven en `useProductosPantalla`. */
export default function Productos(): React.ReactElement {
  const {
    busqueda,
    loading,
    categoriaActiva,
    categoriaActivaId,
    categoriasPadre,
    subcategoriasActivas,
    filteredAndSortedProducts,
    currentProducts,
    productsPerPage,
    totalPages,
    paginaVisible,
    sortBy,
    handleCategoryChange,
    handleSearchChange,
    handleSortChange,
    handlePageChange,
    handleAddToCart,
    irAlInicio,
  } = useProductosPantalla();

  const descripcionCategoria = String(categoriaActiva?.descripcion || '').trim();
  const tituloCategoria = categoriaActiva?.nombre
    ? String(categoriaActiva.nombre).toLowerCase()
    : null;

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-2 text-foreground">
        Nuestros Productos
      </h1>
      {tituloCategoria && (
        <p className="text-muted-foreground capitalize">
          Categoría: {tituloCategoria}
        </p>
      )}
      {descripcionCategoria && (
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground leading-relaxed">
          {descripcionCategoria}
        </p>
      )}
      <div className="mb-6" />

      <div className="mb-6 flex flex-col gap-2 sm:max-w-xl">
        <Label htmlFor="buscar-productos">Buscar productos</Label>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="buscar-productos"
            type="search"
            value={busqueda}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Busca por nombre o descripción…"
            className="pl-10 pr-11 [&::-webkit-search-cancel-button]:appearance-none"
            maxLength={150}
            aria-controls="resultados-productos"
          />
          {busqueda && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"
              aria-label="Limpiar búsqueda"
              onClick={() => handleSearchChange('')}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {loading ? <Precarga variante="linea" mensaje="Cargando productos" /> : `${filteredAndSortedProducts.length} ${filteredAndSortedProducts.length === 1 ? 'producto encontrado' : 'productos encontrados'}`}
        </p>
      </div>

      <div className="mb-8 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div className="flex gap-2 flex-wrap max-w-full">
          <Badge
            onClick={() => handleCategoryChange(null)}
            variant={!categoriaActivaId ? 'default' : 'outline'}
            className={`cursor-pointer px-4 py-1.5 text-sm font-medium transition-colors ${
              !categoriaActivaId
                ? ''
                : 'border-input hover:bg-muted/50 text-foreground'
            }`}
          >
            Todos
          </Badge>
          {categoriasPadre.map((cat, index) => {
            const id = getCategoriaId(cat, index);
            const selected = categoriaActivaId === id;
            return (
              <Badge
                key={id}
                onClick={() => handleCategoryChange(id)}
                variant={selected ? 'default' : 'outline'}
                className={`cursor-pointer px-4 py-1.5 text-sm font-medium transition-colors capitalize ${
                  selected
                    ? ''
                    : 'border-input hover:bg-muted/50 text-foreground'
                }`}
              >
                {String(cat.nombre || '').toLowerCase()}
              </Badge>
            );
          })}
        </div>

        <div className="flex items-center space-x-2 flex-shrink-0">
          <Label htmlFor="sort-select" className="text-foreground">Ordenar por:</Label>
          <Select value={sortBy} onValueChange={handleSortChange}>
            <SelectTrigger id="sort-select" className="w-[180px] h-9 bg-background border-input">
              <SelectValue placeholder="Relevancia" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {categoriaActivaId && subcategoriasActivas.length > 0 && (
        <section className="mb-10">
          <div className="flex flex-wrap items-start gap-x-8 gap-y-6">
            {subcategoriasActivas.map((subcategoria, index) => {
              const id = getCategoriaId(subcategoria, index);
              return (
                <CategoryCard
                  key={id}
                  variant="subcategoria"
                  category={{
                    id,
                    name: subcategoria.nombre,
                    image: subcategoria.media?.url || '',
                    media: subcategoria.media || null,
                    imagenCard: subcategoria.imagenCard || null,
                  }}
                />
              );
            })}
          </div>
        </section>
      )}

      <section id="resultados-productos" aria-label="Resultados de productos" aria-busy={loading}>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : currentProducts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg">
              {busqueda.trim() ? 'No encontramos productos que coincidan con tu búsqueda.' : 'No hay productos en esta categoría.'}
            </p>
            {busqueda.trim() && (
              <Button variant="outline" className="mt-4 mr-2" onClick={() => handleSearchChange('')}>
                Limpiar búsqueda
              </Button>
            )}
            <Button variant="outline" className="mt-4" onClick={() => handleCategoryChange(null)}>
              {busqueda.trim() ? 'Buscar en todas las categorías' : 'Ver todos los productos'}
            </Button>
            <Button variant="link" className="mt-2 block mx-auto" onClick={irAlInicio}>
              Volver al inicio
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {currentProducts.map((product, idx) => (
              <ProductCard
                key={`${String(product.id)}-${idx}`}
                product={product}
                onAddToCart={() => handleAddToCart(product)}
              />
            ))}
          </div>
        )}
      </section>

      {!loading && filteredAndSortedProducts.length > productsPerPage && (
        <div className="flex justify-center items-center gap-2 mt-10">
          <Button
            variant="outline"
            size="icon"
            onClick={() => handlePageChange(paginaVisible - 1)}
            disabled={paginaVisible === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {[...Array(totalPages)].map((_, index) => {
            const pageNumber = index + 1;
            const isActive = pageNumber === paginaVisible;
            return (
              <Button
                key={pageNumber}
                variant={isActive ? 'default' : 'outline'}
                onClick={() => handlePageChange(pageNumber)}
                className={`w-10 h-10 ${isActive ? 'font-bold' : ''}`}
              >
                {pageNumber}
              </Button>
            );
          })}

          <Button
            variant="outline"
            size="icon"
            onClick={() => handlePageChange(paginaVisible + 1)}
            disabled={paginaVisible === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
