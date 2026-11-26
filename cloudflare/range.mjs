// Cloudflare's static file layer answers every request with the whole file (200), ignoring Range.
// Safari and iPhones only play <video> when the server answers byte ranges (206), so the Worker
// cuts the requested part out of the file itself. Files under /media are a few MB each.

/** Parses a single "bytes=a-b" range against `size`. Returns null for "serve the whole file",
 * "unsatisfiable" for a range outside the file, or the inclusive start and end. */
export function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec((header ?? "").trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start;
  let end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (suffix === 0) return "unsatisfiable";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) return "unsatisfiable";
  return { start, end };
}

/** Answers a request for a static file with Range support. `fetchAsset` returns the whole file. */
export async function serveWithRanges(request, fetchAsset) {
  const range = request.headers.get("range");
  const full = await fetchAsset(new Request(request.url, { method: "GET" }));
  if (full.status !== 200) return full;
  const headers = new Headers(full.headers);
  headers.set("Accept-Ranges", "bytes");
  if (!range || request.method !== "GET") {
    return new Response(request.method === "HEAD" ? null : full.body, { status: 200, headers });
  }
  const body = await full.arrayBuffer();
  const size = body.byteLength;
  const part = parseRange(range, size);
  if (part === null) return new Response(body, { status: 200, headers });
  if (part === "unsatisfiable") {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" } });
  }
  headers.set("Content-Range", `bytes ${part.start}-${part.end}/${size}`);
  headers.set("Content-Length", String(part.end - part.start + 1));
  return new Response(body.slice(part.start, part.end + 1), { status: 206, headers });
}
