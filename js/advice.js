(function () {
  "use strict";

  let activeRole = "victim";

  function render() {
    const t = window.SafeSpaceApp.getText();
    const tabs = document.getElementById("adviceTabs");
    const panel = document.getElementById("advicePanel");
    tabs.replaceChildren();
    t.advice.roles.forEach(function (role, index) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.id = "advice-tab-" + role[0];
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "advicePanel");
      tab.setAttribute("aria-selected", String(activeRole === role[0]));
      tab.tabIndex = activeRole === role[0] ? 0 : -1;
      tab.textContent = role[1];
      tab.addEventListener("click", function () {
        activeRole = role[0];
        render();
        document.getElementById("advice-tab-" + activeRole).focus();
      });
      tab.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = t.advice.roles[(index + step + t.advice.roles.length) % t.advice.roles.length][0];
        activeRole = next;
        render();
        document.getElementById("advice-tab-" + activeRole).focus();
      });
      tabs.append(tab);
    });

    const guide = t.advice.guides[activeRole];
    panel.replaceChildren();
    panel.setAttribute("aria-labelledby", "advice-tab-" + activeRole);
    const heading = document.createElement("h3");
    heading.textContent = guide.title;
    const list = document.createElement("ol");
    guide.steps.forEach(function (step) {
      const item = document.createElement("li");
      item.textContent = step;
      list.append(item);
    });
    panel.append(heading, list);
  }

  window.SafeSpaceAdvice = { render: render };
})();
