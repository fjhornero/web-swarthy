import { describe, expect, it } from "vitest";
import { feedHealth } from "@/lib/feed-health";
import type { TrackItem, VideoItem } from "@/lib/feeds";

const video = (id: string, durationSec?: number): VideoItem => ({
  id,
  title: `Uplifting Trance Mix ${id}`,
  url: `https://www.youtube.com/watch?v=${id}`,
  thumbnail: `https://i.ytimg.com/vi/${id}/hq720.jpg`,
  publishedAt: "",
  durationSec,
});

const track = (id: string, durationSec?: number): TrackItem => ({
  id,
  title: `TranceMision vol ${id}`,
  url: `https://soundcloud.com/dj_swarthy/${id}`,
  publishedAt: "Mon, 10 May 2026 10:00:00 +0000",
  durationSec,
});

describe("feedHealth", () => {
  it("da por sanos dos feeds con sesiones y cuenta las que llegan a la portada", () => {
    const report = feedHealth(
      [video("aaaaaaaaaa1", 3600), video("aaaaaaaaaa2", 5400)],
      [track("101", 3700), track("102", 240)]
    );
    expect(report.ok).toBe(true);
    expect(report.problems).toEqual([]);
    expect(report.youtube).toEqual({ videos: 2, withDuration: 2 });
    expect(report.soundcloud).toEqual({ tracks: 2 });
    // La pista de 4 minutos es una producción, no una sesión.
    expect(report.sets).toBe(3);
  });

  it("avisa cuando un feed llega vacío", () => {
    const sinYouTube = feedHealth([], [track("101", 3700)]);
    expect(sinYouTube.ok).toBe(false);
    expect(sinYouTube.problems.join(" ")).toMatch(/YouTube no devuelve/);

    const sinSoundCloud = feedHealth([video("aaaaaaaaaa1", 3600)], []);
    expect(sinSoundCloud.ok).toBe(false);
    expect(sinSoundCloud.problems.join(" ")).toMatch(/SoundCloud no devuelve/);
  });

  it("detecta que YouTube ha caído al RSS de reserva (vídeos sin duración)", () => {
    const report = feedHealth([video("aaaaaaaaaa1"), video("aaaaaaaaaa2")], [track("101", 3700)]);
    expect(report.ok).toBe(false);
    expect(report.problems).toHaveLength(1);
    expect(report.problems[0]).toMatch(/sin duraciones/);
  });

  it("avisa si hay elementos pero ninguno es una sesión", () => {
    const report = feedHealth([video("aaaaaaaaaa1", 200)], [track("101", 240)]);
    expect(report.ok).toBe(false);
    expect(report.sets).toBe(0);
    expect(report.problems.join(" ")).toMatch(/Ningún elemento/);
  });

  it("con los dos feeds vacíos no añade el aviso de sesiones, que sería redundante", () => {
    const report = feedHealth([], []);
    expect(report.problems).toHaveLength(2);
  });
});
