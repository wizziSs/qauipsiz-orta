(function () {
  "use strict";

  const PREFIX = "safeSpace.v1.";

  window.SafeSpaceStorage = {
    read: function (key) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return { ok: true, value: raw === null ? null : JSON.parse(raw) };
      } catch (error) {
        return { ok: false, value: null, error: error };
      }
    },
    write: function (key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error };
      }
    },
    remove: function (key) {
      try {
        localStorage.removeItem(PREFIX + key);
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error };
      }
    }
  };
})();
