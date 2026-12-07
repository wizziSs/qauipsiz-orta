(function () {
  "use strict";

  const config = window.SafeSpaceConfig;
  const store = window.SafeSpaceStorage;
  const REQUIRED_FIELDS = ["contactMode", "topic", "urgency", "planSummary", "consent"];

  function isGoogleFormUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" &&
        url.hostname === "docs.google.com" &&
        /^\/forms\/(?:d\/e\/|d\/)[^/]+\/viewform\/?$/.test(url.pathname);
    } catch (error) {
      return false;
    }
  }

  function isConfigured(formUrl, fields) {
    if (!isGoogleFormUrl(formUrl) || !fields) return false;
    const allMappingsValid = Object.keys(fields).every(function (key) {
      return !fields[key] || /^entry\.\d+$/.test(fields[key]);
    });
    return allMappingsValid && REQUIRED_FIELDS.every(function (key) { return /^entry\.\d+$/.test(fields[key] || ""); });
  }

  function buildPrefilledUrl(formUrl, fields, values, consentValue) {
    if (!isGoogleFormUrl(formUrl)) throw new Error("A valid HTTPS Google Forms viewform URL is required.");
    if (!fields || !values) throw new Error("Field mappings and values are required.");
    const url = new URL(formUrl);
    url.search = "";
    url.hash = "";
    url.searchParams.set("usp", "pp_url");
    Object.keys(values).forEach(function (key) {
      const entryId = fields[key];
      if (!entryId) return;
      if (!/^entry\.\d+$/.test(entryId)) throw new Error("Invalid Google Forms entry ID for " + key + ".");
      const value = key === "consent" ? consentValue : values[key];
      if (value !== undefined && value !== null && String(value).trim()) {
        url.searchParams.set(entryId, String(value));
      }
    });
    return url.toString();
  }

  function buildFormText(request, t) {
    const rows = [
      [t.fields.contactMode, t.contactModes[request.contactMode]],
      [t.fields.nameOrNick, request.nameOrNick],
      [t.fields.className, request.className],
      [t.fields.contact, request.contact],
      [t.fields.topic, t.topics[request.topic]],
      [t.fields.description, request.description],
      [t.fields.urgency, t.urgencies[request.urgency]],
      [t.fields.planSummary, request.planSummary],
      [t.fields.consent, t.consentValue]
    ];
    return rows.filter(function (row) { return String(row[1] || "").trim(); })
      .map(function (row) { return row[0] + ": " + row[1]; })
      .join("\n");
  }

  function makePrefillValues(request, t) {
    return Object.assign({}, request, {
      contactMode: t.contactModes[request.contactMode],
      topic: t.topics[request.topic],
      urgency: t.urgencies[request.urgency],
      consent: true
    });
  }

  function currentPlanSummary() {
    const plan = window.SafeSpacePlanner.getSavedPlan();
    return window.SafeSpacePlanner.buildSummary(plan, window.SafeSpaceApp.getText().planner.summary);
  }

  function readForm() {
    return {
      contactMode: document.querySelector('input[name="psychologistContactMode"]:checked').value,
      nameOrNick: document.getElementById("psychologistName").value.trim(),
      className: document.getElementById("psychologistClass").value.trim(),
      contact: document.getElementById("psychologistContact").value.trim(),
      topic: document.getElementById("psychologistTopic").value,
      description: document.getElementById("psychologistDescription").value.trim(),
      urgency: document.getElementById("psychologistUrgency").value,
      planSummary: document.getElementById("psychologistPlanSummary").value.trim()
    };
  }

  function setStatus(message, isError) {
    const status = document.getElementById("psychologistStatus");
    status.textContent = message;
    status.dataset.state = isError ? "error" : "success";
  }

  function renderAfter(message) {
    const panel = document.getElementById("psychologistAfter");
    panel.hidden = !message;
    if (message) document.getElementById("psychologistAfterText").textContent = message;
  }

  function render() {
    const t = window.SafeSpaceApp.getText().psychologist;
    const formUrl = config.PSYCHOLOGIST_FORM_URL.trim();
    const configured = isConfigured(formUrl, config.PSYCHOLOGIST_FORM_FIELDS);
    document.getElementById("psychologistMode").textContent = configured ? t.connectedMode : formUrl ? t.invalidConfig : t.demoMode;
    document.getElementById("psychologistMode").dataset.connected = String(configured);
    document.getElementById("psychologistConsentText").textContent = configured ? t.consentOnline : t.consentDemo;
    document.getElementById("psychologistActionButton").textContent = configured ? t.openForm : t.copy;
    document.getElementById("psychologistCopyButton").hidden = true;
    document.getElementById("psychologistExternalLink").hidden = true;
    document.getElementById("psychologistExternalLink").textContent = t.openFallback;
    document.getElementById("psychologistPlanSummary").value = currentPlanSummary();

    const topic = document.getElementById("psychologistTopic");
    const previousTopic = topic.value;
    topic.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = t.chooseTopic;
    topic.append(placeholder);
    Object.keys(t.topics).forEach(function (key) {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = t.topics[key];
      topic.append(option);
    });
    const plan = window.SafeSpacePlanner.getSavedPlan();
    const suggestedTopic = plan && plan.answers ? {
      target: "target",
      witness: "witness",
      actor: "actor"
    }[plan.answers.role] : "";
    topic.value = t.topics[previousTopic] ? previousTopic : suggestedTopic || "";

    const urgency = document.getElementById("psychologistUrgency");
    const previousUrgency = urgency.value;
    urgency.replaceChildren();
    const urgencyPlaceholder = document.createElement("option");
    urgencyPlaceholder.value = "";
    urgencyPlaceholder.textContent = t.chooseUrgency;
    urgency.append(urgencyPlaceholder);
    Object.keys(t.urgencies).forEach(function (key) {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = t.urgencies[key];
      urgency.append(option);
    });
    const suggestedUrgency = plan && plan.urgent ? "very" :
      plan && plan.answers && plan.answers.severity >= 4 ? "important" : "normal";
    urgency.value = t.urgencies[previousUrgency] ? previousUrgency : suggestedUrgency;

    const saved = store.read("psychologistDraft");
    if (!saved.ok) {
      window.SafeSpaceApp.toast(t.storageError);
    } else if (saved.value && typeof saved.value === "object" && saved.value.offlineDraft) {
      const draft = saved.value;
      document.getElementById("psychologistName").value = typeof draft.nameOrNick === "string" ? draft.nameOrNick : "";
      document.getElementById("psychologistClass").value = typeof draft.className === "string" ? draft.className : "";
      document.getElementById("psychologistContact").value = typeof draft.contact === "string" ? draft.contact : "";
      document.getElementById("psychologistTopic").value = t.topics[draft.topic] ? draft.topic : topic.value;
      document.getElementById("psychologistDescription").value = typeof draft.description === "string" ? draft.description : "";
      document.getElementById("psychologistUrgency").value = t.urgencies[draft.urgency] ? draft.urgency : urgency.value;
      const mode = document.querySelector('input[name="psychologistContactMode"][value="' + (draft.contactMode === "named" ? "named" : "anonymous") + '"]');
      if (mode) mode.checked = true;
      updateNamedFields();
      setStatus(t.draftRestored, false);
    }
    updateNamedFields();
  }

  function updateNamedFields() {
    const named = document.querySelector('input[name="psychologistContactMode"]:checked').value === "named";
    document.getElementById("psychologistNameField").hidden = !named;
  }

  function validateConsent() {
    const t = window.SafeSpaceApp.getText().psychologist;
    const form = document.getElementById("psychologistForm");
    if (!form.reportValidity()) return false;
    if (!document.getElementById("psychologistConsent").checked) {
      window.SafeSpaceApp.toast(t.consentRequired);
      document.getElementById("psychologistConsent").focus();
      return false;
    }
    return true;
  }

  function saveOfflineDraft(request) {
    const draft = Object.assign({ offlineDraft: true }, request);
    const result = store.write("psychologistDraft", draft);
    if (!result.ok) {
      const t = window.SafeSpaceApp.getText().psychologist;
      setStatus(t.draftSaveError, true);
      window.SafeSpaceApp.toast(t.storageError);
      return false;
    }
    return true;
  }

  function handleRequest(event) {
    event.preventDefault();
    if (!validateConsent()) return;
    const t = window.SafeSpaceApp.getText().psychologist;
    const request = readForm();
    request.planSummary = currentPlanSummary();
    if (!request.topic || !request.urgency) {
      window.SafeSpaceApp.toast(t.requiredFields);
      return;
    }

    if (!navigator.onLine) {
      if (saveOfflineDraft(request)) setStatus(t.offlineSaved, false);
      renderAfter(t.offlineNext);
      return;
    }

    const formUrl = config.PSYCHOLOGIST_FORM_URL.trim();
    if (!formUrl) {
      document.getElementById("psychologistCopyButton").hidden = false;
      document.getElementById("psychologistCopyButton").textContent = t.copyAgain;
      setStatus(t.demoCopied, false);
      copyText(buildFormText(request, t), t);
      renderAfter(t.demoNext);
      return;
    }
    if (!isConfigured(formUrl, config.PSYCHOLOGIST_FORM_FIELDS)) {
      setStatus(t.invalidConfig, true);
      renderAfter("");
      return;
    }

    const preparedUrl = buildPrefilledUrl(formUrl, config.PSYCHOLOGIST_FORM_FIELDS,
      makePrefillValues(request, t), config.PSYCHOLOGIST_FORM_CONSENT_VALUE);
    const fallback = document.getElementById("psychologistExternalLink");
    fallback.href = preparedUrl;
    fallback.hidden = false;
    window.open(preparedUrl, "_blank", "noopener,noreferrer");
    setStatus(t.formOpened, false);
    renderAfter(t.formNext);
  }

  function copyText(text, t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus(t.copySuccess, false);
      }).catch(function () {
        selectCopyText(text, t);
      });
      return;
    }
    selectCopyText(text, t);
  }

  function selectCopyText(text, t) {
    const output = document.getElementById("psychologistCopyText");
    output.hidden = false;
    output.value = text;
    output.focus();
    output.select();
    setStatus(t.copyFallback, false);
  }

  function copyAgain() {
    const t = window.SafeSpaceApp.getText().psychologist;
    copyText(buildFormText(Object.assign(readForm(), {
      planSummary: currentPlanSummary()
    }), t), t);
  }

  function init() {
    document.getElementById("psychologistForm").addEventListener("submit", handleRequest);
    document.querySelectorAll('input[name="psychologistContactMode"]').forEach(function (input) {
      input.addEventListener("change", updateNamedFields);
    });
    document.getElementById("psychologistCopyButton").addEventListener("click", copyAgain);
    document.getElementById("psychologistClearDraft").addEventListener("click", function () {
      const t = window.SafeSpaceApp.getText().psychologist;
      const result = store.remove("psychologistDraft");
      if (!result.ok) {
        setStatus(t.draftSaveError, true);
        window.SafeSpaceApp.toast(t.storageError);
        return;
      }
      document.getElementById("psychologistForm").reset();
      document.getElementById("psychologistCopyText").hidden = true;
      renderAfter("");
      setStatus(t.draftCleared, false);
      document.getElementById("psychologistCopyButton").hidden = true;
      render();
    });
    window.addEventListener("hashchange", function () {
      if (location.hash === "#psychologist") render();
    });
    render();
  }

  window.SafeSpacePsychologist = {
    buildPrefilledUrl: buildPrefilledUrl,
    buildFormText: buildFormText,
    makePrefillValues: makePrefillValues,
    isConfigured: isConfigured,
    init: init,
    render: render
  };
})();
