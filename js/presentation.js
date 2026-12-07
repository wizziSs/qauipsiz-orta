(function () {
  "use strict";
  const durations = [60, 60, 90, 60, 30];
  const anchors = ["about", "planner", "analyzer", "help", "team"];
  let stepIndex = 0;
  let secondsLeft = 0;
  let timer = null;

  function format(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
  }

  function update() {
    const t = window.SafeSpaceApp.getText().presentation;
    const item = t.steps[stepIndex];
    document.getElementById("presentationTimer").textContent = format(secondsLeft);
    document.getElementById("presentationProgress").textContent =
      t.step + " " + (stepIndex + 1) + " / " + t.steps.length + " · " + t.remaining + " " + format(secondsLeft);
    document.getElementById("presentationStepTitle").textContent = item[0];
    document.getElementById("presentationStepText").textContent = item[1];
    document.getElementById("presentationNext").textContent =
      stepIndex === t.steps.length - 1 ? t.finish : t.next;
    document.getElementById("timerProgress").style.transform = "scaleX(" + Math.max(0, secondsLeft / durations[stepIndex]) + ")";
  }

  function goToStep(index) {
    const t = window.SafeSpaceApp.getText().presentation;
    if (index >= t.steps.length) {
      close();
      window.SafeSpaceApp.toast(t.done);
      return;
    }
    stepIndex = index;
    secondsLeft = durations[stepIndex];
    update();
    document.getElementById(anchors[stepIndex]).scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function close() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    document.getElementById("presentationPanel").hidden = true;
    document.getElementById("presentationStart").focus();
  }

  function start() {
    if (timer !== null) window.clearInterval(timer);
    document.getElementById("presentationPanel").hidden = false;
    goToStep(0);
    timer = window.setInterval(function () {
      secondsLeft -= 1;
      if (secondsLeft <= 0) goToStep(stepIndex + 1);
      else update();
    }, 1000);
    document.getElementById("presentationNext").focus();
  }

  function init() {
    document.getElementById("presentationStart").addEventListener("click", start);
    document.getElementById("presentationNext").addEventListener("click", function () { goToStep(stepIndex + 1); });
    document.getElementById("presentationClose").addEventListener("click", close);
  }

  window.SafeSpacePresentation = { init: init, update: update, close: close };
})();
