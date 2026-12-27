import type { TrackItem, VideoItem } from "@/lib/feeds";
import { splitMixes } from "@/lib/mixes";

// Los feeds de YouTube y SoundCloud se leen sin API (lib/feeds.ts) y fallan en
// silencio: devuelven [] y la portada cae a enlaces sueltos sin que nadie se
// entere. Este resumen es lo que mira el monitor (GET /api/health/feeds) para
// avisar cuando eso pasa.

export interface FeedHealth {
  ok: boolean;
  /** Qué falla, en frases que se leen tal cual en el aviso del monitor. */
  problems: string[];
  youtube: { videos: number; withDuration: number };
  soundcloud: { tracks: number };
  /** Sesiones que la portada puede enseñar (destacadas + biblioteca). */
  sets: number;
}

export function feedHealth(videos: VideoItem[], tracks: TrackItem[]): FeedHealth {
  const withDuration = videos.filter((v) => v.durationSec !== undefined).length;
  const mixes = splitMixes(videos, tracks);
  const sets = mixes.featured.length + mixes.sets.length;

  const problems: string[] = [];
  if (videos.length === 0) {
    problems.push("YouTube no devuelve ningún vídeo.");
  } else if (withDuration === 0) {
    // La duración sólo la trae la página del canal: sin ninguna, lo que hay es
    // el RSS de reserva, que deja la sección con dos o tres sesiones.
    problems.push("YouTube llega sin duraciones: falla la página del canal y sólo responde el RSS.");
  }
  if (tracks.length === 0) problems.push("SoundCloud no devuelve ninguna pista.");
  if (sets === 0 && videos.length + tracks.length > 0) {
    problems.push("Ningún elemento de los feeds se reconoce como sesión.");
  }

  return {
    ok: problems.length === 0,
    problems,
    youtube: { videos: videos.length, withDuration },
    soundcloud: { tracks: tracks.length },
    sets,
  };
}
