import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  FileText,
  ListMusic,
  Play,
  Radio,
  type LucideIcon,
} from "lucide-react";
import { MixMeta } from "@/components/MixCard";
import { NewTabHint } from "@/components/NewTabHint";
import { socialIcon } from "@/components/social-icons";
import { site } from "@/lib/data";
import { AGENDA_TIME_ZONE, upcomingDates } from "@/lib/dates";
import { getLatestSoundCloudTracks, getLatestYouTubeVideos } from "@/lib/feeds";
import { splitMixes, toMixCard, type MixCardData } from "@/lib/mixes";
import { OPEN_GRAPH_BASE, SITE_URL, TWITTER_BASE } from "@/lib/site";

// Página de enlaces para la bio de TikTok, YouTube, Twitch o X: un solo enlace
// en el dominio propio en vez de un Linktree. Lleva a quien llega desde el
// móvil a lo que busca en un toque (el último set, pedir fecha, el press kit,
// la radio, las redes) y deja que Plausible cuente qué red manda visitas y qué
// se pulsa. Sin cabecera ni pie: es una pantalla, no una sección de la web.
//
// Todo sale de lib/data.ts y de los feeds: no hay ningún enlace escrito aquí.

const title = "DJ Swarthy: sets, booking y redes";
const description =
  "Todos los enlaces de DJ Swarthy en una página: su último set, booking, press kit, radio y redes.";

// Fuera del índice y del sitemap: repite enlaces de la portada y no aporta
// nada a la búsqueda. openGraph y twitter se declaran enteros porque Next no
// los mezcla con los del layout (ver lib/site.ts); la imagen la pone el
// opengraph-image.tsx de esta carpeta.
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE_URL}/links` },
  robots: { index: false, follow: true },
  openGraph: { ...OPEN_GRAPH_BASE, url: `${SITE_URL}/links`, title, description },
  twitter: { ...TWITTER_BASE, title, description },
};

// Estática y regenerada cada hora, como la portada (mismos feeds, misma caché).
export const revalidate = 3600;

const gigDayFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  timeZone: AGENDA_TIME_ZONE,
});

/** El set que la portada destaca primero. `null` si los feeds no responden. */
async function latestSet(): Promise<MixCardData | null> {
  const [videos, tracks] = await Promise.allSettled([
    getLatestYouTubeVideos(),
    getLatestSoundCloudTracks(),
  ]);
  const [newest] = splitMixes(
    videos.status === "fulfilled" ? videos.value : [],
    tracks.status === "fulfilled" ? tracks.value : []
  ).featured;
  return newest ? toMixCard(newest) : null;
}

export default async function LinksPage() {
  const set = await latestSet();
  const [nextGig] = upcomingDates();

  return (
    <main
      id="main-content"
      className="relative isolate min-h-[100svh] overflow-hidden bg-dark-primary px-5 pb-12 pt-10 md:pt-16"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 left-1/2 -z-10 h-[150vw] max-h-[900px] w-[150vw] max-w-[900px] -translate-x-1/2 gradient-glow"
      />

      <div className="mx-auto w-full max-w-md">
        <header className="text-center">
          <Link href="/" aria-label="DJ Swarthy, ir a la web" className="inline-block">
            <Image src="/logo-isotype-white.svg" alt="" width={64} height={64} unoptimized priority />
          </Link>
          <h1 className="mt-3 font-display text-6xl uppercase leading-[0.85]">{site.hero.name}</h1>
          <p className="mt-3 text-xs uppercase tracking-[0.2em] text-text-secondary">
            {site.hero.overline}
          </p>
        </header>

        {/* El último set abre en su plataforma, no en la portada: quien llega
            desde la bio de una red quiere oírlo ya, y en el móvil la app de
            YouTube o SoundCloud suena mejor que un reproductor incrustado. */}
        {set && (
          <a
            href={set.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card-lift group mt-8 block overflow-hidden rounded-2xl border border-border-dark bg-dark-secondary hover:border-accent-red/50"
          >
            <div className="relative aspect-video bg-dark-tertiary">
              {set.thumbnail && (
                <Image
                  src={set.thumbnail}
                  alt=""
                  fill
                  priority
                  sizes="(max-width: 480px) 100vw, 448px"
                  className="object-cover"
                />
              )}
              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/25">
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-dark-primary/80 text-white transition-colors group-hover:bg-accent-red">
                  <Play size={20} className="ml-0.5 fill-current" />
                </span>
              </span>
            </div>
            <div className="p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-accent-orange">
                Último set · {set.kind === "video" ? "YouTube" : "SoundCloud"}
              </p>
              <p className="mt-1.5 text-base font-semibold leading-snug">
                {set.title}
                <NewTabHint />
              </p>
              <MixMeta mix={set} className="mt-2" />
            </div>
          </a>
        )}

        <nav aria-label="Enlaces principales" className="mt-4">
          <ul className="space-y-3">
            <li>
              {/* El gradiente es de la acción de contratar, aquí como en toda la web. */}
              <Link
                href="/#booking"
                className="flex min-h-14 items-center justify-center gap-2 rounded-full gradient-primary px-6 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.02]"
              >
                <CalendarCheck size={16} aria-hidden="true" />
                {site.hero.primaryCta.label}
              </Link>
            </li>
            {/* Sólo con fechas confirmadas en lib/data.ts, como la agenda. */}
            {nextGig && (
              <li>
                <LinkRow href="/#fechas" icon={CalendarDays}>
                  Próxima fecha: {gigDayFormatter.format(new Date(nextGig.date))} · {nextGig.venue},{" "}
                  {nextGig.city}
                </LinkRow>
              </li>
            )}
            <li>
              <LinkRow href="/#mixes" icon={ListMusic}>
                Todas las sesiones
              </LinkRow>
            </li>
            <li>
              <LinkRow href="/press-kit" icon={FileText}>
                Press kit y rider técnico
              </LinkRow>
            </li>
            <li>
              <LinkRow href={site.radio.listenUrl} icon={Radio} external>
                Escúchale en {site.radio.station}
              </LinkRow>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="links-redes" className="mt-10">
          <h2
            id="links-redes"
            className="text-center font-sans text-xs font-medium uppercase tracking-[0.2em] text-text-secondary"
          >
            Redes
          </h2>
          {/* Con un número impar de perfiles, el último ocupa la fila entera. */}
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {site.socials.map((s) => {
              const Icon = socialIcon(s.label);
              return (
                <li key={s.label} className="last:odd:col-span-2">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card-lift flex min-h-12 items-center gap-3 rounded-xl border border-border-dark bg-dark-secondary px-4 text-sm font-medium hover:border-accent-red/50"
                  >
                    <Icon size={18} className="shrink-0 text-accent-orange" aria-hidden="true" />
                    {s.label}
                    <NewTabHint />
                    <ArrowUpRight size={14} className="ml-auto text-text-secondary" aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <p className="mt-10 flex items-center justify-center gap-4 text-xs uppercase tracking-[0.2em] text-text-secondary">
          <Link href="/" className="inline-block py-2 hover:text-accent-orange">
            djswarthy.es
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacidad" className="inline-block py-2 hover:text-accent-orange">
            Privacidad
          </Link>
        </p>
      </div>
    </main>
  );
}

/** Fila de enlace secundaria: neutra, para que el gradiente quede en «Solicitar fecha». */
function LinkRow({
  href,
  icon: Icon,
  external = false,
  children,
}: {
  href: string;
  icon: LucideIcon;
  external?: boolean;
  children: React.ReactNode;
}) {
  const className =
    "card-lift flex min-h-14 items-center gap-3 rounded-full border border-border-dark bg-dark-secondary px-6 text-sm font-semibold text-text-primary hover:border-text-secondary";
  const content = (
    <>
      <Icon size={18} className="shrink-0 text-accent-orange" aria-hidden="true" />
      <span className="flex-1">{children}</span>
    </>
  );

  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
      <NewTabHint />
      <ArrowUpRight size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />
    </a>
  ) : (
    <Link href={href} className={className}>
      {content}
      <ArrowRight size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />
    </Link>
  );
}
