(function () {
  "use strict";

  let level = "easy";
  let index = 0;
  let score = 0;
  let answered = false;
  let lastAnswer = false;
  let answerResults = [];
  let saved = { completed: 0, best: 0 };
  const questionCategories = {
    easy: ["recognition", "reaction", "recognition", "support"],
    medium: ["recognition", "recognition", "support", "reaction"],
    hard: ["recognition", "reaction", "recognition", "support"]
  };

  function loadSaved() {
    const result = window.SafeSpaceStorage.read("quiz");
    if (!result.ok) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.storageError);
      return;
    }
    if (result.value && Number.isInteger(result.value.completed) && Number.isInteger(result.value.best)) {
      saved = result.value;
    }
  }

  function saveCompletion() {
    const next = {
      completed: saved.completed + 1,
      best: Math.max(saved.best, score)
    };
    const result = window.SafeSpaceStorage.write("quiz", next);
    if (!result.ok) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().box.storageError);
      return;
    }
    saved = next;
  }

  function badgeNode(text, earned) {
    const badge = document.createElement("span");
    badge.className = "badge" + (earned ? "" : " badge-locked");
    badge.textContent = (earned ? "✦ " : "○ ") + text;
    return badge;
  }

  function renderBadges() {
    const t = window.SafeSpaceApp.getText().quiz;
    const container = document.getElementById("badgeList");
    container.replaceChildren();
    if (saved.completed === 0) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = t.badgeNone;
      container.append(empty);
      return;
    }
    container.append(
      badgeNode(t.badgeStarter, saved.completed >= 1),
      badgeNode(t.badgeCare, saved.best >= 3),
      badgeNode(t.badgeChampion, saved.best >= 4)
    );
  }

  function renderLevels() {
    const t = window.SafeSpaceApp.getText().quiz;
    const container = document.getElementById("quizLevels");
    container.replaceChildren();
    t.levels.forEach(function (item) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item[1];
      button.setAttribute("aria-pressed", String(level === item[0]));
      button.addEventListener("click", function () {
        level = item[0];
        index = 0;
        score = 0;
        answered = false;
        answerResults = [];
        render();
      });
      container.append(button);
    });
  }

  function render() {
    const t = window.SafeSpaceApp.getText().quiz;
    const questions = t.questions[level];
    renderLevels();
    renderBadges();
    const area = document.getElementById("quizArea");
    area.replaceChildren();

    if (index >= questions.length) {
      const heading = document.createElement("h3");
      heading.textContent = t.result + ": " + score + " / " + questions.length;
      const message = document.createElement("p");
      message.textContent = t.resultMessage;
      const categoriesTitle = document.createElement("h4");
      categoriesTitle.textContent = t.categoriesTitle;
      const categories = document.createElement("div");
      categories.className = "quiz-category-results";
      ["recognition", "reaction", "support"].forEach(function (categoryId) {
        const categoryResults = answerResults.filter(function (result) { return result.category === categoryId; });
        if (!categoryResults.length) return;
        const correctCount = categoryResults.filter(function (result) { return result.correct; }).length;
        const item = document.createElement("article");
        item.className = "quiz-category-card";
        const categoryTitle = document.createElement("h4");
        categoryTitle.textContent = t.categoryLabels[categoryId] + " · " + correctCount + " / " + categoryResults.length;
        const recommendation = document.createElement("p");
        recommendation.textContent = t.categoryAdvice[categoryId];
        item.append(categoryTitle, recommendation);
        categories.append(item);
      });
      const track = document.createElement("div");
      track.className = "progress-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "100");
      const percent = Math.round(score / questions.length * 100);
      track.setAttribute("aria-valuenow", String(percent));
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = percent + "%";
      track.append(fill);
      const restart = document.createElement("button");
      restart.type = "button";
      restart.className = "button button-primary";
      restart.textContent = t.restart;
      restart.addEventListener("click", function () {
        index = 0;
        score = 0;
        answered = false;
        answerResults = [];
        render();
      });
      const planLink = document.createElement("a");
      planLink.href = "#planner";
      planLink.className = "button button-primary";
      planLink.textContent = t.planCta;
      planLink.addEventListener("click", function () { window.SafeSpacePlanner.startNew(); });
      area.append(heading, message, track, categoriesTitle, categories, planLink, restart);
      return;
    }

    const head = document.createElement("div");
    head.className = "quiz-progress-head";
    const progressText = document.createElement("span");
    progressText.textContent = t.question + " " + (index + 1) + " " + t.of + " " + questions.length;
    const scoreText = document.createElement("span");
    scoreText.textContent = score + " " + t.pointsUnit;
    head.append(progressText, scoreText);
    const track = document.createElement("div");
    track.className = "progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", String(questions.length));
    track.setAttribute("aria-valuenow", String(index + (answered ? 1 : 0)));
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = ((index + (answered ? 1 : 0)) / questions.length * 100) + "%";
    track.append(fill);
    const question = questions[index];
    const title = document.createElement("h3");
    title.textContent = question.text;
    area.append(head, track, title);

    const answers = document.createElement("div");
    answers.className = "quiz-answer";
    [[true, t.yes], [false, t.no]].forEach(function (choice) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-soft";
      button.textContent = choice[1];
      button.disabled = answered;
      button.addEventListener("click", function () {
        answered = true;
        lastAnswer = choice[0];
        if (lastAnswer === question.answer) score += 1;
        answerResults.push({
          category: question.category || questionCategories[level][index] || "recognition",
          correct: lastAnswer === question.answer
        });
        if (index === questions.length - 1) saveCompletion();
        render();
      });
      answers.append(button);
    });
    area.append(answers);

    if (answered) {
      const feedback = document.createElement("div");
      const correct = lastAnswer === question.answer;
      feedback.className = "quiz-feedback " + (correct ? "correct" : "incorrect");
      const message = document.createElement("strong");
      message.textContent = correct ? t.correct + " " : t.incorrect + " ";
      const explanation = document.createElement("span");
      explanation.textContent = question.explanation;
      feedback.append(message, explanation);
      const next = document.createElement("button");
      next.type = "button";
      next.className = "button button-primary";
      next.style.marginTop = "14px";
      next.textContent = index === questions.length - 1 ? t.finish : t.next;
      next.addEventListener("click", function () {
        index += 1;
        answered = false;
        render();
      });
      area.append(feedback, next);
    }
  }

  function drawCertificate() {
    const t = window.SafeSpaceApp.getText().quiz;
    const name = document.getElementById("certificateName").value.trim();
    if (!name) {
      window.SafeSpaceApp.toast(t.nameRequired);
      document.getElementById("certificateName").focus();
      return;
    }
    const canvas = document.getElementById("certificateCanvas");
    const context = canvas.getContext("2d");
    if (!context) {
      window.SafeSpaceApp.toast(t.canvasError);
      return;
    }
    const width = canvas.width;
    const height = canvas.height;
    context.fillStyle = "#f4f7f0";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#123e43";
    context.fillRect(0, 0, width, 105);
    context.fillStyle = "#d9f27a";
    context.fillRect(0, height - 23, width, 23);
    context.strokeStyle = "#1a766d";
    context.lineWidth = 6;
    context.strokeRect(30, 30, width - 60, height - 60);
    context.strokeStyle = "#d1e4d7";
    context.lineWidth = 2;
    context.strokeRect(47, 47, width - 94, height - 94);

    context.fillStyle = "#d9f27a";
    context.font = "700 27px system-ui, Segoe UI, sans-serif";
    context.textAlign = "center";
    context.fillText(window.SafeSpaceApp.getText().brand, width / 2, 67);
    context.fillStyle = "#1a766d";
    context.font = "800 26px system-ui, Segoe UI, sans-serif";
    context.fillText(t.certificateTitleText, width / 2, 190);
    context.fillStyle = "#173b3d";
    context.font = "700 54px system-ui, Segoe UI, sans-serif";
    context.fillText(name.slice(0, 50), width / 2, 300, 980);
    context.strokeStyle = "#e9c66c";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(160, 330);
    context.lineTo(width - 160, 330);
    context.stroke();
    context.fillStyle = "#48646a";
    context.font = "24px system-ui, Segoe UI, sans-serif";
    context.fillText(t.certificateSub, width / 2, 395, 950);

    context.beginPath();
    context.arc(width / 2, 520, 66, 0, Math.PI * 2);
    context.fillStyle = "#d9f27a";
    context.fill();
    context.strokeStyle = "#1a766d";
    context.lineWidth = 4;
    context.stroke();
    context.fillStyle = "#174b4b";
    context.font = "700 56px system-ui, Segoe UI, sans-serif";
    context.fillText("✓", width / 2, 540);
    context.fillStyle = "#48646a";
    context.font = "20px system-ui, Segoe UI, sans-serif";
    context.fillText(t.certificateDate + ": " + new Date().toLocaleDateString(), width / 2, 640);
    context.fillStyle = "#173b3d";
    context.font = "700 19px system-ui, Segoe UI, sans-serif";
    context.fillText(t.certificateFooter, width / 2, 700);

    const link = document.createElement("a");
    link.download = "qauipsiz-orta-certificate.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function init() {
    loadSaved();
    document.getElementById("certificateButton").addEventListener("click", drawCertificate);
    render();
  }

  window.SafeSpaceQuiz = { init: init, render: render };
})();
