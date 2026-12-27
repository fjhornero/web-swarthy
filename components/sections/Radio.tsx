import Link from "next/link";
import { ExternalLink, Play } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { Overline } from "@/components/Overline";
import { NewTabHint } from "@/components/NewTabHint";
import { site } from "@/lib/data";

// «En antena»: la radio donde suenan sus sets. Va justo detrás de Mixes y con
// su mismo fondo, como el cierre de la zona de escucha: quien acaba de oír una
// sesión ve que una emisora la programa y puede ir a escucharla en directo.
//
// Sin reproductor incrustado: la emisión vive en fabricofsounds.com, cuyo
// reproductor ya avisa de su próximo pase, y un iframe obligaría a abrir la
// CSP y a poner cookies de terceros en una visita normal. Tampoco lleva el
// logo de la radio, que es una marca de otro: el cartel tipográfico dice qué
// es sin depender de su permiso. Los botones son neutros (el gradiente es
// sólo para contratar) y el de escuchar se pone rojo al pasar, como el play.
//
// Server component animado con Reveal, como el resto de secciones de sólo
// presentación: importa `site`, así que no debe usarse desde un componente
// cliente.
export function Radio() {
  const { radio } = site;

  return (
    <section
      id="radio"
      aria-labelledby="radio-title"
      className="relative bg-dark-secondary pb-20 md:pb-28"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal
          y={30}
          duration={0.6}
          className="grid overflow-hidden rounded-3xl border border-border-dark bg-dark-primary md:grid-cols-[1.25fr_1fr]"
        >
          <div className="p-6 sm:p-10 lg:p-12">
            <Overline>EN ANTENA · RADIO ONLINE</Overline>
            {/* El nombre de la emisora no se parte entre dos líneas en móvil. */}
            <h2
              id="radio-title"
              className="font-display text-4xl uppercase md:text-5xl lg:text-6xl"
            >
              DJ&nbsp;Swarthy en{" "}
              <span className="whitespace-nowrap text-gradient">{radio.station}</span>
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-text-secondary">
              {radio.intro}
            </p>

            {/* Mismo lenguaje que los datos rápidos de About y del press kit. */}
            <dl className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-border-dark bg-border-dark sm:grid-cols-3">
              {radio.facts.map(({ term, value }) => (
                <div key={term} className="bg-dark-secondary px-4 py-3.5">
                  <dt className="text-xs uppercase tracking-[0.15em] text-text-secondary">
                    {term}
                  </dt>
                  <dd className="mt-1 text-sm text-text-primary">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
              <Link
                href={radio.listenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-12 items-center gap-3 rounded-full border border-border-dark bg-dark-secondary py-1.5 pl-1.5 pr-6 text-sm font-semibold text-text-primary transition-colors hover:border-accent-red/50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/40 transition-colors group-hover:bg-accent-red">
                  <Play size={14} className="ml-0.5 fill-white text-white" aria-hidden="true" />
                </span>
                {radio.listenCta}
                <NewTabHint />
              </Link>
              <Link
                href={radio.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 text-sm text-accent-orange hover:underline"
              >
                {radio.profileCta}
                <ExternalLink size={13} aria-hidden="true" />
                <NewTabHint />
              </Link>
            </div>
            <p className="mt-3 text-xs text-text-secondary">{radio.note}</p>
          </div>

          <OnAirPoster station={radio.station} network={radio.network} />
        </Reveal>
      </div>
    </section>
  );
}

/**
 * Cartel decorativo de la emisora: piloto «on air», el nombre en grande sobre
 * su propia textura en contorno (la de las salas sin foto) y un dial. Todo lo
 * que dice ya está en el texto de al lado, así que se oculta a los lectores de
 * pantalla. En móvil va encima, como la foto de una tarjeta.
 */
function OnAirPoster({ station, network }: { station: string; network: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative order-first min-h-64 overflow-hidden border-b border-border-dark bg-dark-secondary md:order-none md:min-h-0 md:border-b-0 md:border-l"
    >
      <div className="pointer-events-none absolute -right-24 -top-28 h-96 w-96 gradient-glow" />
      <div className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 gradient-glow-orange" />
      {/* Más tenue que en las salas: aquí el nombre va también en macizo encima. */}
      <div className="text-outline absolute inset-0 flex -rotate-6 scale-125 flex-col justify-center gap-1 whitespace-nowrap font-display text-6xl uppercase leading-none opacity-60">
        {[0, 1, 2, 3].map((row) => (
          <span key={row} className={row % 2 ? "-ml-16" : "-ml-4"}>
            {`${station} · `.repeat(4)}
          </span>
        ))}
      </div>

      <div className="relative flex h-full flex-col justify-between gap-10 p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 rounded-full bg-accent-red pulse-dot" />
              <span className="absolute inset-0 rounded-full bg-accent-red" />
            </span>
            On air
          </span>
          <span className="font-display text-3xl leading-none text-white/80">24/7</span>
        </div>

        <div>
          <span className="block font-display text-6xl uppercase leading-[0.85] text-white sm:text-7xl">
            {station}
          </span>
          <span className="mt-3 block text-xs uppercase tracking-[0.25em] text-accent-orange">
            {network}
          </span>
        </div>

        <Dial />
      </div>
    </div>
  );
}

// 41 marcas: de 88 a 108 MHz cada medio mega, con una más larga cada 2,5.
const TICKS = Array.from({ length: 41 }, (_, i) => i % 5 === 0);

/** Dial de radio, sólo de adorno: no marca ninguna frecuencia concreta. */
function Dial() {
  return (
    <div className="relative">
      <div className="flex h-5 items-end justify-between">
        {TICKS.map((major, i) => (
          <span key={i} className={`w-px ${major ? "h-full bg-white/50" : "h-2 bg-white/20"}`} />
        ))}
      </div>
      <span className="absolute -top-1.5 bottom-0 left-[62%] w-0.5 rounded-full bg-accent-red shadow-[0_0_10px_rgba(225,29,72,0.8)]" />
    </div>
  );
}
