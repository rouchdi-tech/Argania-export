// Vérifie la logique de tranches du worker sans Wrangler : on simule
// env.ASSETS.fetch avec les octets réels de la vidéo et on compare chaque
// réponse 206 au fichier attendu.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

import worker from "./worker.js";

const file = new Uint8Array(readFileSync(new URL("./public/video/chaine-ia-export-v3.mp4", import.meta.url)));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fullHash = sha(file);

// Le stockage réel ne renvoie ni `content-length` ni `accept-ranges` : on
// reproduit exactement ces en-têtes pour que le test couvre ce cas.
const env = {
  ASSETS: {
    // Comme le stockage réel, une requête HEAD renvoie les en-têtes sans corps.
    async fetch(request) {
      return new Response(request && request.method === "HEAD" ? null : file, {
        status: 200,
        headers: {
          "content-type": "video/mp4",
          "cache-control": "public, max-age=0, must-revalidate",
        },
      });
    },
  },
};

const call = (range, method = "GET") =>
  worker.fetch(
    new Request("https://example.test/video/chaine-ia-export-v3.mp4", { method, headers: range ? { range } : {} }),
    env
  );

let failures = 0;
const check = (label, condition, detail = "") => {
  if (!condition) failures += 1;
  console.log(`${condition ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
};

// 1. Sans Range : réponse complète intacte.
{
  const res = await call(null);
  const body = new Uint8Array(await res.arrayBuffer());
  check("sans Range → 200 complet", res.status === 200 && sha(body) === fullHash, `${res.status}, ${body.length} o`);
}

// 2. Tranche explicite.
{
  const start = 1000;
  const end = 1999;
  const res = await call(`bytes=${start}-${end}`);
  const body = new Uint8Array(await res.arrayBuffer());
  const expected = file.slice(start, end + 1);
  check(
    "bytes=1000-1999 → 206 exact",
    res.status === 206 &&
      res.headers.get("content-range") === `bytes 1000-1999/${file.length}` &&
      res.headers.get("content-length") === "1000" &&
      res.headers.get("accept-ranges") === "bytes" &&
      sha(body) === sha(expected),
    `${res.status}, ${body.length} o`
  );
  check("en-tête content-type conservé", res.headers.get("content-type") === "video/mp4", String(res.headers.get("content-type")));
}

// 3. Tranche ouverte (lecteur vidéo : « bytes=0- »).
{
  const res = await call("bytes=0-");
  const body = new Uint8Array(await res.arrayBuffer());
  check("bytes=0- → 206 tout le fichier", res.status === 206 && sha(body) === fullHash, `${body.length} o`);
}

// 4. Fin de fichier (dernier Range émis par Chrome pour connaître la taille).
{
  const res = await call(`bytes=${file.length - 2}-`);
  const body = new Uint8Array(await res.arrayBuffer());
  check(
    "derniers 2 octets (moov lu à la fin)",
    res.status === 206 && body.length === 2 && sha(body) === sha(file.slice(file.length - 2)),
    `${body.length} o`
  );
}

// 5. Suffixe.
{
  const res = await call("bytes=-500");
  const body = new Uint8Array(await res.arrayBuffer());
  check("bytes=-500 → 500 derniers octets", res.status === 206 && sha(body) === sha(file.slice(file.length - 500)));
}

// 6. Hors limites → 416.
{
  const res = await call(`bytes=${file.length + 10}-`);
  check("bytes hors limites → 416", res.status === 416, String(res.status));
}

// 7. HEAD avec Range : sans corps, la taille reste inconnue (le stockage ne
//    l'annonce pas), donc pas de 206 possible ; on garantit seulement que la
//    réponse reste utilisable et correctement mise en cache.
{
  const res = await call("bytes=0-1023", "HEAD");
  check(
    "HEAD + Range → 200 sans corps, accept-ranges annoncé",
    res.status === 200 && res.body === null && res.headers.get("accept-ranges") === "bytes",
    String(res.status)
  );
}

// 8. Cache long et immuable sur /video/, quel que soit le chemin de réponse.
{
  const res = await call("bytes=0-1023");
  check(
    "206 sur /video/ → cache immutable",
    res.headers.get("cache-control") === "public, max-age=31536000, immutable",
    String(res.headers.get("cache-control"))
  );
  const full = await call(null);
  check(
    "200 sur /video/ → cache immutable",
    full.headers.get("cache-control") === "public, max-age=31536000, immutable",
    String(full.headers.get("cache-control"))
  );
  const head = await worker.fetch(
    new Request("https://example.test/video/chaine-ia-export-v3.mp4", { method: "HEAD" }),
    env
  );
  check(
    "HEAD sans Range sur /video/ → cache immutable",
    head.headers.get("cache-control") === "public, max-age=31536000, immutable" && head.body === null,
    String(head.headers.get("cache-control"))
  );
  const pages = await worker.fetch(new Request("https://example.test/index.html"), env);
  check(
    "hors /video/ → cache d'origine conservé",
    pages.headers.get("cache-control") === "public, max-age=0, must-revalidate",
    String(pages.headers.get("cache-control"))
  );
}

// 9. Le découpage doit fonctionner sur un flux fragmenté (le runtime livre des
//    morceaux de taille arbitraire, pas un seul bloc).
{
  const fragmented = {
    ASSETS: {
      async fetch() {
        const chunks = [];
        for (let offset = 0; offset < file.length; offset += 4096) chunks.push(file.slice(offset, offset + 4096));
        const stream = new ReadableStream({
          start(controller) {
            for (const chunk of chunks) controller.enqueue(chunk);
            controller.close();
          },
        });
        return new Response(stream, {
          status: 200,
          headers: { "content-type": "video/mp4", "content-length": String(file.length) },
        });
      },
    },
  };
  const res = await worker.fetch(
    new Request("https://example.test/x.mp4", { headers: { range: "bytes=5000-9000" } }),
    fragmented
  );
  const body = new Uint8Array(await res.arrayBuffer());
  check("flux fragmenté → tranche exacte", res.status === 206 && sha(body) === sha(file.slice(5000, 9001)), `${body.length} o`);
}

console.log(failures === 0 ? "\nTous les contrôles passent." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
