(function () {
  "use strict";

  let report = null;

  function addReportField(container, label, value) {
    const row = document.createElement("div");
    row.className = "report-row";
    const heading = document.createElement("h2");
    heading.textContent = label;
    const content = document.createElement("p");
    content.textContent = value || window.SafeSpaceApp.getText().evidence.reportEmpty;
    row.append(heading, content);
    container.append(row);
  }

  function renderReport() {
    const t = window.SafeSpaceApp.getText().evidence;
    const container = document.getElementById("printReport");
    container.replaceChildren();
    if (!report) return;
    const title = document.createElement("h1");
    title.textContent = t.reportTitlePrint;
    const subtitle = document.createElement("p");
    subtitle.textContent = t.reportTitle + " · " + t.reportPrepared + ": " + new Date().toLocaleDateString();
    container.append(title, subtitle);
    addReportField(container, t.reportDate, report.date);
    addReportField(container, t.reportPlatform, report.platform);
    addReportField(container, t.reportLink, report.link);
    addReportField(container, t.reportDescription, report.description);
    addReportField(container, t.reportScreenshot, report.screenshot);
  }

  function submit(event) {
    event.preventDefault();
    const t = window.SafeSpaceApp.getText().evidence;
    const description = document.getElementById("evidenceDescription").value.trim();
    if (!description) {
      window.SafeSpaceApp.toast(t.required);
      document.getElementById("evidenceDescription").focus();
      return;
    }
    const linkInput = document.getElementById("evidenceLink");
    if (linkInput.value.trim() && !linkInput.validity.valid) {
      window.SafeSpaceApp.toast(t.invalidLink);
      linkInput.focus();
      return;
    }
    report = {
      date: document.getElementById("evidenceDate").value,
      platform: document.getElementById("evidencePlatform").value.trim(),
      link: linkInput.value.trim(),
      description: description,
      screenshot: document.getElementById("evidenceScreenshot").value.trim()
    };
    renderReport();
    document.getElementById("printEvidenceButton").disabled = false;
  }

  function print() {
    document.body.classList.add("printing-report");
    window.setTimeout(function () { window.print(); }, 40);
  }

  function clear() {
    document.getElementById("evidenceForm").reset();
    report = null;
    document.getElementById("printReport").replaceChildren();
    document.getElementById("printEvidenceButton").disabled = true;
  }

  function init() {
    document.getElementById("evidenceForm").addEventListener("submit", submit);
    document.getElementById("printEvidenceButton").addEventListener("click", print);
    document.getElementById("clearEvidenceButton").addEventListener("click", clear);
    window.addEventListener("afterprint", function () { document.body.classList.remove("printing-report"); });
  }

  window.SafeSpaceEvidence = { init: init, render: renderReport };
})();
