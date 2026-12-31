// node --test tools/agent.test.js
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { next, check, counts } = require("./agent.js"), merge = require("./merge-fill.js");
const car = () => ({ id: "old", make: "A", model: "B", years: "2020", engine: "", engineCode: "", fuel: "", power: "", transmission: "",
  sections: { service: { intervals: [], fluids: [{ name: "Моторное масло", volume: "4,0", spec: "", note: "" }] }, timing: { type: "", interval: "", interference: "", steps: [], note: "", images: [] },
    torque: [{ part: "Свечи", value: "25", note: "" }], adjust: [], electric: [], parts: [], faults: [], labor: [], notes: "", sources: [] } });
const base = () => ({ vehicles: [car()], dtc: [{ code: "P0300", title: "x", causes: "y" }] });
const pages = { "https://a.ru/1": "2023 мотор 2.0 затяжка 110 Нм масло 4.5 л пробег 15000 P0301 G4NJ", "https://b.ru/1": "момент 110 масло 4.5 л", "https://c.ru/1": "ничего" };
const get = async u => pages[u] || "";
const A = "https://a.ru/1", B = "https://b.ru/1";

test("моменты: два сайта, число есть на странице, разумные пределы, без запрещённых источников", async () => {
  const row = (part, value, src) => ({ part, value, src });
  const { out, bad } = await check({ cars: { old: { torque: [row("Ступица", "110 Н·м", [A, B]), row("Один", "110", [A]), row("Выдумка", "95", [A, B]), row("Много", "9000", [A, B]),
    row("Копия", "110", [A, "https://www.zr.ru/x"]), row("<b>", "110", [A, B])], labor: [{ work: "x" }] } } }, base(), get);
  assert.deepEqual(out.old.torque.map(r => r.part), ["Ступица"]);
  assert.equal(bad.length, 6);
});
test("коды: только общие, без повторов, код должен быть на странице", async () => {
  const d = (code, src = A) => ({ code, title: "t", causes: "c", src });
  const { out } = await check({ dtc: [d("P0301"), d("P0301"), d("P0300"), d("P1301"), d("P0302")] }, base(), get);
  assert.deepEqual(out.dtc.map(x => x.code), ["P0301"]);
});
test("новая машина: без масла и регламента не добавляется, полная не получает строк шаблона", async () => {
  const top = { years: "2023–", engine: "2.0", fuel: "Бензин", src: A }, iv = ["a", "b", "c"].map(item => ({ item, km: "15000", src: A }));
  const fl = [{ name: "Моторное масло", volume: "4,5", src: [A, B] }];
  assert.equal((await check({ cars: { "hyundai-mufasa": { top, intervals: iv } } }, base(), get)).out["hyundai-mufasa"], undefined);
  const { out } = await check({ cars: { "hyundai-mufasa": { top, intervals: iv, fluids: fl } } }, base(), get);
  const data = base(), f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "t-")), "f.json");
  fs.writeFileSync(f, JSON.stringify(out)); process.env.FILL = f;
  const find = id => { const v = data.vehicles.find(x => x.id === id); if (!v) throw new Error("no id"); return v; };
  assert.equal(merge(data, { get: find }), 1);
  const v = find("hyundai-mufasa");
  assert.equal(v.sections.timing.type, ""); assert.equal(v.years, "2023–"); assert.equal(v.sections.service.fluids[0].volume, "4,5");
  assert.throws(() => merge(data, { get: find }), /already exists/);
});
test("годы, мощность и код мотора должны быть на странице", async () => {
  const { out, bad } = await check({ cars: { old: { top: { years: "2023–", power: "174 л.с.", engineCode: "G4NJ (Nu)", src: A } } } }, base(), get);
  assert.deepEqual(out.old.top, { years: "2023–", engineCode: "G4NJ (Nu)" }); assert.equal(bad.length, 1);
});
test("заполненное не меняется", () => {
  const data = base(), f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "t-")), "f.json");
  fs.writeFileSync(f, JSON.stringify({ old: { top: { years: "1999" }, torque: [{ part: "Свечи", value: "99" }], fluids: [{ name: "Масло", volume: "9" }] }, dtc: [{ code: "P0300", title: "z" }] }));
  process.env.FILL = f; merge(data, { get: () => data.vehicles[0] });
  const v = data.vehicles[0];
  assert.deepEqual([v.years, v.sections.torque[0].value, v.sections.service.fluids.length, data.dtc[0].title], ["2020", "25", 1, "x"]);
});
test("очередь: что уже искали, не повторяется; числа на главной склоняются", () => {
  const d = base(), a = next(d, { cars: {}, codes: {} }), day = new Date().toISOString().slice(0, 10);
  const b = next(d, { cars: { [a.new[0].id]: day, old: day }, codes: { [a.dtc[0]]: day } });
  assert.notEqual(a.new[0].id, b.new[0].id); assert.equal(b.fill.length, 0); assert.ok(!b.dtc.includes(a.dtc[0]));
  assert.equal(counts("по ремонту на 256 автомобилей открыт; 256 автомобилей 19 марок: ж", 261, 21), "по ремонту на 261 автомобиль открыт; 261 автомобиль 21 марки: ж");
});
