(function () {
  "use strict";
  const key = "box";
  let filter = "all";

  function getEntries() {
    const result = window.SafeSpaceStorage.read(key);
    if (!result.ok) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.storageError);
      return [];
    }
    if (result.value === null) return [];
    if (!Array.isArray(result.value)) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.saveError);
      return [];
    }
    const validEntries = result.value.filter(function (entry) {
      return entry && typeof entry.id === "string" && typeof entry.text === "string" &&
        typeof entry.date === "string" && ["new", "working", "closed"].indexOf(entry.status) >= 0;
    });
    if (validEntries.length !== result.value.length) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.saveError);
    }
    return validEntries;
  }

  function saveEntries(entries) {
    const result = window.SafeSpaceStorage.write(key, entries);
    if (!result.ok) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.saveError);
      return false;
    }
    return true;
  }

  function renderFilter() {
    const t = window.SafeSpaceApp.getText().box;
    const select = document.getElementById("boxFilter");
    select.replaceChildren();
    [["all", t.filterAll], ["new", t.filterNew], ["working", t.filterWorking], ["closed", t.filterClosed]].forEach(function (item) {
      const option = document.createElement("option");
      option.value = item[0];
      option.textContent = item[1];
      select.append(option);
    });
    select.value = filter;
  }

  function render() {
    const t = window.SafeSpaceApp.getText().box;
    renderFilter();
    const list = document.getElementById("savedMessages");
    list.replaceChildren();
    const entries = getEntries().filter(function (entry) { return filter === "all" || entry.status === filter; }).reverse();
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = t.empty;
      list.append(empty);
      return;
    }
    entries.forEach(function (entry) {
      const card = document.createElement("article");
      card.className = "saved-item";
      const meta = document.createElement("div");
      meta.className = "saved-meta";
      const date = document.createElement("span");
      const parsed = new Date(entry.date);
      date.textContent = Number.isNaN(parsed.getTime()) ? entry.date : parsed.toLocaleString(window.SafeSpaceApp.getLanguage() === "kk" ? "kk-KZ" : "ru-RU");
      const statusText = document.createElement("span");
      statusText.textContent = t.status + ": " + t.statusNames[entry.status];
      meta.append(date, statusText);
      const message = document.createElement("p");
      message.textContent = entry.text;

      const controls = document.createElement("div");
      controls.className = "saved-controls";
      const status = document.createElement("select");
      status.setAttribute("aria-label", t.status);
      [["new", t.statusNames.new], ["working", t.statusNames.working], ["closed", t.statusNames.closed]].forEach(function (item) {
        const option = document.createElement("option");
        option.value = item[0];
        option.textContent = item[1];
        status.append(option);
      });
      status.value = entry.status;
      status.addEventListener("change", function () {
        const all = getEntries();
        const current = all.find(function (item) { return item.id === entry.id; });
        if (!current) return;
        current.status = status.value;
        if (saveEntries(all)) {
          window.SafeSpaceApp.toast(t.statusChanged);
          render();
        }
      });
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "button button-soft small-button";
      deleteButton.textContent = t.delete;
      deleteButton.addEventListener("click", function () {
        if (saveEntries(getEntries().filter(function (item) { return item.id !== entry.id; }))) {
          window.SafeSpaceApp.toast(t.deleted);
          render();
        }
      });
      controls.append(status, deleteButton);

      const noteLabel = document.createElement("label");
      const noteId = "note-" + entry.id;
      noteLabel.htmlFor = noteId;
      noteLabel.textContent = t.note;
      const note = document.createElement("textarea");
      note.id = noteId;
      note.rows = 2;
      note.maxLength = 400;
      note.placeholder = t.notePlaceholder;
      note.value = typeof entry.note === "string" ? entry.note : "";
      const saveNote = document.createElement("button");
      saveNote.type = "button";
      saveNote.className = "button button-soft small-button";
      saveNote.textContent = t.saveNote;
      saveNote.addEventListener("click", function () {
        const all = getEntries();
        const current = all.find(function (item) { return item.id === entry.id; });
        if (!current) return;
        current.note = note.value.trim();
        if (saveEntries(all)) window.SafeSpaceApp.toast(t.noteSaved);
      });
      card.append(meta, message, controls, noteLabel, note, saveNote);
      list.append(card);
    });
  }

  function send(event) {
    event.preventDefault();
    const input = document.getElementById("inboxInput");
    const text = input.value.trim();
    if (!text) return;
    const entries = getEntries();
    entries.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      text: text,
      date: new Date().toISOString(),
      status: "new",
      note: ""
    });
    if (saveEntries(entries.slice(-25))) {
      input.value = "";
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.saved);
      render();
    }
  }

  function init() {
    document.getElementById("inboxForm").addEventListener("submit", send);
    document.getElementById("boxFilter").addEventListener("change", function (event) {
      filter = event.target.value;
      render();
    });
    document.getElementById("clearBoxButton").addEventListener("click", function () {
      const t = window.SafeSpaceApp.getText().box;
      if (!window.confirm(t.confirmClear)) return;
      const result = window.SafeSpaceStorage.remove(key);
      if (!result.ok) window.SafeSpaceApp.toast(t.storageError);
      else {
        window.SafeSpaceApp.toast(t.cleared);
        render();
      }
    });
    render();
  }

  window.SafeSpaceBox = { init: init, render: render };
})();
