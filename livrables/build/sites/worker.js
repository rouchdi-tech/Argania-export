// Worker statique du dashboard « Argania Performance ».
//
// env.ASSETS.fetch sert les fichiers, mais sans en-tête `Accept-Ranges` ni
// `Content-Length` : le navigateur considère alors la vidéo comme non
// déplaçable (seekable = 0) et toute avancée dans le lecteur repart du début.
// On rétablit les requêtes `Range` (RFC 9110 §14) en renvoyant un 206 avec la
// tranche demandée. La taille n'étant pas annoncée par le stockage, elle est
// déduite des octets effectivement lus — volume négligeable pour les fichiers
// de ce site (7,3 Mo au plus).
//
// Les fichiers de /video/ sont servis avec un cache long et `immutable` : le
// lecteur ne retélécharge plus 7,5 Mo à chaque visite. Un nouveau montage doit
// donc changer de nom de fichier, sinon les navigateurs garderont l'ancienne
// version pendant un an.

const RANGE_RE = /^bytes=(\d*)-(\d*)$/;
const STRIPPED_HEADERS = ["content-length", "content-range", "accept-ranges", "content-encoding"];
const IMMUTABLE_PREFIX = "/video/";
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

function copyHeaders(source, url) {
  const headers = new Headers();
  for (const [key, value] of source) {
    if (!STRIPPED_HEADERS.includes(key.toLowerCase())) headers.set(key, value);
  }
  headers.set("accept-ranges", "bytes");
  if (new URL(url).pathname.startsWith(IMMUTABLE_PREFIX)) {
    headers.set("cache-control", IMMUTABLE_CACHE);
  }
  return headers;
}

function withRangeSupport(response, url) {
  // On réécrit aussi les réponses sans corps (HEAD, 304) : sinon le cache long
  // de /video/ ne serait posé que sur les GET complets.
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: copyHeaders(response.headers, url),
  });
}

export default {
  async fetch(request, env) {
    const url = request.url;
    const range = request.headers.get("range");
    if ((request.method !== "GET" && request.method !== "HEAD") || !range) {
      return withRangeSupport(await env.ASSETS.fetch(request), url);
    }

    const asset = await env.ASSETS.fetch(request);
    // Si le stockage gère déjà les tranches, ou si la ressource manque, on ne
    // touche à rien.
    if (asset.status === 206 || !asset.ok || !asset.body) return withRangeSupport(asset, url);

    const match = RANGE_RE.exec(range.trim());
    if (!match) return withRangeSupport(asset, url);

    const bytes = new Uint8Array(await asset.arrayBuffer());
    const size = bytes.byteLength;
    const [, rawStart, rawEnd] = match;

    let start;
    let end;
    if (rawStart === "") {
      // « bytes=-500 » : les 500 derniers octets.
      if (rawEnd === "") return withRangeSupport(asset, url);
      start = Math.max(0, size - Number(rawEnd));
      end = size - 1;
    } else {
      start = Number(rawStart);
      end = rawEnd === "" ? size - 1 : Math.min(Number(rawEnd), size - 1);
    }

    if (start >= size) {
      return new Response(null, {
        status: 416,
        headers: { "content-range": `bytes */${size}`, "accept-ranges": "bytes" },
      });
    }
    if (end < start) return withRangeSupport(asset, url);

    const headers = copyHeaders(asset.headers, url);
    headers.set("content-range", `bytes ${start}-${end}/${size}`);
    headers.set("content-length", String(end - start + 1));

    const body = request.method === "HEAD" ? null : bytes.slice(start, end + 1);
    return new Response(body, { status: 206, headers });
  },
};
