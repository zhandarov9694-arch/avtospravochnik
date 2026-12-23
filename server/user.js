// Завести автосервис и вход его руководителю: node user.js <логин> "Название". Сменить руководителю пароль: node user.js <логин>.
// Пароль вводится с клавиатуры и не показывается.
"use strict";
const readline = require("node:readline");
const { Writable } = require("node:stream");
const { Pool } = require("pg");
const { setUser, addShop } = require("./auth");

const login = (process.argv[2] || "").trim().toLowerCase(), shop = (process.argv[3] || "").trim();
if (!login || !process.stdin.isTTY) { console.error('Запуск в терминале: node user.js <логин> "Название нового автосервиса" или node user.js <логин>, чтобы сменить пароль'); process.exit(1); }
const rl = readline.createInterface({ input: process.stdin, output: new Writable({ write: (c, e, cb) => cb() }), terminal: true });
const ask = (q) => new Promise((ok) => { process.stdout.write(q); rl.question("", (a) => { process.stdout.write("\n"); ok(a); }); });
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const u = (await pool.query("SELECT shop_id FROM users WHERE login = $1 AND role = 'owner'", [login])).rows[0];
  if (shop && u) throw new Error("Логин занят. Для нового автосервиса нужен другой, для смены пароля название не указывайте.");
  if (!shop && !u) throw new Error("Нет руководителя с таким логином. Для нового автосервиса добавьте название в кавычках.");
  const pass = await ask("Пароль (от 10 символов): ");
  if (pass !== await ask("Ещё раз: ")) throw new Error("Пароли не совпали.");
  if (shop) await addShop(pool, shop, login, pass); else await setUser(pool, { login, pass, role: "owner", shopId: u.shop_id });
  console.log("Готово: руководитель " + login);
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => process.exit());
