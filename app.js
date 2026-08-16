const LISTS = [
  {
    id: "nightly",
    owner: "mine",
    title: "Nightly Cleaning",
    kicker: "Daily reset",
    subtitle: "Automatically refreshes each day.",
    cadence: "daily",
    tasks: [
      "Start dishes",
      "Clean sink",
      "Clean and wipe down counters",
      "Clean and wipe down stove",
      "Sweep kitchen floor",
      "Change kitchen trash if needed",
      "Tidy living room",
      "Wipe down tables",
      "Wipe down entertainment center",
      "Vacuum living room floor",
      "Take out trash if needed",
      "Clean and wipe down bathroom sink",
      "Scoop litter box",
      "Pick up dirty clothes in all rooms",
      "Sweep or vacuum bedroom",
      "Sweep or vacuum bathroom",
      "Make bed"
    ]
  },
  {
    id: "sunday",
    owner: "mine",
    title: "Sunday Reset",
    kicker: "Weekly reset",
    subtitle: "Refreshes every Sunday. Nightly tasks remain separate.",
    cadence: "weekly",
    tasks: [
      "Clean out and wipe down refrigerator",
      "Wipe down cabinets",
      "Wipe down fronts of appliances",
      "Wipe down microwave",
      "Clean kitchen trash can",
      "Organize and clean pantry",
      "Vacuum hallway",
      "Mop kitchen floor",
      "Clean mirrors and TV",
      "Clean window ledges and windows",
      "Organize behind couch",
      "Clean underneath couches",
      "Wipe down walls in each room",
      "Scrub bathtub",
      "Scrub toilet",
      "Wipe down desks, bedside tables, and dresser",
      "Clean door handles",
      "Mop bathroom floor",
      "Change all trash cans",
      "Put away laundry",
      "Wash bedding",
      "Spot shampoo carpet as needed"
    ]
  },
  {
    id: "monthly",
    owner: "mine",
    title: "Monthly Deep Clean",
    kicker: "Monthly reset",
    subtitle: "Refreshes on the first day of each month.",
    cadence: "monthly",
    tasks: [
      "Shampoo carpets",
      "Clean oven and air fryer",
      "Shampoo couches",
      "Deep clean inside of trash cans",
      "Clean underneath beds"
    ]
  },
  {
    id: "connor",
    owner: "connor",
    title: "Connor's Chores",
    kicker: "Routine",
    subtitle: "A separate checklist for Connor's room and household chores.",
    cadence: "daily",
    tasks: [
      "Empty dishwasher",
      "Pick up bedroom stuffed animals",
      "Pick up bedroom toys",
      "Throw away bedroom trash",
      "Make bed",
      "Move dirty clothes from Connor's room to Mom's room",
      "Change bedroom trash can if needed",
      "Wipe down dresser, window ledge, bookcase, and desk with cleaning spray",
      "Put clean clothes in dresser",
      "Vacuum bedroom"
    ]
  }
];

const STORAGE_KEY = "home-reset-v1";
const HISTORY_KEY = "home-reset-history-v1";
const THEME_KEY = "home-reset-theme";

function startOfDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function startOfWeek(d = new Date()) {
  const date = startOfDay(d);
  date.setDate(date.getDate() - date.getDay());
  return date;
}
function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function stampFor(cadence, d = new Date()) {
  const base = cadence === "daily" ? startOfDay(d) : cadence === "weekly" ? startOfWeek(d) : startOfMonth(d);
  return base.toISOString().slice(0, 10);
}
function todayLabel() {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
}

function loadState() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}
function saveState(state) { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch { return []; }
}
function saveHistory(history) { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 90))); }

let state = loadState();

function archiveAndResetIfNeeded(list) {
  const currentStamp = stampFor(list.cadence);
  const saved = state[list.id];
  if (!saved) {
    state[list.id] = { stamp: currentStamp, completed: [] };
    return;
  }
  if (saved.stamp !== currentStamp) {
    const history = loadHistory();
    const total = list.tasks.length;
    const completed = saved.completed?.length || 0;
    history.unshift({ listId: list.id, title: list.title, stamp: saved.stamp, completed, total });
    saveHistory(history);
    state[list.id] = { stamp: currentStamp, completed: [] };
  }
}

LISTS.forEach(archiveAndResetIfNeeded);
saveState(state);

function listProgress(list) {
  const completed = state[list.id]?.completed?.length || 0;
  return { completed, total: list.tasks.length, percent: list.tasks.length ? Math.round((completed / list.tasks.length) * 100) : 0 };
}

function toggleTask(listId, index) {
  const completed = new Set(state[listId].completed || []);
  completed.has(index) ? completed.delete(index) : completed.add(index);
  state[listId].completed = [...completed].sort((a,b) => a-b);
  saveState(state);
  renderAll();
}

function resetList(listId) {
  const list = LISTS.find(x => x.id === listId);
  if (!list) return;
  const progress = listProgress(list);
  if (progress.completed > 0) {
    const history = loadHistory();
    history.unshift({ listId: list.id, title: list.title, stamp: state[list.id].stamp, completed: progress.completed, total: progress.total, manual: true });
    saveHistory(history);
  }
  state[listId] = { stamp: stampFor(list.cadence), completed: [] };
  saveState(state);
  renderAll();
}

function renderChecklist(list) {
  const template = document.getElementById("checklistTemplate");
  const node = template.content.firstElementChild.cloneNode(true);
  const progress = listProgress(list);
  node.querySelector(".card-kicker").textContent = list.kicker;
  node.querySelector("h3").textContent = list.title;
  node.querySelector(".card-subtitle").textContent = `${progress.completed} of ${progress.total} complete · ${list.subtitle}`;
  node.querySelector(".mini-progress span").style.width = `${progress.percent}%`;
  const reset = node.querySelector(".reset-button");
  reset.addEventListener("click", () => {
    if (confirm(`Reset ${list.title}?`)) resetList(list.id);
  });
  const taskList = node.querySelector(".task-list");
  list.tasks.forEach((task, index) => {
    const label = document.createElement("label");
    label.className = "task-row";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = (state[list.id].completed || []).includes(index);
    checkbox.addEventListener("change", () => toggleTask(list.id, index));
    const text = document.createElement("span");
    text.textContent = task;
    if (checkbox.checked) label.classList.add("complete");
    label.append(checkbox, text);
    taskList.appendChild(label);
  });
  return node;
}

function renderOwner(owner, targetId) {
  const target = document.getElementById(targetId);
  target.innerHTML = "";
  LISTS.filter(x => x.owner === owner).forEach(list => target.appendChild(renderChecklist(list)));
}

function renderHistory() {
  const target = document.getElementById("historyView");
  const history = loadHistory();
  if (!history.length) {
    target.innerHTML = `<div class="empty-card"><h3>No history yet</h3><p class="muted">Completed cycles will appear here when a checklist automatically refreshes or you manually reset it.</p></div>`;
    return;
  }
  const wrap = document.createElement("div");
  wrap.className = "history-card";
  wrap.innerHTML = `<h3 style="margin-top:0">Recent resets</h3>`;
  history.forEach(item => {
    const row = document.createElement("div");
    row.className = "history-row";
    const pct = item.total ? Math.round(item.completed / item.total * 100) : 0;
    row.innerHTML = `<div><strong>${item.title}</strong><br><span>${item.stamp}${item.manual ? " · manual reset" : ""}</span></div><strong>${pct}%</strong>`;
    wrap.appendChild(row);
  });
  target.replaceChildren(wrap);
}

function renderSummary() {
  const mine = LISTS.filter(x => x.owner === "mine");
  const total = mine.reduce((s,l) => s + l.tasks.length, 0);
  const completed = mine.reduce((s,l) => s + listProgress(l).completed, 0);
  const percent = total ? Math.round(completed / total * 100) : 0;
  document.getElementById("overallPercent").textContent = `${percent}%`;
  document.getElementById("progressRing").style.setProperty("--p", percent);

  const nightly = listProgress(LISTS.find(x => x.id === "nightly"));
  const weekly = listProgress(LISTS.find(x => x.id === "sunday"));
  const monthly = listProgress(LISTS.find(x => x.id === "monthly"));
  document.getElementById("resetSummary").textContent = `Nightly ${nightly.completed}/${nightly.total} · Sunday ${weekly.completed}/${weekly.total} · Monthly ${monthly.completed}/${monthly.total}`;
}

function renderAll() {
  renderOwner("mine", "mineView");
  renderOwner("connor", "connorView");
  renderHistory();
  renderSummary();
}

document.getElementById("dateLine").textContent = todayLabel();

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`${tab.dataset.view}View`).classList.add("active");
  });
});

const savedTheme = localStorage.getItem(THEME_KEY);
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
});

renderAll();
