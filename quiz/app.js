// Das Handy, das das Spiel erstellt, ist der "Server": Es kennt die Lösungen und zählt die Punkte.
// Die Nachrichten laufen über einen öffentlichen, kostenlosen MQTT-Server.
const BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081/mqtt"
];
const ASK = 20000;
const SYMBOLS = ["★", "●", "♥", "☾"];
const FACES = ["🦊", "🐼", "🐸", "🦁", "🐧", "🐙", "🦄", "🐵", "🐶", "🐱"];
const COLORS = ["#e8590c", "#c2255c", "#7048e8", "#1971c2", "#0c8599", "#2f9e44"];
const EXTRAS = ["", "👑", "🎩", "🎀", "⭐", "🎅"];
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
const read = key => { try { return JSON.parse(sessionStorage.getItem(key) || localStorage.getItem(key)); } catch { return null; } };
const write = (store, key, value) => { try { window[store].setItem(key, JSON.stringify(value)); } catch {} };
const status = text => { $("status").textContent = text; };

let client, room = params.get("r"), broker = Number(params.get("b")) || 0;
let host = null;              // nur beim Spielleiter (er spielt nicht mit)
let me = null;                // nur beim Mitspieler
let view = null, choice = null, lastSeen = 0, deadline = 0, drawn = "";
const topic = name => "familienquiz/v1/" + room + "/" + name;

function connect(index, onFail) {
  const c = mqtt.connect(BROKERS[index], {connectTimeout: 7000, reconnectPeriod: 1500});
  let ok = false;
  const giveUp = onFail && setTimeout(() => { if (!ok) { c.end(true); onFail(); } }, 8000);
  c.on("connect", () => {
    ok = true; clearTimeout(giveUp); client = c; status("");
    c.subscribe(topic(host ? "up" : "state"), {qos: 1});
    if (host) publish();
  });
  c.on("reconnect", () => { if (ok) status("Verbindung wird wiederhergestellt …"); });
  c.on("message", (_, payload) => {
    let data; try { data = JSON.parse(payload.toString()); } catch { return; }
    if (host) fromPlayer(data); else fromHost(data);
  });
}
const send = (name, data, retain) => client && client.publish(topic(name), JSON.stringify(data), {qos: 1, retain: !!retain});

// ---------- Spielleiter ----------
function publicState() {
  const item = QUESTIONS[host.q];
  const ids = Object.keys(host.players);
  return {
    phase: host.phase, q: host.q, total: QUESTIONS.length,
    text: host.phase === "lobby" ? "" : item.q,
    a: host.phase === "lobby" ? [] : item.a,
    c: host.phase === "reveal" ? item.c : null,
    left: host.phase === "ask" ? Math.max(0, host.until - Date.now()) : 0,
    answered: ids.filter(id => host.answers[id]),
    players: ids.map(id => [id, host.players[id].name, host.players[id].score, host.players[id].gain, host.players[id].av])
  };
}
function publish() {
  if (!client) return;          // erst wenn feststeht, welcher Server benutzt wird
  write("sessionStorage", "fq-host", {room, broker, host});
  const s = publicState();
  send("state", s, true);
  render(s);
}
function addPlayer(id, name, av) {
  if (Object.hasOwn(host.players, id) || Object.keys(host.players).length >= 30) return false;
  host.players[id] = {name, score: 0, gain: 0, av: cleanAvatar(av)};
  return true;
}
function answer(id, q, i) {
  if (host.phase !== "ask" || q !== host.q || Date.now() > host.until) return;
  if (!Object.hasOwn(host.players, id) || host.answers[id] || ![0, 1, 2, 3].includes(i)) return;
  host.answers[id] = {i, ms: ASK - (host.until - Date.now())};
  if (Object.keys(host.players).every(p => host.answers[p])) reveal(); else publish();
}
function fromPlayer(m) {
  if (!m || typeof m.id !== "string" || !/^p-[a-z0-9]{8}$/.test(m.id)) return;
  if (m.t === "join" && typeof m.name === "string") { if (addPlayer(m.id, m.name.slice(0, 20), m.av)) publish(); }
  if (m.t === "answer") answer(m.id, m.q, m.i);
}
function ask(q) {
  host.q = q; host.phase = "ask"; host.answers = {}; host.until = Date.now() + ASK;
  Object.values(host.players).forEach(p => p.gain = 0);
  publish();
}
function reveal() {
  host.phase = "reveal";
  for (const [id, a] of Object.entries(host.answers)) {
    const p = host.players[id];
    if (a.i === QUESTIONS[host.q].c) { p.gain = Math.round(1000 - 500 * a.ms / ASK); p.score += p.gain; }
  }
  publish();
}
function runHost() {
  setInterval(() => {
    if (host.phase === "ask" && Date.now() >= host.until) reveal(); else publish();
  }, 1000);
  try { navigator.wakeLock?.request("screen").catch(() => {}); } catch {}
}
function createGame(index) {
  if (index >= BROKERS.length) { status("Keine Verbindung möglich. Bitte Internet prüfen und neu laden."); $("newgame").disabled = false; return; }
  broker = index;
  connect(index, () => createGame(index + 1));
}
$("newgame").onclick = () => {
  $("newgame").disabled = true; status("Verbinde …");
  room = random(8);
  host = {phase: "lobby", q: 0, players: {}, answers: {}, until: 0};
  runHost(); createGame(0);
};
$("startbtn").onclick = () => ask(0);
$("next").onclick = () => {
  if (host.phase !== "reveal") return;
  if (host.q + 1 < QUESTIONS.length) ask(host.q + 1); else { host.phase = "end"; publish(); }
};

// ---------- Mitspieler ----------
function fromHost(s) {
  if (!s || !Array.isArray(s.players)) return;
  lastSeen = Date.now(); status("");
  render(s);
  if (!me?.name) return;
  if (!s.players.some(p => p[0] === me.id)) send("up", {t: "join", id: me.id, name: me.name, av: me.av});
  else if (s.phase === "ask" && choice?.q === s.q && !s.answered.includes(me.id)) send("up", {t: "answer", id: me.id, q: s.q, i: choice.i});
}
$("joinbtn").onclick = () => {
  const name = $("name").value.trim();
  if (!name) { $("name").focus(); return; }
  me.name = name; write("localStorage", "fq-" + room, me);
  if (view) { render(view); send("up", {t: "join", id: me.id, name, av: me.av}); }
};

// ---------- Avatar ----------
function cleanAvatar(av) {
  return [FACES, COLORS, EXTRAS].map((list, i) => Array.isArray(av) && Number.isInteger(av[i]) && av[i] >= 0 && av[i] < list.length ? av[i] : 0);
}
function avatar(av) {
  const [f, c, e] = cleanAvatar(av);
  const el = Object.assign(document.createElement("span"), {className: "av", textContent: FACES[f]});
  el.style.background = COLORS[c];
  if (EXTRAS[e]) el.append(Object.assign(document.createElement("i"), {textContent: EXTRAS[e]}));
  return el;
}
function editor() {
  $("preview").replaceChildren(avatar(me.av));
  [["faces", FACES], ["colors", COLORS], ["extras", EXTRAS]].forEach(([id, list], part) => {
    $(id).replaceChildren(...list.map((item, i) => {
      const b = document.createElement("button");
      b.type = "button";
      if (id === "colors") { b.style.background = item; b.setAttribute("aria-label", "Farbe " + (i + 1)); }
      else b.textContent = item || "✕";
      b.setAttribute("aria-pressed", me.av[part] === i);
      b.onclick = () => { me.av[part] = i; write("localStorage", "fq-" + room, me); editor(); };
      return b;
    }));
  });
}

// ---------- Anzeige ----------
const ranking = players => [...players].sort((a, b) => b[2] - a[2]);
// Persönliche Rückmeldung nach jeder Frage: Platz, Abstand und ein Tipp.
function feedback(s, mine, chosen) {
  const ranked = ranking(s.players);
  const place = ranked.findIndex(p => p[2] === mine[2]) + 1;
  const ahead = ranked.filter(p => p[2] > mine[2]).pop();
  const gain = mine[3];
  const lines = [
    gain ? "Richtig! +" + gain + " Punkte" : chosen === null && !s.answered.includes(me.id) ? "Zeit abgelaufen." : "Leider falsch.",
    "Du bist auf Platz " + place + " von " + s.players.length + ".",
    ahead ? "Noch " + (ahead[2] - mine[2]) + " Punkte bis " + ahead[1] + "."
          : ranked.some(p => p !== mine && p[0] !== mine[0] && p[2] === mine[2]) ? "Gleichstand an der Spitze!" : "Du führst!"
  ];
  if (s.phase === "reveal") lines.push(!gain ? "Tipp: Lies alle vier Antworten. Die nächste Frage bringt bis zu 1000 Punkte!"
    : gain < 850 ? "Tipp: Antworte schneller, dann gibt es mehr Punkte." : "Stark und schnell, weiter so!");
  return lines;
}
const paragraph = (text, className) => Object.assign(document.createElement("p"), {textContent: text, className: className || ""});
function pick(i) {
  choice = {q: view.q, i};
  send("up", {t: "answer", id: me.id, q: view.q, i});
  render(view);
}
function render(s) {
  view = s;
  const joined = !!host || !!me?.name;
  deadline = Date.now() + s.left;
  $("create").hidden = true;
  $("join").hidden = joined || s.phase === "end";
  $("lobby").hidden = !(joined && s.phase === "lobby");
  $("game").hidden = !(joined && (s.phase === "ask" || s.phase === "reveal"));
  $("title").hidden = s.phase === "ask" || s.phase === "reveal";
  if (s.phase === "end") $("title").textContent = "Siegerehrung 🏆";
  $("next").hidden = !(host && s.phase === "reveal");
  $("next").textContent = s.q + 1 < s.total ? "Nächste Frage" : "Siegerehrung";

  if (s.phase === "lobby") {
    $("share").hidden = !host;
    $("startbtn").hidden = !host;
    $("startbtn").disabled = !s.players.length;
    $("wait").hidden = !!host;
    $("count").textContent = s.players.length + " Mitspieler";
    $("names").replaceChildren(...s.players.map(p => { const b = document.createElement("b"); b.append(avatar(p[4]), p[1]); return b; }));
    if (host && !$("url").textContent) {
      const link = location.origin + location.pathname + "?r=" + room + "&b=" + broker;
      $("url").textContent = link;
      const qr = qrcode(0, "M"); qr.addData(link); qr.make(); $("qr").innerHTML = qr.createSvgTag(5, 0);
    }
  }

  const mine = me && s.players.find(p => p[0] === me.id);
  const answered = !!mine && s.answered.includes(me.id);
  const chosen = choice?.q === s.q ? choice.i : null;
  if (s.phase === "ask" || s.phase === "reveal") {
    $("num").textContent = "Frage " + (s.q + 1) + " von " + s.total;
    $("score").textContent = mine ? mine[2] + " Punkte" : "Spielleiter";
    $("q").textContent = s.text;
    const reveals = s.phase === "reveal" && !host;   // am Fernseher wird die Lösung nie gezeigt
    const key = [s.q, s.phase, chosen, answered, !!mine].join();
    if (key !== drawn) {         // nur neu zeichnen, wenn sich etwas ändert, sonst gehen Klicks verloren
      drawn = key;
      $("answers").replaceChildren(...s.a.map((text, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.append(Object.assign(document.createElement("span"), {textContent: reveals && i === s.c ? "✔" : SYMBOLS[i]}), text);
        b.disabled = reveals || !mine || answered || chosen !== null;
        if (reveals ? i !== s.c : chosen !== null && chosen !== i) b.classList.add("dim");
        if (chosen === i) b.classList.add("pick");
        b.onclick = () => pick(i);
        return b;
      }));
    }
    $("msg").textContent = s.phase === "reveal" ? ""
      : (answered || chosen !== null ? "Eingeloggt! " : "") + s.answered.length + " von " + s.players.length + " haben geantwortet";
  }

  const over = joined && (s.phase === "reveal" || s.phase === "end");
  $("result").hidden = !over || (!host && !mine) || (!!host && s.phase === "end");
  if (!$("result").hidden) {
    if (host) {
      // Der Bildschirm des Spielleiters läuft evtl. am Fernseher: nur Anzahlen, keine Namen.
      const right = s.players.filter(p => p[3]).length;
      $("result").replaceChildren(
        paragraph(s.answered.length + " von " + s.players.length + " haben geantwortet"),
        paragraph(right + " von " + s.players.length + " richtig", "place"));
    } else {
      const lines = s.phase === "end"
        ? ["Du bist auf Platz " + (ranking(s.players).findIndex(p => p[2] === mine[2]) + 1) + " von " + s.players.length + "!"]
        : feedback(s, mine, chosen);
      $("result").replaceChildren(...lines.map((line, i) => paragraph(line, i === 1 ? "place" : "")));
    }
  }
  $("board").hidden = $("boardtitle").hidden = !over;
  if (over) {
    $("boardtitle").textContent = s.phase === "end" ? "Endstand" : "Zwischenstand";
    $("board").replaceChildren(...ranking(s.players).map((p, i, ranked) => {
      const li = document.createElement("li");
      if (me && p[0] === me.id) li.className = "me";
      const rank = ranked.findIndex(o => o[2] === p[2]);
      const place = s.phase === "end" && rank < 3 ? ["🥇", "🥈", "🥉"][rank] : (rank + 1) + ".";
      const who = document.createElement("span");
      who.append(place, avatar(p[4]), p[1]);
      li.append(who, Object.assign(document.createElement("b"), {textContent: p[2]}));
      return li;
    }));
  }
  tick();
}
function tick() {
  if (!view) return;
  const asking = view.phase === "ask";
  const left = asking ? Math.max(0, deadline - Date.now()) : 0;
  $("time").hidden = !asking;
  $("time").textContent = Math.ceil(left / 1000);
  $("fill").style.width = (left / ASK * 100) + "%";
  if (!host && lastSeen && Date.now() - lastSeen > 6000 && view.phase !== "end") status("Warte auf den Spielleiter …");
}
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText($("url").textContent); $("copy").textContent = "Kopiert!"; }
  catch { $("copy").textContent = "Bitte Link markieren und kopieren"; }
};
setInterval(tick, 100);

// ---------- Start ----------
const saved = read("fq-host");
if (!room && saved?.host) {                       // Spielleiter hat neu geladen
  ({room, broker, host} = saved);
  if (host.phase !== "end") { runHost(); connect(broker); status("Verbinde …"); }
  else { host = null; room = null; $("create").hidden = false; }
} else if (!room) {
  $("create").hidden = false;
} else {
  me = read("fq-" + room) || {id: "p-" + random(8), name: ""};
  me.av = me.av ? cleanAvatar(me.av) : [Math.floor(Math.random() * FACES.length), Math.floor(Math.random() * COLORS.length), 0];
  write("localStorage", "fq-" + room, me);
  editor();
  $("join").hidden = !!me.name;
  status("Verbinde …");
  connect(broker);
  setTimeout(() => { if (!lastSeen) status("Kein Spiel gefunden. Ist der Spielleiter noch auf der Seite?"); }, 10000);
}
