import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut }
  from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

const $ = (id) => document.getElementById(id);
const number = (n) => n.toLocaleString("fr-FR");
const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const STEPS = {
  sign_up: "Inscription",
  fighter_added: "Combattant ajouté",
  opponent_search: "Recherche d'adversaire",
  proposal_sent: "Proposition envoyée",
};

const auth = getAuth(initializeApp(await (await fetch("config")).json()));

/** Élément DOM ; les textes passent par `textContent`, jamais par du HTML. */
function el(tag, attrs = {}, ...children) {
  const svg = ["svg", "rect", "line", "text"].includes(tag);
  const node = svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

function tooltip(node, text) {
  node.addEventListener("pointermove", (e) => {
    Object.assign($("tooltip"), { hidden: false, textContent: text });
    $("tooltip").style.left = `${Math.min(e.clientX + 12, innerWidth - 180)}px`;
    $("tooltip").style.top = `${e.clientY - 36}px`;
  });
  node.addEventListener("pointerleave", () => ($("tooltip").hidden = true));
}

/** Barres par jour, un seul axe. */
function columns(rows, key, unit) {
  const W = 840, H = 180, left = 44, bottom = 22;
  const max = Math.max(1, ...rows.map((r) => r[key]));
  const top = Math.ceil(max / 4) * 4;
  const slot = (W - left) / Math.max(1, rows.length);
  const y = (v) => (H - bottom) * (1 - v / top) + 8;
  const svg = el("svg", { viewBox: `0 0 ${W} ${H + 8}`, role: "img", "aria-label": `${unit} par jour` });
  for (const v of [0, top / 2, top]) {
    svg.append(el("line", { class: "grid", x1: left, x2: W, y1: y(v), y2: y(v) }), el("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, number(v)));
  }
  rows.forEach((row, i) => {
    const x = left + i * slot, w = Math.min(24, Math.max(2, slot - 2)), h = y(0) - y(row[key]);
    const bar = el("rect", { class: "bar", x: x + (slot - w) / 2, y: y(row[key]), width: w, height: h, rx: Math.min(4, w / 2, h / 2) });
    const hit = el("rect", { class: "hit", x, y: 0, width: slot, height: H - bottom + 8 });
    tooltip(hit, `${day(row.date)} : ${number(row[key])} ${unit.toLowerCase()}`);
    svg.append(bar, hit);
    if (i % Math.ceil(rows.length / 6) === 0) svg.append(el("text", { x: x + slot / 2, y: H + 4, "text-anchor": "middle" }, day(row.date)));
  });
  return svg;
}

function table(headers, rows) {
  if (!rows.length) return el("p", { class: "note" }, "Aucune donnée sur la période.");
  return el("table", {},
    el("thead", {}, el("tr", {}, ...headers.map((h) => el("th", {}, h)))),
    el("tbody", {}, ...rows.map((cells) => el("tr", {}, ...cells.map((c) => el("td", {}, c))))));
}

function funnel(steps) {
  const first = Math.max(1, steps[0].users);
  return el("div", {}, ...steps.map(({ step, users }) => {
    const bar = el("i");
    bar.style.width = `${(users / first) * 100}%`;
    return el("div", { class: "row" }, el("span", {}, STEPS[step] ?? step), el("div", { class: "track" }, bar),
      el("span", {}, `${number(users)} (${Math.round((users / first) * 100)} %)`));
  }));
}

/** Complète les jours sans événement avec des zéros, du premier jour reçu au dernier. */
function fill(rows) {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const out = [];
  for (let d = new Date(`${rows[0]?.date}T12:00:00Z`); rows.length && out.length < 100; d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    out.push(byDate.get(date) ?? { date, users: 0, views: 0 });
    if (date >= rows.at(-1).date) break;
  }
  return out;
}

function message(text) {
  $("message").textContent = text;
  $("message").hidden = !text;
}

let request = 0;

async function load() {
  const current = ++request;
  message("Chargement…");
  $("report").hidden = true;
  const response = await fetch(`api/stats?days=${$("days").value}`, {
    headers: { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
  }).catch(() => null);
  if (current !== request) return; // la période a changé entre-temps
  if (!response?.ok) {
    const errors = { 403: "Ce compte n'est pas autorisé.", 404: "Aucune donnée : l'export BigQuery n'est pas encore arrivé (jusqu'à 24 h)." };
    message(errors[response?.status] ?? "Lecture impossible. Réessaie dans un instant.");
    return;
  }
  const stats = await response.json();
  const daily = fill(stats.daily);
  message("");
  $("report").hidden = false;
  $("users").textContent = number(stats.totals.users);
  $("views").textContent = number(stats.totals.views);
  $("daily-users").replaceChildren(columns(daily, "users", "Visiteurs"));
  $("daily-views").replaceChildren(columns(daily, "views", "Pages vues"));
  $("funnel").replaceChildren(funnel(stats.funnel));
  $("events").replaceChildren(table(["Événement", "Nombre", "Personnes"], stats.events.map((e) => [e.name, number(e.count), number(e.users)])));
  $("pages").replaceChildren(table(["Page", "Vues"], stats.pages.map((p) => [p.path ?? "?", number(p.views)])));
  $("daily-table").replaceChildren(table(["Jour", "Visiteurs", "Pages vues"], daily.map((r) => [day(r.date), number(r.users), number(r.views)])));
}

$("signin").addEventListener("click", () => signInWithPopup(auth, new GoogleAuthProvider()).catch(() => message("Connexion annulée ou impossible.")));
$("signout").addEventListener("click", () => signOut(auth));
$("days").addEventListener("change", load);
onAuthStateChanged(auth, (user) => {
  $("signin").hidden = !!user;
  $("signout").hidden = !user;
  if (user) void load();
  else {
    $("report").hidden = true;
    message("Réservé à l'équipe.");
  }
});
