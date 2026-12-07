(function () {
  "use strict";

  let selected = 0;
  let stage = "intro";
  let lastChoice = -1;

  function button(text, className, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className || "button button-soft";
    element.textContent = text;
    element.addEventListener("click", action);
    return element;
  }

  function renderPicker() {
    const t = window.SafeSpaceApp.getText();
    const picker = document.getElementById("scenarioPicker");
    picker.replaceChildren();
    t.scenarios.stories.forEach(function (story, index) {
      const option = button((index + 1) + ". " + story.short, "", function () {
        selected = index;
        stage = "intro";
        lastChoice = -1;
        render();
      });
      option.setAttribute("aria-pressed", String(selected === index));
      picker.append(option);
    });

    const roleSelect = document.getElementById("roleSelect");
    const currentRole = roleSelect.value || "target";
    roleSelect.replaceChildren();
    t.scenarios.roles.forEach(function (role) {
      const option = document.createElement("option");
      option.value = role[0];
      option.textContent = role[1];
      roleSelect.append(option);
    });
    roleSelect.value = currentRole;
  }

  function render() {
    const t = window.SafeSpaceApp.getText();
    const story = t.scenarios.stories[selected];
    const role = document.getElementById("roleSelect").value || "target";
    const stageNode = document.getElementById("scenarioStage");
    stageNode.replaceChildren();
    renderPicker();

    const heading = document.createElement("h3");
    heading.textContent = story.title;
    stageNode.append(heading);
    const scene = document.createElement("p");
    scene.className = "scenario-scene";
    scene.textContent = story.scene;
    stageNode.append(scene);

    if (stage === "intro") {
      stageNode.append(button(t.scenarios.start, "button button-primary", function () {
        stage = "choose";
        render();
      }));
      return;
    }

    if (stage === "choose") {
      const prompt = document.createElement("p");
      prompt.textContent = t.scenarios.choice;
      stageNode.append(prompt);
      const options = document.createElement("div");
      options.className = "scenario-options";
      story[role].forEach(function (choice, index) {
        const option = button("", "scenario-option", function () {
          lastChoice = index;
          stage = "outcome";
          render();
        });
        const number = document.createElement("span");
        number.className = "option-number";
        number.textContent = String(index + 1);
        const label = document.createElement("span");
        label.textContent = choice;
        option.append(number, label);
        options.append(option);
      });
      stageNode.append(options);
      return;
    }

    const safeChoice = lastChoice === 1;
    const outcome = document.createElement("div");
    outcome.className = "scenario-outcome " + (safeChoice ? "good" : "caution");
    const outcomeTitle = document.createElement("strong");
    outcomeTitle.textContent = t.scenarios.outcome;
    const outcomeText = document.createElement("p");
    outcomeText.textContent = story.results[lastChoice];
    outcome.append(outcomeTitle, outcomeText);
    stageNode.append(outcome);

    const score = safeChoice ? 100 : lastChoice === 0 ? 35 : 10;
    const scoreBox = document.createElement("div");
    scoreBox.className = "scenario-score";
    const scoreLabel = document.createElement("div");
    scoreLabel.className = "score-label";
    const label = document.createElement("span");
    label.textContent = t.scenarios.score;
    const value = document.createElement("span");
    value.textContent = score + " / 100";
    scoreLabel.append(label, value);
    const track = document.createElement("div");
    track.className = "progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(score));
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = score + "%";
    track.append(fill);
    const note = document.createElement("p");
    note.className = "hint";
    note.textContent = safeChoice ? t.scenarios.support : t.scenarios.scoreNote;
    scoreBox.append(scoreLabel, track, note);
    stageNode.append(scoreBox);
    if (role === "target" && lastChoice !== 1) {
      const support = document.createElement("p");
      support.className = "hint";
      support.textContent = t.scenarios.support;
      stageNode.append(support);
    }
    const complete = document.createElement("p");
    complete.className = "notice notice-calm";
    complete.textContent = t.scenarios.completion;
    stageNode.append(complete);
    stageNode.append(button(t.scenarios.restart, "button button-soft", function () {
      stage = "intro";
      lastChoice = -1;
      render();
    }));
  }

  function init() {
    document.getElementById("roleSelect").addEventListener("change", function () {
      stage = "intro";
      lastChoice = -1;
      render();
    });
    render();
  }

  window.SafeSpaceScenarios = { init: init, render: render };
})();
