/* -----------------------
   script.js — Fair Duty Rotator
   - seeded shuffle per class+month
   - stores history snapshots per class
   - inline History View (Option A)
   ----------------------- */

const DUTIES = [
  "Discipline Incharge",
  "Board Incharge",
  "English Notebook",
  "Science Notebook",
  "Hindi Notebook",
  "Maths Notebook",
  "Sanskrit Notebook",
  "SSc Notebook",
  "Seating Arrangement"
];

const STORAGE_KEY = "classDutyData_v1";
let classes = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
let currentClass = null;

/* -----------------------
   DOM elements
   ----------------------- */
const classNameInput = document.getElementById("classNameInput");
const addClassBtn = document.getElementById("addClassBtn");
const classListDiv = document.getElementById("classList");
const editorCard = document.getElementById("editorCard");
const assignCard = document.getElementById("assignCard");
const editorTitle = document.getElementById("editorTitle");
const studentInput = document.getElementById("studentInput");
const saveStudentsBtn = document.getElementById("saveStudentsBtn");
const resetClassBtn = document.getElementById("resetClassBtn");
const assignmentList = document.getElementById("assignmentList");
const rotateBtn = document.getElementById("rotateBtn");
const saveSnapshotBtn = document.getElementById("saveSnapshotBtn");
const currentClassName = document.getElementById("currentClassName");
const currentMonthEl = document.getElementById("currentMonth");
const noSelection = document.getElementById("noSelection");

const toggleHistoryBtn = document.getElementById("toggleHistoryBtn");
const historyPanel = document.getElementById("historyPanel");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const historyMonthView = document.getElementById("historyMonthView");
const historyMonthTitle = document.getElementById("historyMonthTitle");
const historyMonthTable = document.getElementById("historyMonthTable");
const backToHistoryBtn = document.getElementById("backToHistoryBtn");
const exportMonthBtn = document.getElementById("exportMonthBtn");

/* -----------------------
   helpers: storage
   ----------------------- */
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(classes));
}

/* -----------------------
   add / refresh classes
   ----------------------- */
function addClass() {
  const name = classNameInput.value.trim();
  if (!name) return alert("Enter class name");
  if (classes[name]) return alert("Class already exists.");

  classes[name] = {
    students: [],
    monthIndex: 0,
    history: [] // each element: { month: number, timestamp, assignments: [] }
  };
  save();
  classNameInput.value = "";
  refreshClassList();
  openClass(name);
}

function refreshClassList() {
  classListDiv.innerHTML = "";
  const keys = Object.keys(classes);
  if (keys.length === 0) {
    classListDiv.innerHTML = "<p class='muted'>No classes yet.</p>";
    return;
  }
  keys.forEach(k => {
    const btn = document.createElement("button");
    btn.textContent = k;
    btn.onclick = () => openClass(k);
    classListDiv.appendChild(btn);
  });
}

/* -----------------------
   open / reset / save students
   ----------------------- */
function openClass(name) {
  currentClass = name;
  editorCard.style.display = "block";
  assignCard.style.display = "block";
  noSelection.style.display = "none";

  editorTitle.innerText = `Edit Students — ${name}`;
  studentInput.value = (classes[name].students || []).join("\n");
  currentClassName.textContent = name;
  updateAssignmentDisplay();
  renderHistoryList();
}

function resetClass() {
  if (!currentClass) return alert("Select a class first");
  if (!confirm(`Reset class "${currentClass}" — this clears students, history and rotations?`)) return;
  classes[currentClass] = { students: [], monthIndex: 0, history: [] };
  save();
  studentInput.value = "";
  updateAssignmentDisplay();
  renderHistoryList();
}

function saveStudents() {
  if (!currentClass) return alert("Select a class first");
  const lines = studentInput.value.trim();
  classes[currentClass].students = lines ? lines.split("\n").map(s => s.trim()).filter(Boolean) : [];
  // reset rotations & history and create initial snapshot for month 1 automatically
  classes[currentClass].monthIndex = 0;
  classes[currentClass].history = [];

  if (classes[currentClass].students.length > 0) {
    // create initial month (monthIndex = 0 => Month 1)
    const assignments = computeAssignmentsFor(classes[currentClass].monthIndex);
    classes[currentClass].history.push({
      month: 1,
      timestamp: Date.now(),
      assignments
    });
  }

  save();
  updateAssignmentDisplay();
  renderHistoryList();
}

/* -----------------------
   seeded shuffle utilities
   ----------------------- */
function xfnv1a(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* -----------------------
   compute assignments for a given monthIndex
   monthIndex: 0 => Month 1, 1 => Month 2, etc.
   ----------------------- */
function computeAssignmentsFor(monthIndex) {
  const cls = classes[currentClass];
  const stu = cls.students || [];
  if (!stu || stu.length === 0) return [];

  const seed = xfnv1a(`${currentClass}_${monthIndex}`);
  const rng = mulberry32(seed);

  const shuffled = shuffleArray(stu, rng);

  const assignments = [];
  for (let i = 0; i < DUTIES.length; i++) {
    assignments.push(shuffled[i % shuffled.length] || "—");
  }
  return assignments;
}

/* -----------------------
   display current assignment (live, not necessarily saved)
   We show the last saved month if exists, otherwise compute for current monthIndex
   ----------------------- */
function updateAssignmentDisplay() {
  if (!currentClass) {
    editorCard.style.display = "none";
    assignCard.style.display = "none";
    noSelection.style.display = "block";
    return;
  }

  const cls = classes[currentClass];
  currentClassName.textContent = currentClass;

  // Determine current month number
  // If history exists, current month = last history month
  let curMonthNum = (cls.history && cls.history.length > 0) ? cls.history[cls.history.length - 1].month : (cls.monthIndex || 0) + 1;
  currentMonthEl.textContent = curMonthNum;

  // If history exists and last snapshot corresponds to last month, display that
  let assignments = [];
  if (cls.history && cls.history.length > 0) {
    assignments = cls.history[cls.history.length - 1].assignments;
  } else {
    assignments = computeAssignmentsFor(cls.monthIndex || 0);
  }

  assignmentList.innerHTML = "";
  if (!assignments || assignments.length === 0) {
    assignmentList.innerHTML = "<p class='muted'>No students added yet.</p>";
    return;
  }
  DUTIES.forEach((duty, i) => {
    const p = document.createElement("p");
    p.innerHTML = `<strong>${duty}:</strong> ${assignments[i]}`;
    assignmentList.appendChild(p);
  });
}

/* -----------------------
   rotate to next month (generate assignments and save into history)
   ----------------------- */
function rotateDuty() {
  if (!currentClass) return alert("Select a class first");
  const cls = classes[currentClass];
  if (!cls.students || cls.students.length === 0) return alert("Add students first");

  // increment monthIndex and create snapshot for that month
  cls.monthIndex = (cls.monthIndex || 0) + 1;
  const monthNumber = (cls.history && cls.history.length > 0) ? (cls.history[cls.history.length - 1].month + 1) : cls.monthIndex + 1;

  const assignments = computeAssignmentsFor(cls.monthIndex);

  cls.history = cls.history || [];
  cls.history.push({
    month: monthNumber,
    timestamp: Date.now(),
    assignments
  });

  // limit history to reasonable size (optional) - here keep last 120 months
  if (cls.history.length > 120) cls.history.shift();

  save();
  updateAssignmentDisplay();
  renderHistoryList();
}

/* -----------------------
   Save snapshot manually (if teacher wants to save current computed assignment)
   Useful if you edited students and want to save the first generated month.
   ----------------------- */
function saveSnapshot() {
  if (!currentClass) return alert("Select a class first");
  const cls = classes[currentClass];
  if (!cls.students || cls.students.length === 0) return alert("Add students first");
  cls.history = cls.history || [];

  // If history already contains the current month (monthIndex), skip
  const currentMonth = (cls.history.length > 0) ? cls.history[cls.history.length - 1].month : cls.monthIndex + 1;
  // compute assignments for current monthIndex
  const assignments = computeAssignmentsFor(cls.monthIndex || 0);

  // If history is empty or last saved month !== currentMonth, push
  if (cls.history.length === 0 || cls.history[cls.history.length - 1].month !== currentMonth) {
    cls.history.push({
      month: currentMonth,
      timestamp: Date.now(),
      assignments
    });
    save();
    renderHistoryList();
    updateAssignmentDisplay();
    alert("Snapshot saved to history.");
  } else {
    alert("Current month already saved in history.");
  }
}

/* -----------------------
   History rendering & actions
   ----------------------- */
let historyVisible = false;
function toggleHistory() {
  historyVisible = !historyVisible;
  historyPanel.style.display = historyVisible ? "block" : "none";
  toggleHistoryBtn.textContent = historyVisible ? "Hide History ▲" : "Show History ▼";
  renderHistoryList();
}

function renderHistoryList() {
  historyList.innerHTML = "";
  historyMonthView.style.display = "none";

  if (!currentClass) return;
  const cls = classes[currentClass];
  const hist = (cls.history || []).slice().reverse(); // newest first

  if (!hist || hist.length === 0) {
    historyList.innerHTML = "<p class='muted'>No history saved yet. Use Rotate to add months.</p>";
    return;
  }

  hist.forEach(h => {
    const d = new Date(h.timestamp);
    const item = document.createElement("div");
    item.className = "history-item";
    item.innerHTML = `<strong>Month ${h.month}</strong> — ${d.toLocaleString()}`;
    item.onclick = () => showHistoryMonth(h);
    historyList.appendChild(item);
  });
}

function showHistoryMonth(h) {
  historyMonthView.style.display = "block";
  historyMonthTitle.textContent = `Class "${currentClass}" — Month ${h.month}`;
  historyMonthTable.innerHTML = "";

  const table = document.createElement("table");
  const head = document.createElement("thead");
  const hb = document.createElement("tr");
  hb.innerHTML = "<th>Duty</th><th>Student</th>";
  head.appendChild(hb);
  table.appendChild(head);

  const body = document.createElement("tbody");
  h.assignments.forEach((s, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${DUTIES[i]}</td><td>${s}</td>`;
    body.appendChild(tr);
  });
  table.appendChild(body);
  historyMonthTable.appendChild(table);

  // attach export action
  exportMonthBtn.onclick = () => exportMonthCSV(currentClass, h);
}

function backToHistory() {
  historyMonthView.style.display = "none";
}

/* -----------------------
   Clear history for current class
   ----------------------- */
function clearHistory() {
  if (!currentClass) return alert("Select a class first");
  if (!confirm(`Clear history for class "${currentClass}" ?`)) return;
  classes[currentClass].history = [];
  // optionally keep monthIndex at 0 or keep current; we'll set monthIndex to 0
  classes[currentClass].monthIndex = 0;
  save();
  renderHistoryList();
  updateAssignmentDisplay();
}

/* -----------------------
   Export utilities (CSV)
   ----------------------- */
function exportMonthCSV(className, h) {
  const rows = [["Duty","Student"]];
  h.assignments.forEach((s,i) => rows.push([DUTIES[i], s]));
  const csv = rows.map(r => r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], {type: "text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `${className}_month_${h.month}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* -----------------------
   Event bindings
   ----------------------- */
addClassBtn.onclick = addClass;
saveStudentsBtn.onclick = saveStudents;
resetClassBtn.onclick = resetClass;
rotateBtn.onclick = rotateDuty;
saveSnapshotBtn.onclick = saveSnapshot;
toggleHistoryBtn.onclick = toggleHistory;
clearHistoryBtn.onclick = clearHistory;
backToHistoryBtn.onclick = backToHistory;

/* -----------------------
   Initialization
   ----------------------- */
window.onload = function() {
  refreshClassList();
  // if there is at least one class, open the first automatically
  const keys = Object.keys(classes);
  if (keys.length > 0) openClass(keys[0]);
};
