export type SeccionAyuda = { titulo: string; puntos: string[] };

/** Contenido de la ayuda de una ventana: apartados con sus puntos. Se entrega en `ayuda` de `DialogContent`. */
export default function AyudaSecciones({ secciones }: { secciones: SeccionAyuda[] }) {
  return <div className="space-y-2">
    {secciones.map(({ titulo, puntos }) => <div key={titulo}>
      <p className="font-medium">{titulo}</p>
      <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">{puntos.map(punto => <li key={punto}>{punto}</li>)}</ul>
    </div>)}
  </div>;
}
