import OpenGraphImage from "../opengraph-image";

// La misma imagen social que la portada. Hace falta un fichero propio porque
// el `openGraph` de esta página sustituye entero al del layout y, con él, la
// imagen que el layout recibe de app/opengraph-image.tsx.
export { alt, size, contentType } from "../opengraph-image";

// La configuración de segmento se declara aquí y no se reexporta: Next la lee
// de este fichero con análisis estático, no del módulo importado.
export const dynamic = "force-static";

export default OpenGraphImage;
