// HTTP GET por socket TCP directo a una IP pública (Workers no permite fetch() a IPs).
// Usado para leer /dynamic.json del server FiveM en IP:puerto.

export function parseHttp(text) {
  const i = text.indexOf("\r\n\r\n");
  if (i < 0) throw new Error("respuesta incompleta");
  const head = text.slice(0, i), status = Number((head.match(/^HTTP\/\d\.\d\s+(\d+)/) || [])[1] || 0);
  let body = text.slice(i + 4);
  if (/transfer-encoding:\s*chunked/i.test(head)) {
    let out = "", pos = 0;
    while (pos < body.length) {
      const nl = body.indexOf("\r\n", pos);
      const size = parseInt(body.slice(pos, nl), 16);
      if (!size) break;
      out += body.substr(nl + 2, size);
      pos = nl + 2 + size + 2;
    }
    body = out;
  }
  return { status, body };
}

export async function socketGet(hostport, path, ms = 4000) {
  const { connect } = await import("cloudflare:sockets");
  const [hostname, p] = String(hostport).replace(/^https?:\/\//, "").replace(/\/.*$/, "").split(":");
  const port = Number(p) || 30120;
  const sock = connect({ hostname, port });
  const timer = new Promise((_, rej) => setTimeout(() => rej(new Error(`sin respuesta de ${hostname}:${port} en ${ms / 1000}s`)), ms));
  const work = (async () => {
    const w = sock.writable.getWriter();
    await w.write(new TextEncoder().encode(`GET ${path} HTTP/1.0\r\nHost: ${hostname}:${port}\r\nUser-Agent: GhostArena-Status/1.0\r\nAccept: application/json\r\nConnection: close\r\n\r\n`));
    w.releaseLock();
    const r = sock.readable.getReader(), dec = new TextDecoder();
    let text = "";
    for (;;) {
      const { value, done } = await r.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      if (text.length > 256 * 1024) break;
    }
    return parseHttp(text);
  })();
  try { return await Promise.race([work, timer]); }
  finally { try { sock.close(); } catch {} }
}
