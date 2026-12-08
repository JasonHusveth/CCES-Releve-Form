/* Relevé app engine: pure functions (no DOM). Used by app.js and by tests. */
(function (root) {
  'use strict';

  // Province order in each species record's C-value triple (same order as the NPC Field Key data).
  var PROV = { EBF: 0, LMF: 1, PPA: 2, TAP: 2 };

  // DNR species cover/abundance codes -> percent used ONLY for weighting (confirmed by J. Husveth 2026-12-07).
  var SCOV_PCT = { '5': 87.5, '4': 62.5, '3': 37.5, '2': 15, '1': 3, '+': 0.5, 'r': 0.1 };

  var LIFE_FORMS = {
    B: 'broadleaf evergreen', D: 'broadleaf deciduous', E: 'needleleaf evergreen',
    G: 'graminoids', H: 'forbs', C: 'climbers', K: 'stem succulents',
    F: 'floating-leaved', S: 'submerged', X: 'epiphytes', M: 'mosses & liverworts', L: 'lichens'
  };
  var NO_LIST = { M: 1, L: 1 }; // life forms with no MNTaxa checklist (free text entry)

  /** Parse a physiognomic group code as written on the form: "E4", "D1-3", "E4–6 c", "D6-7p, Ca". */
  function parseGroupCode(text) {
    var t = String(text || '').trim();
    var m = /^(Li|[BDEGHCKFSXML])\s*([1-8])\s*(?:[-–—]\s*[A-Za-z]{0,2}\s*([1-8]))?\s*,?\s*([ciprba])?\s*,?\s*(ca)?\s*$/i.exec(t);
    if (!m) return null;
    var phys = m[1].toUpperCase();
    if (phys === 'LI') phys = 'L';
    var a = +m[2], b = m[3] ? +m[3] : a;
    if (b < a) { var x = a; a = b; b = x; }
    return { phys: phys, minht: a, maxht: b, pcov: m[4] ? m[4].toLowerCase() : null, canopy: !!m[5] };
  }

  function groupLabel(g) {
    if (!g.phys) return '';
    var s = g.minht == null ? g.phys + '?' : g.phys + g.minht + (g.maxht !== g.minht ? '–' + g.maxht : '');
    if (g.pcov) s += ' ' + g.pcov;
    if (g.canopy) s += ', Ca';
    return s;
  }

  /** Geographic (NAD83/WGS84 degrees) -> UTM zone 15N metres (Krüger series). */
  function toUTM15(lat, lon) {
    var a = 6378137.0, f = 1 / 298.257222101, k0 = 0.9996, lon0 = -93;
    var n = f / (2 - f), n2 = n * n, n3 = n2 * n, n4 = n3 * n;
    var A = a / (1 + n) * (1 + n2 / 4 + n4 / 64);
    var al = [null,
      n / 2 - 2 * n2 / 3 + 5 * n3 / 16 + 41 * n4 / 180,
      13 * n2 / 48 - 3 * n3 / 5 + 557 * n4 / 1440,
      61 * n3 / 240 - 103 * n4 / 140,
      49561 * n4 / 161280];
    var phi = lat * Math.PI / 180, lam = (lon - lon0) * Math.PI / 180;
    var e = Math.sqrt(f * (2 - f));
    var t = Math.sinh(atanh(Math.sin(phi)) - e * atanh(e * Math.sin(phi)));
    var xi = Math.atan2(t, Math.cos(lam));
    var eta = atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
    var x = eta, y = xi;
    for (var j = 1; j <= 4; j++) {
      y += al[j] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
      x += al[j] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    }
    return { easting: Math.round(500000 + k0 * A * x), northing: Math.round(k0 * A * y) };
  }
  function atanh(v) { return 0.5 * Math.log((1 + v) / (1 - v)); }

  function r2(v) { return v == null || !isFinite(v) ? null : Math.round(v * 100) / 100; }

  /**
   * Full FQA for one relevé (Milburn, Bourdaghs & Husveth 2007).
   * species: array of [name, common, nativity(N/I/U), lifeform, cEBF, cLMF, cPPA, source].
   * plot.groups[].rows[]: {sp: index|null, scov, relid, op, remarks}
   * Returns metrics and the per-species table the metrics were computed from.
   */
  function computeFQA(plot, species, opts) {
    opts = opts || {};
    var pi = PROV[plot.province] == null ? 0 : PROV[plot.province];
    var bySp = {}, skipped = { outside: 0, unidentified: 0, dead: 0, nonvascular: 0 };
    (plot.groups || []).forEach(function (g) {
      (g.rows || []).forEach(function (row) {
        if (!row.taxon && row.sp == null) return;
        if (row.op) { skipped.outside++; return; }
        if (/\bDD\b/i.test(row.remarks || '')) { skipped.dead++; return; }
        if (NO_LIST[g.phys]) { skipped.nonvascular++; return; }
        var rel = row.relid == null || row.relid === '' ? 2 : +row.relid;
        if (row.sp == null || rel >= 4) { skipped.unidentified++; return; }
        var e = bySp[row.sp] || (bySp[row.sp] = { sp: row.sp, cover: 0, strata: [] });
        e.cover += SCOV_PCT[row.scov] || 0;
        e.strata.push(groupLabel(g));
      });
    });
    var rows = Object.keys(bySp).map(function (k) {
      var e = bySp[k], s = species[e.sp];
      var introduced = s[2] === 'I';
      var c = introduced ? 0 : s[4 + pi];
      if (!introduced && s[2] !== 'N') c = null; // nativity unknown
      return { sp: e.sp, name: s[0], common: s[1], nativity: s[2], lifeform: s[3], c: c == null ? null : c,
               src: s[7] || '', cover: e.cover, strata: e.strata };
    }).sort(function (a, b) { return a.name < b.name ? -1 : 1; });

    function metrics(set) {
      var withC = set.filter(function (r) { return r.c != null; });
      var n = withC.length, sumC = 0, cov = 0, wsum = 0;
      withC.forEach(function (r) { sumC += r.c; cov += r.cover; wsum += r.c * r.cover; });
      var meanC = n ? sumC / n : null, wC = cov > 0 ? wsum / cov : null;
      return { richness: set.length, n: n, noC: set.length - n, meanC: r2(meanC), fqi: r2(meanC == null ? null : meanC * Math.sqrt(n)),
               wC: r2(wC), wfqi: r2(wC == null ? null : wC * Math.sqrt(n)), cover: r2(cov) };
    }
    var natives = rows.filter(function (r) { return r.nativity === 'N'; });
    var introduced = rows.filter(function (r) { return r.nativity === 'I'; });
    var totalCover = rows.reduce(function (a, r) { return a + r.cover; }, 0);
    var introCover = introduced.reduce(function (a, r) { return a + r.cover; }, 0);
    var forms = {};
    rows.forEach(function (r) { var k = r.lifeform.split(',')[0]; forms[k] = (forms[k] || 0) + 1; });
    var minN = opts.minSpecies == null ? 10 : opts.minSpecies, flagN = opts.flagSpecies == null ? 20 : opts.flagSpecies;
    var all = metrics(rows);
    return {
      province: plot.province || 'EBF', rows: rows, native: metrics(natives), all: all,
      pctIntroducedSpecies: rows.length ? r2(100 * introduced.length / rows.length) : null,
      pctIntroducedCover: totalCover > 0 ? r2(100 * introCover / totalCover) : null,
      lifeforms: forms, skipped: skipped,
      status: all.n < minN ? 'too-few' : all.n < flagN ? 'low-count' : 'ok', minN: minN, flagN: flagN
    };
  }

  function csvCell(v) {
    if (v == null) return '';
    v = String(v);
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function toCSV(header, rows) {
    return [header].concat(rows).map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  root.RE = { PROV: PROV, SCOV_PCT: SCOV_PCT, LIFE_FORMS: LIFE_FORMS, NO_LIST: NO_LIST, parseGroupCode: parseGroupCode,
              groupLabel: groupLabel, toUTM15: toUTM15, computeFQA: computeFQA, toCSV: toCSV };
})(typeof window !== 'undefined' ? window : globalThis);
