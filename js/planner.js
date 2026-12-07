(function () {
  "use strict";

  const ROLE_IDS = ["target", "witness", "actor"];
  const PLATFORM_IDS = ["messenger", "social", "game", "schoolChat", "other"];
  const ISSUE_IDS = ["insult", "threat", "extortion", "fake", "private", "exclusion", "pressure"];
  const DANGER_IDS = ["life", "violence", "selfHarm"];
  const ADULT_IDS = ["parents", "teacher", "psychologist", "adult", "none"];
  const DURATION_IDS = ["today", "days", "week", "longer", "unknown"];
  const FREQUENCY_IDS = ["once", "sometimes", "often", "unknown"];
  const ACTION_IDS = [
    "urgent_now", "not_your_fault", "pause_before_reply", "save_evidence", "tell_trusted_adult",
    "report_or_block", "check_in_with_adult", "review_safety", "keep_support_nearby",
    "do_not_spread", "support_privately", "ask_if_support_needed", "check_in_with_person",
    "stop_and_do_not_spread", "listen_without_excuses", "apologize_without_pressure",
    "repair_with_adult", "make_repeat_prevention_plan", "respect_boundaries",
    "do_not_pay_or_comply", "save_extortion_evidence", "do_not_forward_demands",
    "stop_demands", "talk_with_adult_about_harm", "do_not_forward_private_content",
    "report_fake_account", "use_game_mute_report", "ask_school_adult", "use_platform_tools"
  ];
  const store = window.SafeSpaceStorage;
  let state = emptyState();

  function emptyAnswers() {
    return {
      role: "",
      platform: "",
      issues: [],
      duration: "",
      frequency: "",
      severity: null,
      dangers: [],
      adults: []
    };
  }

  function emptyState() {
    return { answers: emptyAnswers(), step: 0, plan: null, completed: [] };
  }

  function unique(values) {
    return values.filter(function (value, index) { return values.indexOf(value) === index; });
  }

  function normalizeAnswers(raw) {
    const answers = raw || {};
    return {
      role: ROLE_IDS.indexOf(answers.role) >= 0 ? answers.role : "",
      platform: PLATFORM_IDS.indexOf(answers.platform) >= 0 ? answers.platform : "",
      issues: Array.isArray(answers.issues) ? unique(answers.issues.filter(function (id) { return ISSUE_IDS.indexOf(id) >= 0; })) : [],
      duration: DURATION_IDS.indexOf(answers.duration) >= 0 ? answers.duration : "",
      frequency: FREQUENCY_IDS.indexOf(answers.frequency) >= 0 ? answers.frequency : "",
      severity: Number.isInteger(answers.severity) && answers.severity >= 1 && answers.severity <= 5 ? answers.severity : null,
      dangers: Array.isArray(answers.dangers) ? unique(answers.dangers.filter(function (id) { return DANGER_IDS.indexOf(id) >= 0; })) : [],
      adults: Array.isArray(answers.adults) ? unique(answers.adults.filter(function (id) { return ADULT_IDS.indexOf(id) >= 0; })) : []
    };
  }

  function normalizePlan(raw) {
    if (!raw || typeof raw !== "object" || typeof raw.urgent !== "boolean" ||
        typeof raw.createdAt !== "string" || Number.isNaN(new Date(raw.createdAt).getTime())) return null;
    const answers = normalizeAnswers(raw.answers);
    if (!answers.role || raw.urgent !== (answers.severity === 5 || answers.dangers.length > 0)) return null;
    const stages = {};
    for (const stage of ["today", "threeDays", "week"]) {
      if (!Array.isArray(raw.stages && raw.stages[stage]) ||
          raw.stages[stage].some(function (id) { return ACTION_IDS.indexOf(id) < 0; })) return null;
      stages[stage] = unique(raw.stages[stage]);
    }
    return { answers: answers, urgent: raw.urgent, createdAt: raw.createdAt, stages: stages };
  }

  function buildPlan(rawAnswers, dateValue) {
    const answers = normalizeAnswers(rawAnswers);
    if (!answers.role) throw new Error("A role is required to build a help plan.");
    const urgent = answers.severity === 5 || answers.dangers.length > 0;
    const plan = {
      answers: answers,
      urgent: urgent,
      createdAt: dateValue || new Date().toISOString(),
      stages: { today: [], threeDays: [], week: [] }
    };

    if (urgent) {
      plan.stages.today = ["urgent_now"];
      return plan;
    }

    if (answers.role === "target") {
      plan.stages.today.push("not_your_fault", "pause_before_reply", "save_evidence", "tell_trusted_adult");
      plan.stages.threeDays.push("report_or_block", "check_in_with_adult");
      plan.stages.week.push("review_safety", "keep_support_nearby");
    } else if (answers.role === "witness") {
      plan.stages.today.push("do_not_spread", "support_privately", "save_evidence", "tell_trusted_adult");
      plan.stages.threeDays.push("ask_if_support_needed", "report_or_block");
      plan.stages.week.push("check_in_with_person", "keep_support_nearby");
    } else {
      plan.stages.today.push("stop_and_do_not_spread", "listen_without_excuses");
      plan.stages.threeDays.push("apologize_without_pressure", "repair_with_adult");
      plan.stages.week.push("make_repeat_prevention_plan", "respect_boundaries");
    }

    if (answers.issues.indexOf("extortion") >= 0) {
      if (answers.role === "target") plan.stages.today.unshift("do_not_pay_or_comply", "save_extortion_evidence");
      else if (answers.role === "witness") plan.stages.today.unshift("do_not_forward_demands", "save_extortion_evidence");
      else plan.stages.today.unshift("stop_demands", "talk_with_adult_about_harm");
    }
    if (answers.issues.indexOf("private") >= 0) {
      plan.stages.today.unshift("do_not_forward_private_content");
    }
    if (answers.issues.indexOf("fake") >= 0) {
      plan.stages.today.push("report_fake_account");
    }

    if (answers.platform === "game") plan.stages.today.push("use_game_mute_report");
    else if (answers.platform === "schoolChat") plan.stages.today.push("ask_school_adult");
    else if (answers.platform === "messenger" || answers.platform === "social") plan.stages.today.push("use_platform_tools");
    plan.stages.today = unique(plan.stages.today);
    plan.stages.threeDays = unique(plan.stages.threeDays);
    plan.stages.week = unique(plan.stages.week);
    return plan;
  }

  function buildSummary(plan, t) {
    if (!plan || !plan.answers) return t.noPlan;
    const answers = plan.answers;
    const roles = t.roles;
    const platforms = t.platforms;
    const issues = answers.issues.length ? answers.issues.map(function (id) { return t.issues[id]; }).join(", ") : t.notSpecified;
    const adults = answers.adults.filter(function (id) { return id !== "none"; }).map(function (id) { return t.adults[id]; });
    const timing = [answers.duration, answers.frequency].filter(Boolean).map(function (id) { return t.timing[id]; }).join(" / ");
    const lines = [
      t.role + ": " + (roles[answers.role] || t.notSpecified),
      t.platform + ": " + (platforms[answers.platform] || t.notSpecified),
      t.issuesLabel + ": " + issues,
      t.timingLabel + ": " + (timing || t.notSpecified),
      t.severity + ": " + (answers.severity ? t.severityValue.replace("{value}", String(answers.severity)) : t.notSpecified),
      t.trustedAdult + ": " + (adults.length ? adults.join(", ") : answers.adults.indexOf("none") >= 0 ? t.noTrustedAdult : t.notSpecified)
    ];
    if (plan.urgent) lines.push(t.urgent);
    return lines.join("\n");
  }

  function saveState() {
    const result = store.write("planner", state);
    if (!result.ok) window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().planner.storageError);
  }

  function loadState() {
    const result = store.read("planner");
    if (!result.ok) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().planner.storageError);
      return;
    }
    const saved = result.value;
    if (!saved || typeof saved !== "object") return;
    const plan = normalizePlan(saved.plan);
    const planActionIds = plan ? [].concat(plan.stages.today, plan.stages.threeDays, plan.stages.week) : [];
    state = {
      answers: normalizeAnswers(saved.answers),
      step: Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= 5 ? saved.step : 0,
      plan: plan,
      completed: Array.isArray(saved.completed) ? unique(saved.completed.filter(function (id) { return planActionIds.indexOf(id) >= 0; })) : []
    };
  }

  function optionButton(label, selected, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-button";
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function optionCheckbox(label, checked, onChange) {
    const wrapper = document.createElement("label");
    wrapper.className = "option-check";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = checked;
    input.addEventListener("change", function () { onChange(input.checked); });
    const text = document.createElement("span");
    text.textContent = label;
    wrapper.append(input, text);
    return wrapper;
  }

  function updateCollection(collection, id, checked, noneId) {
    const current = collection.slice();
    if (noneId && id === noneId) return checked ? [noneId] : [];
    const withoutNone = noneId ? current.filter(function (item) { return item !== noneId; }) : current;
    if (checked && withoutNone.indexOf(id) < 0) withoutNone.push(id);
    if (!checked) return withoutNone.filter(function (item) { return item !== id; });
    return withoutNone;
  }

  function appendFieldset(container, legendText, choices) {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "planner-fieldset";
    const legend = document.createElement("legend");
    legend.textContent = legendText;
    fieldset.append(legend);
    const list = document.createElement("div");
    list.className = "planner-choices";
    choices.forEach(function (choice) { list.append(choice); });
    fieldset.append(list);
    container.append(fieldset);
  }

  function isUrgent() {
    return state.answers.severity === 5 || state.answers.dangers.length > 0;
  }

  function appendImmediateNotice(container, t) {
    if (!isUrgent()) return;
    const notice = document.createElement("div");
    notice.className = "danger-notice";
    notice.setAttribute("role", "alert");
    const message = document.createElement("p");
    message.textContent = t.urgentNow;
    const contactNote = document.createElement("p");
    contactNote.textContent = t.urgentContacts;
    const link = document.createElement("a");
    link.href = "#help";
    link.textContent = t.contactsLink;
    notice.append(message, contactNote, buildContactList(), link);
    container.append(notice);
  }

  function buildContactList() {
    const help = window.SafeSpaceApp.getText().help;
    const list = document.createElement("ul");
    help.contacts.forEach(function (contact) {
      const item = document.createElement("li");
      item.textContent = contact.title + ": " + contact.detail + (contact.verify ? " " + help.check : "");
      list.append(item);
    });
    return list;
  }

  function renderWizard() {
    const t = window.SafeSpaceApp.getText().planner;
    const wizard = document.getElementById("plannerWizard");
    wizard.replaceChildren();
    const header = document.createElement("div");
    header.className = "planner-step-head";
    const location = document.createElement("p");
    location.className = "eyebrow eyebrow-dark";
    location.textContent = t.stepLabel + " " + (state.step + 1) + " / 6";
    const track = document.createElement("div");
    track.className = "progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", t.progressLabel);
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "6");
    track.setAttribute("aria-valuenow", String(state.step + 1));
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = ((state.step + 1) / 6 * 100) + "%";
    track.append(fill);
    header.append(location, track);
    const title = document.createElement("h3");
    title.textContent = t.steps[state.step].title;
    const prompt = document.createElement("p");
    prompt.className = "hint";
    prompt.textContent = t.steps[state.step].prompt;
    wizard.append(header, title, prompt);

    if (state.step === 0) {
      appendFieldset(wizard, t.steps[0].legend, t.options.roles.map(function (option) {
        return optionButton(option[1], state.answers.role === option[0], function () {
          state.answers.role = option[0];
          saveState();
          render();
        });
      }));
      if (state.answers.role) {
        const quick = document.createElement("button");
        quick.type = "button";
        quick.className = "button button-primary quick-plan-button";
        quick.textContent = t.quickPlan;
        quick.addEventListener("click", function () { generatePlan(true); });
        wizard.append(quick);
      }
    } else if (state.step === 1) {
      appendFieldset(wizard, t.steps[1].legend, t.options.platforms.map(function (option) {
        return optionButton(option[1], state.answers.platform === option[0], function () {
          state.answers.platform = option[0];
          saveState();
          render();
        });
      }));
    } else if (state.step === 2) {
      appendFieldset(wizard, t.steps[2].legend, t.options.issues.map(function (option) {
        return optionCheckbox(option[1], state.answers.issues.indexOf(option[0]) >= 0, function (checked) {
          state.answers.issues = updateCollection(state.answers.issues, option[0], checked);
          saveState();
          refreshNextButton();
        });
      }));
      const hint = document.createElement("p");
      hint.className = "hint";
      hint.textContent = t.skipIssues;
      wizard.append(hint);
    } else if (state.step === 3) {
      const duration = document.createElement("label");
      duration.htmlFor = "plannerDuration";
      duration.textContent = t.steps[3].durationLabel;
      const durationSelect = document.createElement("select");
      durationSelect.id = "plannerDuration";
      durationSelect.setAttribute("aria-label", t.steps[3].durationLabel);
      t.options.durations.forEach(function (option) {
        const item = document.createElement("option");
        item.value = option[0];
        item.textContent = option[1];
        item.selected = option[0] === state.answers.duration;
        durationSelect.append(item);
      });
      durationSelect.addEventListener("change", function () {
        state.answers.duration = durationSelect.value;
        saveState();
        refreshNextButton();
      });
      const frequency = document.createElement("label");
      frequency.htmlFor = "plannerFrequency";
      frequency.textContent = t.steps[3].frequencyLabel;
      const frequencySelect = document.createElement("select");
      frequencySelect.id = "plannerFrequency";
      frequencySelect.setAttribute("aria-label", t.steps[3].frequencyLabel);
      t.options.frequencies.forEach(function (option) {
        const item = document.createElement("option");
        item.value = option[0];
        item.textContent = option[1];
        item.selected = option[0] === state.answers.frequency;
        frequencySelect.append(item);
      });
      frequencySelect.addEventListener("change", function () {
        state.answers.frequency = frequencySelect.value;
        saveState();
        refreshNextButton();
      });
      wizard.append(duration, durationSelect, frequency, frequencySelect);
    } else if (state.step === 4) {
      appendFieldset(wizard, t.steps[4].severityLabel, t.options.severity.map(function (value) {
        return optionButton(String(value), state.answers.severity === value, function () {
          state.answers.severity = value;
          saveState();
          render();
        });
      }));
      appendFieldset(wizard, t.steps[4].dangerLabel, t.options.dangers.map(function (option) {
        return optionCheckbox(option[1], state.answers.dangers.indexOf(option[0]) >= 0, function (checked) {
          state.answers.dangers = updateCollection(state.answers.dangers, option[0], checked);
          saveState();
          render();
        });
      }));
      appendImmediateNotice(wizard, t);
    } else {
      appendFieldset(wizard, t.steps[5].legend, t.options.adults.map(function (option) {
        return optionCheckbox(option[1], state.answers.adults.indexOf(option[0]) >= 0, function (checked) {
          state.answers.adults = updateCollection(state.answers.adults, option[0], checked, "none");
          saveState();
          refreshNextButton();
        });
      }));
    }

    const actions = document.createElement("div");
    actions.className = "button-row planner-controls";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "button button-soft";
    back.textContent = t.back;
    back.disabled = state.step === 0;
    back.addEventListener("click", function () {
      if (state.step === 0) return;
      state.step -= 1;
      saveState();
      render();
    });
    actions.append(back);
    const next = document.createElement("button");
    next.type = "button";
    next.className = "button button-primary";
    next.textContent = state.step === 5 ? t.build : t.next;
    next.disabled = !canContinue();
    next.addEventListener("click", function () {
      if (!canContinue()) {
        window.SafeSpaceApp.toast(t.answerRequired);
        return;
      }
      if (state.step === 5) generatePlan(false);
      else {
        state.step += 1;
        saveState();
        render();
      }
    });
    actions.append(next);
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "button button-quiet";
    reset.textContent = t.restart;
    reset.addEventListener("click", resetPlan);
    actions.append(reset);
    wizard.append(actions);
  }

  function canContinue() {
    const answers = state.answers;
    if (state.step === 0) return Boolean(answers.role);
    if (state.step === 1) return Boolean(answers.platform);
    if (state.step === 2) return true;
    if (state.step === 3) return Boolean(answers.duration && answers.frequency);
    if (state.step === 4) return answers.severity !== null;
    return answers.adults.length > 0;
  }

  function refreshNextButton() {
    const button = document.querySelector("#plannerWizard .planner-controls .button-primary");
    if (button) button.disabled = !canContinue();
  }

  function renderPlan() {
    const t = window.SafeSpaceApp.getText().planner;
    const result = document.getElementById("plannerResult");
    result.replaceChildren();
    if (!state.plan) return;
    const heading = document.createElement("div");
    heading.className = "plan-result-heading";
    const title = document.createElement("h3");
    title.textContent = t.resultTitle;
    const date = document.createElement("p");
    date.className = "hint";
    date.textContent = t.prepared + ": " + new Date(state.plan.createdAt).toLocaleDateString(window.SafeSpaceApp.getLanguage() === "kk" ? "kk-KZ" : "ru-RU");
    heading.append(title, date);
    result.append(heading);

    if (state.plan.urgent) {
      const urgent = document.createElement("div");
      urgent.className = "danger-notice";
      urgent.setAttribute("role", "alert");
      const message = document.createElement("p");
      message.textContent = t.urgentNow;
      const contacts = document.createElement("p");
      contacts.textContent = t.urgentContacts;
      const contactList = buildContactList();
      const link = document.createElement("a");
      link.href = "#help";
      link.textContent = t.contactsLink;
      urgent.append(message, contacts, contactList, link);
      result.append(urgent);
    } else {
      const ids = [];
      ["today", "threeDays", "week"].forEach(function (stage) {
        const section = document.createElement("section");
        section.className = "plan-stage";
        const stageTitle = document.createElement("h4");
        stageTitle.textContent = t.stages[stage];
        const list = document.createElement("div");
        list.className = "plan-actions";
        state.plan.stages[stage].forEach(function (actionId) {
          ids.push(actionId);
          const label = document.createElement("label");
          label.className = "plan-check";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.checked = state.completed.indexOf(actionId) >= 0;
          input.addEventListener("change", function () {
            state.completed = updateCollection(state.completed, actionId, input.checked);
            saveState();
            updatePlanProgress(state.plan.stages.today.length + state.plan.stages.threeDays.length + state.plan.stages.week.length);
          });
          const text = document.createElement("span");
          text.textContent = t.actions[actionId];
          label.append(input, text);
          list.append(label);
        });
        section.append(stageTitle, list);
        result.append(section);
      });
      const progressWrap = document.createElement("div");
      progressWrap.className = "plan-progress";
      const progressText = document.createElement("p");
      progressText.id = "planProgressText";
      progressText.className = "score-label";
      const progressTrack = document.createElement("div");
      progressTrack.id = "planProgressTrack";
      progressTrack.className = "progress-track";
      progressTrack.setAttribute("role", "progressbar");
      progressTrack.setAttribute("aria-label", t.progressLabel);
      progressTrack.setAttribute("aria-valuemin", "0");
      progressTrack.setAttribute("aria-valuemax", String(ids.length));
      const fill = document.createElement("div");
      fill.id = "planProgressFill";
      fill.className = "progress-fill";
      progressTrack.append(fill);
      progressWrap.append(progressText, progressTrack);
      result.append(progressWrap);
      updatePlanProgress(ids.length);
    }

    const controls = document.createElement("div");
    controls.className = "button-row planner-result-controls";
    const printButton = document.createElement("button");
    printButton.type = "button";
    printButton.className = "button button-soft";
    printButton.textContent = t.print;
    printButton.addEventListener("click", printPlan);
    const psychologistLink = document.createElement("a");
    psychologistLink.href = "#psychologist";
    psychologistLink.className = "button button-primary";
    psychologistLink.textContent = t.toPsychologist;
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "button button-quiet";
    edit.textContent = t.edit;
    edit.addEventListener("click", function () {
      state.plan = null;
      state.step = 0;
      saveState();
      render();
    });
    controls.append(printButton, psychologistLink, edit);
    result.append(controls);
  }

  function updatePlanProgress(total) {
    const text = document.getElementById("planProgressText");
    const track = document.getElementById("planProgressTrack");
    const fill = document.getElementById("planProgressFill");
    if (!text || !track || !fill) return;
    const done = state.completed.length;
    text.textContent = window.SafeSpaceApp.getText().planner.progressText.replace("{done}", String(done)).replace("{total}", String(total));
    track.setAttribute("aria-valuenow", String(done));
    fill.style.width = total ? (done / total * 100) + "%" : "0%";
  }

  function render() {
    document.getElementById("plannerWizard").hidden = Boolean(state.plan);
    document.getElementById("plannerResult").hidden = !state.plan;
    if (state.plan) renderPlan();
    else renderWizard();
  }

  function generatePlan(quick) {
    if (quick && !state.answers.role) return;
    if (!quick && !canContinue()) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().planner.answerRequired);
      return;
    }
    state.plan = buildPlan(state.answers);
    state.completed = [];
    saveState();
    render();
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("plannerResult").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function startForRole(role, quick) {
    if (ROLE_IDS.indexOf(role) < 0) return;
    state = emptyState();
    state.answers.role = role;
    state.step = 0;
    if (quick) {
      state.plan = buildPlan(state.answers);
      state.completed = [];
    }
    saveState();
    render();
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("planner").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    document.getElementById("plannerHeading").focus();
  }

  function startNew() {
    state = emptyState();
    saveState();
    render();
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("planner").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    document.getElementById("plannerHeading").focus();
  }

  function getSavedPlan() {
    return state.plan || null;
  }

  function resetPlan() {
    const result = store.remove("planner");
    if (!result.ok) {
      window.SafeSpaceApp.toast(window.SafeSpaceApp.getText().planner.storageError);
      return;
    }
    state = emptyState();
    render();
  }

  function printPlan() {
    document.body.classList.add("printing-plan");
    window.setTimeout(function () { window.print(); }, 40);
  }

  function init() {
    loadState();
    document.getElementById("planner").addEventListener("click", function (event) {
      const link = event.target.closest('a[href="#help"]');
      if (link) {
        const target = document.getElementById("helpHeading");
        if (target) {
          event.preventDefault();
          window.history.pushState(null, "", link.hash);
          target.focus();
        }
      }
    });
    window.addEventListener("afterprint", function () { document.body.classList.remove("printing-plan"); });
    render();
  }

  window.SafeSpacePlanner = {
    buildPlan: buildPlan,
    buildSummary: buildSummary,
    init: init,
    render: render,
    startForRole: startForRole,
    startNew: startNew,
    getSavedPlan: getSavedPlan,
    reset: resetPlan
  };
})();
