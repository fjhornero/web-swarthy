import type { NextConfig } from "next";

// script-src permite 'unsafe-inline' a propósito: Next.js (App Router) inyecta
// sus propios <script> inline para transmitir el payload de hidratación de
// React (self.__next_f.push(...)), con contenido distinto en cada respuesta.
// No se pueden cubrir con un hash estático, y un nonce por request exigiría
// leer headers() en el layout, lo que fuerza renderizado dinámico y rompe la
// revalidación estática horaria de la home. Sin 'unsafe-inline' aquí, esos
// scripts quedan bloqueados y React nunca hidrata.
//
// 'unsafe-eval' sólo en desarrollo: `next dev` evalúa código para el HMR y los
// source maps, y sin ello el cliente no llega a hidratar (la página se queda
// en el HTML del servidor, con todo lo animado invisible). En producción no
// se emite.
const isDev = process.env.NODE_ENV !== "production";

const csp = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://plausible.io`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data:`,
  `font-src 'self'`,
  `connect-src 'self' https://plausible.io`,
  `frame-src https://www.youtube-nocookie.com https://w.soundcloud.com https://open.spotify.com`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `frame-ancestors 'self'`,
  `upgrade-insecure-requests`,
].join("; ");

// Las cabeceras de seguridad se fijan aquí. El proxy (Caddy, ver
// deploy/Caddyfile.djswarthy) repite tres de ellas con el mismo valor
// (X-Content-Type-Options, X-Frame-Options y Referrer-Policy) y deja pasar el
// resto: si alguna de esas tres cambia aquí, tiene que cambiar también allí,
// o saldría la del proxy.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    // Sin `interest-cohort`: FLoC se retiró de Chrome en 2022 y la directiva
    // ya sólo dejaba un aviso en la consola de cada página.
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // HSTS: el navegador no la aplica sobre http, así que es seguro emitirla
  // siempre; Caddy redirige a https antes de que llegue aquí. Un año sin
  // `preload` para poder revertir si algún subdominio dejara de servir TLS.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: csp },
];

// Caché de navegador para las imágenes, logos e iconos de public/ y para el
// favicon (vive en app/, pero se sirve en /favicon.ico). Next los entrega con
// `max-age=0` y el navegador revalidaba en cada visita los que no pasan por
// /_next/image: el isotipo de la cabecera y del pie, los iconos y las
// descargas del press kit. Un día y no más porque estos nombres no llevan
// hash: un fichero sustituido con el mismo nombre tarda como mucho ese día en
// llegar a quien ya lo tenía. Coincide a propósito con `minimumCacheTTL`: el
// optimizador caduca cada imagen local con el mayor de los dos valores, así
// que /_next/image se queda como estaba. /_next/static no casa con estas
// rutas y conserva su caché `immutable`.
const publicAssetHeaders = [{ key: "Cache-Control", value: "public, max-age=86400" }];
const publicAssetSources = [
  "/images/:path*",
  "/logo-:file",
  "/icon-:file",
  "/apple-touch-icon.png",
  "/favicon.ico",
];

const nextConfig: NextConfig = {
  output: "standalone",
  // No anunciar el framework en cada respuesta (X-Powered-By).
  poweredByHeader: false,
  // Miniaturas de los feeds de YouTube, SoundCloud y Spotify. Se sirven optimizadas
  // desde /_next/image (mismo origen), así que no hace falta abrir img-src.
  images: {
    remotePatterns: [
      // YouTube reparte las miniaturas entre i.ytimg.com e i1/i2/i3/i4.ytimg.com
      { protocol: "https", hostname: "*.ytimg.com", pathname: "/vi/**" },
      { protocol: "https", hostname: "*.sndcdn.com" },
      // Carátulas de Spotify (i.scdn.co) y foto de artista del oEmbed
      // (image-cdn-ak.spotifycdn.com y sus variantes por región)
      { protocol: "https", hostname: "*.scdn.co" },
      { protocol: "https", hostname: "*.spotifycdn.com" },
    ],
    // Las miniaturas de vídeos y carátulas no cambian: un día de caché evita
    // re-optimizarlas (sharp en el servidor ARM) con cada revalidación.
    minimumCacheTTL: 86400,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // Sólo añaden Cache-Control: las cabeceras de seguridad de la regla de
      // arriba siguen aplicándose a estas rutas. En desarrollo no se emiten,
      // para que un fichero sustituido en public/ se vea al recargar.
      ...(isDev
        ? []
        : publicAssetSources.map((source) => ({ source, headers: publicAssetHeaders }))),
    ];
  },
};

export default nextConfig;
