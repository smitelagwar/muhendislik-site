import { grounded } from "./contact";
import type { Tour } from "./tour";
import {
  dimensions,
  deleted,
  isCopy,
  lookup,
  sourceId,
  parked,
  origin,
  validLayout,
  type Layout,
} from "./layout-data";
export function download(layout: Layout) {
  const changes = Object.entries(layout).map(([id, after]) => {
    const p = lookup(id)!;
    return {
      id,
      unit: p.unit,
      label: p.label,
      operation: deleted(after) ? "delete" : isCopy(p) ? "add" : "move",
      template: sourceId(p),
      surface: parked(p, after) ? "floor" : p.mode,
      before: origin(p),
      after,
      size: dimensions(p, after),
      renderedCenter: deleted(after)
        ? null
        : grounded(p, after, layout).slice(0, 3),
    };
  });
  const data = {
    schema: "selvi-layout-v1",
    model: "ca18f928",
    axes: ["x_m", "y_m", "z_m", "rotation_delta_deg"],
    changes,
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  link.download =
    "mustafa-selvi-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
export type Status =
  | "loading"
  | "failed"
  | "saved"
  | "pending"
  | "offline"
  | "conflict";
export function connect(
  editor: Tour["editor"],
  owner: string,
  status: (v: Status) => void,
) {
  const url = "/api/sanal-tur",
    key = "selvi.v1." + owner;
  let stopped = false,
    sending = false,
    blocked = false,
    pending = false,
    version = 0,
    timer = 0,
    layout: Layout = {};
  function draft() {
    try {
      if (pending)
        localStorage.setItem(key, JSON.stringify({ version, layout }));
      else localStorage.removeItem(key);
    } catch {
      /* Storage may be disabled. Server saves still work. */
    }
  }
  function schedule(delay: number) {
    clearTimeout(timer);
    timer = window.setTimeout(flush, delay);
  }
  function changed(next: Layout) {
    if (stopped) return;
    layout = next;
    pending = true;
    draft();
    if (!blocked) {
      status("pending");
      schedule(450);
    }
  }
  async function flush() {
    if (!pending || sending || blocked || stopped) return;
    sending = true;
    const snapshot = layout;
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, version, layout }),
        keepalive: true,
        signal: AbortSignal.timeout(15000),
      });
      if (stopped) return;
      if ([401, 403, 409, 422].includes(res.status)) {
        blocked = true;
        status("conflict");
        return;
      }
      if (!res.ok) throw Error();
      const reply = await res.json();
      if (stopped) return;
      if (reply.version !== version + 1) throw Error();
      version = reply.version;
      pending = layout !== snapshot;
      draft();
      if (pending) schedule(80);
      else status("saved");
    } catch {
      if (!stopped) {
        status("offline");
        schedule(10000);
      }
    } finally {
      sending = false;
    }
  }
  async function read(discard = false) {
    status("loading");
    try {
      const res = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (stopped) return;
      if (
        data.owner !== owner ||
        !Number.isSafeInteger(data.version) ||
        !validLayout(data.layout)
      )
        throw Error();
      version = data.version;
      layout = data.layout;
      pending = blocked = false;
      if (!discard) {
        let raw: string | null = null;
        try {
          raw = localStorage.getItem(key);
        } catch {}
        if (raw) {
          const local = JSON.parse(raw);
          if (!validLayout(local.layout)) throw Error();
          if (JSON.stringify(local.layout) !== JSON.stringify(layout)) {
            layout = local.layout;
            pending = true;
            blocked = local.version !== version;
            if (blocked) version = local.version;
          }
        }
      }
      if (discard || !pending) draft();
      editor.load(layout, changed);
      status(blocked ? "conflict" : pending ? "pending" : "saved");
      if (pending && !blocked) void flush();
    } catch {
      if (!stopped) status(blocked ? "conflict" : "failed");
    }
  }
  const hide = () => {
    if (document.hidden) void flush();
  };
  window.addEventListener("online", flush);
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", hide);
  void read();
  return {
    download: () => download(layout),
    retry: () => {
      if (blocked) {
        if (
          confirm(
            "Yerel düzenlemeler yerine hesaptaki son kayıt açılsın mı? Önce JSON dosyanı indirebilirsin.",
          )
        )
          void read(true);
      } else if (pending) void flush();
      else void read();
    },
    close() {
      void flush();
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hide);
      editor.load({}, () => {});
    },
  };
}
