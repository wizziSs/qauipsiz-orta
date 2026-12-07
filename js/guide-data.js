(function () {
  "use strict";

  window.SafeSpaceGuideData = {
    topics: ["evidence", "blockReport", "talkAdult", "witness", "apologize"],
    steps: {
      evidence: { nextCorrect: "done", nextIncorrect: "evidenceReminder" },
      evidenceReminder: { nextCorrect: "done", nextIncorrect: "done" },
      blockReport: { nextCorrect: "done", nextIncorrect: "blockReportReminder" },
      blockReportReminder: { nextCorrect: "done", nextIncorrect: "done" },
      talkAdult: { nextCorrect: "done", nextIncorrect: "talkReminder" },
      talkReminder: { nextCorrect: "done", nextIncorrect: "done" },
      witness: { nextCorrect: "done", nextIncorrect: "witnessReminder" },
      witnessReminder: { nextCorrect: "done", nextIncorrect: "done" },
      apologize: { nextCorrect: "done", nextIncorrect: "apologizeReminder" },
      apologizeReminder: { nextCorrect: "done", nextIncorrect: "done" }
    }
  };
})();
