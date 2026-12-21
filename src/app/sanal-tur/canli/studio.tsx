"use client";
import { useEffect, useRef, useState } from "react";
import { Call } from "./call";
import type { Selection } from "../editor";
import Link from "next/link";
import { useBelgeAccountOptional } from "@/components/belge-hesap/account-provider";
import {
  begin,
  sceneVersion,
  type Meeting,
  type Snapshot,
} from "../../../lib/canli-tur/document";
import {
  furnitureAnchor,
  furnitureUpdates,
} from "../../../lib/canli-tur/furniture";
import { validate, limit, roomAt } from "../../../lib/canli-tur/validate";
import { stroke } from "../../../lib/canli-tur/stroke";
import { differences } from "../../../lib/canli-tur/differences";
import rooms from "../../../../public/selvi-8ee10db5/rooms.json";
import { Library } from "../library";
import type { Tour } from "../tour";
import { hitTest } from "./hit-test";
import { draw } from "./annotation-layer";
import { assetReader } from "./assets";
import css from "./studio.module.css";

function FloorPlan({
  grid,
  units,
  current,
  go,
}: {
  grid: Uint8Array;
  units: number[];
  current: number;
  go: (room: (typeof rooms)[number]) => void;
}) {
  const map = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = map.current!.getContext("2d")!,
      image = ctx.createImageData(1190, 590);
    for (let i = 0; i < grid.length; i++) {
      const id = grid[i] & 127,
        r = rooms[id - 1];
      if (!r || !units.includes(r.unit)) continue;
      const n = ((589 - Math.floor(i / 1190)) * 1190 + (i % 1190)) * 4;
      image.data.set(
        id === current ? [245, 187, 88, 255] : [76, 142, 146, 255],
        n,
      );
    }
    ctx.putImageData(image, 0, 0);
    ctx.font = "bold 13px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    for (const r of rooms)
      if (units.includes(r.unit))
        ctx.fillText(r.label, r.x * 25, 589 - r.y * 25, 78);
  }, [grid, units, current]);
  return (
    <canvas
      ref={map}
      width={1190}
      height={590}
      style={{ height: "auto", cursor: "pointer" }}
      aria-label="Kat planından oda seç"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const x = Math.floor(((e.clientX - box.left) * 1190) / box.width),
          y = 589 - Math.floor(((e.clientY - box.top) * 590) / box.height);
        const r = rooms[(grid[y * 1190 + x] & 127) - 1];
        if (r && units.includes(r.unit)) go(r);
      }}
    />
  );
}
type State = {
  members?: { user_id: string; username: string; review_access: boolean }[];
  document: Meeting;
  owner: boolean;
  state: "live" | "closed";
  policy: string;
  revision: number;
  epoch: number;
};
type Mark = Snapshot["annotations"][number];
const layers = { electrical: "Elektrik", decor: "Dekorasyon", site: "Şantiye" };
const tools = {
  electrical: {
    socket: "Tekli priz",
    "socket-double": "İkili priz",
    "socket-triple": "Üçlü priz",
    switch: "Anahtar",
    "two-way": "Vavien",
    tv: "TV",
    data: "İnternet",
    light: "Aydınlatma",
    panel: "Pano",
    ac: "Klima",
    line: "Kablo",
  },
  decor: {
    cabinet: "Dolap",
    counter: "Tezgâh",
    tile: "Seramik",
    paint: "Boya",
    ceiling: "Tavan",
  },
  site: {
    missing: "Eksik",
    defect: "Hatalı",
    remove: "Söküm",
    repair: "Tamir",
    check: "Kontrol",
  },
};
async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(
    "/api/sanal-tur/canli" + path,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (!r.ok)
    throw Object.assign(
      Error(
        r.status === 409
          ? "Sürüm değişti. Taslağı koruyun."
          : r.status === 404
            ? "Erişim kapalı."
            : "İşlem tamamlanamadı (" + r.status + ")",
      ),
      { status: r.status },
    );
  return r.json();
}
function download(d: Meeting) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(validate(d))], { type: "application/json" }),
  );
  a.download =
    "selvi-D" +
    d.scope.units.join("-D") +
    "-" +
    d.startedAt.slice(0, 10) +
    "-gorusme.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Studio({ isSiteAdmin = false }: { isSiteAdmin?: boolean }) {
  const account = useBelgeAccountOptional()!;
  return (
    <main className={css.studio}>
      {isSiteAdmin ? (
        <Link prefetch={false} href="/sanal-tur?sekme=gorusmelerim">
          ← Sanal Tur
        </Link>
      ) : (
        <span
          data-testid="tour-limited-guest-badge"
          className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/45 px-2.5 py-1 text-xs font-medium text-white/85 backdrop-blur-sm"
        >
          Sınırlı Davetli Oturumu
        </span>
      )}
      <Workspace
        key={account.user?.id ?? "guest"}
        user={account.user?.id}
        login={account.openDialog}
      />
    </main>
  );
}
function Workspace({ user, login }: { user?: string; login: () => void }) {
  const [plan, setPlan] = useState(false),
    [grid, setGrid] = useState<Uint8Array>();
  const [controller, setController] = useState(false);
  const [selection, selectPiece] = useState<Selection>();
  const library = selection?.library;
  const refreshNow = useRef(() => {});
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    const update = () =>
      setLocked(document.pointerLockElement === canvas.current);
    document.addEventListener("pointerlockchange", update);
    return () => document.removeEventListener("pointerlockchange", update);
  }, []);
  const [personal, setPersonal] = useState<Snapshot["layout"]>();
  const [message, msg] = useState(""),
    [title, setTitle] = useState("Selvi · Yerinde inceleme");
  const [units, setUnits] = useState([10]),
    [shared, setShared] = useState(Object.keys(layers) as Mark["layer"][]);
  const [list, setList] = useState<
    {
      id: string;
      title: string;
      state: string;
      started_at: string;
      owner: boolean;
    }[]
  >([]);
  const [id, setId] = useState(""),
    [state, setState] = useState<State>(),
    [preview, setPreview] = useState<Meeting>();
  const [busy, setBusy] = useState(false),
    [policy, setPolicy] = useState("private");
  const [before, setBefore] = useState(false),
    [app, setApp] = useState<Tour>(),
    [room, setRoom] = useState(0);
  const [layer, setLayer] = useState<Mark["layer"]>("electrical"),
    [kind, setKind] = useState<Mark["kind"]>("socket-double");
  const [text, setText] = useState(""),
    [editing, setEditing] = useState(false),
    [marking, setMarking] = useState(false);
  const importId = useRef("");
  const canvas = useRef<HTMLCanvasElement>(null),
    pending = useRef<unknown>(null);
  const [retry, setRetry] = useState(false);
  const d = state?.document,
    s = d?.[before ? "before" : "after"];
  const live = state?.state === "live",
    host = !!state?.owner && live,
    viewer = !state?.owner && (live || state?.policy === "places");
  const writable = host && controller && !before && !busy && !retry;
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    msg("");
    try {
      await fn();
    } catch (e) {
      msg(e instanceof Error ? e.message : "İşlem başarısız");
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (!user) return;
    const key = new URLSearchParams(location.search).get("id");
    if (key && /^[a-f0-9-]{36}$/i.test(key)) {
      setId(key);
      return;
    }
    api<typeof list>("")
      .then(setList)
      .catch(() => msg("Görüşme listesi alınamadı."));
  }, [user]);
  useEffect(() => {
    if (!id || !user) return;
    let stopped = false,
      timer: ReturnType<typeof setTimeout>;
    let refreshing = false;
    let epoch: number | undefined;
    async function refresh() {
      if (refreshing || stopped) return;
      clearTimeout(timer);
      refreshing = true;
      try {
        const next = await api<State>("/" + id + "/state");
        if (stopped) return;
        next.document = validate(next.document);
        if (epoch !== undefined && epoch !== next.epoch)
          sessionStorage.removeItem("host-" + id);
        epoch = next.epoch;
        setController(!!sessionStorage.getItem("host-" + id));
        setLayer((l) =>
          next.document.scope.layers.includes(l)
            ? l
            : next.document.scope.layers[0],
        );
        setState((old) =>
          old && old.revision > next.revision
            ? old
            : old?.revision === next.revision &&
                old.epoch === next.epoch &&
                old.policy === next.policy &&
                old.state === next.state &&
                JSON.stringify(old.members) === JSON.stringify(next.members)
              ? old
              : next,
        );
        if (!next.owner || next.state === "live")
          timer = setTimeout(refresh, next.owner ? 15000 : 5000);
      } catch (e) {
        if (stopped) return;
        if (
          [401, 403, 404, 410].includes((e as { status?: number }).status ?? 0)
        ) {
          setState(undefined);
          msg("Görüşme sona erdi veya erişim kapandı.");
        } else {
          msg("Bağlantı kesildi. Tekrar deneniyor…");
          timer = setTimeout(refresh, 3000);
        }
      } finally {
        refreshing = false;
      }
    }
    refreshNow.current = () => void refresh();
    void refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [id, user]);
  useEffect(() => {
    if (!d || !host) return;
    const allowed = Object.keys(tools[layer]);
    setKind((k) =>
      allowed.includes(k) ||
      ["measure", "line", "arrow", "circle", "pen"].includes(k)
        ? k
        : (allowed[0] as Mark["kind"]),
    );
  }, [d, host, layer]);
  const scope = d?.scope.units.join(",");
  useEffect(() => {
    if (!scope || !canvas.current) return;
    const units = scope.split(",").map(Number),
      first = rooms.find((r) => units.includes(r.unit))!;
    const abort = new AbortController(),
      view = canvas.current;
    setRoom(first.id);
    const fail = () => {
      if (!abort.signal.aborted)
        msg("Kayıtlı sahne sürümü yüklenemedi. Başka sürüme geçilmedi.");
    };
    import("../tour")
      .then(({ createTour }) =>
        createTour(
          view,
          rooms,
          first,
          abort.signal,
          (r) => {
            setRoom(r.id);
            point.current = null;
            pen.current = [];
          },
          () => {},
          setGrid,
          () => {},
          fail,
          {
            units,
            read: assetReader(abort.signal),
            mode: viewer ? "viewer" : host ? "host" : "review",
          },
        ),
      )
      .then((t) => {
        if (!abort.signal.aborted) setApp(t);
      })
      .catch(fail);
    return () => {
      abort.abort();
      setApp(undefined);
    };
  }, [scope, viewer, host, id]);
  async function save(batch: unknown[], finish = false, history = false) {
    if (!host || !state || !id || !controller) return;
    if (pending.current && !retry) return;
    const changes = batch[0] as
      { type: string; value: Snapshot["layout"] } | undefined;
    if (!history && changes?.type === "layout.replace")
      batch.push(
        ...furnitureUpdates(state.document.after, changes.value, roomAt),
      );
    const path = "/" + id + (finish ? "/finish" : "/changes");
    const body = pending.current ?? {
      host: sessionStorage.getItem("host-" + id),
      operationId: crypto.randomUUID(),
      baseRevision: state.revision,
      epoch: state.epoch,
      policy,
      batch,
    };
    policyRef.current = finish;
    pending.current = body;
    try {
      sessionStorage.setItem(
        "draft-" + user + "-" + id,
        JSON.stringify({ body, finish }),
      );
    } catch {}
    await run(async () => {
      try {
        await api(path, body);
        const next = await api<State>("/" + id + "/state");
        if (!history && !finish) {
          setUndo((old) => [...old.slice(-19), state.document.after]);
          setRedo([]);
        }
        setState(next);
        pending.current = null;
        sessionStorage.removeItem("draft-" + user + "-" + id);
        setRetry(false);
        if (finish) setEditing(false);
        if (finish) {
          sessionStorage.removeItem("host-" + id);
          setMarking(false);
          setText("");
        }
      } catch (e) {
        setRetry(true);
        throw e;
      }
    });
  }
  const policyRef = useRef(false);
  useEffect(() => {
    if (!id || !user) return;
    const key = "draft-" + user + "-" + id;
    if (state?.state === "closed") {
      sessionStorage.removeItem(key);
      return;
    }
    if (!host) return;
    const stored = sessionStorage.getItem(key);
    if (stored) {
      const draft = JSON.parse(stored);
      pending.current = draft.body;
      policyRef.current = draft.finish;
      setRetry(true);
      msg("Kaydedilmemiş işlem var. Tekrar deneyin.");
    }
  }, [id, user, host, state?.state]);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  const layout = JSON.stringify(s?.layout);
  useEffect(() => {
    if (!app || !layout) return;
    app.editor.load(JSON.parse(layout), (next) => {
      if (host && !before)
        void saveRef.current([{ type: "layout.replace", value: next }]);
    });
    app.redraw();
  }, [app, layout, host, before]);
  useEffect(() => app?.editor.subscribe(selectPiece), [app]);
  useEffect(() => {
    app?.editor.enable(editing && writable);
  }, [app, editing, writable]);
  useEffect(() => {
    if (!app || !s) return;
    if (app.cameraState().night !== (s.lighting === "night")) app.toggle();
    const cleanup = draw(
      app.projection().scene,
      s.annotations.filter((a) => a.roomId === room && a.layer === layer),
    );
    app.redraw();
    return cleanup;
  }, [app, s, room, layer]);
  async function start(doc: Meeting, copy = false) {
    const result = await api<{ id: string; host?: string }>(
      copy ? "/import" : "",
      copy ? { document: doc, operationId: importId.current } : doc,
    );
    if (result.host) sessionStorage.setItem("host-" + result.id, result.host);
    location.assign("/sanal-tur/canli?id=" + result.id);
  }
  async function file(f: File) {
    if (f.size > limit) throw Error("Dosya 2 MiB sınırını aşıyor.");
    let raw;
    try {
      raw = JSON.parse(await f.text());
    } catch {
      throw Error("JSON okunamadı.");
    }
    if (raw?.schema === "selvi-layout-v1")
      throw Error("Kişisel yerleşim dosyası.");
    if (raw?.sceneVersion !== sceneVersion)
      throw Error("Gerekli sahne sürümü bulunamadı.");
    try {
      const doc = validate(raw);
      if (!doc.endedAt) throw Error();
      importId.current = crypto.randomUUID();
      setPreview(doc);
    } catch {
      throw Error("Belge eksik veya geçersiz. Oda ve yüzeyleri kontrol edin.");
    }
  }
  function place(annotationId?: string) {
    const { roomId, x, y, z, yaw, pitch, fovDeg, aspect } = app!.cameraState();
    return {
      type: "place.upsert",
      value: {
        id: crypto.randomUUID(),
        title: text.trim() || rooms[roomId - 1].label,
        roomId,
        annotationId,
        pose: { x, y, z, yaw, pitch, fovDeg, aspect },
      },
    };
  }
  const [undo, setUndo] = useState<Snapshot[]>([]),
    [redo, setRedo] = useState<Snapshot[]>([]);
  function restore(target: Snapshot) {
    if (!s) return;
    const batch: unknown[] = [];
    for (const key of ["notes", "places", "annotations"] as const) {
      const name = key.slice(0, -1);
      for (const item of s[key])
        if (!target[key].some((v) => v.id === item.id))
          batch.push({ type: name + ".remove", value: item.id });
      for (const item of target[key])
        if (!s[key].some((v) => JSON.stringify(v) === JSON.stringify(item)))
          batch.push({ type: name + ".upsert", value: item });
    }
    batch.push(
      { type: "lighting.set", value: target.lighting },
      { type: "layout.replace", value: target.layout },
    );
    return save(batch, false, true);
  }
  const point = useRef<Mark["anchor"] | null>(null);
  const pen = useRef<Mark["anchor"][]>([]);
  function annotate(x: number, y: number, finishPen = false) {
    if (!writable || !marking || !app || !d || !canvas.current) return;
    const { camera, scene } = app.projection();
    const hit = hitTest(canvas.current, camera, scene, x, y);
    if (!hit) {
      msg("Görünür bir duvar seçin.");
      return;
    }
    if (kind === "pen" && !finishPen) {
      if (pen.current.length && pen.current[0].faceKey !== hit.faceKey) return;
      if (pen.current.length < 255) pen.current.push(hit);
      return;
    }
    if (kind === "pen" && !pen.current.length) return;
    const multi = ["line", "measure", "arrow", "circle"].includes(kind);
    if (multi && !point.current) {
      point.current = hit;
      msg("Aynı duvarda ikinci noktayı seçin.");
      return;
    }
    const anchor = kind === "pen" ? pen.current[0] : (point.current ?? hit);
    point.current = null;
    if (anchor.faceKey !== hit.faceKey) {
      msg("Aynı yüzeyi seçin.");
      return;
    }
    const id = crypto.randomUUID(),
      prefix = { electrical: "P", decor: "D", site: "S" }[layer] + "-";
    let index = 1;
    while (
      d.after.annotations.some(
        (a) => a.code === prefix + String(index).padStart(2, "0"),
      )
    )
      index++;
    const code = prefix + String(index).padStart(2, "0");
    const distance = Math.hypot(
      ...hit.world.map((v, i) => v - anchor.world[i]),
    );
    const mark: Mark = {
      id,
      code,
      layer,
      kind,
      anchor,
      roomId: room,
      unit: rooms[room - 1].unit,
      status: "open",
      text:
        kind === "measure"
          ? "Model ölçüsü " + (distance * 100).toFixed(1) + " cm"
          : text,
      points:
        kind === "pen"
          ? [...pen.current.map((p) => p.world), hit.world]
          : multi
            ? stroke(kind, anchor, hit.world)
            : undefined,
    };
    try {
      validate({
        ...d,
        after: { ...d.after, annotations: [...d.after.annotations, mark] },
      });
    } catch {
      msg("Yüzey veya kapsam geçersiz.");
      return;
    }
    void save([{ type: "annotation.upsert", value: mark }, place(id)]);
  }
  return (
    <section>
      <h1>Canlı Tur</h1>
      <p role="status">{message}</p>
      {!user && <button onClick={login}>Giriş yap / Kayıt ol</button>}
      {!d && (
        <>
          {user && (
            <fieldset disabled={busy}>
              <input
                aria-label="Başlık"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div>
                {[0, 10, 11, 12, 13, 14, 15].map((u) => (
                  <button
                    key={u}
                    aria-pressed={units.includes(u)}
                    onClick={() =>
                      setUnits(
                        units.includes(u)
                          ? units.filter((i) => i !== u)
                          : [...units, u],
                      )
                    }
                  >
                    {u ? "D" + u : "Hol"}
                  </button>
                ))}
              </div>
              {Object.entries(layers).map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={shared.some((x) => x === k)}
                  onClick={() =>
                    setShared(
                      shared.some((x) => x === k)
                        ? shared.filter((x) => x !== k)
                        : [...shared, k as Mark["layer"]],
                    )
                  }
                >
                  {v}
                </button>
              ))}
              <p>
                Mikrofon başlangıçta kapalıdır. Sesli görüşmeye istediğiniz
                zaman katılabilirsiniz.
              </p>
              <button
                onClick={() =>
                  run(async () => {
                    if (personal) {
                      setPersonal(undefined);
                      return;
                    }
                    const r = await fetch("/api/sanal-tur", {
                      cache: "no-store",
                    });
                    if (!r.ok) throw Error("Düzen alınamadı.");
                    const data = await r.json();
                    if (data.owner !== user) throw Error("Hesap değişti.");
                    setPersonal(data.layout);
                  })
                }
              >
                {personal
                  ? "Varsayılan düzene dön"
                  : "Son kayıtlı kişisel düzeni önizle"}
              </button>
              {personal && (
                <details open>
                  <summary>Paylaşılacak değişiklikler</summary>
                  {Object.keys(
                    begin(title, { units, layers: shared }, personal).before
                      .layout,
                  ).map((key) => (
                    <p key={key}>
                      {key} · {personal[key].join(", ")}
                    </p>
                  ))}
                </details>
              )}
              <button
                disabled={!units.length || !shared.length || !title.trim()}
                onClick={() =>
                  run(() =>
                    start(
                      begin(title, { units, layers: shared }, personal ?? {}),
                    ),
                  )
                }
              >
                Başlat
              </button>
              <h2>Görüşmelerim</h2>
              {list.map((item) => (
                <div key={item.id}>
                  <Link href={"/sanal-tur/canli?id=" + item.id}>
                    {item.started_at.slice(0, 10)} · {item.title} ·{" "}
                    {item.state === "live" ? "Açık" : "Arşiv"} ·{" "}
                    {item.owner ? "Mühendis" : "Katılımcı"}
                  </Link>
                  {item.owner && item.state === "closed" && (
                    <button
                      onClick={() =>
                        run(async () =>
                          download(
                            (await api<State>("/" + item.id + "/state"))
                              .document,
                          ),
                        )
                      }
                    >
                      Görüşme JSON indir
                    </button>
                  )}
                </div>
              ))}
            </fieldset>
          )}
          <h2>JSON içe aktar</h2>
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPreview(undefined);
              if (f) void run(() => file(f));
            }}
          />
          {preview && (
            <>
              <p>
                {preview.title} · {preview.startedAt.slice(0, 10)} ·{" "}
                {preview.sceneVersion} · D{preview.scope.units.join(", D")} ·{" "}
                {preview.after.notes.length} not ·{" "}
                {preview.after.annotations.length} işaret ·{" "}
                {preview.after.places.length} yer ·{" "}
                {differences(preview).length} değişiklik
              </p>
              <button
                onClick={() => (
                  setLayer(preview.scope.layers[0]),
                  setState({
                    document: preview,
                    owner: true,
                    state: "closed",
                    policy: "private",
                    revision: 0,
                    epoch: 0,
                  })
                )}
              >
                Dosyadan gez
              </button>
              {user && (
                <button
                  disabled={busy}
                  onClick={() => run(() => start(preview, true))}
                >
                  Yeni özel görüşme olarak içe aktar
                </button>
              )}
              <button onClick={() => setPreview(undefined)}>İptal</button>
            </>
          )}
        </>
      )}
      {d && s && (
        <>
          <h2>
            {d.title} ·{" "}
            {live
              ? host
                ? controller
                  ? "Yönetici"
                  : "Diğer sekme yönetiyor"
                : "Canlı izleme"
              : "Salt okunur"}
          </h2>
          {live && app && canvas.current && (!host || controller) && (
            <Call
              app={app}
              canvas={canvas.current}
              id={id}
              epoch={state!.epoch}
              host={host}
              revision={state!.revision}
              doc={d}
              layer={layer}
              select={setLayer}
              refresh={() => refreshNow.current()}
              post={api}
            />
          )}
          <p>
            {rooms[room - 1]?.label} · {layers[layer]} ·{" "}
            {busy
              ? "Kaydediliyor…"
              : retry
                ? "Kaydedilmedi"
                : "Sürüm " + state!.revision}
          </p>
          <div className={css.stage}>
            <canvas
              ref={canvas}
              aria-label="Görüşme sahnesi"
              onPointerMoveCapture={(e) => {
                if (kind === "pen" && pen.current.length && e.buttons) {
                  e.stopPropagation();
                  annotate(e.clientX, e.clientY);
                }
              }}
              onPointerUpCapture={(e) => {
                if (kind === "pen" && pen.current.length) {
                  e.stopPropagation();
                  annotate(e.clientX, e.clientY, true);
                  pen.current = [];
                }
              }}
              onPointerCancel={() => {
                pen.current = [];
              }}
              onPointerDownCapture={(e) => {
                if (marking && writable) {
                  e.stopPropagation();
                  e.preventDefault();
                  if (kind === "pen") {
                    pen.current = [];
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }
                  const r = e.currentTarget.getBoundingClientRect();
                  const fps = document.pointerLockElement === e.currentTarget;
                  annotate(
                    fps ? r.left + r.width / 2 : e.clientX,
                    fps ? r.top + r.height / 2 : e.clientY,
                  );
                }
              }}
            />
            {locked && <span className={css.aim}>+</span>}
            {!viewer && app && (
              <button
                className={css.walk}
                aria-label="Yürü"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  app.stick(0, 1);
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  app.stick(
                    Math.max(
                      -1,
                      Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1),
                    ),
                    Math.max(
                      -1,
                      Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2),
                    ),
                  );
                }}
                onLostPointerCapture={() => app.stick(0, 0)}
              >
                ↑
              </button>
            )}
          </div>
          {!viewer && app && grid && (
            <>
              <button onClick={() => setPlan(!plan)}>Kat planı</button>
              {plan && (
                <FloorPlan
                  grid={grid}
                  units={d.scope.units}
                  current={room}
                  go={(r) => {
                    setPlan(false);
                    void app.go(r);
                  }}
                />
              )}
            </>
          )}
          {!viewer && app && (
            <>
              <button onClick={app.captureMouse}>FPS</button>
              <button onClick={app.changeWide}>Geniş açı</button>
            </>
          )}
          {!viewer && (
            <select
              aria-label="Oda"
              value={room}
              onChange={(e) => app?.go(rooms[Number(e.target.value) - 1])}
            >
              {rooms
                .filter((r) => d.scope.units.includes(r.unit))
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    D{r.unit} · {r.label}
                  </option>
                ))}
            </select>
          )}
          {!live && (
            <button aria-pressed={before} onClick={() => setBefore(!before)}>
              {before ? "Sonrayı göster" : "Önceyi göster"}
            </button>
          )}
          {!(live && viewer) &&
            d.scope.layers.map((l) => (
              <button
                key={l}
                aria-pressed={layer === l}
                onClick={() => {
                  setLayer(l);
                  setKind(Object.keys(tools[l])[0] as Mark["kind"]);
                  point.current = null;
                }}
              >
                {layers[l]}
              </button>
            ))}
          {host && !controller && (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (
                    !confirm(
                      "Diğer sekmenin yönetimi kapanacak. Devralmak istiyor musunuz?",
                    )
                  )
                    return;
                  const next = await api<{ host: string }>(
                    "/" + id + "/takeover",
                    {
                      epoch: state!.epoch,
                    },
                  );
                  sessionStorage.setItem("host-" + id, next.host);
                  location.reload();
                })
              }
            >
              Yönetimi devral
            </button>
          )}
          {id && state?.owner && (!live || controller) && (
            <details>
              <summary>Katılımcılar ve erişim</summary>
              <button
                onClick={() =>
                  run(async () =>
                    setState(await api<State>("/" + id + "/state")),
                  )
                }
              >
                Listeyi yenile
              </button>
              {state.members?.map((m) => (
                <p key={m.user_id}>
                  {m.username}
                  <button
                    onClick={() =>
                      run(async () => {
                        await api("/" + id + "/members", {
                          userId: m.user_id,
                          host: live
                            ? sessionStorage.getItem("host-" + id)
                            : undefined,
                          revoke: true,
                          review: false,
                        });
                        setState(await api<State>("/" + id + "/state"));
                      })
                    }
                  >
                    Erişimi kaldır
                  </button>
                  {!live && !m.review_access && (
                    <button
                      onClick={() =>
                        run(async () => {
                          await api("/" + id + "/members", {
                            userId: m.user_id,
                            revoke: false,
                            review: true,
                            policy:
                              state.policy === "private" ? "free" : undefined,
                          });
                          setState(await api<State>("/" + id + "/state"));
                        })
                      }
                    >
                      İnceleme izni ver
                    </button>
                  )}
                </p>
              ))}
              <p>İndirilen dosyalar geri çağrılamaz.</p>
            </details>
          )}
          {host && (
            <fieldset disabled={!writable}>
              <button
                disabled={!undo.length}
                onClick={() => {
                  void restore(undo[undo.length - 1]);
                  setUndo(undo.slice(0, -1));
                  setRedo([...redo, s]);
                }}
              >
                Geri al
              </button>
              <button
                disabled={!redo.length}
                onClick={() => {
                  void restore(redo[redo.length - 1]);
                  setRedo(redo.slice(0, -1));
                  setUndo([...undo, s]);
                }}
              >
                Yinele
              </button>
              <input
                placeholder="Talimat veya not"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={2000}
              />
              <button
                disabled={!text.trim()}
                onClick={() =>
                  save([
                    {
                      type: "note.upsert",
                      value: { text, id: crypto.randomUUID(), roomId: null },
                    },
                  ])
                }
              >
                Not ekle
              </button>
              <button
                disabled={!text.trim() || !room}
                onClick={() =>
                  save([
                    {
                      type: "note.upsert",
                      value: { id: crypto.randomUUID(), text, roomId: room },
                    },
                  ])
                }
              >
                Odaya not ekle
              </button>
              <button disabled={!app} onClick={() => save([place()])}>
                Burayı kaydet
              </button>
              <select
                aria-label="İşaret türü"
                value={kind}
                onChange={(e) => {
                  pen.current = [];
                  setKind(e.target.value as Mark["kind"]);
                  point.current = null;
                }}
              >
                {Object.entries({
                  ...tools[layer],
                  measure: "Ölçü",
                  line: "Çizgi",
                  arrow: "Ok",
                  circle: "Daire",
                  pen: "Kalem",
                }).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <button
                aria-pressed={marking}
                onClick={() => {
                  setEditing(false);
                  setMarking(!marking);
                  point.current = null;
                }}
              >
                Duvar işaretle
              </button>
              <button
                aria-pressed={editing}
                onClick={() => {
                  setMarking(false);
                  setEditing(!editing);
                }}
              >
                Eşya düzenle
              </button>
              {editing && app && (
                <>
                  <button onClick={app.editor.openLibrary}>Kütüphane</button>
                  <select
                    aria-label="Eşya"
                    value={selection?.piece?.id ?? ""}
                    onChange={(e) => app.editor.select(e.target.value)}
                  >
                    <option value="">Eşya seç</option>
                    {app.editor.inventory().map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} · {p.id}
                      </option>
                    ))}
                  </select>
                  {selection?.piece && (
                    <>
                      <button
                        disabled={!text.trim() || selection.pendingCopy}
                        onClick={() => {
                          const piece = selection.piece!,
                            anchor = furnitureAnchor(piece.id, s.layout);
                          if (!anchor) return;
                          const roomId =
                            roomAt(anchor.world[0], anchor.world[1]) || room;
                          const id = crypto.randomUUID();
                          const mark: Mark = {
                            id,
                            layer,
                            unit: piece.unit,
                            roomId,
                            text,
                            code: "E-" + id.slice(0, 6),
                            kind: "furniture",
                            anchor,
                            status: "open",
                          };
                          void save([
                            { type: "annotation.upsert", value: mark },
                            ...(roomId === room ? [place(id)] : []),
                          ]);
                        }}
                      >
                        Eşyaya not bağla
                      </button>
                      <button onClick={() => app.editor.rotate(90)}>
                        Döndür
                      </button>
                      <button onClick={app.editor.duplicate}>Kopyala</button>
                      <button onClick={app.editor.erase}>Eşyayı sil</button>
                      <button onClick={app.editor.clear}>Vazgeç</button>
                      {selection.carrying ? (
                        <button
                          disabled={selection.invalid}
                          onClick={app.editor.use}
                        >
                          Yerleştir
                        </button>
                      ) : (
                        <button onClick={() => app.editor.lift()}>Taşı</button>
                      )}
                      <p>{selection.reason}</p>
                    </>
                  )}
                </>
              )}
              {editing && app && library && (
                <Library editor={app.editor} unit={rooms[room - 1].unit} />
              )}
              <button
                onClick={() =>
                  save([
                    {
                      type: "lighting.set",
                      value: s.lighting === "day" ? "night" : "day",
                    },
                  ])
                }
              >
                Gece / gündüz
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    const { invite } = await api<{ invite: string }>(
                      "/" + id + "/invites",
                      {
                        host: sessionStorage.getItem("host-" + id),
                      },
                    );
                    await navigator.clipboard.writeText(
                      location.origin + "/sanal-tur/katil#davet=" + invite,
                    );
                    msg("Davet kopyalandı.");
                  })
                }
              >
                Davet bağlantısını kopyala
              </button>
              <p>
                {s.notes.length} not · {s.annotations.length} işaret ·{" "}
                {s.places.length} yer · Katılanlar{" "}
                {state?.members?.map((m) => m.username).join(", ") ||
                  "henüz yok"}
              </p>
              <select
                aria-label="Görüşme sonrası erişim"
                value={policy}
                onChange={(e) => setPolicy(e.target.value)}
              >
                <option value="private">Özel tut</option>
                <option value="places">Yalnız yerler</option>
                <option value="free">Serbest inceleme</option>
              </select>
              {marking && (
                <button
                  onClick={() => {
                    point.current = null;
                    pen.current = [];
                    setMarking(false);
                    msg("");
                  }}
                >
                  Çizimi iptal et
                </button>
              )}
              <button
                disabled={
                  editing ||
                  !!app?.editor.carrying ||
                  !!point.current ||
                  !!pen.current.length
                }
                onClick={() => {
                  if (point.current || pen.current.length) {
                    msg("Önce çizimi tamamlayın veya iptal edin.");
                    return;
                  }
                  if (
                    confirm(
                      s.notes.length +
                        " not, " +
                        s.places.length +
                        " yer. " +
                        (policy === "private"
                          ? "Yalnız siz görebilirsiniz."
                          : (policy === "places"
                              ? "Yalnız kayıtlı yerler"
                              : "Serbest gezi") +
                            " · " +
                            state?.members?.map((m) => m.username).join(", ")) +
                        " Görüşme kapatılsın mı?",
                    )
                  )
                    void save([], true);
                }}
              >
                Görüşmeyi bitir
              </button>
            </fieldset>
          )}
          {retry && live && (
            <>
              <button onClick={() => save([], policyRef.current)}>
                Tekrar dene
              </button>
              <button
                onClick={() => {
                  if (confirm("Bekleyen işlem silinsin mi?")) {
                    sessionStorage.removeItem("draft-" + user + "-" + id);
                    location.reload();
                  }
                }}
              >
                Taslağı sil ve yenile
              </button>
            </>
          )}
          {s.annotations
            .filter((a) => a.layer === layer)
            .map((a) => (
              <p key={a.id}>
                {rooms[a.roomId - 1].label} · {a.code} ·{" "}
                {Object.entries(tools[a.layer]).find(
                  ([k]) => k === a.kind,
                )?.[1] ??
                  (
                    {
                      furniture: "Eşya",
                      measure: "Ölçü",
                      circle: "Daire",
                      pen: "Kalem",
                      arrow: "Ok",
                      line: "Çizgi",
                      note: "Not",
                    } as Record<string, string>
                  )[a.kind]}{" "}
                · {a.text} ·{" "}
                {
                  { open: "Açık", pending: "Bekliyor", done: "Tamamlandı" }[
                    a.status
                  ]
                }
                {!live && (
                  <button
                    disabled={!app}
                    onClick={() => {
                      const p = s.places.find((p) => p.annotationId === a.id);
                      if (p)
                        void app?.follow({
                          ...p.pose,
                          seq: performance.now(),
                          roomId: p.roomId,
                          unit: a.unit,
                          night: s.lighting === "night",
                        });
                      else if (!viewer) void app?.go(rooms[a.roomId - 1]);
                    }}
                  >
                    İşarete git
                  </button>
                )}
                {writable && (
                  <>
                    <button
                      onClick={() => {
                        const value = prompt("İşaret açıklaması", a.text);
                        if (value !== null)
                          void save([
                            {
                              type: "annotation.upsert",
                              value: { ...a, text: value },
                            },
                          ]);
                      }}
                    >
                      Açıklamayı düzenle
                    </button>
                    <button
                      disabled={!text.trim()}
                      onClick={() =>
                        save([
                          {
                            type: "note.upsert",
                            value: {
                              id: crypto.randomUUID(),
                              roomId: a.roomId,
                              annotationId: a.id,
                              text,
                            },
                          },
                        ])
                      }
                    >
                      Not bağla
                    </button>
                    <button
                      onClick={() => {
                        if (
                          !confirm(
                            "İşaret, bağlı notlar ve yerler birlikte silinsin mi?",
                          )
                        )
                          return;
                        void save([
                          { type: "annotation.remove", value: a.id },
                          ...s.notes
                            .filter((n) => n.annotationId === a.id)
                            .map((n) => ({ type: "note.remove", value: n.id })),
                          ...s.places
                            .filter((n) => n.annotationId === a.id)
                            .map((n) => ({
                              type: "place.remove",
                              value: n.id,
                            })),
                        ]);
                      }}
                    >
                      Sil
                    </button>
                    <button
                      onClick={() =>
                        save([
                          {
                            type: "annotation.upsert",
                            value: {
                              ...a,
                              status:
                                a.status === "open"
                                  ? "pending"
                                  : a.status === "pending"
                                    ? "done"
                                    : "open",
                            },
                          },
                        ])
                      }
                    >
                      Durumu ilerlet
                    </button>
                  </>
                )}
              </p>
            ))}
          {s.notes.map((n) => (
            <p key={n.id}>
              {n.annotationId
                ? s.annotations.find((a) => a.id === n.annotationId)?.code +
                  " · "
                : n.roomId
                  ? rooms[n.roomId - 1]?.label + " · "
                  : ""}
              {n.text}
              {writable && (
                <>
                  <button
                    onClick={() => {
                      const value = prompt("Notu düzenle", n.text);
                      if (value?.trim())
                        void save([
                          { type: "note.upsert", value: { ...n, text: value } },
                        ]);
                    }}
                  >
                    Düzenle
                  </button>
                  <button
                    onClick={() => save([{ type: "note.remove", value: n.id }])}
                  >
                    Notu sil
                  </button>
                </>
              )}
            </p>
          ))}
          {!live &&
            s.places.map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  app?.follow({
                    ...p.pose,
                    seq: performance.now(),
                    unit: rooms[p.roomId - 1].unit,
                    roomId: p.roomId,
                    night: s.lighting === "night",
                  })
                }
              >
                {p.title}
              </button>
            ))}
          <details>
            <summary>Değişiklikler</summary>
            {differences(d).map((c, i) => (
              <p key={i}>{c}</p>
            ))}
          </details>
          {!live && state?.owner && (
            <>
              <button onClick={() => download(d)}>Görüşme JSON indir</button>
              {user && (
                <button
                  onClick={() =>
                    run(() => start(begin(d.title, d.scope, {}, d.after)))
                  }
                >
                  Kopyadan yeni görüşme
                </button>
              )}
            </>
          )}
          <button onClick={() => location.assign("/sanal-tur/canli")}>
            Görüşmelerim
          </button>
        </>
      )}
    </section>
  );
}
