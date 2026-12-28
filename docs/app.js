// OmniDesk: requests are sorted by simple word rules, and a person approves every reply.
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

/* ---------- rules: whole words only, so "example" is not an exam ---------- */
const words = (list) => new RegExp(`(^|[^\\p{L}])(${list})(?![\\p{L}])`, "iu");
// The word that decided, and where it stands in the message.
function because(rule, msg) {
  const m = rule.exec(msg);
  return m?.[2] ? { at: m.index + m[1].length, word: m[2] } : null;
}
const TOPICS = [
  {
    name: "Access",
    test: words(
      "log ?in|logging in|sign ?in|password|access|connexion|connecter|acc[eè]s|mot de passe",
    ),
    en: "Please try the password reset link on the sign-in page. If the issue continues, share the error text without any passwords or codes.",
    fr: "Utilisez le lien de réinitialisation sur la page de connexion. Si le problème persiste, indiquez le message d’erreur sans communiquer de mot de passe ni de code.",
  },
  {
    name: "Admissions",
    test: words(
      "regist(?:er|ering|ration)|admissions?|inscri\\p{L}*|enrol\\p{L}*|appl(?:y|ying|ication|ications)",
    ),
    en: "Which program interests you, and would you prefer to study online or in person? We can then confirm the application steps.",
    fr: "Quelle formation vous intéresse et préférez-vous étudier à distance ou en présentiel ? Nous pourrons ensuite préciser les étapes d’inscription.",
  },
  {
    name: "Schedule",
    test: words(
      "exams?|examens?|sessions?|timetables?|schedules?|horaires?|planning|cours",
    ),
    en: "Please confirm your group and module so we can check the latest schedule for you.",
    fr: "Merci de préciser votre groupe et votre module afin que nous puissions vérifier le dernier planning.",
  },
  {
    name: "Fees",
    test: words("fees?|invoices?|payments?|tuition|frais|factures?|paiements?"),
    en: "Which course and intake does your question concern? Please leave out any bank or card details.",
    fr: "De quelle formation et de quelle rentrée s’agit-il ? Merci de ne transmettre aucune donnée bancaire.",
  },
  {
    name: "General",
    test: /[^]*/,
    en: "Could you share a few more details about what you need?",
    fr: "Pouvez-vous préciser votre demande ?",
  },
];
const URGENT = words(
  "urgent\\p{L}*|today|tonight|locked|bloqu\\p{L}*|aujourd\\p{L}*",
);
const TEAMS = [
  "Unassigned",
  "IT support",
  "Admissions",
  "Academics",
  "Finance",
];
const LANGS = { en: "English", fr: "French" };
// What the rules read in a message, and why.
function read(msg) {
  const topic = TOPICS.findIndex((t) => t.test.test(msg));
  return {
    topic,
    why: because(TOPICS[topic].test, msg),
    rush: because(URGENT, msg),
  };
}
// The message with those words underlined: violet for the topic, orange for the hurry.
function marked(msg) {
  const { topic, why, rush } = read(msg);
  const cuts = [
    why && { ...why, kind: "topic", say: TOPICS[topic].name },
    rush && { ...rush, kind: "rush", say: "Urgent" },
  ]
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);
  let out = "";
  let from = 0;
  for (const c of cuts) {
    if (c.at < from) continue;
    out += `${esc(msg.slice(from, c.at))}<mark class="${c.kind}" title="${c.say}">${esc(c.word)}</mark>`;
    from = c.at + c.word.length;
  }
  return out + esc(msg.slice(from));
}
const CHANNELS = {
  WhatsApp: "M4 16.5l1-3.4A6.5 6.5 0 1 1 7.4 15.4zM7.8 8.2c.3 2 1.9 3.6 4 4",
  Email: "M3 5h14v10H3zM3.5 5.5 10 10.5l6.5-5",
  Web: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM3 10h14M10 3c4 4.5 4 9.5 0 14-4-4.5-4-9.5 0-14",
};
const icon = (name) =>
  `<svg class="ch" viewBox="0 0 20 20" aria-hidden="true"><path d="${CHANNELS[name]}"/></svg>`;

/* ---------- saved state ---------- */
const KEY = "omnidesk.inbox.1";
const make = (id, msg, channel, lang) => ({
  id,
  msg,
  channel,
  lang,
  topic: TOPICS.findIndex((t) => t.test.test(msg)),
  urgent: URGENT.test(msg),
  owner: TEAMS[0],
  draft: "",
  note: "",
  replies: [],
  closed: false,
});
const seed = () => [
  make(
    104,
    "Bonjour, ma connexion est bloquée et mon examen commence aujourd’hui. Pouvez-vous m’aider ?",
    "WhatsApp",
    "fr",
  ),
  make(103, "How do I apply for an online course?", "Web", "en"),
  make(102, "Où trouver les horaires de la prochaine session ?", "Email", "fr"),
  make(101, "Can I get a copy of my invoice?", "Email", "en"),
];
const text = (v) => typeof v === "string";
const valid = (list) =>
  Array.isArray(list) &&
  list.length > 0 &&
  new Set(list.map((r) => r?.id)).size === list.length &&
  list.every(
    (r) =>
      Number.isInteger(r?.id) &&
      text(r.msg) &&
      r.channel in CHANNELS &&
      r.lang in LANGS &&
      TOPICS[r.topic] &&
      TEAMS.includes(r.owner) &&
      text(r.draft) &&
      text(r.note) &&
      Array.isArray(r.replies) &&
      r.replies.every((m) => text(m?.text) && m.lang in LANGS),
  );
let rows = seed();
let notice = "";
try {
  const saved = localStorage.getItem(KEY);
  if (saved) {
    let data;
    try {
      data = JSON.parse(saved);
    } catch {}
    if (valid(data)) rows = data;
    else notice = "The saved inbox could not be read, so the examples are back";
  }
} catch {
  sessionOnly();
}
function sessionOnly() {
  $("saved").textContent =
    "This browser blocks storage. Changes last until you close the tab.";
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows));
  } catch {
    sessionOnly();
  }
}

let active = rows[0].id;
let filter = "all";
let stamped = false; // true only while the newest reply should show its stamp landing
const FILTERS = {
  all: ["All", () => true],
  open: ["Open", (r) => !r.closed],
  urgent: ["Urgent", (r) => r.urgent && !r.closed],
  closed: ["Resolved", (r) => r.closed],
};
const current = () => rows.find((r) => r.id === active);

/* ---------- small feedback ---------- */
let timer;
function toast(message, undo) {
  const box = $("toast");
  box.textContent = message;
  if (undo) {
    const b = document.createElement("button");
    b.textContent = "Undo";
    b.onclick = () => {
      box.hidden = true;
      undo();
    };
    box.append(b);
  }
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (box.hidden = true), undo ? 7000 : 3000);
}

/* ---------- the queue ---------- */
function visible() {
  const q = $("search").value.trim().toLowerCase();
  return rows.filter(
    (r) =>
      FILTERS[filter][1](r) &&
      [r.msg, r.channel, "guest " + r.id, r.owner, TOPICS[r.topic].name]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
}
function list() {
  const back = $("queue").contains(document.activeElement);
  const items = visible();
  $("tabs").innerHTML = Object.entries(FILTERS)
    .map(
      ([key, [name, test]]) =>
        `<button data-tab="${key}" aria-pressed="${filter === key}">${name} <b>${rows.filter(test).length}</b></button>`,
    )
    .join("");
  $("queue").innerHTML =
    items
      .map(
        (r) =>
          `<button data-row="${r.id}" ${r.id === active ? 'aria-current="true"' : ""} class="${r.closed ? "closed" : ""}">
          <span class="line"><b>Guest ${r.id}</b>${
            r.closed
              ? '<span class="done">Resolved</span>'
              : r.urgent
                ? '<span class="hot">Urgent</span>'
                : ""
          }</span>
          <span class="peek">${esc(r.msg)}</span>
          <span class="meta">${icon(r.channel)}${r.channel}, ${TOPICS[r.topic].name}${r.draft.trim() && !r.closed ? '<em class="draft">Draft</em>' : ""}</span></button>`,
      )
      .join("") ||
    `<div class="empty"><b>Nothing matches</b><p>Try another word or filter.</p><button id="clear">Show all requests</button></div>`;
  if ($("clear"))
    $("clear").onclick = () => {
      filter = "all";
      $("search").value = "";
      render();
    };
  if (back) $("queue").querySelector('[aria-current="true"]')?.focus();
  return items;
}

/* ---------- one conversation ---------- */
const options = (values, value) =>
  values
    .map((v) => `<option ${v === value ? "selected" : ""}>${v}</option>`)
    .join("");

function render() {
  const items = visible();
  if (!items.some((r) => r.id === active)) active = items[0]?.id;
  list();
  const r = current();
  $("tools").hidden = !r;
  if (!r) {
    $("thread").innerHTML =
      '<div class="empty"><b>No request selected</b><p>Change the search or filter to see one.</p></div>';
    return;
  }
  conversation(r);
  details(r);
}

function conversation(r) {
  $("thread").innerHTML = `<div class="head">
      <button id="back" aria-label="Back to the queue"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 5l-5 5 5 5"/></svg></button>
      <div><h2>Guest ${r.id}</h2><p>${icon(r.channel)}${r.channel}, ${r.closed ? "resolved" : "open"}</p></div>
      <button id="resolve">${r.closed ? "Reopen" : "Resolve"}</button></div>
    <div id="history"><div class="in"><p>${marked(r.msg)}</p></div>${r.replies
      .map(
        (m, i) =>
          `<div class="out"><p>${esc(m.text)}</p><span class="stamp ${stamped && i === r.replies.length - 1 ? "land" : ""}">Approved <i>${m.lang.toUpperCase()}</i></span><button class="take" data-copy="${i}">Copy</button></div>`,
      )
      .join("")}</div>${
      r.closed
        ? '<p class="shut">This request is resolved. Reopen it to write another reply.</p>'
        : `<div class="editor"><div class="kit"><button id="suggest">Insert saved reply</button>
        <div class="tabs" id="lang" role="group" aria-label="Reply language">${Object.entries(
          LANGS,
        )
          .map(
            ([k, name]) =>
              `<button data-lang="${k}" aria-pressed="${r.lang === k}">${name}</button>`,
          )
          .join("")}</div></div>
        <textarea aria-label="Reply draft" id="draft" rows="5" maxlength="2400" placeholder="Write a reply, or insert the saved one for ${TOPICS[r.topic].name.toLowerCase()} requests" lang="${r.lang}">${esc(r.draft)}</textarea>
        <div class="kit"><span class="fine">Approving keeps the reply here. Nothing is sent.</span><button id="approve" class="primary">Approve reply</button></div></div>`
    }`;
  stamped = false;
  $("history").scrollTop = $("history").scrollHeight;
  $("history").onclick = async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    try {
      await navigator.clipboard.writeText(r.replies[b.dataset.copy].text);
      toast("Reply copied");
    } catch {
      getSelection().selectAllChildren(b.parentElement.querySelector("p"));
      toast("Selected. Press Ctrl+C to copy.");
    }
  };
  $("back").onclick = () => {
    document.body.classList.remove("reading");
    $("queue").querySelector('[aria-current="true"]')?.focus();
  };
  $("resolve").onclick = () => {
    r.closed = !r.closed;
    save();
    render();
    $("thread").focus();
    toast(`Guest ${r.id} ${r.closed ? "resolved" : "is open again"}`, () => {
      r.closed = !r.closed;
      active = r.id;
      save();
      render();
    });
  };
  if (r.closed) return;

  const setDraft = (value) => {
    r.draft = value;
    $("approve").disabled = !value.trim();
    save();
    list();
  };
  $("approve").disabled = !r.draft.trim();
  $("draft").oninput = (e) => setDraft(e.target.value);
  $("lang").onclick = (e) => {
    const lang = e.target.closest("[data-lang]")?.dataset.lang;
    if (!lang || lang === r.lang) return;
    // An untouched saved reply follows the language. Your own words never change.
    const same = r.draft === savedReply(r);
    r.lang = lang;
    if (same) r.draft = savedReply(r);
    save();
    render();
    $("lang").querySelector(`[data-lang="${lang}"]`).focus();
  };
  $("suggest").onclick = () => {
    const before = r.draft;
    const next = savedReply(r);
    $("draft").value = next;
    setDraft(next);
    $("draft").focus();
    if (before.trim() && before !== next)
      toast("Your draft was replaced", () => {
        r.draft = before;
        active = r.id;
        save();
        render();
      });
  };
  $("approve").onclick = () => {
    if (!r.draft.trim()) return;
    r.replies.push({ text: r.draft.trim(), lang: r.lang });
    r.draft = "";
    stamped = true;
    thud();
    save();
    render();
    $("resolve").focus();
    toast("Reply approved. It is ready to export.");
  };
}
const savedReply = (r) =>
  (r.lang === "fr" ? "Bonjour ! " : "Hello! ") + TOPICS[r.topic][r.lang];

// Why this topic: the word that decided, or the person who corrected it.
function reason(r) {
  const { topic, why } = read(r.msg);
  if (topic !== r.topic)
    return `You chose this. The word rules said ${TOPICS[topic].name}.`;
  return why
    ? `Chosen because of <mark class="topic">${esc(why.word)}</mark>. Correct it if it is wrong.`
    : "No word here matches a topic. Pick one if you can tell.";
}
function details(r) {
  $("tools").innerHTML = `<h2>Details</h2>
    <label>Topic<select id="topic">${options(
      TOPICS.map((t) => t.name),
      TOPICS[r.topic].name,
    )}</select></label>
    <p class="fine">${reason(r)}</p>
    <label>Assigned to<select id="owner">${options(TEAMS, r.owner)}</select></label>
    <label class="switch"><input type="checkbox" id="priority" ${r.urgent ? "checked" : ""}><span>Urgent</span></label>
    <label>Internal note<textarea id="note" rows="5" maxlength="1800" placeholder="Context for the next agent">${esc(r.note)}</textarea></label>
    <p class="fine">Notes and drafts never go in the export.</p>`;
  const change = (id, apply) => {
    $(id).onchange = (e) => {
      apply(e.target);
      save();
      render();
      $(id)?.focus();
    };
  };
  change(
    "topic",
    (el) => (r.topic = TOPICS.findIndex((t) => t.name === el.value)),
  );
  change("owner", (el) => (r.owner = el.value));
  change("priority", (el) => (r.urgent = el.checked));
  $("note").oninput = (e) => {
    r.note = e.target.value;
    save();
  };
}

/* ---------- the sound of the stamp, off until someone asks for it ---------- */
let sound = false;
let audio;
function thud() {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    for (const [at, hz, loud] of [
      [0.17, 150, 0.45],
      [0.3, 420, 0.06],
    ]) {
      const t = audio.currentTime + at;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.frequency.setValueAtTime(hz, t);
      o.frequency.exponentialRampToValueAtTime(hz / 3, t + 0.1);
      g.gain.setValueAtTime(loud, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + 0.15);
    }
  } catch {}
}
$("sound").onclick = () => {
  sound = !sound;
  $("sound").textContent = sound ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", sound);
  thud();
};

/* ---------- actions ---------- */
function open(id) {
  active = id;
  render();
}
$("queue").onclick = (e) => {
  const id = e.target.closest("[data-row]")?.dataset.row;
  if (!id) return;
  open(+id);
  if (matchMedia("(max-width: 820px)").matches) {
    document.body.classList.add("reading");
    scrollTo(0, 0);
    $("thread").focus({ preventScroll: true });
  }
};
$("queue").onkeydown = (e) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!step || !e.target.closest("[data-row]")) return;
  e.preventDefault();
  const items = visible();
  const next = items[items.findIndex((r) => r.id === active) + step];
  if (next) open(next.id);
};
$("tabs").onclick = (e) => {
  const tab = e.target.closest("[data-tab]")?.dataset.tab;
  if (!tab) return;
  filter = tab;
  render();
  $("tabs").querySelector(`[data-tab="${tab}"]`).focus();
};
$("search").oninput = render;

// The rules answer while you type, before anything is added.
function preview() {
  const msg = $("msg").value;
  const { topic, why, rush } = read(msg);
  const pen = (kind, found) =>
    found && `<mark class="${kind}">${esc(found.word)}</mark>`;
  const found = [pen("topic", why), pen("rush", rush)].filter(Boolean);
  $("reads").innerHTML = !msg.trim()
    ? "The desk reads your message as you type."
    : `Goes to <b>${TOPICS[topic].name}</b>${rush ? ", marked <b>urgent</b>" : ""}${found.length ? `, because of ${found.join(" and ")}.` : ". No known word yet."}`;
}
$("msg").oninput = preview;
$("tries").onclick = (e) => {
  const b = e.target.closest("[data-try]");
  if (!b) return;
  $("msg").value = b.dataset.try;
  $("locale").value = b.lang || "en";
  $("problem").textContent = "";
  preview();
  $("msg").focus();
};
$("new").onclick = () => {
  $("problem").textContent = "";
  preview();
  $("compose").showModal();
  $("msg").focus();
};
$("cancel").onclick = () => $("compose").close();
$("ticket").onsubmit = (e) => {
  e.preventDefault();
  const msg = $("msg").value.trim();
  if (!msg) {
    $("problem").textContent = "Write a message first.";
    $("msg").focus();
    return;
  }
  const id = Math.max(...rows.map((r) => r.id)) + 1;
  rows.unshift(make(id, msg, $("channel").value, $("locale").value));
  $("ticket").reset();
  $("compose").close();
  filter = "all";
  $("search").value = "";
  save();
  open(id);
  const r = current();
  toast(
    `Guest ${id} added to ${TOPICS[r.topic].name}${r.urgent ? ", marked urgent" : ""}`,
  );
};
$("export").onclick = () => {
  const result = rows.flatMap((r) =>
    r.replies.map((m) => ({
      id: r.id,
      channel: r.channel,
      language: m.lang,
      text: m.text,
    })),
  );
  if (!result.length) return toast("Approve a reply first, then export it");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "replies.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(
    `${result.length} approved ${result.length === 1 ? "reply" : "replies"} exported`,
  );
};
$("reset").onclick = () => {
  const before = rows;
  rows = seed();
  filter = "all";
  $("search").value = "";
  active = rows[0].id;
  document.body.classList.remove("reading");
  save();
  render();
  toast("The four example requests are back", () => {
    rows = before;
    active = rows[0].id;
    save();
    render();
  });
};

render();
if (notice) toast(notice);
