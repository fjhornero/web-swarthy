"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

type FoldProps = {
  children: React.ReactNode;
  /** Texto del botón con el contenido plegado y desplegado. */
  moreLabel: string;
  lessLabel: string;
  /** Sólo para lectores de pantalla: «Ver qué incluye: Set Club». */
  srContext?: string;
  className?: string;
};

/**
 * Pliega su contenido **sólo en móvil**, detrás de un botón. Desde `md` el
 * botón desaparece y el contenido se ve siempre, como si este componente no
 * estuviera.
 *
 * Existe para acortar la portada en el teléfono (medía casi veinte pantallas)
 * sin quitar nada del HTML: igual que las respuestas de la FAQ, lo plegado
 * sigue en el documento y se oculta con CSS (fila de rejilla de 0fr a 1fr más
 * `visibility: hidden`, que lo saca del lector de pantalla y del tabulador).
 * Sin JavaScript lo abre el <noscript> de app/layout.tsx (`data-fold`).
 *
 * Es cliente, pero recibe los hijos ya renderizados en el servidor: no
 * importa lib/data.ts ni lo arrastra al bundle.
 */
export function Fold({ children, moreLabel, lessLabel, srContext, className = "" }: FoldProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent-orange md:hidden"
      >
        {open ? lessLabel : moreLabel}
        {srContext && <span className="sr-only">: {srContext}</span>}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        id={panelId}
        data-fold
        className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 md:visible md:grid-rows-[1fr] md:opacity-100 ${
          open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
