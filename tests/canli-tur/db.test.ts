import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
test("013 geçici veritabanı, kapanış kilidi, hesap silme ve geri alma", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "CREATE TABLE belge_account_users(id uuid primary key, username_display text);",
    );
    await db.exec("BEGIN;");
    await db.exec(readFileSync("db/migrations/013_canli_tur.sql", "utf8"));
    await db.exec("ROLLBACK");
    await db.exec(readFileSync("db/migrations/013_canli_tur.sql", "utf8"));
    await db.exec(`INSERT INTO belge_account_users VALUES(gen_random_uuid());
   INSERT INTO tour_sessions(id,owner_id,title,state,scene_version,scope,encrypted_document,started_at)
   SELECT gen_random_uuid(),id,'a','live','v','{}','x',now() FROM belge_account_users;
   UPDATE tour_sessions SET state='closed',ended_at=now();`);
    await assert.rejects(
      db.exec("UPDATE tour_sessions SET encrypted_document='y'"),
      /closed/,
    );
    await db.exec("DELETE FROM belge_account_users");
    assert.equal(
      (await db.query("SELECT * FROM tour_sessions")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

import { handle } from "../../src/lib/canli-tur/server/service";
import sample from "./example.json";
import { randomUUID } from "node:crypto";
test("davet yarışı, rol, işlem tekrarı, kapanış, iptal", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "CREATE TABLE belge_account_users(id uuid primary key, username_display text)",
    );
    await db.exec(readFileSync("db/migrations/013_canli_tur.sql", "utf8"));
    const users = [randomUUID(), randomUUID(), randomUUID()];
    for (const u of users)
      await db.query("INSERT INTO belge_account_users VALUES($1)", [u]);
    const identity = (_: string, v: string) => v;
    const call = (i: number, path: string[], body?: unknown) =>
      handle(
        {
          query: async (sql, args) =>
            (await db.query<Record<string, unknown>>(sql, args)).rows,
          encrypt: identity,
          decrypt: identity,
        },
        users[i],
        path,
        body,
        body === undefined,
      );
    const imported = { operationId: randomUUID(), document: sample };
    const first = (await call(1, ["import"], imported)) as { id: string };
    assert.deepEqual(await call(1, ["import"], imported), first);
    await assert.rejects(call(2, [first.id, "state"]), /404/);
    const archive = (await call(1, [first.id, "state"])) as {
      document: typeof sample;
    };
    assert.deepEqual(archive.document, sample);
    const second = (await call(2, ["import"], {
      ...imported,
      document: archive.document,
    })) as {
      id: string;
    };
    assert.notEqual(first.id, second.id);
    assert.deepEqual(
      ((await call(2, [second.id, "state"])) as typeof archive).document,
      sample,
    );
    await assert.rejects(
      call(2, ["import"], {
        ...imported,
        document: { ...sample, role: "owner" },
      }),
    );
    await assert.rejects(
      call(2, ["import"], {
        ...imported,
        document: { ...sample, schema: "selvi-layout-v1" },
      }),
    );
    assert.equal(
      (await db.query("SELECT * FROM tour_sessions")).rows.length,
      2,
    );
    const { id, host } = (await call(0, [], sample)) as {
      id: string;
      host: string;
    };
    const old = (await call(0, [id, "invites"], { host })) as {
      invite: string;
      inviteId: string;
    };
    const { invite } = (await call(0, [id, "invites"], {
      host,
      renew: old.inviteId,
    })) as {
      invite: string;
    };
    await assert.rejects(call(1, ["join"], { invite: old.invite }), /404/);
    const results = await Promise.allSettled(
      [1, 2].map((i) => call(i, ["join"], { invite })),
    );
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    const winner = results[0].status === "fulfilled" ? 1 : 2;
    await assert.rejects(call(3 - winner, [id, "state"]), /404/);
    const access = async (i: number, credential?: string) =>
      (await call(i, [id, "access"], { epoch: 1, host: credential })) as {
        id: string;
        token: string;
      };
    await assert.rejects(access(0), /403/);
    const a = await access(0, host),
      b = await access(winner);
    const poll = async (i: number, p: typeof a, extra = {}) =>
      (await call(i, [id, "signal"], {
        id: p.id,
        token: p.token,
        epoch: 1,
        messages: [],
        ...extra,
      })) as {
        muted: boolean;
        peers: { host: boolean; description: unknown; fallback: unknown }[];
      };
    await assert.rejects(poll(winner, a), /410/);
    const description = { type: "offer", sdp: "m=audio 1" };
    await poll(0, a, {
      messages: [{ to: b.id, description }],
      mute: { id: b.id, muted: true },
      fallback: [{ type: "sync" }],
    });
    const seen = await poll(winner, b);
    assert.equal(seen.muted, true);
    assert.equal(seen.peers[0].host, true);
    assert.deepEqual(seen.peers[0].description, description);
    assert.deepEqual(seen.peers[0].fallback, [{ type: "sync" }]);
    await assert.rejects(
      call(0, [id, "members"], {
        userId: users[winner],
        revoke: true,
        review: false,
      }),
      /403/,
    );
    const newInvite = (await call(0, [id, "invites"], { host })) as {
      invite: string;
    };
    const other = 3 - winner;
    await call(other, ["join"], { invite: newInvite.invite });
    await call(0, [id, "members"], {
      host,
      userId: users[other],
      revoke: true,
      review: false,
    });
    await assert.rejects(
      call(other, ["join"], { invite: newInvite.invite }),
      /404/,
    );
    const fresh = (await call(0, [id, "invites"], { host })) as {
      invite: string;
    };
    await call(other, ["join"], { invite: fresh.invite });
    await call(other, [id, "state"]);
    const change = {
      host,
      operationId: randomUUID(),
      epoch: 1,
      baseRevision: 0,
      batch: [{ type: "lighting.set", value: "night" }],
    };
    await assert.rejects(call(winner, [id, "changes"], change), /403/);
    for (let i = 0; i < 2; i++)
      assert.deepEqual(await call(0, [id, "changes"], change), {
        revision: 1,
        state: "live",
      });
    const end = {
      ...change,
      operationId: randomUUID(),
      baseRevision: 1,
      policy: "free",
    };
    for (let i = 0; i < 2; i++)
      assert.deepEqual(await call(0, [id, "finish"], end), {
        revision: 2,
        state: "closed",
      });
    await assert.rejects(poll(winner, b), /404/);
    await call(winner, [id, "state"]);
    await call(0, [id, "members"], {
      userId: users[winner],
      review: false,
      revoke: true,
    });
    await assert.rejects(call(winner, [id, "state"]), /404/);
    await assert.rejects(call(winner, ["join"], { invite }), /404/);
    for (const policy of ["private", "places"]) {
      const session = (await call(0, [], {
        ...sample,
        before: sample.after,
      })) as { id: string; host: string };
      const invite = (await call(0, [session.id, "invites"], {
        host: session.host,
      })) as { invite: string };
      await call(1, ["join"], { invite: invite.invite });
      const next = (await call(0, [session.id, "takeover"], { epoch: 1 })) as {
        host: string;
      };
      await assert.rejects(
        call(0, [session.id, "changes"], { ...change, host: session.host }),
        /403/,
      );
      await assert.rejects(
        call(0, [session.id, "takeover"], { epoch: 1 }),
        /409/,
      );
      const finish = {
        ...change,
        epoch: 2,
        host: next.host,
        policy,
        operationId: randomUUID(),
      };
      await call(0, [session.id, "finish"], finish);
      await assert.rejects(
        call(0, [session.id, "changes"], {
          ...finish,
          operationId: randomUUID(),
        }),
        /409/,
      );
      if (policy === "private") {
        await assert.rejects(call(1, [session.id, "state"]), /404/);
        await call(0, [session.id, "members"], {
          userId: users[1],
          review: true,
          revoke: false,
          policy: "free",
        });
      }
      const view = (await call(1, [session.id, "state"])) as {
        document: typeof sample;
      };
      assert.deepEqual(view.document.after.places, sample.after.places);
    }
  } finally {
    await db.close();
  }
});
