/** QA script: validates PocketBase rules end-to-end for the ADN game. */
const BASE = "https://api-adn.gatorojolab.com";
const results = [];
const log = (name, pass, detail) => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} - ${name} (${detail})`);
};
const j = (r) => r.json();

const user = "qa_" + Math.random().toString(36).slice(2, 10);
const pass = "Qa" + Math.random().toString(36).slice(2) + "9k!";

// 1. Anonymous cannot create scores.
let r = await fetch(`${BASE}/api/collections/scores/records`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "cheater", score: 9999, wave: 99, player: "x" }),
});
log("anon cannot create score", [400, 401, 403].includes(r.status), `status ${r.status}`);

// 2. Player sign-up (silent profile).
r = await fetch(`${BASE}/api/collections/players/records`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ username: user, password: pass, passwordConfirm: pass }),
});
const player = await j(r);
log("player signup", r.status === 200 && player.id, `status ${r.status} id=${player.id}`);

// 3. Auth with the same credentials.
r = await fetch(`${BASE}/api/collections/players/auth-with-password`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ identity: user, password: pass }),
});
const auth = await j(r);
const token = auth?.token;
log("auth ok", r.status === 200 && !!token, `status ${r.status}`);

// 4. Authenticated score creation.
r = await fetch(`${BASE}/api/collections/scores/records`, {
  method: "POST",
  headers: { "content-type": "application/json", authorization: token },
  body: JSON.stringify({ name: user, score: 470, wave: 3, player: player.id }),
});
const score = await j(r);
log("authed score create", r.status === 200 && score.id, `status ${r.status} id=${score.id}`);

// 5. Anonymous reads the public top.
r = await fetch(`${BASE}/api/collections/scores/records?sort=-score&perPage=10`);
const list = await j(r);
log(
  "anon reads top scores",
  r.status === 200 && (list.items ?? []).some((i) => i.score === 470),
  `status ${r.status} items ${list.items?.length}`,
);

// 6. Authenticated run creation.
r = await fetch(`${BASE}/api/collections/runs/records`, {
  method: "POST",
  headers: { "content-type": "application/json", authorization: token },
  body: JSON.stringify({ player: player.id, payload: { wave: 3, score: 470, life: 80, ammo: 12 } }),
});
const run = await j(r);
log("authed run create", r.status === 200 && run.id, `status ${r.status} id=${run.id}`);

// 7. Anonymous cannot read the run.
r = await fetch(`${BASE}/api/collections/runs/records/${run.id}`);
log("anon cannot read run", [400, 403, 404].includes(r.status), `status ${r.status}`);

// 8. Owner reads the run back (round-trip).
r = await fetch(`${BASE}/api/collections/runs/records/${run.id}`, {
  headers: { authorization: token },
});
const runRead = await j(r);
log(
  "owner reads run (round-trip)",
  r.status === 200 && runRead.payload?.wave === 3,
  `status ${r.status}`,
);

// 9. Another player cannot read the run.
const user2 = "qa_" + Math.random().toString(36).slice(2, 10);
const pass2 = "Qb" + Math.random().toString(36).slice(2) + "9k!";
r = await fetch(`${BASE}/api/collections/players/records`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ username: user2, password: pass2, passwordConfirm: pass2 }),
});
const p2 = await j(r);
r = await fetch(`${BASE}/api/collections/players/auth-with-password`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ identity: user2, password: pass2 }),
});
const t2 = (await j(r))?.token;
r = await fetch(`${BASE}/api/collections/runs/records/${run.id}`, {
  headers: { authorization: t2 },
});
log("other player cannot read run", [400, 403, 404].includes(r.status), `status ${r.status}`);

// 10. Anonymous cannot list runs.
r = await fetch(`${BASE}/api/collections/runs/records`);
log("anon cannot list runs", [400, 403].includes(r.status), `status ${r.status}`);

// 11. Duplicate username returns 400 (known enumeration oracle, accepted).
r = await fetch(`${BASE}/api/collections/players/records`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ username: user, password: pass, passwordConfirm: pass }),
});
log("dup username 400 (accepted oracle)", r.status === 400, `status ${r.status}`);

const failed = results.filter((x) => !x.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
