// Нужен Postgres: TEST_DATABASE_URL, по умолчанию контейнер sto-cabinet-dev. База sto_test каждый раз создаётся заново.
"use strict";
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { Pool } = require("pg");
const { createApp, migrate } = require("./index");
const { setUser } = require("./auth");

const ADMIN = process.env.TEST_DATABASE_URL || "postgres://postgres@127.0.0.1:5439/postgres";
const PASS = "test-password-1";
let pool, server, base, ip = 0;

async function call(sid, method, url, data) {
  const r = await fetch(base + "/api/" + url, { method, headers: { ...(sid && { Cookie: "sid=" + sid }), ...(data && { "Content-Type": "application/json" }) }, body: data && JSON.stringify(data) });
  return { status: r.status, body: await r.json(), cookie: r.headers.get("set-cookie") };
}
async function login(name, pass = PASS) {
  const r = await fetch(base + "/api/login", { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": "10.0.0." + ++ip }, body: JSON.stringify({ login: name, pass }) });
  assert.equal(r.status, 200);
  return /sid=([\w-]+)/.exec(r.headers.get("set-cookie"))[1];
}
// удалённое авто (carId "gone"), авто текстом, копейки, пустой мастер — всё это есть в старых копиях
const fixture = () => ({
  seq: 7, shop: "Тест", clients: [
    { id: "c1", name: "Клиент <1>", phone: "1", note: "", cars: [{ id: "a1", plate: "001AAA", model: "Cobalt", vin: "X" }] },
    { id: "c2", name: "Клиент 2", phone: "", note: "", cars: [] }],
  masters: [{ id: "m1", name: "Мастер 1", phone: "", percent: 40.5 }, { id: "m2", name: "Мастер 2", phone: "", percent: 0 }],
  orders: [
    { id: "o1", num: 3, date: "2026-12-01", clientId: "c1", carId: "a1", masterId: "m1", status: "В работе", lines: [{ type: "Работа", name: "Колодки", qty: 1.5, price: 1000.25 }], payments: [{ date: "2026-12-02", amount: 500 }] },
    { id: "o2", num: 9, date: "2026-12-31", clientId: "c2", carId: "gone", car: "Старое авто", masterId: "", status: "Новый", lines: [], payments: [] }],
  expenses: [{ id: "e1", date: "2026-01-01", title: "Аренда", amount: 0.1 }],
});
const strip = (d) => JSON.parse(JSON.stringify(d, (k, v) => (k === "version" ? undefined : v)));

before(async () => {
  const admin = new Pool({ connectionString: ADMIN });
  await admin.query("DROP DATABASE IF EXISTS sto_test WITH (FORCE)");
  await admin.query("CREATE DATABASE sto_test");
  await admin.end();
  const u = new URL(ADMIN); u.pathname = "/sto_test";
  pool = new Pool({ connectionString: String(u) });
  await migrate(pool); await migrate(pool); // повторный запуск безопасен
  server = createApp(pool);
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = "http://127.0.0.1:" + server.address().port;
});
after(async () => { server.closeAllConnections(); server.close(); await pool.end(); });

let owner, m1;
beforeEach(async () => {
  await pool.query("TRUNCATE clients, masters, orders, expenses, users, sessions, audit CASCADE; UPDATE settings SET seq = 0, shop = ''");
  await setUser(pool, "owner", PASS, "owner");
  owner = await login("owner");
  const r = await call(owner, "POST", "import", fixture());
  assert.equal(r.status, 200, r.body.error);
  assert.equal((await call(owner, "POST", "user", { login: "m1", pass: PASS, masterId: "m1" })).status, 200);
  m1 = await login("m1");
});

test("копия переносится без потерь, номер продолжается с наибольшего", async () => {
  const { db } = (await call(owner, "GET", "state")).body, want = fixture();
  want.seq = 9; want.orders[0].car = "";
  assert.deepEqual(strip(db), want);
  const r = await call(owner, "POST", "order", { ...want.orders[1], id: "o3" });
  assert.equal(r.body.db.orders.find((o) => o.id === "o3").num, 10);
});
test("в непустую базу копия не загружается, ошибка в копии откатывает всё", async () => {
  assert.equal((await call(owner, "POST", "import", fixture())).status, 409);
  await pool.query("DELETE FROM orders; DELETE FROM clients; DELETE FROM masters; DELETE FROM expenses");
  const bad = fixture(); bad.expenses[0].date = "2026-02-31";
  assert.equal((await call(owner, "POST", "import", bad)).status, 400);
  assert.equal((await call(owner, "GET", "state")).body.db.clients.length, 0);
});
test("одновременные наряды получают разные номера", async () => {
  const o = fixture().orders[0];
  const rs = await Promise.all(Array.from({ length: 12 }, (_, i) => call(owner, "POST", "order", { ...o, id: "p" + i })));
  assert.ok(rs.every((r) => r.status === 200));
  const { orders } = (await call(owner, "GET", "state")).body.db;
  assert.equal(new Set(orders.map((x) => x.num)).size, 14);
});
test("чужая правка не затирается, повтор создания не даёт дубля", async () => {
  const o = (await call(owner, "GET", "state")).body.db.orders[0];
  const both = await Promise.all([call(owner, "POST", "order", { ...o, status: "Готов" }), call(owner, "POST", "order", { ...o, payments: [] })]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call(owner, "DELETE", "order/o1?v=1")).status, 409);
  assert.equal((await call(owner, "POST", "client", { id: "c1", name: "Дубль", cars: [] })).status, 409);
});
test("клиента и мастера с нарядами не удалить", async () => {
  assert.equal((await call(owner, "DELETE", "client/c1?v=1")).status, 409);
  assert.equal((await call(owner, "DELETE", "master/m1?v=1")).status, 409);
  assert.equal((await call(owner, "DELETE", "master/m2?v=1")).status, 200);
  assert.equal((await call(owner, "DELETE", "order/o1?v=1")).status, 200);
  assert.equal((await call(owner, "DELETE", "client/c1?v=1")).status, 200);
});
test("мастер видит и меняет только своё", async () => {
  const s = (await call(m1, "GET", "state")).body;
  assert.deepEqual([s.db.orders.map((o) => o.id), s.db.clients.map((c) => c.id), s.db.masters.map((m) => m.id), s.db.expenses, s.users], [["o1"], ["c1"], ["m1"], [], null]);
  const o = s.db.orders[0];
  const r = await call(m1, "POST", "order", { ...o, status: "Готов", clientId: "c2", masterId: "m2", date: "2020-01-01", payments: [] });
  assert.equal(r.status, 200);
  const now = r.body.db.orders[0];
  assert.deepEqual([now.status, now.clientId, now.masterId, now.date, now.payments.length], ["Готов", "c1", "m1", "2026-12-01", 1]);
  assert.equal((await call(m1, "POST", "order", { ...fixture().orders[1], version: 1 })).status, 409); // чужой наряд
  assert.equal((await call(m1, "POST", "order", { ...o, id: "new", version: undefined })).status, 400); // новый
  for (const [m, u, d] of [["DELETE", "order/o1?v=2"], ["DELETE", "user/1"], ["POST", "expense", {}], ["POST", "client", {}], ["POST", "master", {}], ["POST", "import", {}], ["POST", "shop", {}], ["POST", "user", {}], ["GET", "log"]])
    assert.equal((await call(m1, m, u, d)).status, 403, m + " " + u);
});
test("вход: без сессии 401, выход и смена пароля закрывают сессию", async () => {
  assert.equal((await call(null, "GET", "state")).status, 401);
  assert.equal((await call("x".repeat(43), "GET", "state")).status, 401);
  assert.equal((await call(null, "POST", "import", {})).status, 401);
  await call(owner, "POST", "user", { login: "m1", pass: PASS + "new", masterId: "m1" });
  assert.equal((await call(m1, "GET", "state")).status, 401);
  await call(owner, "POST", "logout");
  assert.equal((await call(owner, "GET", "state")).status, 401);
});
test("нельзя перехватить вход владельца или удалить его", async () => {
  assert.equal((await call(owner, "POST", "user", { login: "OWNER", pass: PASS + "x", masterId: "m1" })).status, 409);
  const { users } = (await call(owner, "GET", "state")).body;
  assert.equal((await call(owner, "DELETE", "user/" + users.find((u) => u.role === "owner").id)).status, 409);
  await login("owner");
});
test("подбор пароля останавливается, cookie закрыта от скриптов", async () => {
  const go = (pass) => fetch(base + "/api/login", { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": "9.9.9.9" }, body: JSON.stringify({ login: "owner", pass }) });
  const ok = await go(PASS);
  assert.match(ok.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
  for (let i = 0; i < 10; i++) assert.equal((await go("wrong")).status, 403);
  assert.equal((await go(PASS)).status, 429);
});
test("неверные данные отклоняются", async () => {
  const o = fixture().orders[0];
  for (const bad of [{ id: "x' onclick='" }, { date: "2026-02-30" }, { status: "Взломан" }, { lines: [{ type: "<b>", name: "x", qty: 1, price: 1 }] }, { payments: [{ date: "2026-01-01", amount: -5 }] }, { lines: [{ type: "Работа", name: "x", qty: "1", price: 1 }] }])
    assert.equal((await call(owner, "POST", "order", { ...o, id: "n1", ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await call(owner, "GET", "state")).body.db.seq, 9); // номер не потрачен
  assert.equal((await call(owner, "POST", "constructor", {})).status, 404);
});
test("наружу отдаётся только сайт", async () => {
  // fetch сам убирает «..», поэтому путь шлём как есть
  const get = (p) => new Promise((ok, no) => http.get({ port: server.address().port, host: "127.0.0.1", path: p }, (r) => { r.resume(); ok(r.statusCode); }).on("error", no));
  for (const p of ["/", "/cabinet.html", "/assets/cabinet.js", "/data/data.js"]) assert.equal(await get(p), 200, p);
  for (const p of ["/.git/config", "/server/.env", "/server/index.js", "/AGENTS.md", "/assets/../.git/config", "/assets/%2e%2e/.git/config", "/assets/..%2f.git%2fconfig", "/assets/", "/%"]) assert.notEqual(await get(p), 200, p);
});
test("журнал: кто и что изменил, без паролей и пустых сохранений", async () => {
  const o = (await call(m1, "GET", "state")).body.db.orders[0];
  await call(m1, "POST", "order", { ...o, lines: [{ ...o.lines[0], price: 1200 }] });
  await call(m1, "POST", "order", { ...o, version: 2, lines: [{ ...o.lines[0], price: 1200 }] }); // без изменений
  assert.equal((await call(m1, "POST", "order", { ...o, status: "Выдан" })).status, 409); // отклонено: в журнал не попадает
  await call(owner, "DELETE", "order/o1?v=3");
  const log = (await call(owner, "GET", "log?order=o1")).body;
  assert.deepEqual(log.map((x) => [x.login, x.before && x.before.lines[0].price, x.after && x.after.lines[0].price]), [["owner", 1200, null], ["m1", 1000.25, 1200]]);
  assert.equal(log[0].before.client, "Клиент <1>");
  await call(owner, "POST", "client", { id: "c9", name: "Новый", cars: [] });
  await call(owner, "POST", "shop", { shop: "Другое" });
  await call(owner, "POST", "user", { login: "m1", pass: PASS + "2", masterId: "m1" });
  const all = (await call(owner, "GET", "log")).body;
  assert.deepEqual(all.map((x) => x.kind), ["user", "shop", "client", "order", "order", "user", "import"]);
  assert.ok(!JSON.stringify(all).includes(PASS));
  assert.deepEqual((await call(owner, "GET", "log?before=" + all[4].id)).body.map((x) => x.id), [all[5].id, all[6].id]);
  assert.equal((await call(owner, "GET", "log?before=x")).status, 400);
});
