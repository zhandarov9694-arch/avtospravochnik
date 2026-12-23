"use strict";
const crypto = require("node:crypto");
const scrypt = require("node:util").promisify(crypto.scrypt);

async function hashPassword(pass) {
  const salt = crypto.randomBytes(16).toString("hex");
  return salt + ":" + (await scrypt(pass, salt, 64)).toString("hex");
}
async function checkPassword(pass, stored) {
  const [salt, hash] = stored.split(":");
  return crypto.timingSafeEqual(await scrypt(pass, salt, 64), Buffer.from(hash, "hex"));
}
const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");
const newToken = () => crypto.randomBytes(32).toString("base64url");

// Создать пользователя или сменить ему пароль; старые входы при этом закрываются.
async function setUser(db, login, pass, role, masterId) {
  login = String(login || "").trim().toLowerCase();
  if (!/^[a-zа-яё0-9._@-]{2,60}$/.test(login)) throw Object.assign(new Error("Логин: от 2 символов, буквы, цифры, точка, дефис."), { status: 400 });
  if (typeof pass !== "string" || pass.length < 10 || pass.length > 200) throw Object.assign(new Error("Пароль: от 10 символов."), { status: 400 });
  // роль существующего пользователя не меняем: иначе через форму мастера можно перехватить вход владельца
  const r = await db.query(
    `WITH u AS (
       INSERT INTO users (login, pass, role, master_id) VALUES ($1, $2, $3, $4)
       ON CONFLICT (login) DO UPDATE SET pass = excluded.pass, master_id = excluded.master_id WHERE users.role = excluded.role
       RETURNING id)
     , s AS (DELETE FROM sessions WHERE user_id IN (SELECT id FROM u))
     SELECT id FROM u`, [login, await hashPassword(pass), role, masterId || null]);
  if (!r.rowCount) throw Object.assign(new Error("Этот логин уже занят."), { status: 409 });
}
module.exports = { hashPassword, checkPassword, hashToken, newToken, setUser };
