// localStorage: "list" = [{ text, done }]; "sort", "light" = "on" | "off".

var items = load();

function load() {
  try {
    var list = JSON.parse(localStorage.getItem("list"));
    if (Array.isArray(list)) return list;
  } catch (err) {}
  return [];
}

function save() {
  localStorage.setItem("list", JSON.stringify(items));
  draw();
}

function add(text) {
  items.unshift({ text: text, done: false });
  save();
}

function toggle(item) {
  item.done = !item.done;
  save();
}

function remove(item) {
  items.splice(items.indexOf(item), 1);
  save();
}

// Case- and accent-insensitive, numeric order.
function aToZ(a, b) {
  return a.text.localeCompare(b.text, undefined, { sensitivity: "base", numeric: true });
}

function circleButton(className, label, symbol, onclick) {
  var button = document.createElement("button");
  button.className = className;
  button.setAttribute("aria-label", label);
  button.onclick = onclick;
  var box = document.createElement("span");
  box.className = "box";
  box.textContent = symbol;
  button.appendChild(box);
  return button;
}

function drawRow(item) {
  var row = document.createElement("li");
  if (item.done) row.className = "done";

  row.appendChild(circleButton("tick", (item.done ? "Untick " : "Tick ") + item.text, "✓", function () { toggle(item); }));

  var text = document.createElement("span");
  text.className = "text";
  text.textContent = item.text;
  row.appendChild(text);

  if (item.done) row.appendChild(circleButton("bin", "Delete " + item.text, "×", function () { remove(item); }));
  return row;
}

function draw() {
  var order = isOn("sort") ? items.slice().sort(aToZ) : items;
  var list = document.getElementById("list");
  list.textContent = "";
  for (var i = 0; i < order.length; i++) list.appendChild(drawRow(order[i]));
  document.getElementById("empty").hidden = items.length > 0;
}

function isOn(name) {
  return localStorage.getItem(name) === "on";
}

function flip(name) {
  localStorage.setItem(name, isOn(name) ? "off" : "on");
  showSwitches();
  draw();
}

function showSwitches() {
  document.getElementById("sort").setAttribute("aria-pressed", isOn("sort"));
  document.getElementById("theme").setAttribute("aria-pressed", isOn("light"));
  document.documentElement.classList.toggle("light", isOn("light"));
}

document.getElementById("add").onsubmit = function (e) {
  e.preventDefault();
  var what = document.getElementById("what");
  var text = what.value.trim();
  what.value = "";
  what.focus();
  if (text) add(text);
};
document.getElementById("sort").onclick = function () { flip("sort"); };
document.getElementById("theme").onclick = function () { flip("light"); };

showSwitches();
draw();

if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

if ("serviceWorker" in navigator) {
  var sw = "/sw.js";
  // The CSP requires a Trusted Types policy for worker URLs.
  if (window.trustedTypes) sw = trustedTypes.createPolicy("sw", { createScriptURL: function () { return "/sw.js"; } }).createScriptURL(sw);
  navigator.serviceWorker.register(sw);
}
