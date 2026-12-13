import { put, list, del } from "@vercel/blob";

// Um blob por item (e obs/custom separados): escritas simultâneas em itens
// diferentes nunca se sobrescrevem, ao contrário de um state.json único
// com read-modify-write, que perdia marcações por consistência eventual.
const PREFIX = "lista-material-pedro-jorge-2027/";
const ITEMS_PREFIX = `${PREFIX}items/`;
const CUSTOM_PREFIX = `${PREFIX}custom/`;
const OBS_PATH = `${PREFIX}obs.json`;

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
// "by": Meire/Kamila/Renato ou outro nome digitado — texto curto sanitizado.
const validBy = (v) =>
  typeof v === "string" ? v.replace(/[<>"'\\\u0000-\u001f]/g, "").trim().slice(0, 30) : "";

const emptyState = () => ({
  items: {},
  custom: [],
  obs: { checked: false, note: "" },
  updatedAt: 0,
});

async function listAll(prefix) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, limit: 1000, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

async function fetchJson(url) {
  const res = await fetch(`${url}?v=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function readState() {
  const state = emptyState();
  const blobs = await listAll(PREFIX);
  const relevant = blobs.filter(
    (b) =>
      b.pathname.startsWith(ITEMS_PREFIX) ||
      b.pathname.startsWith(CUSTOM_PREFIX) ||
      b.pathname === OBS_PATH
  );
  const entries = await Promise.all(
    relevant.map(async (b) => ({ pathname: b.pathname, data: await fetchJson(b.url) }))
  );
  for (const { pathname, data } of entries) {
    if (!data || typeof data !== "object") continue;
    if (typeof data.updatedAt === "number") {
      state.updatedAt = Math.max(state.updatedAt, data.updatedAt);
    }
    if (pathname.startsWith(ITEMS_PREFIX)) {
      const id = pathname.slice(ITEMS_PREFIX.length).replace(/\.json$/, "");
      if (ID_RE.test(id)) {
        state.items[id] = {
          checked: data.checked === true,
          note: typeof data.note === "string" ? data.note : "",
          by: data.checked === true ? validBy(data.by) : "",
        };
      }
    } else if (pathname.startsWith(CUSTOM_PREFIX)) {
      if (data.id && data.name) {
        state.custom.push({
          id: String(data.id).slice(0, 64),
          category: data.category === "coletivo" ? "coletivo" : "aluno",
          name: String(data.name).slice(0, 160),
          qty: String(data.qty || "1 un.").slice(0, 40),
        });
      }
    } else if (pathname === OBS_PATH) {
      state.obs = {
        checked: data.checked === true,
        note: typeof data.note === "string" ? data.note : "",
      };
    }
  }
  state.custom.sort((a, b) => a.id.localeCompare(b.id));
  return state;
}

async function writeJson(pathname, data) {
  await put(pathname, JSON.stringify({ ...data, updatedAt: Date.now() }), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
}

async function readOne(pathname) {
  const { blobs } = await list({ prefix: pathname, limit: 1 });
  const blob = blobs.find((b) => b.pathname === pathname);
  if (!blob) return null;
  return fetchJson(blob.url);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      return res.status(200).json(await readState());
    }
    if (req.method !== "POST") {
      return res.status(405).json({ error: "method not allowed" });
    }
    const body =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};

    if (body.type === "item" && ID_RE.test(String(body.id || ""))) {
      const path = `${ITEMS_PREFIX}${body.id}.json`;
      // Lê o blob deste item para preservar os campos não enviados
      // (nota não apaga o "by", marcar/desmarcar não apaga a nota).
      let cur = { checked: false, note: "", by: "" };
      // Se o cliente manda o estado completo, não lê o blob: a leitura pode
      // vir atrasada (consistência eventual) e ressuscitar valores antigos.
      const complete =
        typeof body.checked === "boolean" &&
        typeof body.note === "string" &&
        typeof body.by === "string";
      const existing = complete ? null : await readOne(path);
      if (existing) {
        cur = {
          checked: existing.checked === true,
          note: typeof existing.note === "string" ? existing.note : "",
          by: validBy(existing.by),
        };
      }
      if (typeof body.checked === "boolean") cur.checked = body.checked;
      if (typeof body.note === "string") cur.note = body.note.slice(0, 200);
      if (typeof body.by === "string") cur.by = validBy(body.by);
      if (!cur.checked) cur.by = "";
      await writeJson(path, cur);
    } else if (body.type === "obs") {
      let cur = { checked: false, note: "" };
      if (typeof body.checked !== "boolean" || typeof body.note !== "string") {
        const existing = await readOne(OBS_PATH);
        if (existing) {
          cur = {
            checked: existing.checked === true,
            note: typeof existing.note === "string" ? existing.note : "",
          };
        }
      }
      if (typeof body.checked === "boolean") cur.checked = body.checked;
      if (typeof body.note === "string") cur.note = body.note.slice(0, 200);
      await writeJson(OBS_PATH, cur);
    } else if (body.type === "add" && body.item && body.item.name) {
      const id = String(body.item.id || `custom_${Date.now()}`).slice(0, 64);
      if (!ID_RE.test(id)) {
        return res.status(400).json({ error: "invalid id" });
      }
      const item = {
        id,
        category: body.item.category === "coletivo" ? "coletivo" : "aluno",
        name: String(body.item.name).slice(0, 160),
        qty: String(body.item.qty || "1 un.").slice(0, 40),
      };
      await writeJson(`${CUSTOM_PREFIX}${id}.json`, item);
      await writeJson(`${ITEMS_PREFIX}${id}.json`, {
        checked: false,
        note: String(body.item.note || "").slice(0, 200),
        by: "",
      });
    } else if (body.type === "reset") {
      // Reset removido a pedido da família: nada pode apagar as marcações.
      return res.status(403).json({ error: "reset disabled" });
    } else {
      return res.status(400).json({ error: "invalid operation" });
    }

    return res.status(200).json(await readState());
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "storage unavailable" });
  }
}
