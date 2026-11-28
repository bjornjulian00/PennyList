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

function isDone(item) {
  return item.done;						// Has it been ticked off?
}

function isNotDone(item) {
  return !item.done;						// Is it still to do?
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

  var bin = document.createElement("button");			// The x on the right
  bin.className = "bin";
  bin.textContent = "×";
  bin.setAttribute("aria-label", "Delete " + item.text);
  bin.onclick = function () { remove(item); };			// Tap deletes the item

  row.appendChild(tick);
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

  var done = items.filter(isDone).length;			// How many are ticked off
  var clear = document.getElementById("clear");
  clear.hidden = done === 0;					// Hide the button when nothing is ticked
  clear.textContent = "Clear " + done + " done";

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

document.getElementById("clear").onclick = function () {
  items = items.filter(isNotDone);				// Drop every ticked item
  changed();
};

draw();

if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist();					// Ask the phone not to clear the list to free space
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js");			// Lets the app open with no network
}
