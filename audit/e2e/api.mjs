// Adversarial API checks against the running app.
const B = "http://localhost:3100";
const GM = { "x-gm-key": "testgm", "content-type": "application/json" };
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
const j = (r) => r.json().catch(() => ({}));

const add = async (name) => (await j(await fetch(`${B}/api/gm/teams`, { method: "POST", headers: GM, body: JSON.stringify({ name, members: ["a", "b"] }) }))).team;
const t1 = await add("Alpha"), t2 = await add("Bravo"), t3 = await add("Charlie");
check("GM can add teams", !!t1?.code && !!t2?.code && !!t3?.code);
check("wrong GM key is refused", (await fetch(`${B}/api/gm/teams`, { headers: { "x-gm-key": "nope" } })).status === 401);

const login = async (code) => { const r = await fetch(`${B}/api/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) }); return { status: r.status, cookie: r.headers.get("set-cookie")?.split(";")[0] }; };
const l1 = await login(t1.code);
check("team logs in with its code", l1.status === 200 && !!l1.cookie);
check("lowercase code with spaces still works", (await login(` ${t1.code.toLowerCase()} `)).status === 200);
check("wrong code is refused", (await login("ZZZZZZ")).status === 401);

const forged = l1.cookie.replace(/\.[^.]+$/, ".AAAA");
check("forged cookie is refused", (await fetch(`${B}/api/team`, { headers: { cookie: forged } })).status === 401);
const other = l1.cookie.replace(t1.id, t2.id);
check("cookie re-pointed at another team is refused", (await fetch(`${B}/api/team`, { headers: { cookie: other } })).status === 401);

const team = await j(await fetch(`${B}/api/team`, { headers: { cookie: l1.cookie } }));
const save = (cookie, config) => fetch(`${B}/api/config`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ config }) });
const cfgs = await j(await fetch(`${B}/api/gm/configs`, { headers: GM }));
const starter = cfgs.teams[0].config;
check("valid config saves", (await save(l1.cookie, starter)).status === 200);
check("non-object config is refused", (await save(l1.cookie, "hello")).status === 400);
check("unknown hand in ranges is refused", (await save(l1.cookie, { ...starter, ranges: { ...starter.ranges, early: { ZZ: "raise" } } })).status === 400);
check("NaN slider is refused", (await save(l1.cookie, { ...starter, bluff: "lots" })).status === 400);
const sixRules = Array(6).fill({ if: { who: "table", stat: "vpip", op: ">", value: 0.5 }, then: { setting: "bluff", op: "+", value: 0.1 } });
check("6 rules is refused", (await save(l1.cookie, { ...starter, rules: sixRules })).status === 400);
const extra = { ...starter, rules: [{ if: { who: "table", stat: "vpip", op: ">", value: 0.5, junk: "x".repeat(50000) }, then: { setting: "bluff", op: "+", value: 0.1 } }] };
const extraRes = await save(l1.cookie, extra);
const stored = await j(await fetch(`${B}/api/team`, { headers: { cookie: l1.cookie } }));
check("extra junk fields inside a rule are not stored", !JSON.stringify(stored.latest?.config ?? {}).includes("xxxx"), `save status ${extraRes.status}`);
const big = { ...starter, padding: "y".repeat(2_000_000) };
const bigRes = await save(l1.cookie, big);
const stored2 = await j(await fetch(`${B}/api/team`, { headers: { cookie: l1.cookie } }));
check("unknown top-level fields are not stored", !JSON.stringify(stored2.latest?.config ?? {}).includes("yyyy"), `save status ${bigRes.status}`);

// Lock behavior
await fetch(`${B}/api/gm/event`, { method: "POST", headers: GM, body: JSON.stringify({ type: "startBuild", minutes: 1 }) });
check("save during build works", (await save(l1.cookie, starter)).status === 200);
await fetch(`${B}/api/gm/event`, { method: "POST", headers: GM, body: JSON.stringify({ type: "lock" }) });
check("save after lock is refused with 423", (await save(l1.cookie, starter)).status === 423);
check("final upload before lock was guarded (now locked, so a junk upload is a 400)", (await fetch(`${B}/api/gm/final`, { method: "POST", headers: GM, body: "{}" })).status === 400);
check("teams cannot read every config", (await fetch(`${B}/api/gm/configs`, { headers: { cookie: l1.cookie } })).status === 401);
const ev = await j(await fetch(`${B}/api/event`));
check("public event leaks no join codes", !JSON.stringify(ev).includes(t1.code));
await fetch(`${B}/api/gm/event`, { method: "POST", headers: GM, body: JSON.stringify({ type: "reset" }) });
console.log(results.join("\n"));
console.log(JSON.stringify({ codes: [t1.code, t2.code, t3.code] }));
