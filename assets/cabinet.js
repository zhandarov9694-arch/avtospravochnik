/* Кабинет автосервиса: клиенты, заказ-наряды, расходы, отчёты. Данные только в localStorage. */
(function () {
  "use strict";
  var KEY = "sto-cabinet-v1";
  var STATUSES = ["Новый", "В работе", "Готов", "Выдан"];
  var db = load();
  var tab = "orders";
  var app = document.getElementById("app");

  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.orders) return d; } catch (e) {}
    return { seq: 0, clients: [], orders: [], expenses: [] };
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return Math.round(n || 0).toLocaleString("ru-RU") + " ₸"; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function orderTotal(o) { return o.lines.reduce(function (s, l) { return s + l.qty * l.price; }, 0); }
  function client(id) { return db.clients.filter(function (c) { return c.id === id; })[0]; }
  function cname(id) { var c = client(id); return c ? c.name : "—"; }
  function $(id) { return document.getElementById(id); }

  function render() {
    var tabs = [["orders", "Заказ-наряды"], ["clients", "Клиенты"], ["expenses", "Расходы"], ["reports", "Отчёты"], ["data", "Данные"]];
    app.innerHTML = '<div class="tabs">' + tabs.map(function (t) {
      return '<button data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : "") + ">" + t[1] + "</button>";
    }).join("") + '</div><div id="view"></div>';
    app.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    ({ orders: viewOrders, clients: viewClients, expenses: viewExpenses, reports: viewReports, data: viewData })[tab]();
  }

  /* ---------- Клиенты ---------- */
  function viewClients() {
    var rows = db.clients.map(function (c) {
      var os = db.orders.filter(function (o) { return o.clientId === c.id; });
      var sum = os.reduce(function (s, o) { return s + orderTotal(o); }, 0);
      var debt = os.reduce(function (s, o) { return s + orderTotal(o) - o.paid; }, 0);
      return "<tr><td>" + esc(c.name) + "</td><td>" + esc(c.phone) + "</td><td>" + esc(c.note) + "</td><td class='n'>" + os.length +
        "</td><td class='n'>" + money(sum) + "</td><td class='n" + (debt > 0 ? " debt" : "") + "'>" + money(debt) +
        "</td><td><button class='cab-btn ghost sm' data-del='" + c.id + "'>✕</button></td></tr>";
    }).join("");
    $("view").innerHTML = '<div class="cab-card"><h2>Новый клиент</h2><form id="f" class="cab-form">' +
      '<label>Имя<input name="name" required></label><label>Телефон<input name="phone"></label>' +
      '<label>Заметка<input name="note" placeholder="авто, особенности"></label></form><button class="cab-btn" form="f">Добавить</button></div>' +
      '<div class="cab-card"><h2>Клиенты</h2><table class="cab-table"><tr><th>Имя</th><th>Телефон</th><th>Заметка</th><th class="n">Заказов</th><th class="n">Сумма</th><th class="n">Долг</th><th></th></tr>' +
      (rows || '<tr><td colspan="7">Пока пусто</td></tr>') + "</table></div>";
    $("f").onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      db.clients.push({ id: uid(), name: f.name.value.trim(), phone: f.phone.value.trim(), note: f.note.value.trim() });
      save(); render();
    };
    $("view").querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () {
        if (db.orders.some(function (o) { return o.clientId === b.dataset.del; })) return alert("Нельзя удалить: у клиента есть заказ-наряды.");
        if (!confirm("Удалить клиента?")) return;
        db.clients = db.clients.filter(function (c) { return c.id !== b.dataset.del; });
        save(); render();
      };
    });
  }

  /* ---------- Заказ-наряды ---------- */
  function lineHtml(l) {
    l = l || { type: "Работа", name: "", qty: 1, price: 0 };
    return '<div class="line"><select name="type"><option' + (l.type === "Работа" ? " selected" : "") + ">Работа</option><option" + (l.type === "Запчасть" ? " selected" : "") + ">Запчасть</option></select>" +
      '<input name="name" placeholder="Наименование" value="' + esc(l.name) + '" required><input name="qty" type="number" min="0" step="any" value="' + l.qty + '" required>' +
      '<input name="price" type="number" min="0" step="any" value="' + l.price + '" required><button type="button" class="cab-btn ghost sm" data-rm>✕</button></div>';
  }
  function readLines() {
    return Array.prototype.map.call(document.querySelectorAll(".line"), function (r) {
      return { type: r.querySelector("[name=type]").value, name: r.querySelector("[name=name]").value.trim(),
        qty: +r.querySelector("[name=qty]").value, price: +r.querySelector("[name=price]").value };
    });
  }
  function bindLines() {
    $("view").querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { b.parentNode.remove(); calc(); }; });
    $("view").querySelectorAll(".line input").forEach(function (i) { i.oninput = calc; });
  }
  function calc() {
    $("sum").textContent = "Итого: " + money(readLines().reduce(function (s, l) { return s + l.qty * l.price; }, 0));
  }

  function viewOrders(editId) {
    var o = editId && db.orders.filter(function (x) { return x.id === editId; })[0];
    var opts = db.clients.map(function (c) { return '<option value="' + c.id + '"' + (o && o.clientId === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("");
    var rows = db.orders.slice().reverse().map(function (x) {
      var t = orderTotal(x), d = t - x.paid;
      return "<tr><td>№" + x.num + "</td><td>" + esc(x.date) + "</td><td>" + esc(cname(x.clientId)) + "</td><td>" + esc(x.car) + "</td><td>" + esc(x.status) +
        "</td><td class='n'>" + money(t) + "</td><td class='n" + (d > 0 ? " debt" : "") + "'>" + money(d) +
        "</td><td><button class='cab-btn ghost sm' data-edit='" + x.id + "'>✎</button> <button class='cab-btn ghost sm' data-del='" + x.id + "'>✕</button></td></tr>";
    }).join("");
    $("view").innerHTML = '<div class="cab-card"><h2>' + (o ? "Заказ-наряд №" + o.num : "Новый заказ-наряд") + "</h2>" +
      (db.clients.length ? "" : "<p>Сначала добавьте клиента на вкладке «Клиенты».</p>") +
      '<form id="f"><div class="cab-form"><label>Дата<input name="date" type="date" required value="' + (o ? o.date : today()) + '"></label>' +
      '<label>Клиент<select name="clientId" required>' + opts + '</select></label>' +
      '<label>Авто / госномер<input name="car" value="' + esc(o ? o.car : "") + '"></label>' +
      '<label>Статус<select name="status">' + STATUSES.map(function (s) { return "<option" + (o && o.status === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
      '<label>Оплачено, ₸<input name="paid" type="number" min="0" step="any" value="' + (o ? o.paid : 0) + '"></label></div>' +
      '<div id="lines">' + (o ? o.lines : [null]).map(lineHtml).join("") + '</div>' +
      '<button type="button" class="cab-btn ghost" id="add">+ Строка</button><div class="cab-total" id="sum"></div>' +
      '<button class="cab-btn">' + (o ? "Сохранить" : "Создать") + "</button> " + (o ? '<button type="button" class="cab-btn ghost" id="cancel">Отмена</button>' : "") +
      '</form></div><div class="cab-card"><h2>Заказ-наряды</h2><table class="cab-table"><tr><th>№</th><th>Дата</th><th>Клиент</th><th>Авто</th><th>Статус</th><th class="n">Сумма</th><th class="n">Долг</th><th></th></tr>' +
      (rows || '<tr><td colspan="8">Пока пусто</td></tr>') + "</table></div>";
    bindLines(); calc();
    $("add").onclick = function () { $("lines").insertAdjacentHTML("beforeend", lineHtml()); bindLines(); };
    if ($("cancel")) $("cancel").onclick = function () { viewOrders(); };
    $("f").onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      if (!f.clientId.value) return alert("Выберите клиента.");
      var data = { date: f.date.value, clientId: f.clientId.value, car: f.car.value.trim(), status: f.status.value, paid: +f.paid.value, lines: readLines() };
      if (o) Object.assign(o, data); else { data.id = uid(); data.num = ++db.seq; db.orders.push(data); }
      save(); render();
    };
    $("view").querySelectorAll("[data-edit]").forEach(function (b) { b.onclick = function () { viewOrders(b.dataset.edit); window.scrollTo(0, 0); }; });
    $("view").querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () {
        if (!confirm("Удалить заказ-наряд?")) return;
        db.orders = db.orders.filter(function (x) { return x.id !== b.dataset.del; });
        save(); render();
      };
    });
  }

  /* ---------- Расходы ---------- */
  function viewExpenses() {
    var rows = db.expenses.slice().reverse().map(function (x) {
      return "<tr><td>" + esc(x.date) + "</td><td>" + esc(x.title) + "</td><td class='n'>" + money(x.amount) + "</td><td><button class='cab-btn ghost sm' data-del='" + x.id + "'>✕</button></td></tr>";
    }).join("");
    $("view").innerHTML = '<div class="cab-card"><h2>Новый расход</h2><form id="f" class="cab-form"><label>Дата<input name="date" type="date" required value="' + today() + '"></label>' +
      '<label>На что (аренда, запчасти, зарплата…)<input name="title" required></label><label>Сумма, ₸<input name="amount" type="number" min="0" step="any" required></label></form>' +
      '<button class="cab-btn" form="f">Добавить</button></div><div class="cab-card"><h2>Расходы</h2><table class="cab-table"><tr><th>Дата</th><th>На что</th><th class="n">Сумма</th><th></th></tr>' +
      (rows || '<tr><td colspan="4">Пока пусто</td></tr>') + "</table></div>";
    $("f").onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      db.expenses.push({ id: uid(), date: f.date.value, title: f.title.value.trim(), amount: +f.amount.value });
      save(); render();
    };
    $("view").querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () { db.expenses = db.expenses.filter(function (x) { return x.id !== b.dataset.del; }); save(); render(); };
    });
  }

  /* ---------- Отчёты ---------- */
  function viewReports() {
    var months = {};
    function m(d) { return months[d.slice(0, 7)] || (months[d.slice(0, 7)] = { rev: 0, paid: 0, exp: 0, n: 0 }); }
    db.orders.forEach(function (o) { var r = m(o.date); r.rev += orderTotal(o); r.paid += o.paid; r.n++; });
    db.expenses.forEach(function (x) { m(x.date).exp += x.amount; });
    var keys = Object.keys(months).sort().reverse();
    var tot = keys.reduce(function (t, k) { var r = months[k]; t.rev += r.rev; t.paid += r.paid; t.exp += r.exp; return t; }, { rev: 0, paid: 0, exp: 0 });
    $("view").innerHTML = '<div class="stat"><div>Выручка<b>' + money(tot.rev) + "</b></div><div>Получено<b>" + money(tot.paid) + '</b></div><div>Долги клиентов<b class="debt">' +
      money(tot.rev - tot.paid) + "</b></div><div>Расходы<b>" + money(tot.exp) + "</b></div><div>Прибыль (получено − расходы)<b>" + money(tot.paid - tot.exp) + "</b></div></div>" +
      '<div class="cab-card"><h2>По месяцам</h2><table class="cab-table"><tr><th>Месяц</th><th class="n">Заказов</th><th class="n">Выручка</th><th class="n">Получено</th><th class="n">Расходы</th><th class="n">Прибыль</th></tr>' +
      (keys.map(function (k) { var r = months[k]; return "<tr><td>" + k + "</td><td class='n'>" + r.n + "</td><td class='n'>" + money(r.rev) + "</td><td class='n'>" + money(r.paid) + "</td><td class='n'>" + money(r.exp) + "</td><td class='n'>" + money(r.paid - r.exp) + "</td></tr>"; }).join("") ||
        '<tr><td colspan="6">Нет данных</td></tr>') + "</table></div>";
  }

  /* ---------- Резервная копия ---------- */
  function viewData() {
    $("view").innerHTML = '<div class="cab-card"><h2>Резервная копия</h2><p>Данные живут только в этом браузере. Если очистить браузер, они пропадут, поэтому регулярно скачивайте копию.</p>' +
      '<button class="cab-btn" id="exp">Скачать JSON</button> <label class="cab-btn ghost" style="display:inline-block">Загрузить из файла<input id="imp" type="file" accept=".json" hidden></label></div>';
    $("exp").onclick = function () {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: "application/json" }));
      a.download = "sto-cabinet-" + today() + ".json"; a.click();
    };
    $("imp").onchange = function (e) {
      var r = new FileReader();
      r.onload = function () {
        try {
          var d = JSON.parse(r.result);
          if (!d.orders || !d.clients || !d.expenses) throw 0;
          if (!confirm("Заменить текущие данные данными из файла?")) return;
          db = d; save(); render();
        } catch (x) { alert("Файл не похож на копию кабинета."); }
      };
      r.readAsText(e.target.files[0]);
    };
  }

  render();
})();
