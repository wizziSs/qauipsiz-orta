(function () {
  "use strict";

  let topic = "evidence";
  let current = "evidence";
  let history = [];
  let answerState = null;

  function chooseTopic(nextTopic) {
    if (window.SafeSpaceGuideData.topics.indexOf(nextTopic) < 0) return;
    topic = nextTopic;
    current = nextTopic;
    history = [];
    answerState = null;
    render();
  }

  function renderTopics(container, t) {
    container.replaceChildren();
    window.SafeSpaceGuideData.topics.forEach(function (id) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "guide-topic";
      button.textContent = t.topics[id];
      button.setAttribute("aria-pressed", String(topic === id));
      button.addEventListener("click", function () { chooseTopic(id); });
      container.append(button);
    });
  }

  function render() {
    const t = window.SafeSpaceApp.getText().guide;
    const stage = document.getElementById("guideStage");
    renderTopics(document.getElementById("guideTopics"), t);
    stage.replaceChildren();

    const topicSteps = Object.keys(t.steps).filter(function (id) {
      return id === topic || id.indexOf(topic + "Reminder") === 0;
    });
    const currentIndex = topicSteps.indexOf(current);
    const title = document.createElement("h3");
    title.textContent = t.steps[current].title;
    const body = document.createElement("p");
    body.className = "guide-body";
    body.textContent = t.steps[current].body;
    const progress = document.createElement("div");
    progress.className = "progress-track";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", t.progressLabel);
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", String(topicSteps.length));
    progress.setAttribute("aria-valuenow", String(Math.max(1, currentIndex + 1)));
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = (Math.max(1, currentIndex + 1) / topicSteps.length * 100) + "%";
    progress.append(fill);
    stage.append(progress, title, body);

    const question = document.createElement("h4");
    question.textContent = t.steps[current].question;
    stage.append(question);
    const choices = document.createElement("div");
    choices.className = "guide-choices";
    Object.keys(t.steps[current].answers).forEach(function (id) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-soft";
      button.textContent = t.steps[current].answers[id];
      button.disabled = Boolean(answerState);
      button.addEventListener("click", function () {
        answerState = { correct: id === t.steps[current].correct };
        render();
      });
      choices.append(button);
    });
    stage.append(choices);

    if (answerState) {
      const feedback = document.createElement("p");
      feedback.className = "guide-feedback";
      feedback.setAttribute("role", "status");
      feedback.textContent = answerState.correct ? t.steps[current].correctFeedback : t.steps[current].retryFeedback;
      stage.append(feedback);
    }

    const controls = document.createElement("div");
    controls.className = "button-row guide-controls";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "button button-soft";
    back.textContent = t.back;
    back.disabled = history.length === 0;
    back.addEventListener("click", function () {
      if (!history.length) return;
      current = history.pop();
      answerState = null;
      render();
    });
    const next = document.createElement("button");
    next.type = "button";
    next.className = "button button-primary";
    next.textContent = t.next;
    next.disabled = !answerState;
    next.addEventListener("click", function () {
      const branch = answerState.correct ? "nextCorrect" : "nextIncorrect";
      const destination = window.SafeSpaceGuideData.steps[current][branch];
      if (destination === "done") {
        current = topic;
        history = [];
        answerState = null;
        window.SafeSpaceApp.toast(t.finished);
      } else {
        history.push(current);
        current = destination;
        answerState = null;
      }
      render();
    });
    controls.append(back, next);
    stage.append(controls);
  }

  function init() {
    render();
  }

  window.SafeSpaceGuide = { init: init, render: render, chooseTopic: chooseTopic };
})();
