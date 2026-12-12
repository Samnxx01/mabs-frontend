import Precarga from '@/app/presentation/components/common/Precarga';
import PedidosPagination from '@/app/presentation/pages/admin/components/PedidosPagination';
import { usePostsParametrizables } from '@/app/presentation/pages/admin/hooks/usePostsParametrizables';
import VistaPreviaMedia from '@/app/presentation/components/common/VistaPreviaMedia';
import ArchivoVistaPrevia from '@/app/presentation/components/common/ArchivoVistaPrevia';


import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Plus } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

export default function PostsParametrizables() {
  const { listado, data, loading, error, form, submitting, openModal, setOpenModal, handleChange, handleFileChange, handleSubmit } = usePostsParametrizables();

    return (
      <div className="mx-auto mt-8 max-w-4xl">
        {/* Título principal y subtítulo */}
        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">Posts Parametrizables</h1>
          <p className="text-muted-foreground mt-1 text-lg">
            Gestiona los posts multimedia que aparecen en la plataforma
          </p>
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-border">
            <h2 className="text-xl font-bold">Posts Registrados</h2>
            <Button size="sm" onClick={() => setOpenModal(true)} className="gap-2">
              <Plus className="h-4 w-4" /> Nuevo Post
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Precarga variante="seccion" mensaje="Cargando publicaciones" />
            ) : error ? (
              <div className="text-destructive">{error}</div>
            ) : (
              <ul className="mb-4">
                {data.map((post, idx) => (
                  <li key={idx} className="border-b py-2 text-sm">
                    <div className="font-bold">{post.tittle}</div>
                    <div className="text-xs text-muted-foreground">{post.subtittle}</div>
                    <div className="text-xs">{post.body}</div>
                    <div className="text-xs">Precio: {post.price ? `$${post.price}` : '-'}</div>
                    <div className="text-xs">Botón: {post.buttonText || '-'} | Link: {post.buttonLink || '-'}</div>
                    <div className="text-xs">Estado: {post.estado ? 'Activo' : 'Inactivo'}</div>
                    <div className="text-xs">Creado: {post.creadoEl ? new Date(post.creadoEl).toLocaleString() : '-'}</div>
                    <div className="text-xs">Creador: {post.creador?.correo || '-'} ({post.creador?.rol || '-'})</div>
                    <div className="text-xs">Tipo: {post.tipo || '-'} | Mime: {post.mimetype || '-'}</div>
                  </li>
                ))}
              </ul>
            )}
            <Dialog open={openModal} onOpenChange={setOpenModal}>
              <DialogContent className="max-w-lg w-full">
                <DialogHeader className="mb-2">
                  <DialogTitle asChild>
                    <h2 className="text-2xl font-bold text-primary text-center">Nuevo Post Parametrizable</h2>
                  </DialogTitle>
                  <p className="text-center text-muted-foreground text-base mt-1 mb-2">
                    Crea un post multimedia para mostrar en la plataforma
                  </p>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-2">
                  <Input name="tittle" value={form.tittle} onChange={handleChange} placeholder="Título" required />
                  <Input name="subtittle" value={form.subtittle} onChange={handleChange} placeholder="Subtítulo" />
                  <Textarea name="body" value={form.body} onChange={handleChange} placeholder="Cuerpo" required />
                  <Input name="price" value={form.price} onChange={handleChange} placeholder="Precio" type="number" />
                  <Input name="buttonText" value={form.buttonText} onChange={handleChange} placeholder="Texto botón" />
                  <Input name="buttonLink" value={form.buttonLink} onChange={handleChange} placeholder="Link botón" />
                  <div>
                    <label className="block font-semibold mb-1">Imagen o video *</label>
                    <input type="file" accept="image/*,video/*" onChange={handleFileChange} />
                    <VistaPreviaMedia label="Archivo del post">
                      {(form.file || form.filePreview) ? <ArchivoVistaPrevia file={form.file} url={form.filePreview ?? undefined} /> : null}
                    </VistaPreviaMedia>
                  </div>
                  <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={() => setOpenModal(false)} disabled={submitting}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Guardando...
                        </>
                      ) : (
                        'Agregar Post'
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <PedidosPagination {...listado.controles} etiqueta="publicaciones" />
          </CardContent>
        </Card>
      </div>
  );
}
