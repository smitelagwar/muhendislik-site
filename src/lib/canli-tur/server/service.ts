import { fits, lookup, deleted } from "../../../app/sanal-tur/layout-data";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { z } from "zod";
import { begin, schema, type Snapshot } from "../document";
import { validate } from "../validate";

export class Failure extends Error {
  constructor(public status: number) {
    super(String(status));
  }
}
function requireValue(value: unknown, status = 403): asserts value {
  if (!value) throw new Failure(status);
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("hex");
const secret = z.string().regex(/^[0-9a-f]{64}$/);
const policy = z.enum(["private", "places", "free"]);
const edit = z.strictObject({
  type: z.enum([
    "layout.replace",
    "lighting.set",
    "annotation.upsert",
    "annotation.remove",
    "note.upsert",
    "note.remove",
    "place.upsert",
    "place.remove",
  ]),
  value: z.unknown(),
});
function apply(s: Snapshot, c: z.infer<typeof edit>) {
  if (c.type === "layout.replace")
    s.layout = schema.shape.after.shape.layout.parse(c.value);
  else if (c.type === "lighting.set")
    s.lighting = schema.shape.after.shape.lighting.parse(c.value);
  else {
    const key = c.type.startsWith("annotation")
      ? "annotations"
      : c.type.startsWith("note")
        ? "notes"
        : "places";
    const remove = c.type.endsWith(".remove");
    const id = remove
      ? z.string().parse(c.value)
      : z.object({ id: z.string() }).parse(c.value).id;
    const rows = s[key].filter((a) => a.id !== id);
    Object.assign(s, { [key]: remove ? rows : [...rows, c.value] });
  }
}
type Store = {
  query: (sql: string, args: unknown[]) => Promise<Record<string, unknown>[]>;
  encrypt: (key: string, data: string) => string;
  decrypt: (key: string, data: string) => string;
};
export async function handle(
  store: Store,
  user: string,
  path: string[],
  body: unknown,
  read = false,
) {
  const q = store.query;
  if (read && !path.length)
    return q(
      `SELECT s.id,s.title,s.state,s.revision,s.started_at,s.owner_id=$1 AS owner FROM tour_sessions s
 LEFT JOIN tour_members m ON m.session_id=s.id AND m.user_id=$1
 WHERE s.owner_id=$1 OR (m.revoked_at IS NULL AND m.user_id=$1 AND
 (s.state='live' OR (s.review_policy!='private' AND m.review_access))) ORDER BY s.started_at DESC`,
      [user],
    );
  if (!read && (!path.length || (path.length === 1 && path[0] === "import"))) {
    const id = randomUUID(),
      host = token(),
      live = !path.length;
    const imported = live
      ? null
      : z
          .strictObject({ operationId: z.uuid(), document: z.unknown() })
          .parse(body);
    const input = validate(imported ? imported.document : body);
    requireValue(live || input.endedAt, 422);
    const d = live
      ? validate(
          begin(input.title, input.scope, input.before.layout, input.before),
        )
      : input;
    const payload = store.encrypt(user + ":" + id, JSON.stringify(d));
    const [inserted] = await q(
      `INSERT INTO tour_sessions(id,owner_id,title,state,scene_version,scope,encrypted_document,started_at,ended_at,host_hash,import_id,imported_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(owner_id,import_id) DO NOTHING RETURNING id`,
      [
        id,
        user,
        d.title,
        live ? "live" : "closed",
        d.sceneVersion,
        JSON.stringify(d.scope),
        payload,
        d.startedAt,
        d.endedAt,
        live ? hash(host) : null,
        imported?.operationId ?? null,
        live ? null : new Date().toISOString(),
      ],
    );
    if (!inserted && imported)
      return (
        await q(
          "SELECT id FROM tour_sessions WHERE owner_id=$1 AND import_id=$2",
          [user, imported.operationId],
        )
      )[0];
    return live ? { id, host } : { id };
  }
  if (!read && path.length === 1 && path[0] === "join") {
    const { invite } = z.strictObject({ invite: secret }).parse(body);
    const [row] = await q(
      `WITH claim AS (
    UPDATE tour_invites i SET claimed_by=$1,claimed_at=coalesce(claimed_at,now())
    FROM tour_sessions s WHERE i.session_id=s.id AND s.owner_id!=$1 AND token_hash=$2
    AND NOT EXISTS(SELECT 1 FROM tour_members banned WHERE banned.session_id=i.session_id AND banned.user_id=$1 AND banned.revoked_at>=i.expires_at-interval '7 days')
    AND i.revoked_at IS NULL AND ((claimed_by=$1 AND (s.state='live' OR (s.review_policy!='private' AND EXISTS
     (SELECT 1 FROM tour_members m WHERE m.session_id=s.id AND m.user_id=$1 AND m.review_access AND m.revoked_at IS NULL))))
     OR (claimed_by IS NULL AND s.state='live' AND expires_at>now()))
    RETURNING session_id,s.state
  ), member AS (INSERT INTO tour_members(session_id,user_id) SELECT session_id,$1 FROM claim WHERE state='live'
    ON CONFLICT(session_id,user_id) DO UPDATE SET revoked_at=NULL WHERE tour_members.revoked_at IS NOT NULL)
  SELECT session_id AS id FROM claim`,
      [user, hash(invite)],
    );
    requireValue(row, 404);
    return row;
  }
  requireValue(path.length === 2, 404);
  const id = z.uuid().parse(path[0]),
    action = path[1];
  if (!read && action === "signal") {
    const b = z
      .strictObject({
        id: z.uuid(),
        token: secret,
        epoch: z.int(),
        leave: z.boolean().optional(),
        mute: z.strictObject({ id: z.uuid(), muted: z.boolean() }).optional(),
        messages: z
          .array(
            z.strictObject({
              to: z.uuid(),
              description: z.strictObject({
                type: z.enum(["offer", "answer"]),
                generation: z.uuid().optional(),
                sdp: z
                  .string()
                  .max(16000)
                  .refine((s) => !/^m=(?!audio |application )/m.test(s)),
              }),
            }),
          )
          .max(12),
        fallback: z.array(z.unknown()).max(5).optional(),
      })
      .parse(body);
    const seal = (to: string, data: unknown) =>
      store.encrypt(id + ":" + b.id + ":" + to, JSON.stringify(data));
    requireValue(!b.fallback || JSON.stringify(b.fallback).length <= 4096, 413);
    const signals = Object.fromEntries(
      b.messages.map((m) => [m.to, seal(m.to, m.description)]),
    );
    const [r] = await q(
      `WITH auth AS (
      SELECT p.id,s.revision,s.owner_id,s.host_epoch,s.state,coalesce(m.muted,false) muted
      FROM tour_peers p JOIN tour_sessions s ON p.session_id=s.id
      LEFT JOIN tour_members m ON m.session_id=s.id AND m.user_id=p.user_id AND m.revoked_at IS NULL
      WHERE s.id=$1 AND p.user_id=$2 AND p.id=$3 AND p.token_hash=$4 AND p.expires_at>now()
      AND (s.owner_id=$2 OR m.user_id IS NOT NULL) AND s.state='live' AND s.host_epoch=$5 AND p.epoch=$5
    ), heartbeat AS (
      UPDATE tour_peers p SET expires_at=CASE WHEN $6 THEN now() ELSE now()+interval '25 seconds' END,
      signals=$7::jsonb,fallback=$8 FROM auth a WHERE p.id=a.id RETURNING p.id
    ), silenced AS (
      UPDATE tour_members m SET muted=$10 FROM auth a,tour_peers t WHERE a.owner_id=$2 AND
      m.session_id=$1 AND t.id=$9 AND t.session_id=$1 AND m.user_id=t.user_id
    ), cleanup AS (DELETE FROM tour_peers WHERE expires_at<=now())
    SELECT a.revision,a.muted, (SELECT jsonb_agg(jsonb_build_object(
      'id',p.id,'username',u.username_display,'host',p.user_id=a.owner_id,'muted',coalesce(m.muted,false),
      'description',p.signals ->> ($3::uuid)::text,'fallback',p.fallback))
      FROM tour_peers p JOIN belge_account_users u ON u.id=p.user_id
      LEFT JOIN tour_members m ON m.session_id=p.session_id AND m.user_id=p.user_id AND m.revoked_at IS NULL
      WHERE p.session_id=$1 AND p.epoch=$5 AND p.id<>a.id AND p.expires_at>now()
      AND (p.user_id=a.owner_id OR m.user_id IS NOT NULL)) peers FROM auth a`,
      [
        id,
        user,
        b.id,
        hash(b.token),
        b.epoch,
        b.leave ?? false,
        JSON.stringify(signals),
        b.fallback?.length ? seal("all", b.fallback) : null,
        b.mute?.id ?? null,
        b.mute?.muted ?? false,
      ],
    );
    if (!r) {
      const [session] = await q(
        "SELECT host_epoch,state,(owner_id=$2 AND EXISTS (SELECT 1 FROM tour_peers WHERE session_id=$1 AND user_id=$2 AND expires_at>now())) replaced FROM tour_sessions WHERE id=$1 AND (owner_id=$2 OR EXISTS(SELECT 1 FROM tour_members WHERE session_id=$1 AND user_id=$2 AND revoked_at IS NULL))",
        [id, user],
      );
      requireValue(session?.state === "live", 404);
      requireValue(session.host_epoch === b.epoch, 409);
      requireValue(!session.replaced, 403);
      throw new Failure(410);
    }
    const peers = (
      (r.peers as { id: string; description: string; fallback: string }[]) ?? []
    ).map((p) => {
      const open = (to: string, data: string) =>
        data
          ? JSON.parse(store.decrypt(id + ":" + p.id + ":" + to, data))
          : undefined;
      return {
        ...p,
        description: open(b.id, p.description),
        fallback: open("all", p.fallback),
      };
    });
    return { ...r, peers };
  }
  const [s] = await q(
    `SELECT s.*,m.review_access,m.user_id AS member FROM tour_sessions s
 LEFT JOIN tour_members m ON m.session_id=s.id AND m.user_id=$2 AND m.revoked_at IS NULL
 WHERE s.id=$1 AND (s.owner_id=$2 OR (m.user_id=$2 AND (s.state='live' OR
 (m.review_access AND s.review_policy!='private'))))`,
    [id, user],
  );
  requireValue(s, 404);
  const owner = s.owner_id === user,
    live = s.state === "live",
    key = s.owner_id + ":" + id;
  const load = () => validate(store.decrypt(key, String(s.encrypted_document)));
  if (read) {
    requireValue(action === "state", 404);
    const document = load();
    if (!owner && !live && s.review_policy === "places") {
      for (const part of [document.before, document.after]) {
        const linked = new Set(
          part.places.map((p) => p.annotationId).filter(Boolean),
        );
        part.annotations = part.annotations.filter((a) => linked.has(a.id));
        part.notes = part.notes.filter(
          (n) => n.annotationId && linked.has(n.annotationId),
        );
      }
    }
    const members = owner
      ? await q(
          `SELECT m.user_id,u.username_display AS username,m.review_access FROM tour_members m
    JOIN belge_account_users u ON u.id=m.user_id WHERE m.session_id=$1 AND m.revoked_at IS NULL`,
          [id],
        )
      : undefined;
    return {
      document,
      members,
      owner,
      revision: s.revision,
      epoch: s.host_epoch,
      state: s.state,
      policy: s.review_policy,
    };
  }
  if (action === "access") {
    const b = z
      .strictObject({ epoch: z.int(), host: secret.optional() })
      .parse(body);
    requireValue(live, 404);
    requireValue(b.epoch === s.host_epoch, 409);
    requireValue(!owner || (b.host && hash(b.host) === s.host_hash));
    const peer = randomUUID(),
      ticket = token();
    const rows = await q(
      `WITH prior AS (
      DELETE FROM tour_peers WHERE session_id=$1 AND user_id=$2 AND $6
    ) INSERT INTO tour_peers(id,session_id,user_id,epoch,token_hash)
      SELECT $3,$1,$2,$4,$5 FROM tour_sessions s WHERE s.id=$1 AND s.state='live' AND s.host_epoch=$4
      AND ($6 OR (SELECT count(*) FROM tour_peers WHERE session_id=$1 AND expires_at>now())<12)
      RETURNING id`,
      [id, user, peer, b.epoch, hash(ticket), owner],
    );
    requireValue(rows.length, 429);
    const { TURN_URL, TURN_USERNAME, TURN_CREDENTIAL } = process.env;
    return {
      id: peer,
      token: ticket,
      iceServers: [
        {
          urls: [
            "stun:stun.l.google.com:19302",
            "stun:stun1.l.google.com:19302",
          ],
        },
        ...(TURN_URL && TURN_USERNAME && TURN_CREDENTIAL
          ? [
              {
                urls: TURN_URL,
                username: TURN_USERNAME,
                credential: TURN_CREDENTIAL,
              },
            ]
          : []),
      ],
    };
  }
  requireValue(owner);
  if (action === "takeover") {
    const { epoch } = z.strictObject({ epoch: z.int() }).parse(body);
    const host = token();
    const rows = await q(
      "UPDATE tour_sessions SET host_epoch=host_epoch+1,host_hash=$1 WHERE id=$2 AND host_epoch=$3 AND state='live' RETURNING id",
      [hash(host), id, epoch],
    );
    requireValue(rows.length, 409);
    return { host };
  }
  if (action === "members") {
    const m = z
      .strictObject({
        host: secret.nullish(),
        userId: z.uuid(),
        revoke: z.boolean(),
        review: z.boolean(),
        policy: policy.optional(),
      })
      .parse(body);
    if (live) requireValue(m.host && hash(m.host) === s.host_hash);
    if (m.policy)
      requireValue(
        !live &&
          m.review &&
          !m.revoke &&
          m.policy !== "private" &&
          s.review_policy === "private",
        422,
      );
    const rows = await q(
      `WITH revoked AS (UPDATE tour_invites SET revoked_at=now() WHERE session_id=$1 AND claimed_by=$2 AND $3),
   granted AS (UPDATE tour_sessions SET review_policy=$5 WHERE id=$1 AND $5::text IS NOT NULL AND review_policy='private' AND state='closed'
     AND EXISTS(SELECT 1 FROM tour_members WHERE session_id=$1 AND user_id=$2 AND revoked_at IS NULL))
   UPDATE tour_members SET review_access=$4,revoked_at=CASE WHEN $3 THEN now() END
   WHERE session_id=$1 AND user_id=$2 AND revoked_at IS NULL RETURNING user_id`,
      [id, m.userId, m.revoke, m.review, m.policy ?? null],
    );
    requireValue(rows.length, 404);
    return { ok: true };
  }
  if (action === "invites") {
    const { host, renew } = z
      .strictObject({ host: secret, renew: z.uuid().optional() })
      .parse(body);
    const invite = token(),
      inviteId = randomUUID();
    const rows = await q(
      `WITH prior AS (
    UPDATE tour_invites SET revoked_at=now() WHERE id=$5 AND session_id=$3 AND revoked_at IS NULL
     AND EXISTS(SELECT 1 FROM tour_sessions WHERE id=$3 AND state='live' AND host_hash=$4)
     RETURNING claimed_by
   ), removed AS (
    UPDATE tour_members SET revoked_at=now() WHERE session_id=$3 AND user_id IN (SELECT claimed_by FROM prior)
   ) INSERT INTO tour_invites(id,session_id,token_hash,expires_at)
    SELECT $1,id,$2,now()+interval '7 days' FROM tour_sessions WHERE id=$3 AND state='live' AND host_hash=$4 AND ($5::uuid IS NULL OR EXISTS(SELECT 1 FROM prior)) RETURNING id`,
      [inviteId, hash(invite), id, hash(host), renew ?? null],
    );
    requireValue(rows.length);
    return { invite, inviteId };
  }
  requireValue(action === "changes" || action === "finish", 404);
  const finish = action === "finish";
  const op = z
    .strictObject({
      operationId: z.uuid(),
      host: secret,
      epoch: z.int(),
      baseRevision: z.int(),
      batch: z.array(edit).max(100).optional(),
      policy: policy.optional(),
    })
    .parse(body);
  requireValue(hash(op.host) === s.host_hash);
  const previous = async () =>
    (
      await q(
        "SELECT result FROM tour_operations WHERE session_id=$1 AND operation_id=$2",
        [id, op.operationId],
      )
    )[0]?.result;
  const old = await previous();
  if (old) return old;
  requireValue(
    live && op.epoch === s.host_epoch && op.baseRevision === s.revision,
    409,
  );
  const d = load();
  for (const c of op.batch ?? []) apply(d.after, c);
  if (finish) d.endedAt = new Date().toISOString();
  const checked = validate(d);
  const previousLayout = load().after.layout;
  for (const [key, move] of Object.entries(checked.after.layout)) {
    if (
      !deleted(move) &&
      JSON.stringify(move) !== JSON.stringify(previousLayout[key])
    )
      requireValue(fits(lookup(key)!, move, checked.after.layout), 422);
  }
  const payload = store.encrypt(key, JSON.stringify(checked));
  const [saved] = await q(
    `WITH saved AS (
  UPDATE tour_sessions SET revision=revision+1,encrypted_document=$1,state=$2,ended_at=$3,review_policy=$4
  WHERE id=$5 AND revision=$6 AND host_epoch=$7 AND state='live' AND host_hash=$8
  RETURNING id,revision,state,review_policy
 ), grants AS (UPDATE tour_members m SET review_access=saved.review_policy!='private' FROM saved
  WHERE m.session_id=saved.id AND saved.state='closed' AND m.revoked_at IS NULL)
 INSERT INTO tour_operations SELECT id,$9,revision,jsonb_build_object('revision',revision,'state',state) FROM saved RETURNING result`,
    [
      payload,
      finish ? "closed" : "live",
      d.endedAt,
      finish ? (op.policy ?? "private") : "private",
      id,
      op.baseRevision,
      op.epoch,
      hash(op.host),
      op.operationId,
    ],
  );
  const result = saved?.result ?? (await previous());
  requireValue(result, 409);
  return result;
}
