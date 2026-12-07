(function () {
  "use strict";

  const cyrillic = {
    a: "а", b: "б", c: "к", d: "д", e: "е", f: "ф", g: "г", h: "х",
    i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п",
    q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", w: "у", x: "х",
    y: "й", z: "з"
  };
  const lookalikes = { "0": "о", "1": "і", "3": "з", "4": "ч", "5": "с", "6": "б", "8": "в", "@": "а", "$": "с" };
  const digraphs = { shch: "щ", sch: "щ", zh: "ж", ch: "ч", sh: "ш", kh: "х", ts: "ц", yu: "ю", ya: "я", yo: "ё", ng: "ң", gh: "ғ", oe: "ө", ue: "ү", ae: "ә" };

  function makeNormalized(value) {
    const text = String(value || "").toLocaleLowerCase();
    const chars = [];
    for (let i = 0; i < text.length;) {
      const source = text[i];
      let output = "";
      let consumed = 1;
      if (lookalikes[source]) {
        output = lookalikes[source];
      } else {
        const remaining = text.slice(i);
        const digraph = Object.keys(digraphs).find(function (key) { return remaining.indexOf(key) === 0; });
        if (digraph) {
          output = digraphs[digraph];
          consumed = digraph.length;
        } else if (cyrillic[source]) {
          output = cyrillic[source];
        } else if (/[\p{L}\p{N}]/u.test(source)) {
          output = source;
        }
      }
      for (let j = 0; j < output.length; j += 1) {
        const character = output[j].normalize("NFKD").replace(/\p{M}/gu, "");
        for (const folded of character) {
          const previous = chars[chars.length - 1];
          if (previous && folded === previous.character && /[\p{L}\p{N}]/u.test(folded)) {
            previous.repeatCount += 1;
            continue;
          } else {
            chars.push({ character: folded, start: i, end: i + consumed, repeatCount: 1 });
          }
        }
      }
      i += consumed;
    }

    const kept = chars.filter(function (item) { return /[\p{L}\p{N}]/u.test(item.character); });
    return {
      value: kept.map(function (item) { return item.character; }).join(""),
      map: kept,
      source: text
    };
  }

  function hasWordBoundary(source, start, end) {
    const before = start > 0 ? source[start - 1] : "";
    const after = end < source.length ? source[end] : "";
    return (!before || !/[\p{L}\p{N}]/u.test(before)) && (!after || !/[\p{L}\p{N}]/u.test(after));
  }

  function findTerm(textData, term) {
    const normalizedTerm = makeNormalized(term).value;
    if (!normalizedTerm) return [];
    const found = [];
    let from = 0;
    while (from <= textData.value.length - normalizedTerm.length) {
      const index = textData.value.indexOf(normalizedTerm, from);
      if (index < 0) break;
      const first = textData.map[index];
      const last = textData.map[index + normalizedTerm.length - 1];
      if (first && last && hasWordBoundary(textData.source, first.start, last.end)) {
        found.push({ start: first.start, end: last.end, term: term });
      }
      from = index + 1;
    }
    return found;
  }

  function analyze(text) {
    const normalized = makeNormalized(text);
    const matches = [];
    window.SafeSpaceLexicon.forEach(function (category) {
      const categoryMatches = [];
      Object.keys(category.terms).forEach(function (language) {
        category.terms[language].forEach(function (term) {
          findTerm(normalized, term).forEach(function (match) {
            categoryMatches.push(match);
          });
        });
      });
      if (categoryMatches.length) {
        matches.push({
          id: category.id,
          weight: category.weight,
          urgent: Boolean(category.urgent),
          ranges: categoryMatches
        });
      }
    });

    const uniqueCategories = matches.length;
    const score = Math.min(100, matches.reduce(function (sum, category) { return sum + category.weight; }, 0));
    const urgent = matches.some(function (category) { return category.urgent; }) ||
      matches.some(function (category) { return category.id === "threat" || category.id === "sexual"; });
    return {
      matches: matches,
      score: score,
      level: score >= 50 ? "high" : score >= 15 ? "medium" : "low",
      urgent: urgent,
      uniqueCategories: uniqueCategories
    };
  }

  window.SafeSpaceAnalyzer = { analyze: analyze, normalize: function (text) { return makeNormalized(text).value; } };
})();
