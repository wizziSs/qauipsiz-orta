(function () {
  "use strict";

  // Тут крч данные психиолога
  const PSYCHOLOGIST_FORM_URL = "";
  const PSYCHOLOGIST_FORM_FIELDS = {
    contactMode: "",
    nameOrNick: "",
    className: "",
    contact: "",
    topic: "",
    description: "",
    urgency: "",
    planSummary: "",
    consent: ""
  };
  const PSYCHOLOGIST_FORM_CONSENT_VALUE = "Түсінемін / Понимаю";

  window.SafeSpaceConfig = Object.freeze({
    PSYCHOLOGIST_FORM_URL: PSYCHOLOGIST_FORM_URL,
    PSYCHOLOGIST_FORM_FIELDS: Object.freeze(PSYCHOLOGIST_FORM_FIELDS),
    PSYCHOLOGIST_FORM_CONSENT_VALUE: PSYCHOLOGIST_FORM_CONSENT_VALUE
  });
})();
