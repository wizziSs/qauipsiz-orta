(function () {
  "use strict";

  const store = window.SafeSpaceStorage;
  let language = "kk";
  let theme = "light";
  let toastTimer = null;
  const textAt = function (path) {
    return path.split(".").reduce(function (value, key) { return value && value[key]; }, window.SafeSpaceI18n[language]);
  };

  function getText() { return window.SafeSpaceI18n[language]; }

  function toast(message) {
    const node = document.getElementById("toast");
    node.textContent = message;
    node.classList.add("is-visible");
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { node.classList.remove("is-visible"); }, 4200);
  }

  window.SafeSpaceApp = {
    getText: getText,
    getLanguage: function () { return language; },
    toast: toast,
    render: render
  };

  function renderNavigation() {
    const t = getText();
    document.getElementById("siteNav").setAttribute("aria-label", t.common.navLabel);
    document.getElementById("mobileNavigation").setAttribute("aria-label", t.common.navLabel);
    [["navigation", false], ["mobileNavigation", true]].forEach(function (target) {
      const container = document.getElementById(target[0]);
      container.replaceChildren();
      t.nav.forEach(function (item) {
        const link = document.createElement("a");
        link.href = "#" + item[0];
        link.textContent = item[1];
        if (target[1]) link.setAttribute("aria-label", item[1]);
        link.addEventListener("click", closeMenu);
        container.append(link);
      });
      if (target[0] === "navigation") {
        const presentationLink = document.createElement("a");
        presentationLink.className = "mobile-presentation-link";
        presentationLink.href = "#presentationStart";
        presentationLink.textContent = t.presentation.start;
        presentationLink.addEventListener("click", function (event) {
          event.preventDefault();
          closeMenu();
          document.getElementById("presentationStart").click();
        });
        container.append(presentationLink);
      }
    });
  }

  function renderAboutCards() {
    const container = document.getElementById("aboutCards");
    container.replaceChildren();
    getText().about.cards.forEach(function (item) {
      const card = document.createElement("article");
      card.className = "info-card";
      const icon = document.createElement("span");
      icon.className = "card-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = item[2];
      const heading = document.createElement("h3");
      heading.textContent = item[0];
      const text = document.createElement("p");
      text.textContent = item[1];
      card.append(icon, heading, text);
      container.append(card);
    });
  }

  function renderQuickTools() {
    const container = document.getElementById("quickToolLinks");
    container.replaceChildren();
    getText().about.quickLinks.forEach(function (item) {
      const link = document.createElement("a");
      link.className = "quick-tool-link";
      link.href = "#" + item[0];
      link.textContent = item[1];
      container.append(link);
    });
  }

  function renderHelp() {
    const t = getText().help;
    const cards = document.getElementById("helpContacts");
    cards.replaceChildren();
    t.contacts.forEach(function (contact) {
      const article = document.createElement("article");
      article.className = "help-card";
      const title = document.createElement("h3");
      title.textContent = contact.title;
      const body = document.createElement("p");
      body.textContent = contact.text;
      const detail = document.createElement("p");
      detail.className = "help-detail";
      detail.textContent = contact.detail + (contact.verify ? " " + t.check : "");
      article.append(title, body, detail);
      if (contact.verify) {
        const checked = document.createElement("p");
        checked.className = "help-date";
        checked.textContent = t.dateLabel + " ______________";
        article.append(checked);
      }
      cards.append(article);
    });
    const questions = document.getElementById("psychologistQuestions");
    questions.replaceChildren();
    t.questions.forEach(function (question) {
      const item = document.createElement("span");
      item.className = "question-chip";
      item.textContent = question;
      questions.append(item);
    });
  }

  function renderRoadmap() {
    const t = getText().roadmap;
    const container = document.getElementById("roadmapItems");
    container.replaceChildren();
    t.items.forEach(function (step, index) {
      const card = document.createElement("article");
      card.className = "roadmap-item";
      card.dataset.current = String(index === 0);
      const version = document.createElement("span");
      version.className = "roadmap-version";
      version.textContent = step[0];
      const heading = document.createElement("h3");
      heading.textContent = step[1];
      const description = document.createElement("p");
      description.textContent = step[2];
      card.append(version, heading, description);
      container.append(card);
    });
  }

  function renderTeam() {
    const t = getText().team;
    const container = document.getElementById("teamCards");
    container.replaceChildren();
    t.members.forEach(function (memberName) {
      const card = document.createElement("article");
      card.className = "team-card";
      const name = document.createElement("h3");
      name.textContent = memberName;
      card.append(name);
      container.append(card);
    });
    [[t.consultantTitle, t.consultant], [t.thanksTitle, t.thanks]].forEach(function (item) {
      const card = document.createElement("article");
      card.className = "team-card";
      const heading = document.createElement("h3");
      heading.textContent = item[0];
      const content = document.createElement("p");
      content.textContent = item[1];
      card.append(heading, content);
      container.append(card);
    });
  }

  function renderPrivacy() {
    const points = document.getElementById("privacyPoints");
    points.replaceChildren();
    const privacy = getText().privacy;
    const formConnected = window.SafeSpacePsychologist.isConfigured(
      window.SafeSpaceConfig.PSYCHOLOGIST_FORM_URL,
      window.SafeSpaceConfig.PSYCHOLOGIST_FORM_FIELDS
    );
    const formState = formConnected ? privacy.formStateConnected : privacy.formStateDemo;
    privacy.points.forEach(function (point) {
      const item = document.createElement("li");
      item.textContent = point.replace("{formState}", formState);
      points.append(item);
    });
  }

  function updateThemeButton() {
    const t = getText().common;
    const button = document.getElementById("themeButton");
    const label = theme === "dark" ? t.light : t.dark;
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function updateTranslations() {
    const t = getText();
    document.documentElement.lang = language;
    document.title = t.common.documentTitle;
    document.querySelector('meta[name="description"]').content = t.common.metaDescription;
    document.querySelector(".brand").setAttribute("aria-label", t.brand);
    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      const value = textAt(element.dataset.i18n);
      if (typeof value === "string") element.textContent = value;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (element) {
      const value = textAt(element.dataset.i18nAria);
      if (typeof value === "string") element.setAttribute("aria-label", value);
    });
    document.getElementById("languageButton").textContent = t.common.language;
    document.getElementById("languageButton").setAttribute("aria-label", t.common.switchLanguage);
    document.getElementById("menuToggle").setAttribute("aria-label", t.menu);
    document.getElementById("presentationClose").setAttribute("aria-label", t.common.close);
    document.getElementById("messageInput").placeholder = t.analyzer.placeholder;
    document.getElementById("inboxInput").placeholder = t.box.placeholder;
    document.getElementById("certificateName").placeholder = t.quiz.namePlaceholder;
    document.getElementById("evidenceDate").setAttribute("aria-label", t.evidence.date);
    updateThemeButton();
    renderNavigation();
    renderAboutCards();
    renderQuickTools();
    renderHelp();
    renderRoadmap();
    renderTeam();
    renderPrivacy();
    if (window.SafeSpaceScenarios) window.SafeSpaceScenarios.render();
    if (window.SafeSpaceAdvice) window.SafeSpaceAdvice.render();
    if (window.SafeSpaceEvidence) window.SafeSpaceEvidence.render();
    if (window.SafeSpaceBox) window.SafeSpaceBox.render();
    if (window.SafeSpaceQuiz) window.SafeSpaceQuiz.render();
    if (window.SafeSpaceStats) window.SafeSpaceStats.render();
    if (window.SafeSpacePresentation) window.SafeSpacePresentation.update();
    if (window.SafeSpacePlanner) window.SafeSpacePlanner.render();
    if (window.SafeSpaceGuide) window.SafeSpaceGuide.render();
    if (window.SafeSpacePsychologist) window.SafeSpacePsychologist.render();
  }

  function render() { updateTranslations(); }

  function saveSettings() {
    const result = store.write("settings", { language: language, theme: theme });
    if (!result.ok) toast(getText().box.storageError);
  }

  function applyTheme(next) {
    theme = next === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    updateThemeButton();
    saveSettings();
  }

  function closeMenu() {
    document.getElementById("siteNav").classList.remove("is-open");
    document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  }

  function observeSections() {
    if (!("IntersectionObserver" in window)) return;
    const navLinks = document.querySelectorAll("#navigation a");
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          if (link.hash === "#" + entry.target.id) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (section) { observer.observe(section); });
  }

  function showAnalysis() {
    const text = document.getElementById("messageInput").value;
    const t = getText().analyzer;
    const result = document.getElementById("checkerResult");
    result.replaceChildren();
    if (!text.trim()) {
      toast(t.empty);
      document.getElementById("messageInput").focus();
      return;
    }
    const analysis = window.SafeSpaceAnalyzer.analyze(text);
    const card = document.createElement("article");
    card.className = "result-card";
    card.dataset.level = analysis.level;
    const title = document.createElement("h3");
    title.textContent = t.score + ": " + analysis.score + " / 100 · " + t[analysis.level];
    const intro = document.createElement("p");
    intro.textContent = analysis.matches.length ? t.found : t.noMatch;
    card.append(title, intro);

    if (analysis.matches.length) {
      const categoryList = document.createElement("ul");
      categoryList.className = "category-list";
      analysis.matches.forEach(function (match) {
        const category = t.signs[match.id];
        const item = document.createElement("li");
        const label = document.createElement("strong");
        label.textContent = category.title;
        const explanation = document.createElement("span");
        explanation.textContent = category.help;
        item.append(label, explanation);
        categoryList.append(item);
      });
      card.append(categoryList);
      const matchedRanges = analysis.matches.reduce(function (all, match) {
        return all.concat(match.ranges);
      }, []).sort(function (a, b) { return a.start - b.start || b.end - a.end; });
      const merged = [];
      matchedRanges.forEach(function (range) {
        const previous = merged[merged.length - 1];
        if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
        else merged.push({ start: range.start, end: range.end });
      });
      const highlighted = document.createElement("p");
      highlighted.className = "highlighted-text";
      let cursor = 0;
      merged.forEach(function (range) {
        highlighted.append(document.createTextNode(text.slice(cursor, range.start)));
        const mark = document.createElement("mark");
        mark.textContent = text.slice(range.start, range.end);
        highlighted.append(mark);
        cursor = range.end;
      });
      highlighted.append(document.createTextNode(text.slice(cursor)));
      card.append(highlighted);
    }

    const nextTitle = document.createElement("h3");
    nextTitle.textContent = t.nextStepsTitle;
    const list = document.createElement("ol");
    t.nextSteps.forEach(function (step) {
      const item = document.createElement("li");
      item.textContent = step;
      list.append(item);
    });
    const track = document.createElement("div");
    track.className = "progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(analysis.score));
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = analysis.score + "%";
    track.append(fill);
    card.append(nextTitle, list, track);
    if (analysis.urgent) {
      const danger = document.createElement("p");
      danger.className = "danger-notice";
      danger.setAttribute("role", "alert");
      danger.textContent = t.danger;
      card.append(danger);
    }
    result.append(card);
  }

  function init() {
    const settings = store.read("settings");
    if (settings.ok && settings.value) {
      if (settings.value.language === "ru" || settings.value.language === "kk") language = settings.value.language;
      theme = settings.value.theme === "dark" ? "dark" : "light";
    }
    document.documentElement.dataset.theme = theme;

    document.getElementById("languageButton").addEventListener("click", function () {
      language = language === "kk" ? "ru" : "kk";
      saveSettings();
      render();
    });
    document.getElementById("themeButton").addEventListener("click", function () {
      applyTheme(theme === "dark" ? "light" : "dark");
    });
    document.getElementById("menuToggle").addEventListener("click", function () {
      const nav = document.getElementById("siteNav");
      const isOpen = nav.classList.toggle("is-open");
      document.getElementById("menuToggle").setAttribute("aria-expanded", String(isOpen));
    });
    document.querySelectorAll(".role-shortcuts [data-role]").forEach(function (button) {
      button.addEventListener("click", function () {
        window.SafeSpacePlanner.startForRole(button.dataset.role, true);
      });
    });
    document.getElementById("checkButton").addEventListener("click", showAnalysis);
    document.getElementById("clearInputButton").addEventListener("click", function () {
      document.getElementById("messageInput").value = "";
      document.getElementById("checkerResult").replaceChildren();
      document.getElementById("messageCount").textContent = "0 / 3000";
      document.getElementById("messageInput").focus();
    });
    document.getElementById("messageInput").addEventListener("input", function (event) {
      document.getElementById("messageCount").textContent = event.target.value.length + " / 3000";
    });

    window.SafeSpaceScenarios.init();
    window.SafeSpacePlanner.init();
    window.SafeSpaceGuide.init();
    window.SafeSpacePsychologist.init();
    window.SafeSpaceAdvice.render();
    window.SafeSpaceEvidence.init();
    window.SafeSpaceBox.init();
    window.SafeSpaceQuiz.init();
    window.SafeSpaceStats.init();
    window.SafeSpacePresentation.init();
    render();
    observeSections();

    if (!settings.ok) toast(getText().box.storageError);
    if (location.protocol !== "file:" && "serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function (error) {
          console.error("Service worker registration failed:", error);
          toast(getText().common.serviceWorkerError);
        });
      });
    }
  }

  init();
})();
