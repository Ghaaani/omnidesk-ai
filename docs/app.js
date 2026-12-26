const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
let timer;
function toast(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 2800);
}
function download(name, body, mime = "application/json") {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([body], { type: mime }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const rules = [
  [
    "Access",
    /login|log in|password|connexion|connecter|acc[eè]s|mot de passe|access/i,
    "Please try the password reset link on the sign-in page. If the issue continues, share the error text without any passwords or codes.",
    "Utilisez le lien de réinitialisation sur la page de connexion. Si le problème persiste, indiquez le message d’erreur sans communiquer de mot de passe ni de code.",
  ],
  [
    "Admissions",
    /register|admission|inscri|enrol|apply/i,
    "Which program interests you, and would you prefer to study online or in person? We can then confirm the application steps.",
    "Quelle formation vous intéresse et préférez-vous étudier à distance ou en présentiel ? Nous pourrons ensuite préciser les étapes d’inscription.",
  ],
  [
    "Schedule",
    /exam|session|timetable|schedule|horaire|planning|cours/i,
    "Please confirm your group and module so we can check the latest schedule for you.",
    "Merci de préciser votre groupe et votre module afin que nous puissions vérifier le dernier planning.",
  ],
  [
    "Fees",
    /fees?|invoice|payment|frais|facture|paiement/i,
    "Which course and intake does your question concern? Please leave out any bank or card details.",
    "De quelle formation et de quelle rentrée s’agit-il ? Merci de ne transmettre aucune donnée bancaire.",
  ],
  [
    "General",
    /.*/,
    "Could you share a few more details about what you need?",
    "Pouvez-vous préciser votre demande ?",
  ],
];
const key = "omnidesk.inbox.1";
function make(id, msg, channel, lang) {
  return {
    id,
    msg,
    channel,
    lang,
    topic: rules.findIndex((x) => x[1].test(msg)),
    urgent: /urgent|today|locked|bloqu|aujourd|tonight/i.test(msg),
    owner: "Unassigned",
    draft: "",
    note: "",
    replies: [],
    closed: false,
  };
}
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
let rows = seed();
try {
  rows = JSON.parse(localStorage.getItem(key)) || rows;
} catch {
  $("saved").textContent = "Session only";
}
let active = rows[0].id;
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    $("saved").textContent = "Session only";
  }
}
const current = () => rows.find((r) => r.id === active);
const subject = (r) => "Guest " + r.id;
function list() {
  const q = $("search").value.trim().toLowerCase(),
    status = $("state").value;
  const items = rows.filter(
    (r) =>
      ({
        open: !r.closed,
        closed: r.closed,
        all: true,
        urgent: r.urgent && !r.closed,
      })[status] &&
      [r.msg, r.channel, subject(r), r.owner, rules[r.topic][0]]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  $("count").textContent = rows.filter((r) => !r.closed).length + " open";
  $("queue").innerHTML =
    items
      .map(
        (r) =>
          '<button data-row="' +
          r.id +
          '" aria-pressed="' +
          (r.id === active) +
          '" class="choice ' +
          (r.id === active ? "selected" : "") +
          '"><span class="row"><b>' +
          subject(r) +
          "</b>" +
          (r.closed
            ? '<small class="good">Resolved</small>'
            : r.urgent
              ? '<span class="badge hot">Urgent</span>'
              : "") +
          '</span><span class="preview">' +
          esc(r.msg) +
          "</span><small>" +
          r.channel +
          " · " +
          rules[r.topic][0] +
          "</small></button>",
      )
      .join("") || "<p>No matching requests.</p>";
  return items;
}
const options = (values, value) =>
  values
    .map(
      (t) =>
        "<option " + (value === t ? "selected" : "") + ">" + t + "</option>",
    )
    .join("");
function render() {
  let items = list();
  if (!items.some((r) => r.id === active)) {
    active = items[0]?.id;
    list();
  }
  const r = current();
  $("tools").hidden = !r;
  if (!r) {
    $("thread").innerHTML =
      "<h2>No request selected</h2><p>Change the search or filter to see more conversations.</p>";
    return;
  }
  $("thread").innerHTML =
    '<div class="row"><div class="actions"><span class="icon">G' +
    String(r.id).slice(-2) +
    "</span><div><b>" +
    subject(r) +
    '</b><small class="block">' +
    r.channel +
    " · " +
    (r.closed ? "Resolved" : "Open") +
    '</small></div></div><button id="resolve">' +
    (r.closed ? "Reopen" : "Resolve") +
    '</button></div><div id="history"><small>Incoming request</small><div class="bubble">' +
    esc(r.msg) +
    "</div>" +
    r.replies
      .map(
        (m) =>
          '<small class="block" style="text-align:right">Approved locally · ' +
          m.lang.toUpperCase() +
          '</small><div class="bubble out">' +
          esc(m.text) +
          "</div>",
      )
      .join("") +
    "</div>" +
    (r.closed
      ? "<p>Reopen this request to draft another reply.</p>"
      : '<div class="editor"><div class="row"><button id="suggest" class="selected">＋ Insert reply</button><small>Rule · ' +
        rules[r.topic][0] +
        '</small></div><label><span hidden>Reply draft</span><textarea aria-label="Reply draft" rows="5" id="draft" maxlength="2400" placeholder="Write a reply or insert a suggestion…">' +
        esc(r.draft) +
        '</textarea></label><div class="row"><small>No messages are sent</small><button id="approve" class="primary">Approve locally ✓</button></div></div>');
  $("history").scrollTop = $("history").scrollHeight;
  $("tools").innerHTML =
    '<h2>Details</h2><div class="row mb"><span class="badge">' +
    rules[r.topic][0] +
    "</span><small>#" +
    r.id +
    '</small></div><label>Assigned to<select id="owner">' +
    options(
      ["Unassigned", "IT support", "Admissions", "Academics", "Finance"],
      r.owner,
    ) +
    '</select></label><label>Reply language<select id="lang"><option value="en">English</option><option value="fr">Français</option></select></label><label><input type="checkbox" id="priority"> Urgent</label><label class="mt">Internal note<textarea id="note" rows="5" maxlength="1800" placeholder="Context for the next agent…">' +
    esc(r.note) +
    "</textarea></label><small>Notes and drafts stay out of the export.</small>";
  $("lang").value = r.lang;
  $("priority").checked = r.urgent;
  $("priority").onchange = (e) => {
    r.urgent = e.target.checked;
    save();
    render();
  };
  $("owner").onchange = (e) => {
    r.owner = e.target.value;
    save();
    render();
  };
  $("lang").onchange = (e) => {
    r.lang = e.target.value;
    save();
    toast("Language set for the next suggestion");
  };
  $("note").oninput = (e) => {
    r.note = e.target.value;
    save();
  };
  $("resolve").onclick = () => {
    r.closed = !r.closed;
    save();
    render();
  };
  if (r.closed) return;
  $("draft").oninput = () => {
    r.draft = $("draft").value;
    $("approve").disabled = !r.draft.trim();
    save();
  };
  $("approve").disabled = !r.draft.trim();
  $("suggest").onclick = () => {
    if (r.draft.trim() && !confirm("Replace your draft with the saved reply?"))
      return;
    $("draft").value =
      (r.lang === "fr" ? "Bonjour ! " : "Hello! ") +
      rules[r.topic][r.lang === "fr" ? 3 : 2];
    $("draft").oninput();
    $("draft").focus();
  };
  $("approve").onclick = () => {
    if (!r.draft.trim()) return;
    r.replies.push({ text: r.draft.trim(), lang: r.lang });
    r.draft = "";
    save();
    render();
    toast("Approved in the demo only");
  };
}
$("new").onclick = () => {
  $("ticket").hidden = !$("ticket").hidden;
  if (!$("ticket").hidden) $("msg").focus();
};
function resetList() {
  $("state").value = "all";
  $("search").value = "";
  active = rows[0].id;
  save();
  render();
}
$("ticket").onsubmit = (e) => {
  e.preventDefault();
  const msg = $("msg").value.trim();
  if (!msg) return toast("Please enter a sample message");
  rows.unshift(
    make(rows[0].id + 1, msg, $("channel").value, $("locale").value),
  );
  $("msg").value = "";
  $("ticket").hidden = true;
  resetList();
};
$("queue").onclick = (e) => {
  const id = e.target.closest("[data-row]")?.dataset.row;
  if (id) {
    active = +id;
    render();
    if (innerWidth < 790) $("thread").scrollIntoView();
  }
};
$("search").oninput = render;
$("state").onchange = render;
$("export").onclick = () => {
  const result = rows.flatMap((r) =>
    r.replies.map((m) => ({
      id: r.id,
      channel: r.channel,
      language: m.lang,
      text: m.text,
    })),
  );
  if (result.length) download("replies.json", JSON.stringify(result, null, 2));
  else toast("Approve a reply to enable export");
};
$("reset").onclick = () => {
  if (confirm("Restore the four examples and discard local edits?")) {
    rows = seed();
    $("ticket").reset();
    $("ticket").hidden = true;
    resetList();
  }
};
render();
