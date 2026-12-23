// Создать владельца или сменить ему пароль: node user.js <логин>. Пароль вводится с клавиатуры и не показывается.
"use strict";
const readline = require("node:readline");
const { Writable } = require("node:stream");
const { Pool } = require("pg");
const { setUser } = require("./auth");

const login = process.argv[2];
if (!login || !process.stdin.isTTY) { console.error("Запуск в терминале: node user.js <логин>"); process.exit(1); }
const rl = readline.createInterface({ input: process.stdin, output: new Writable({ write: (c, e, cb) => cb() }), terminal: true });
const ask = (q) => new Promise((ok) => { process.stdout.write(q); rl.question("", (a) => { process.stdout.write("\n"); ok(a); }); });
(async () => {
  const pass = await ask("Пароль (от 10 символов): ");
  if (pass !== await ask("Ещё раз: ")) throw new Error("Пароли не совпали.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await setUser(pool, login, pass, "owner");
  await pool.end();
  console.log("Готово: владелец " + login);
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => rl.close());
