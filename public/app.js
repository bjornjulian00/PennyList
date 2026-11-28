// ListEase: one list, kept only on this phone. Nothing here talks to a server.
// The list is an array of { text: "Milk", done: false }, saved in localStorage as json.

// ---- State ---------------------------------------------------------------

var items = load();						// The list

function load() {
  try {
    var list = JSON.parse(localStorage.getItem("list"));	// What the phone remembers
    if (Array.isArray(list)) return list;
  } catch (err) {}						// Missing or mangled
  return [];							// So start empty
}

function keep() {
  localStorage.setItem("list", JSON.stringify(items));		// Remember the list on the phone
}

function tickedLast(a, b) {
  if (a.done === b.done) return 0;				// Both the same, so leave them be
  if (a.done) return 1;						// Ticked items sink
  return -1;							// Unticked items rise
}

// ---- Display -------------------------------------------------------------

function drawRow(item) {
  var row = document.createElement("li");			// Make the row
  if (item.done) row.className = "done";			// Strike it through once it is ticked

  var tick = document.createElement("button");			// The whole row is the tap target
  tick.className = "tick";
  tick.onclick = function () { toggle(item); };			// Tap ticks the item off

  var box = document.createElement("span");			// The circle on the left
  box.className = "box";
  box.textContent = "✓";					// A tick, invisible until the item is done
  tick.appendChild(box);

  var text = document.createElement("span");			// The words
  text.className = "text";
  text.textContent = item.text;					// textContent, never innerHTML, so text stays text
  tick.appendChild(text);

  row.appendChild(tick);
  if (!item.done) return row;					// Only ticked items can be deleted

  var bin = document.createElement("button");			// The x on the right
  bin.className = "bin";
  bin.textContent = "×";
  bin.setAttribute("aria-label", "Delete " + item.text);
  bin.onclick = function () { remove(item); };			// Tap deletes the item
  row.appendChild(bin);
  return row;
}

function draw() {
  var order = items.slice();					// Copy, so sorting does not move the real list
  order.sort(tickedLast);					// Ticked items to the bottom

  var list = document.getElementById("list");
  list.textContent = "";					// Empty the list
  for (var i = 0; i < order.length; i++) {
    list.appendChild(drawRow(order[i]));			// Add each row
  }

  document.getElementById("empty").hidden = items.length > 0;	// Only show the note when the list is empty
}

// ---- Changes -------------------------------------------------------------

function changed() {
  keep();							// Save first
  draw();							// Then show it
}

function add(text) {
  items.push({ text: text, done: false });			// New items go at the bottom
  changed();
}

function toggle(item) {
  item.done = !item.done;					// Tick or untick it
  changed();
}

function remove(item) {
  items.splice(items.indexOf(item), 1);				// Take it out of the list
  changed();
}

// ---- Boot ----------------------------------------------------------------

document.getElementById("add").onsubmit = function (e) {
  e.preventDefault();						// No page reload
  var what = document.getElementById("what");
  var text = what.value.trim();
  what.value = "";						// Empty the box for the next item
  what.focus();							// Keep the keyboard up
  if (text) add(text);
};

draw();

// ---- Light and dark ------------------------------------------------------

function isDark() {
  var theme = document.documentElement.dataset.theme;		// What the toggle chose, if anything
  if (theme) return theme === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;	// Otherwise whatever the phone is set to
}

function showTheme(theme) {
  if (theme) document.documentElement.dataset.theme = theme;	// The CSS follows this
  document.getElementById("theme").textContent = isDark() ? "\u2600\uFE0E" : "\u263E\uFE0E";	// Sun to go light, moon to go dark
}

document.getElementById("theme").onclick = function () {
  var theme = isDark() ? "light" : "dark";			// The other one
  localStorage.setItem("theme", theme);				// Remember it
  showTheme(theme);
};

showTheme(localStorage.getItem("theme"));			// The last choice, or the phone's setting
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
  showTheme();							// The phone switched at sunset: fix the button
});

if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist();					// Ask the phone not to clear the list to free space
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js");			// Lets the app open with no network
}
