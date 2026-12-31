import { test } from "node:test";
import assert from "node:assert/strict";
import {
  issueInvite,
  redeemInvite,
  secureSaveCookie,
  validSaveId,
} from "../src/server/save-session";
import { useGame } from "../src/stores/game";
import { initialState } from "../src/game/engine";

test("HTTP on a private LAN accepts save cookies while HTTPS always uses Secure", () => {
  for (const host of [
    "192.168.1.18:3000",
    "10.0.0.12",
    "172.16.2.1:4000",
    "127.0.0.1",
    "[::1]:3000",
    "store.local:3000",
  ]) {
    const headers = { host };
    assert.equal(
      secureSaveCookie(
        new Request("http://0.0.0.0:3000/api/game", { headers }),
      ),
      false,
    );
    assert.equal(
      secureSaveCookie(new Request("https://0.0.0.0/api/game", { headers })),
      true,
    );
  }
  assert.equal(validSaveId("-".repeat(36)), undefined);
  const id = crypto.randomUUID();
  assert.equal(validSaveId(id), id);
});
test("slow device shares initial session and drops duplicate ticks before a user action", async (t) => {
  const state = initialState();
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, options: RequestInit) => {
      const type = options.body
        ? JSON.parse(String(options.body)).type
        : "load";
      calls.push(type);
      assert.equal(options.mode, "same-origin");
      if (type !== "load")
        assert.equal(
          new Headers(options.headers).get("x-senar-command"),
          "test-token",
        );
      if (type === "openStore") state.open = true;
      if (type === "purchase")
        return Response.json({ error: "Sesi tidak terbaca" }, { status: 401 });
      return Response.json({
        state,
        mode: "Lokal",
        commandToken: "test-token",
      });
    },
  );
  const { load, send } = useGame.getState();
  await Promise.all([load(), load()]);
  await send({ type: "tick" });
  await send({ type: "openStore" });
  await Promise.all([
    send({ type: "tick" }),
    send({ type: "tick" }),
    send({ type: "purchase" }),
    send({ type: "tick" }),
  ]);
  assert.deepEqual(calls, ["load", "openStore", "tick", "purchase"]);
  assert.equal(useGame.getState().game?.open, true);
  assert.equal(useGame.getState().error, "Sesi tidak terbaca");
  assert.equal(useGame.getState().busy, false);
});

test("a fresh device code replaces the previous one and works once for five minutes", () => {
  const owner = crypto.randomUUID(),
    guest = crypto.randomUUID();
  const old = issueInvite(owner, 0);
  const next = issueInvite(owner, 1);
  assert.match(next, /^[A-HJ-NP-Z2-9]{12}$/);
  assert.throws(() => redeemInvite(old, guest, 2));
  assert.throws(() => redeemInvite(next, owner, 2));
  assert.equal(
    redeemInvite(next.toLowerCase().match(/.{4}/g)!.join("-"), guest, 300000),
    owner,
  );
  assert.throws(() => redeemInvite(next, guest, 300000));
  const timed = issueInvite(owner, 0);
  assert.throws(() => redeemInvite(timed, guest, 300000));
});
