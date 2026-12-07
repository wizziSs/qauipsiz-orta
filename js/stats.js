(function () {
  "use strict";
  const storageKey = "research";
  const colors = ["#18766e", "#eb866d", "#d0a640"];

  function makeInput(id, label) {
    const wrapper = document.createElement("label");
    wrapper.textContent = label;
    const input = document.createElement("input");
    input.id = id;
    input.type = "number";
    input.min = "0";
    input.step = "1";
    input.inputMode = "numeric";
    input.dataset.answer = id.split("-").pop();
    wrapper.append(input);
    return wrapper;
  }

  function renderForm(saved) {
    const t = window.SafeSpaceApp.getText().research;
    const container = document.getElementById("researchQuestions");
    container.replaceChildren();
    t.questions.forEach(function (question) {
      const card = document.createElement("div");
      card.className = "research-question";
      const title = document.createElement("p");
      title.textContent = question.text;
      const answers = document.createElement("div");
      answers.className = "answer-inputs";
      t.answers.forEach(function (answer) {
        const id = "answer-" + question.id + "-" + answer[0];
        const input = makeInput(id, answer[1]);
        const stored = saved && saved.answers && saved.answers[question.id];
        input.querySelector("input").value = stored && Number.isInteger(stored[answer[0]]) ? stored[answer[0]] : "";
        answers.append(input);
      });
      card.append(title, answers);
      container.append(card);
    });
  }

  function readSaved(showError) {
    const result = window.SafeSpaceStorage.read(storageKey);
    if (!result.ok) {
      if (showError) window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().research.storageError);
      return null;
    }
    if (result.value === null) return null;
    const data = result.value;
    const questions = window.SafeSpaceApp.getText().research.questions;
    let valid = data && Number.isSafeInteger(data.respondents) && data.respondents > 0 && data.answers && typeof data.answers === "object";
    if (valid) {
      valid = questions.every(function (question) {
        const counts = data.answers[question.id];
        if (!counts || typeof counts !== "object") return false;
        const values = ["yes", "no", "unsure"].map(function (key) { return counts[key]; });
        return values.every(function (value) { return Number.isSafeInteger(value) && value >= 0; }) &&
          values.reduce(function (sum, value) { return sum + value; }, 0) <= data.respondents;
      });
    }
    if (!valid) {
      if (showError) window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().research.storageError);
      return null;
    }
    return data;
  }

  function renderChart(saved) {
    const t = window.SafeSpaceApp.getText().research;
    const empty = document.getElementById("researchEmpty");
    const charts = document.getElementById("researchCharts");
    const total = document.getElementById("chartTotal");
    charts.replaceChildren();
    if (!saved || !Number.isInteger(saved.respondents) || !saved.answers) {
      empty.hidden = false;
      empty.textContent = t.empty;
      total.textContent = "";
      document.getElementById("surveySummary").textContent = window.SafeSpaceApp.getText().about.surveyEmpty;
      return;
    }
    empty.hidden = true;
    total.textContent = saved.respondents + " " + t.totalLabel;
    document.getElementById("surveySummary").textContent =
      window.SafeSpaceApp.getText().about.surveyCount + saved.respondents;

    t.questions.forEach(function (question) {
      const counts = saved.answers[question.id] || { yes: 0, no: 0, unsure: 0 };
      const sum = counts.yes + counts.no + counts.unsure;
      const card = document.createElement("article");
      card.className = "chart-item";
      const heading = document.createElement("h4");
      heading.textContent = question.text;
      card.append(heading);
      if (!sum) {
        const note = document.createElement("p");
        note.className = "hint";
        note.textContent = t.noResponses;
        card.append(note);
        charts.append(card);
        return;
      }

      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 640 114");
      svg.setAttribute("class", "chart-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", question.text);
      const legend = document.createElement("div");
      legend.className = "chart-legend";
      t.answers.forEach(function (answer, index) {
        const count = counts[answer[0]] || 0;
        const percentage = Math.round(count / saved.respondents * 100);
        const y = 8 + index * 36;
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", "0");
        label.setAttribute("y", String(y + 17));
        label.setAttribute("fill", "currentColor");
        label.setAttribute("font-size", "13");
        label.textContent = answer[1];
        const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        background.setAttribute("x", "158");
        background.setAttribute("y", String(y));
        background.setAttribute("width", "405");
        background.setAttribute("height", "22");
        background.setAttribute("rx", "8");
        background.setAttribute("fill", "var(--surface-alt)");
        const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        bar.setAttribute("x", "158");
        bar.setAttribute("y", String(y));
        bar.setAttribute("width", String(Math.max(0, Math.min(405, 405 * count / saved.respondents))));
        bar.setAttribute("height", "22");
        bar.setAttribute("rx", "8");
        bar.setAttribute("fill", colors[index]);
        const value = document.createElementNS("http://www.w3.org/2000/svg", "text");
        value.setAttribute("x", "575");
        value.setAttribute("y", String(y + 17));
        value.setAttribute("fill", "currentColor");
        value.setAttribute("font-size", "13");
        value.setAttribute("font-weight", "700");
        value.textContent = count + " · " + percentage + "%";
        svg.append(label, background, bar, value);

        const legendItem = document.createElement("span");
        legendItem.className = "legend-item";
        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.backgroundColor = colors[index];
        legendItem.append(dot, document.createTextNode(answer[1] + ": " + count));
        legend.append(legendItem);
      });
      card.append(svg, legend);
      charts.append(card);
    });
  }

  function render() {
    const saved = readSaved(true);
    document.getElementById("respondentCount").value = saved && Number.isInteger(saved.respondents) ? saved.respondents : "";
    renderForm(saved);
    renderChart(saved);
  }

  function submit(event) {
    event.preventDefault();
    const t = window.SafeSpaceApp.getText().research;
    const respondentField = document.getElementById("respondentCount");
    const respondents = Number(respondentField.value);
    const questions = t.questions;
    const answers = {};
    let valid = Number.isSafeInteger(respondents) && respondents > 0;
    questions.forEach(function (question) {
      const counts = {};
      t.answers.forEach(function (answer) {
        const field = document.getElementById("answer-" + question.id + "-" + answer[0]);
        const raw = field.value.trim();
        const count = raw === "" ? 0 : Number(raw);
        if (!Number.isSafeInteger(count) || count < 0) valid = false;
        counts[answer[0]] = count;
      });
      if (counts.yes + counts.no + counts.unsure > respondents) valid = false;
      answers[question.id] = counts;
    });
    if (!valid) {
      window.SafeSpaceApp.toast(t.invalid);
      respondentField.focus();
      return;
    }
    const result = window.SafeSpaceStorage.write(storageKey, { respondents: respondents, answers: answers });
    if (!result.ok) {
      window.SafeSpaceApp.toast(t.storageError);
      return;
    }
    document.getElementById("researchStatus").textContent = t.saved;
    render();
  }

  function clear() {
    const t = window.SafeSpaceApp.getText().research;
    const result = window.SafeSpaceStorage.remove(storageKey);
    if (!result.ok) {
      window.SafeSpaceApp.toast(t.storageError);
      return;
    }
    document.getElementById("researchStatus").textContent = t.cleared;
    render();
  }

  function init() {
    document.getElementById("researchForm").addEventListener("submit", submit);
    document.getElementById("clearResearchButton").addEventListener("click", clear);
    render();
  }

  window.SafeSpaceStats = { init: init, render: render };
})();
