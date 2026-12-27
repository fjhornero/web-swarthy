import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StickyCta } from "@/components/StickyCta";
import { Hero } from "@/components/sections/Hero";
import { Stats } from "@/components/sections/Stats";
import { About } from "@/components/sections/About";
import { Dates } from "@/components/sections/Dates";
import { Mixes } from "@/components/sections/Mixes";
import { Radio } from "@/components/sections/Radio";
import { Releases } from "@/components/sections/Releases";
import { Formats } from "@/components/sections/Formats";
import { Venues } from "@/components/sections/Venues";
import { Testimonials } from "@/components/sections/Testimonials";
import { Socials } from "@/components/sections/Socials";
import { Faq } from "@/components/sections/Faq";
import { Contact } from "@/components/sections/Contact";
import { FinalCta } from "@/components/sections/FinalCta";
import { getLatestYouTubeVideos, getLatestSoundCloudTracks } from "@/lib/feeds";
import { getSpotifyReleases, getSpotifyArtistCard } from "@/lib/spotify";
import { splitMixes, toMixCard } from "@/lib/mixes";
import { upcomingDates } from "@/lib/dates";
import { buildJsonLdString, homeNodes } from "@/lib/json-ld";
import { site } from "@/lib/data";

// La home se prerrenderiza y se regenera como mucho cada hora: los feeds ya
// llevan `revalidate: 3600` en sus fetch, pero fijarlo aquí deja el
// comportamiento explícito y a salvo de que algún fetch futuro la vuelva
// dinámica por accidente.
export const revalidate = 3600;

export default async function Home() {
  // allSettled como red de seguridad: cada fetcher ya captura sus errores,
  // pero una excepción imprevista en uno de ellos no debe tumbar la home.
  const [ytVideos, scTracks, spotifyReleases, spotifyArtist] = await Promise.allSettled([
    getLatestYouTubeVideos(),
    getLatestSoundCloudTracks(),
    getSpotifyReleases(),
    getSpotifyArtistCard(),
  ]).then(([yt, sc, releases, artist]) => [
    yt.status === "fulfilled" ? yt.value : [],
    sc.status === "fulfilled" ? sc.value : [],
    releases.status === "fulfilled" ? releases.value : [],
    artist.status === "fulfilled" ? artist.value : null,
  ] as const);

  // Los feeds mezclan sesiones y producciones. Se separan una sola vez: las
  // sesiones (lo que un promotor escucha para decidir) van a Mixes y las
  // producciones, con el resto de su música, a Releases.
  const mixes = splitMixes(ytVideos, scTracks);
  const featured = mixes.featured.map(toMixCard);
  const sets = mixes.sets.map(toMixCard);
  const productions = mixes.productions.map(toMixCard);

  // El filtrado por fecha se hace aquí (servidor) con la zona horaria de la
  // agenda; el componente sólo pinta lo que recibe.
  const dates = upcomingDates();

  return (
    <>
      {/* Datos estructurados de lo que sólo enseña la portada: el servicio
          de booking, la FAQ y las fechas. El artista y el sitio, a los que
          apuntan por @id, los declara el layout en todas las rutas. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildJsonLdString(homeNodes()) }}
      />
      <Navbar />
      <main id="main-content">
        {/* Orden del embudo del promotor: escuchar y ver dónde ha pinchado,
            entender qué compra, resolver dudas y pedir fecha. El formulario
            genérico va detrás del de booking para que nadie lo use para
            contratar (no recoge fecha ni ciudad). La radio cierra la zona de
            escucha, con el fondo de Mixes: después de oír un set, dónde suena. */}
        <Hero />
        <Stats sessions={featured.length + sets.length} />
        <Dates dates={dates} />
        <Venues />
        <Mixes featured={featured} sets={sets} />
        <Radio />
        <Formats />
        <About />
        <Releases releases={spotifyReleases} artist={spotifyArtist} productions={productions} />
        <Testimonials />
        <Faq items={site.faq} />
        <FinalCta />
        <Contact />
        <Socials />
      </main>
      <Footer />
      <StickyCta />
    </>
  );
}
