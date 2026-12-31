// Ежедневный агент: что искать сегодня и единственный способ внести найденное. Инструкция — tools/agent-daily.md
//   node tools/agent.js next                 — задание на сегодня (JSON)
//   node tools/agent.js apply F.json [--dry] — проверить, внести прошедшее, отметить задание выполненным
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const root = path.join(__dirname, ".."), LOG = path.join(__dirname, "agent-log.json"), PAGE = path.join(root, "index.html");
const { cars: POPULAR, codes } = JSON.parse(fs.readFileSync(path.join(__dirname, "popular-kz.json"), "utf8"));
const TOTAL = 3, CODES = 10, AGAIN = 90; // машин в день, кодов в день, через сколько дней искать снова
const load = () => { const w = {}; new Function("window", fs.readFileSync(path.join(root, "data", "data.js"), "utf8"))(w); return w.AUTO_DATA; };
const str = x => (x == null ? "" : String(x).trim());

const GAPS = {
  years: v => v.years, power: v => v.power, engineCode: v => v.engineCode,
  intervals: v => v.sections.service.intervals.length, fluids: v => v.sections.service.fluids.some(f => f.volume),
  "timing.type": v => v.sections.timing.type, "timing.interval": v => v.sections.timing.interval, "timing.interference": v => v.sections.timing.interference,
  torque: v => v.sections.torque.length > 2, adjust: v => v.sections.adjust.length, parts: v => v.sections.parts.length, faults: v => v.sections.faults.length,
};
function next(data, log, now = Date.now()) {
  const fresh = (box, k) => box[k] && now - Date.parse(box[k]) < AGAIN * 864e5;
  const add = POPULAR.filter(c => !data.vehicles.some(v => v.id === c.id) && !fresh(log.cars, c.id)).slice(0, 1);
  const fill = data.vehicles.filter(v => v.id !== "primer-shablon" && !fresh(log.cars, v.id))
    .map(v => ({ id: v.id, make: v.make, model: v.model, years: v.years, engine: v.engine, engineCode: v.engineCode, empty: Object.keys(GAPS).filter(k => !GAPS[k](v)) }))
    .filter(v => v.empty.length).sort((a, b) => b.empty.length - a.empty.length).slice(0, TOTAL - add.length);
  return { new: add, fill, dtc: codes.split(" ").filter(c => !data.dtc.some(d => d.code === c) && !fresh(log.codes, c)).slice(0, CODES) };
}

// Перепечатки «За рулём», платные базы и сайты, проверенные раньше и отвергнутые (AGENTS.md)
const BANNED = /(^|\.)(zr\.ru|autodata[^/]*|sanderologan\.ru|hyundaibook\.ru|nissanbook\.ru|toyotaman\.ru)\/|chevyman\.ru\/lacetti|vazbook\.ru\/niva\/21214/i;
// Сайты производителей и дилеров: здесь хватает одного источника
const OFFICIAL = /(^|\.)(kia|hyundai|toyota|lexus|chevrolet|mitsubishi-motors|subaru|nissan|renault|geely|haval|haval-motor|changan|cheryinternational|chery|jac|jetour|gwm|omoda|jaecoo|byd|lada|uaz|volkswagen|skoda|mazda|bmw|audi|mercedes-benz)\.(com|ru|kz|kg|uz|by|eu|co\.uk|global)$/i;
const DTC = /^(P0|P2|P3[4-9A-F]|[BCU]0)[0-9A-F]{2,3}$/; // только общие коды: у кодов производителя (P1…) смысл зависит от марки, а поля «марка» в базе нет
const ROWS = { intervals: "item", fluids: "name", torque: "part", adjust: "param", parts: "part", faults: "symptom" };
const LIMITS = { torque: ["value", 1, 500], fluids: ["volume", 0.05, 150] };

const host = u => new URL(u).hostname.replace(/^www\./, "");
const urls = r => [...new Set((Array.isArray(r.src) ? r.src : [r.src]).map(str).filter(Boolean))];
const hosts = r => [...new Set(urls(r).map(host))].join(", ");
const digits = s => str(s).replace(/(?<![\d.,])([1-9]\d{0,2})[ ,\u00a0\u202f](?=\d{3}(?!\d))/g, "$1").replace(/(\d),(\d)/g, "$1.$2");
const first = s => (digits(s).match(/\d+(\.\d+)?/) || [])[0];
const onPage = (page, n) => new RegExp("(^|[^\\d.])" + n.replace(".", "\\.") + "(?![\\d]|\\.\\d)").test(page);

// Строка проходит, если источник открывается и число (или код) на нём есть. strict: два разных сайта или сайт производителя
async function proof(row, needle, strict, get) {
  const list = urls(row);
  if (!list.length) return "нет источника";
  const good = new Set(); let official = false;
  for (const u of list) {
    if (!/^https?:\/\/[^\s"'<>]+$/.test(u)) return "плохой адрес " + u;
    if (BANNED.test(u.replace(/^https?:\/\//, ""))) return "запрещённый источник " + host(u);
    const page = await get(u);
    if (page && (!needle || onPage(page, needle) || page.includes(needle))) { good.add(host(u)); if (OFFICIAL.test(host(u))) official = true; }
  }
  if (!good.size) return `не подтверждается источником${needle ? ": нет " + needle : ""}`;
  return strict && good.size < 2 && !official ? "нужны два независимых источника" : "";
}
const dirty = r => Object.entries(r).some(([k, v]) => k !== "src" && (typeof v === "string" ? v : JSON.stringify(v)).match(/[<>]|javascript:/i)) || JSON.stringify(r).length > 3000;

async function check(fill, data, get) {
  const out = { dtc: [] }, bad = [];
  const no = (where, why) => { bad.push(`${where}: ${why}`); return false; };
  for (const d of fill.dtc || []) {
    const code = str(d.code).toUpperCase();
    const why = !DTC.test(code) ? "не общий код OBD-II" : data.dtc.concat(out.dtc).some(x => x.code === code) ? "уже есть" : !str(d.title) || !str(d.causes) ? "нет описания или причин"
      : dirty(d) ? "разметка в тексте" : await proof(d, code, false, get);
    if (why) no(code, why); else out.dtc.push({ code, title: str(d.title), causes: str(d.causes) });
  }
  for (const [id, f] of Object.entries(fill.cars || {})) {
    const old = data.vehicles.find(v => v.id === id), plan = POPULAR.find(c => c.id === id);
    if (!old && !plan) { no(id, "нет ни в базе, ни в popular-kz.json"); continue; }
    const c = {}, used = new Set(), keep = r => urls(r).forEach(u => used.add(u));
    for (const k of Object.keys(f)) if (!ROWS[k] && !["top", "timing"].includes(k)) no(`${id}/${k}`, "такого раздела агент не заполняет");
    if (f.top) {
      for (const [k, x] of Object.entries(f.top)) {
        if (k === "src" || !str(x)) continue;
        // код мотора — целиком, у остального первое число: иначе «174 л.с.» пройдёт со страницы, где его нет
        const why = dirty({ [k]: x }) ? "разметка в тексте" : await proof(f.top, k === "engineCode" ? str(x).split(/[\s,/(]/)[0] : k === "transmission" ? "" : first(x) || "", false, get);
        if (why) no(`${id}/top/${k}`, why); else { (c.top = c.top || {})[k] = x; keep(f.top); }
      }
    }
    for (const [sec, key] of Object.entries(ROWS)) for (const r of f[sec] || []) {
      const where = `${id}/${sec}/${str(r[key])}`, lim = LIMITS[sec], val = lim ? str(r[lim[0]]) : sec === "adjust" ? str(r.value) : sec === "intervals" ? str(r.km) : "";
      const n = first(val);
      const why = !str(r[key]) ? "нет названия" : dirty(r) ? "разметка в тексте"
        : lim && !n ? "нет числа" : lim && (+n < lim[1] || +n > lim[2]) ? "число вне разумных пределов"
        : sec === "intervals" && !/^(\d{4,6})?$/.test(val) ? "km — только число, без пробелов"
        : await proof(r, sec === "parts" ? str(r.oem) : n, !!lim || sec === "adjust", get);
      if (why) { no(where, why); continue; }
      (c[sec] = c[sec] || []).push({ ...r, note: [str(r.note), "источник: " + hosts(r)].filter(Boolean).join("; ") });
      keep(r);
    }
    if (f.timing) {
      const why = dirty(f.timing) ? "разметка в тексте" : !/^(цепь|ремень)/i.test(str(f.timing.type)) ? "тип — «Цепь» или «Ремень»" : await proof(f.timing, first(f.timing.interval) || "", true, get);
      if (why) no(id + "/timing", why);
      else { c.timing = { ...f.timing, steps: [], note: [str(f.timing.note), "источник: " + hosts(f.timing)].filter(Boolean).join("; ") }; keep(f.timing); }
    }
    if (!old) {
      const t = c.top || {};
      const miss = ["years", "engine", "fuel"].filter(k => !str(t[k]));
      if (!(c.fluids || []).some(r => /масл/i.test(r.name) && /мотор|двигател/i.test(r.name))) miss.push("объём моторного масла");
      if ((c.intervals || []).length < 3) miss.push("три строки регламента ТО");
      if (miss.length) { no(id, "новая машина не добавлена, не хватает: " + miss.join(", ")); continue; }
      c.new = { make: plan.make, model: plan.model, engine: t.engine, fuel: t.fuel };
    }
    if (!Object.keys(c).length) continue;
    c.sources = [...used].map(u => ({ title: host(u), page: u, note: "" }));
    out[id] = c;
  }
  return { out, bad };
}

const cache = new Map();
function getPage(u) { // текст страницы или "" — не открылась
  if (!cache.has(u)) cache.set(u, (async () => {
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "ru,en" }, signal: AbortSignal.timeout(20000) });
      if (!r.ok || !/text|html|json/.test(r.headers.get("content-type") || "")) return "";
      return digits((await r.text()).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, "\n").replace(/&nbsp;|&#160;/g, " "));
    } catch { return ""; }
  })());
  return cache.get(u);
}
const plural = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many;
function counts(html, n, makes) { // числа на главной
  const cars = `${n} ${plural(n, "автомобиль", "автомобиля", "автомобилей")}`;
  return html.replace(/по ремонту на \d+ автомобил\S+/, "по ремонту на " + cars).replace(/\d+ автомобил\S+ \d+ мар\S+:/, `${cars} ${makes} ${plural(makes, "марки", "марок", "марок")}:`);
}

async function main([cmd, file, flag]) {
  const data = load(), log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : { cars: {}, codes: {} };
  const task = next(data, log);
  if (cmd === "next") return console.log(JSON.stringify(task, null, 1));
  if (cmd !== "apply" || !file) throw new Error("next | apply F.json [--dry]");
  const { out, bad } = await check(JSON.parse(fs.readFileSync(file, "utf8")), data, getPage);
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "agent-")), "fill.json");
  fs.writeFileSync(tmp, JSON.stringify(out));
  execFileSync("node", ["tools/apply-patch.js", "tools/merge-fill.js"].concat(flag === "--dry" ? "--dry" : []), { cwd: root, env: { ...process.env, FILL: tmp }, stdio: "inherit" });
  const { dtc, ...cars } = out;
  console.log(`${flag === "--dry" ? "Пройдёт" : "Внесено"}: новых машин ${Object.values(cars).filter(c => c.new).length}, дополнено ${Object.values(cars).filter(c => !c.new).length}, кодов ${dtc.length}`);
  if (bad.length) console.log("Отклонено:\n- " + bad.join("\n- "));
  if (flag === "--dry") return;
  const day = new Date().toLocaleDateString("sv-SE");
  for (const c of task.new.concat(task.fill)) log.cars[c.id] = day;
  for (const c of task.dtc) log.codes[c] = day;
  fs.writeFileSync(LOG, JSON.stringify(log, null, 1) + "\n");
  const all = load().vehicles.filter(v => v.id !== "primer-shablon");
  fs.writeFileSync(PAGE, counts(fs.readFileSync(PAGE, "utf8"), all.length, new Set(all.map(v => v.make)).size));
}
module.exports = { next, check, counts };
if (require.main === module) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
