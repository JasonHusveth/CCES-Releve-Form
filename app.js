/* CCES Relevé Form, draft v0.1. UI logic. Pure calculations live in engine.js (window.RE). */
(function () {
  'use strict';
  var RE = window.RE, KEY = 'cces-releve-v1';
  var SPECIES = [], IDX = [], store = { plots: [], current: null }, plot = null, ready = false;

  // ---------- lookups (values match the MNDNR relevé site table) ----------
  var YN = ['Yes', 'No'];
  var TEX = { S: 'Sand', LS: 'Loamy Sand', SL: 'Sandy Loam', L: 'Loam', SIL: 'Silt Loam', SCL: 'Sandy Clay Loam', CL: 'Clay Loam',
    SICL: 'Silty Clay Loam', SC: 'Sandy Clay', SIC: 'Silty Clay', C: 'Clay', RO: 'Rock', PE: 'Peat', MP: 'Mucky Peat', MU: 'Muck' };
  var COUNTIES = 'Aitkin,Anoka,Becker,Beltrami,Benton,Big Stone,Blue Earth,Brown,Carlton,Carver,Cass,Chippewa,Chisago,Clay,Clearwater,Cook,Cottonwood,Crow Wing,Dakota,Dodge,Douglas,Faribault,Fillmore,Freeborn,Goodhue,Grant,Hennepin,Houston,Hubbard,Isanti,Itasca,Jackson,Kanabec,Kandiyohi,Kittson,Koochiching,Lac qui Parle,Lake,Lake of the Woods,Le Sueur,Lincoln,Lyon,Mahnomen,Marshall,Martin,McLeod,Meeker,Mille Lacs,Morrison,Mower,Murray,Nicollet,Nobles,Norman,Olmsted,Otter Tail,Pennington,Pine,Pipestone,Polk,Pope,Ramsey,Red Lake,Redwood,Renville,Rice,Rock,Roseau,Scott,Sherburne,Sibley,St. Louis,Stearns,Steele,Stevens,Swift,Todd,Traverse,Wabasha,Wadena,Waseca,Washington,Watonwan,Wilkin,Winona,Wright,Yellow Medicine'.split(',');
  var INSTITUTIONS = ['Consultant', 'MBS-DNR', 'ECS-DNR', 'NHP-DNR', 'Parks-DNR', 'SNA-DNR', 'Wildlife-DNR', 'DNR- EWR', 'USFS-Superior NF', 'USFS-Chippewa NF', 'Univ. of Minnesota', 'National Park Service', 'Nat. Res. Cons. Serv.', 'Nat. Res. Res. Inst.', 'Pollution Control Agency', 'The Nature Conservancy', 'White Earth Nation', 'Other'];
  var OWNERS = ['Private (Non-differentiated)', 'Private (Individual)', 'Private (Corporation)', 'Non-Profit Organization', 'TNC', 'BLM', 'NPS (National Monument)', 'NPS (National Wild and Scenic River)', 'NPS (Voyageurs National Park)', 'U.S. Army Corps of Engineers', 'USFWS (National Wildlife Refuge)', 'USFWS (Waterfowl Production Area)', 'USFS (Boundary Waters Canoe Area)', 'USFS (National Forest)', 'U.S. (Other Federal Lands)', 'Department of Agriculture', 'Department of Military Affairs', 'DNR Eco. Res. (Scientific & Natural Areas)', 'DNR Enforcement', 'DNR Fisheries', 'DNR Forestry', 'DNR Minerals', 'DNR Parks and Recreation', 'DNR Trails and Waterways', 'DNR Waters', 'DNR Wildlife', 'DOT', 'State Historical Society', 'State of Minnesota (Other)', 'University of Minnesota', 'Colleges (Other)', 'County (Other)', 'County (Park)', 'County (Tax Foreit & Forest Land)', 'Watershed District', 'Local Government', 'Local (Park)', 'Native Institution', 'Unknown'];

  // type: t text, n number, d date, c choice buttons, s select, a textarea. x:1 = CCES extra (not in DNR site table)
  var SECTIONS = [
    { title: 'GENERAL INFORMATION', fields: [
      { k: 'dnr_releve_nbr', s: 2, l: 'DNR relevé #', t: 't', w: 1, hint: 'assigned by DNR' },
      { k: 'lead_surveyors_name', s: 5, l: 'Surveyor (lead first)', t: 't', w: 2 },
      { k: 'other_surveyors', s: 5, l: 'Other surveyors', t: 't', w: 2, x: 1 },
      { k: 'surveyors_releve_nbr', s: 3, l: 'Surveyor’s relevé #', t: 't' },
      { k: 'place_name', s: 5, l: 'Surveyor’s place name', t: 't', w: 2 },
      { k: 'institution_name', s: 4, l: 'Institution', t: 's', o: INSTITUTIONS },
      { k: 'purpose_name', s: 12, l: 'Purpose of relevé', t: 'c', o: ['Classification', 'Rare species habitat', 'Monitoring', 'Site documentation', 'Other'], w: 3 },
      { k: 'revisit', s: 2, l: 'Revisit', t: 'c', o: YN },
      { k: 'original_releve_nbr', s: 2, l: 'Original DNR relevé #', t: 't', w: 1 },
      { k: 'date_', s: 2, l: 'Date', t: 'd' },
      { k: 'mbs_site_nbr', s: 2, l: 'MBS site #', t: 't', w: 1, x: 1 },
      { k: 'ownerships_name', s: 4, l: 'Ownership', t: 's', o: OWNERS, w: 2 } ] },
    { title: 'VEGETATION INFORMATION', fields: [
      { k: 'vegetation_group_name', s: 12, l: 'Vegetation group', t: 'c', o: ['Wooded Upland', 'Open Upland', 'Wooded Wetland', 'Open Wetland'], w: 3 },
      { k: 'npc_code', s: 2, l: 'NPC code', t: 't', w: 1, hint: 'e.g. WMn82b' },
      { k: 'npc_name', s: 5, l: 'NPC name', t: 't', w: 2, x: 1 },
      { k: 'npc_rank_name', s: 5, l: 'NPC ranking in relevé', t: 'c', o: ['A', 'AB', 'B', 'BC', 'C', 'CD', 'D'] },
      { k: 'typical_of_npc', s: 4, l: 'Stand typical of NPC', t: 'c', o: ['Yes', 'No', 'Uncertain'] },
      { k: 'typical_of_npc_modifier', s: 8, l: 'If no, modifier', t: 'c', o: ['Natural disturbance', 'Human disturbance', 'Young stand', 'Other'] },
      { k: 'typical_of_stand', s: 4, l: 'Relevé typical of stand', t: 'c', o: YN },
      { k: 'typical_of_stand_modifier', s: 8, l: 'If no, modifier', t: 'c', o: ['Higher quality', 'Lower quality', 'Canopy Gap', 'Other'] },
      { k: 'plot_location_name', s: 12, l: 'Plot location in NPC', t: 'c', w: 3, o: ['Far from NPC boundary', 'Moderately far from NPC boundary', 'Close to NPC boundary', 'Ecotonal'] } ] },
    { title: 'LOCATION INFORMATION', gps: 1, fields: [
      { k: 'latitude', s: 3, l: 'Latitude', t: 'n', x: 1, hint: 'decimal degrees' },
      { k: 'longitude', s: 3, l: 'Longitude', t: 'n', x: 1, hint: 'decimal degrees, negative' },
      { k: 'utm_easting', s: 2, l: 'UTM easting', t: 'n', hint: 'NAD83, Zone 15' },
      { k: 'utm_northing', s: 2, l: 'UTM northing', t: 'n' },
      { k: 'utm_accuracy', s: 2, l: 'UTM accuracy (m)', t: 'n', w: 1 },
      { k: 'location_source_name', s: 4, l: 'Location source', t: 's', o: ['GPS -unscrambled (after 1999)', 'GPS -corrected', 'Aerial Photo', 'Topo Map', 'LIDAR', 'Legal Descrip. - Forty', 'Legal Descrip. -Qrtr', 'Legal Descrip. - Section', 'Other', 'Unknown'] },
      { k: 'permanent_plot', s: 2, l: 'Permanent marker', t: 'c', o: ['No', 'Yes'] },
      { k: 'permanent_plot_type_name', s: 3, l: 'Marker type', t: 's', o: ['Rebar in plot corner', 'Metal stake at one point', 'Nails with washers in all four corners', 'PVC pipe in plot corner', 'Magnet buried in plot center', 'GPS referenced w/ marked tree', 'Other'] },
      { k: 'permanent_plot_type_description', s: 3, l: 'Marker placement', t: 't' },
      { k: 'county_name', s: 4, l: 'County', t: 's', o: COUNTIES },
      { k: 'state_code', s: 2, l: 'State', t: 't', w: 1 },
      { k: 'township', l: 'Township', t: 't', x: 1, line: 1, ph: '32N' },
      { k: 'range', l: 'Range', t: 't', x: 1, line: 1, ph: '22W' },
      { k: 'section', l: 'Section', t: 't', x: 1, line: 1 },
      { k: 'qqrt', l: 'QQRT', t: 's', x: 1, line: 1, o: ['NE', 'NW', 'SE', 'SW', 'N_', 'S_', 'E_', 'W_'] },
      { k: 'qrt', l: 'of QRT', t: 's', x: 1, line: 1, o: ['NE', 'NW', 'SE', 'SW', 'N_', 'S_', 'E_', 'W_'] } ] },
    { title: 'PLOT INFORMATION', plotsize: 1, fields: [
      { k: 'plot_length', s: 2, l: 'Plot length (m)', t: 'n', w: 1 },
      { k: 'plot_width', s: 2, l: 'Plot width (m)', t: 'n', w: 1 },
      { k: 'plot_area', s: 2, l: 'Plot area (m²)', t: 'n', w: 1, hint: 'length × width' },
      { k: 'elevation', s: 2, l: 'Elevation (ft)', t: 'n', w: 1 },
      { k: 'slope_degrees', s: 2, l: 'Slope (°)', t: 'n', w: 1 },
      { k: 'slope_percent', s: 2, l: 'or slope (%)', t: 'n', w: 1, x: 1 },
      { k: 'aspect_name', s: 12, l: 'Aspect', t: 'c', o: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'Level'], w: 2 },
      { k: 'topographic_context_name', s: 12, l: 'Topographic context', t: 'c', w: 3, o: ['Crest', 'Upper', 'Middle', 'Lower', 'Toe', 'Flat', 'Depression', 'Uncertain'] } ] },
    { title: 'SOIL INFORMATION', soil: 1, fields: [
      { k: 'litter_thickness', s: 3, l: 'Litter thickness (cm)', t: 'n', w: 1 },
      { k: 'litter_type', s: 9, l: 'Litter type', t: 'c', o: ['Leaves', 'Needles', 'Grass', 'Other'] },
      { k: 'humus_thickness', s: 3, l: 'Humus thickness (cm)', t: 'n', w: 1 },
      { k: 'humus_type', s: 9, l: 'Humus type', t: 'c', o: ['Mor', 'Moder', 'Prairie Mull', 'Wormed Mull'] },
      { k: 'earthworms_present', s: 3, l: 'Earthworms present', t: 'c', o: YN },
      { k: 'earthworm_rank', s: 9, l: 'Earthworm rapid assessment rank (low → heavy)', t: 'c', o: ['1', '2', '3', '4', '5'] },
      { k: 'depth_to_semi_permeable', s: 6, l: 'Depth to semi-permeable layer (cm)', t: 'n' },
      { k: 'depth_to_gray_or_redox', s: 6, l: 'Depth to gray colors or redox (cm)', t: 'n' },
      { k: 'drainage_class', s: 12, l: 'Drainage class', t: 'c', w: 3, o: ['excessively well drained', 'well drained', 'moderately well drained', 'somewhat poorly drained', 'poorly drained', 'very poorly drained'] },
      { k: 'moss_hummocks_height', s: 3, l: 'Height of moss hummocks (cm)', t: 'n' },
      { k: 'sphagnum_cover_percent', s: 3, l: 'Sphagnum cover (%)', t: 'n', w: 1 },
      { k: 'standing_water_depth', s: 3, l: 'Depth of standing water (cm)', t: 'n' },
      { k: 'surface_water_ph', s: 3, l: 'pH of surface water', t: 'n', w: 1 },
      { k: 'average_bedrock_depth', s: 4, l: 'Average depth to bedrock (cm)', t: 'n' },
      { k: 'exposed_rock_percent', s: 4, l: 'Exposed rock (%)', t: 'n', w: 1 },
      { k: 'rock_type', s: 4, l: 'Rock type', t: 't' },
      { k: 'rock_group', s: 12, l: 'Rock group', t: 'c', o: ['Felsic', 'Mafic', 'Calcareous', 'Sandstone', 'Sioux Quartzite', 'Other'], w: 2 },
      { k: 'general_soil_texture', s: 12, l: 'General soil texture', t: 'c', w: 3, o: ['Clay', 'Loam', 'Sand', 'Silt', 'Rock', 'Muck', 'Peat', 'Unknown'] } ] },
    { title: 'REMARKS AND NOTES', trees: 1, fields: [
      { k: 'remarks', s: 12, l: 'Remarks', t: 'a', w: 3, hint: 'vegetation character and quality, setting, site history, disturbance' },
      { k: 'notes', s: 12, l: 'Notes', t: 'a', w: 3, x: 1 },
      { k: 'photos', s: 12, l: 'Photos taken', t: 'c', o: YN } ] }
  ];
  var SITE_COLS = ['dnr_releve_nbr', 'lead_surveyors_name', 'surveyors_releve_nbr', 'place_name', 'institution_name', 'purpose_name', 'revisit', 'original_releve_nbr', 'date_', 'ownerships_name', 'vegetation_group_name', 'npc_code', 'npc_class_name', 'npc_type_name', 'npc_subtype_name', 'npc_source', 'used_in_fieldguide', 'npc_rank_name', 'typical_of_npc', 'typical_of_npc_modifier', 'typical_of_stand', 'typical_of_stand_modifier', 'plot_location_name', 'utm_easting', 'utm_northing', 'utm_accuracy', 'permanent_plot', 'permanent_plot_type_name', 'permanent_plot_type_description', 'location_source_name', 'county_name', 'state_code', 'plot_length', 'plot_width', 'plot_area', 'elevation', 'slope_degrees', 'aspect_name', 'topographic_context_name', 'litter_thickness', 'litter_type', 'humus_thickness', 'humus_type', 'earthworms_present', 'earthworm_rank', 'depth_to_semi_permeable', 'depth_to_gray_or_redox', 'drainage_class', 'moss_hummocks_height', 'sphagnum_cover_percent', 'standing_water_depth', 'surface_water_ph', 'average_bedrock_depth', 'exposed_rock_percent', 'rock_group', 'rock_type', 'general_soil_texture', 'upper_soil_texture_name', 'lower_soil_texture_name', 'remarks', 'releve_status_name', 'created_at', 'download_date', 'photos', 'photos_url'];
  var EXTRA_COLS = ['other_surveyors', 'mbs_site_nbr', 'npc_name', 'latitude', 'longitude', 'township', 'range', 'section', 'qqrt', 'qrt', 'slope_percent', 'notes', 'ecs_province'];

  // Code lists: the closed box shows only the code; the open list shows the code with its meaning.
  var CODES = {
    pcov: { c: '75–100%', i: '50–75%', p: '25–50%', r: '5–25%', b: '1–5%', a: '<1%' },
    scov: { '5': '75–100%', '4': '50–75%', '3': '25–50%', '2': '5–25%', '1': '<5%, many individuals', '+': '<5%, few (2–20)', r: '<5%, single individual' },
    soc: { '5': 'extensive mat', '4': 'small colonies, broken mat', '3': 'small patches, cushions', '2': 'small dense clumps', '1': 'growing singly' },
    relid: { '0': 'variety or subspecies certain', '1': 'cf. variety or subspecies', '2': 'species certain', '3': 'species complex', '4': 'cf. species', '5': 'genus certain', '6': 'cf. genus', '7': 'unknown' }
  };
  function codeOpts(kind, order, cur) {
    return '<option value=""></option>' + order.map(function (o) {
      return '<option value="' + esc(o) + '" data-s="' + esc(o) + '" data-l="' + esc(o + '   ' + CODES[kind][o]) + '"' + (String(cur == null ? '' : cur) === o ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }
  function codeTexts(sel, long) {
    Array.prototype.forEach.call(sel.options, function (o) { var t = o.getAttribute(long ? 'data-l' : 'data-s'); if (t != null) o.textContent = t; });
  }
  ['pointerdown', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { var t = e.target; if (t && t.tagName === 'SELECT' && t.hasAttribute('data-codes')) codeTexts(t, true); });
  });
  ['change', 'focusout'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { var t = e.target; if (t && t.tagName === 'SELECT' && t.hasAttribute('data-codes')) codeTexts(t, false); });
  });

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function sci(name) { // italicise Latin parts only; rank words and × stay upright
    return esc(name).split(' ').map(function (w) { return /^(var\.|subsp\.|ssp\.|f\.|sp\.|spp\.|cf\.|×|x)$/.test(w) ? w : '<i class="sci">' + w + '</i>'; }).join(' ');
  }
  function blankRow() { return { id: uid(), relid: '', scov: '', soc: '', taxon: '', sp: null, remarks: '', op: false }; }
  function newGroup() { return { id: uid(), code: '', phys: '', minht: null, maxht: null, pcov: '', canopy: false, rows: [blankRow()] }; }
  function newPlot() {
    return { id: uid(), province: 'EBF', created: new Date().toISOString(),
      site: { lead_surveyors_name: 'Jason J. Husveth', institution_name: 'Consultant', state_code: 'MN', date_: today(), revisit: 'No' },
      soil: [], trees: [], groups: [] };
  }
  function resolve(name) {
    var n = name.toLowerCase(), i;
    for (i = 0; i < SPECIES.length; i++) if (SPECIES[i][0].toLowerCase() === n) return i;
    for (i = 0; i < SPECIES.length; i++) if (SPECIES[i][0].toLowerCase().indexOf(n + ' ') === 0) return i;
    return null;
  }

  // ---------- storage ----------
  var saveT = null;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(store)); note('Saved ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })); }
      catch (e) { note('Not saved on this device'); }
    }, 350);
  }
  function note(t) { $('savedNote').textContent = t; }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.plots && s.plots.length) { store = s; return true; } } catch (e) {}
    return false;
  }
  function setCurrent(id) {
    store.current = id;
    plot = store.plots.filter(function (p) { return p.id === id; })[0] || store.plots[0];
    store.current = plot.id;
    plot.groups.forEach(function (g) { if (!g.rows.length || g.rows[g.rows.length - 1].taxon) g.rows.push(blankRow()); });
    renderAll();
  }

  // ---------- Side 1 ----------
  // Label text with its last word, the "form only" tag and the "?" kept together, so the "?" never drops to a line of its own.
  function labParts(f, qm, id) {
    var words = String(f.l).split(' '), tail = esc(words.pop()), head = esc(words.join(' ')), tag = f.x && !f.line ? ' <span class="cx">form only</span>' : '';
    function L(t) { return id ? '<label for="' + id + '">' + t + '</label>' : t; }
    if (tag) return L(esc(f.l)) + ' <span class="nw">' + tag.slice(1) + qm + '</span>';
    return (head ? L(head) + ' ' : '') + '<span class="nw">' + L(tail) + qm + '</span>';
  }
  var lineHelp = '';
  // Fields marked line:1 sit side by side on one row that never wraps (township, range, section, quarters).
  function fieldsHTML(fields) {
    var h = '', i = 0;
    while (i < fields.length) {
      if (!fields[i].line) { h += fieldHTML(fields[i++]); continue; }
      var cells = ''; lineHelp = '';
      while (i < fields.length && fields[i].line) cells += fieldHTML(fields[i++]);
      h += '<div class="line">' + cells + '<span class="hint">Form only: these are not in the DNR site table.</span>' + lineHelp + '</div>';
    }
    return h;
  }
  function fieldHTML(f) {
    var v = plot.site[f.k], id = 'f-' + f.k, cls = 'fld' + (f.line ? '' : ' c' + (f.s || 3)), lab = esc(f.l) + (f.x && !f.line ? ' <span class="cx">form only</span>' : ''), h = '';
    var H = (window.RE_HELP || {})[f.k] || {}, tip = H.g ? ' title="' + esc(H.g) + '"' : '';
    var qm = H.g || H.o ? ' <button type="button" class="qm" data-help="' + f.k + '" aria-expanded="false" aria-label="Guidance for ' + esc(f.l) + '">?</button>' : '';
    var helpBox = H.g || H.o ? '<div class="help" id="help-' + f.k + '" hidden>' + (H.g ? '<p>' + esc(H.g) + '</p>' : '') +
      (H.o ? '<dl>' + (f.o || []).filter(function (o) { return H.o[o]; }).map(function (o) { return '<dt>' + esc(o) + '</dt><dd>' + esc(H.o[o]) + '</dd>'; }).join('') + '</dl>' : '') + '</div>' : '';
    if (f.t === 'c') {
      h = '<div class="opts" role="group" aria-label="' + esc(f.l) + '">' + f.o.map(function (o) {
        return '<button type="button" data-k="' + f.k + '" data-v="' + esc(o) + '" aria-pressed="' + (v === o) + '"' + (H.o && H.o[o] ? ' title="' + esc(H.o[o]) + '"' : '') + '>(<b>' + esc(o[0]) + '</b>)' + esc(o.slice(1)) + '</button>';
      }).join('') + '</div>';
      return '<div class="' + cls + '"><span class="lab"' + tip + '>' + labParts(f, qm, '') + '</span>' + h + '</div>' + helpBox;
    }
    if (f.t === 's') h = '<div class="cbwrap"><input id="' + id + '" data-k="' + f.k + '" data-combo="1" type="text" value="' + esc(v) + '" placeholder="' + (f.line ? '' : 'choose or type') + '" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-autocomplete="list"></div>';
    else if (f.t === 'a') h = '<textarea id="' + id + '" data-k="' + f.k + '">' + esc(v) + '</textarea>';
    else h = '<input id="' + id + '" data-k="' + f.k + '" type="' + (f.t === 'n' ? 'number' : f.t === 'd' ? 'date' : 'text') + '"' + (f.t === 'n' ? ' step="any" inputmode="decimal"' : '') + ' value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + f.ph + '"' : '') + ' autocomplete="off">';
    if (f.line) { lineHelp += helpBox; helpBox = ''; }
    return '<div class="' + cls + '"><span class="lab"' + tip + '>' + labParts(f, qm, id) + '</span>' + h + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</div>' + helpBox;
  }
  function soilTable() {
    var texOpts = '<option value=""></option>' + Object.keys(TEX).map(function (k) { return '<option value="' + k + '">' + k + '</option>'; }).join('');
    var h = '<div class="fld w3"><span class="lab">Soil layers <span class="cx">form only (layers 1 and 2 fill the DNR upper and lower texture)</span></span><div class="scroll"><table class="grid"><thead><tr><th>#</th><th>Top (cm)</th><th>Bottom (cm)</th><th>Texture</th><th>Coarse fragment type</th><th>Volume</th></tr></thead><tbody>';
    for (var i = 0; i < 8; i++) {
      var L = plot.soil[i] || {};
      h += '<tr><td>' + (i + 1) + '</td>' +
        '<td><input id="so-' + i + '-top" data-soil="' + i + '" data-f="top" type="number" inputmode="decimal" value="' + esc(L.top) + '" aria-label="Layer ' + (i + 1) + ' top"></td>' +
        '<td><input id="so-' + i + '-bot" data-soil="' + i + '" data-f="bottom" type="number" inputmode="decimal" value="' + esc(L.bottom) + '" aria-label="Layer ' + (i + 1) + ' bottom"></td>' +
        '<td><select id="so-' + i + '-tex" data-soil="' + i + '" data-f="texture" aria-label="Layer ' + (i + 1) + ' texture">' + texOpts.replace('value="' + (L.texture || '~') + '"', 'value="' + L.texture + '" selected') + '</select></td>' +
        '<td><select id="so-' + i + '-cf" data-soil="' + i + '" data-f="cftype" aria-label="Layer ' + (i + 1) + ' coarse fragment type">' + ['', 'Gr', 'Co', 'St', 'Bo'].map(function (o) { return '<option' + (L.cftype === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td>' +
        '<td><select id="so-' + i + '-vol" data-soil="' + i + '" data-f="volume" aria-label="Layer ' + (i + 1) + ' coarse fragment volume">' + ['', '0', '1', '2', '3', '4', '?'].map(function (o) { return '<option' + (L.volume === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td></tr>';
    }
    return h + '</tbody></table></div><span class="hint">Texture: S sand, LS loamy sand, SL sandy loam, L loam, SIL silt loam, SCL sandy clay loam, CL clay loam, SICL silty clay loam, SC sandy clay, SIC silty clay, C clay, RO rock, PE peat, MP mucky peat, MU muck. Fragments: Gr gravel, Co cobbles, St stones, Bo boulders. Volume: 0 = &lt;15%, 1 = 15–35%, 2 = 35–60%, 3 = 60–90%, 4 = &gt;90%.</span></div>';
  }
  function treeTable() {
    var h = '<div class="fld w3"><span class="lab">Tree diameter list <span class="cx">form only</span></span><div class="scroll"><table class="grid"><thead><tr><th>Species</th><th>L/D</th><th>DBH (cm), separated by commas</th></tr></thead><tbody>';
    for (var i = 0; i < 6; i++) {
      var T = plot.trees[i] || {};
      h += '<tr><td><input id="tr-' + i + '-sp" data-tree="' + i + '" data-f="species" type="text" value="' + esc(T.species) + '" aria-label="Tree ' + (i + 1) + ' species"></td>' +
        '<td><select id="tr-' + i + '-ld" data-tree="' + i + '" data-f="ld" aria-label="Tree ' + (i + 1) + ' live or dead">' + ['', 'L', 'D'].map(function (o) { return '<option' + (T.ld === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td>' +
        '<td><input id="tr-' + i + '-dbh" data-tree="' + i + '" data-f="dbh" type="text" inputmode="decimal" value="' + esc(T.dbh) + '" aria-label="Tree ' + (i + 1) + ' diameters"></td></tr>';
    }
    return h + '</tbody></table></div></div>';
  }
  function renderSide1() {
    $('side1Body').innerHTML = SECTIONS.map(function (s) {
      var extra = '';
      if (s.gps) extra = '<div class="fld w3"><div class="opts"><button type="button" class="btn" id="gpsBtn">Use GPS for this plot</button><button type="button" class="btn" id="trsBtn">Fill T-R-S from location</button></div><span class="hint" id="gpsNote">GPS fills latitude, longitude, UTM, accuracy, and township, range, section and quarters. You can also type latitude and longitude; the rest fills in.</span></div>';
      if (s.plotsize) extra = '<div class="fld w3"><div class="opts"><button type="button" class="btn" data-size="10">10 × 10 m (open)</button><button type="button" class="btn" data-size="20">20 × 20 m (wooded)</button></div></div>';
      return '<div class="sec"><h2>' + s.title + '</h2><div class="sec-body">' + extra + fieldsHTML(s.fields) + (s.soil ? soilTable() : '') + (s.trees ? treeTable() : '') + '</div></div>';
    }).join('');
  }
  function setSite(k, v) {
    if (v === '' || v == null) delete plot.site[k]; else plot.site[k] = v;
    if (k === 'plot_length' || k === 'plot_width') {
      var a = +plot.site.plot_length * +plot.site.plot_width;
      if (a > 0) { plot.site.plot_area = a; var el = $('f-plot_area'); if (el) el.value = a; }
    }
    if (k === 'latitude' || k === 'longitude') {
      var la = +plot.site.latitude, lo = +plot.site.longitude;
      if (la > 40 && la < 50 && lo < -85 && lo > -100) {
        var u = RE.toUTM15(la, lo); plot.site.utm_easting = u.easting; plot.site.utm_northing = u.northing;
        $('f-utm_easting').value = u.easting; $('f-utm_northing').value = u.northing;
      }
    }
    if (/^(surveyors_releve_nbr|place_name|date_|lead_surveyors_name|county_name|dnr_releve_nbr)$/.test(k)) renderHeader();
    save();
  }
  // ----- type-ahead lists that also accept anything typed (Institution, County, Ownership ...) -----
  var OPTS = {};
  SECTIONS.forEach(function (sec) { sec.fields.forEach(function (f) { if (f.t === 's') OPTS[f.k] = f.o; }); });
  var cb = { box: null, input: null, sel: -1 };
  function closeCB() { if (cb.box && cb.box.parentNode) cb.box.parentNode.removeChild(cb.box); if (cb.input) cb.input.setAttribute('aria-expanded', 'false'); cb.box = null; cb.input = null; cb.sel = -1; }
  function openCB(input, filter) {
    var all = OPTS[input.getAttribute('data-k')] || [], q = filter ? input.value.trim().toLowerCase() : '';
    var hits = all.filter(function (o) { return !q || o.toLowerCase().indexOf(q) >= 0; });
    hits.sort(function (x, y) { return (x.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (y.toLowerCase().indexOf(q) === 0 ? 0 : 1); });
    if (cb.input !== input) { closeCB(); cb.box = document.createElement('div'); cb.box.className = 'ac'; cb.box.setAttribute('role', 'listbox'); input.parentNode.appendChild(cb.box); cb.input = input; }
    cb.sel = -1; input.setAttribute('aria-expanded', 'true');
    cb.box.innerHTML = hits.map(function (o) { return '<div role="option" data-o="' + esc(o) + '" aria-selected="false">' + esc(o) + '</div>'; }).join('') +
      (q && !all.some(function (o) { return o.toLowerCase() === q; }) ? '<div class="more" data-noop="1">Not in the list. “' + esc(input.value.trim()) + '” will be kept as typed.</div>' : '');
    if (!cb.box.innerHTML) closeCB();
  }
  function side1Events() {
    var cbox = $('side1Body');
    cbox.addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if ((k === 'latitude' || k === 'longitude') && plot.site.latitude && plot.site.longitude) fillTRS(); });
    cbox.addEventListener('focusin', function (e) { if (e.target.hasAttribute('data-combo')) openCB(e.target, false); });
    cbox.addEventListener('input', function (e) { if (e.target.hasAttribute('data-combo')) openCB(e.target, true); });
    cbox.addEventListener('focusout', function (e) { var t = e.target; if (t.hasAttribute('data-combo')) setTimeout(function () { if (cb.input === t && document.activeElement !== t) closeCB(); }, 180); });
    cbox.addEventListener('pointerdown', function (e) {
      var o = e.target.closest('.cbwrap .ac div'); if (!o) return;
      e.preventDefault(); if (!o.hasAttribute('data-o')) return;
      var inp = cb.input; inp.value = o.getAttribute('data-o'); setSite(inp.getAttribute('data-k'), inp.value); closeCB();
    });
    cbox.addEventListener('keydown', function (e) {
      var t = e.target; if (!t.hasAttribute('data-combo')) return;
      if (e.key === 'Escape') return closeCB();
      if (!cb.box) { if (e.key === 'ArrowDown') openCB(t, false); return; }
      var opts = cb.box.querySelectorAll('[data-o]'); if (!opts.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (cb.sel >= 0) opts[cb.sel].setAttribute('aria-selected', 'false');
        cb.sel = e.key === 'ArrowDown' ? (cb.sel + 1) % opts.length : (cb.sel <= 0 ? opts.length - 1 : cb.sel - 1);
        opts[cb.sel].setAttribute('aria-selected', 'true'); opts[cb.sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && cb.sel >= 0) { e.preventDefault(); t.value = opts[cb.sel].getAttribute('data-o'); setSite(t.getAttribute('data-k'), t.value); closeCB(); }
    });

    var b = $('side1Body');
    b.addEventListener('input', function (e) {
      var t = e.target, k = t.getAttribute('data-k');
      if (k) return setSite(k, t.value);
      if (t.hasAttribute('data-soil')) { var i = +t.getAttribute('data-soil'); (plot.soil[i] = plot.soil[i] || {})[t.getAttribute('data-f')] = t.value; return save(); }
      if (t.hasAttribute('data-tree')) { var j = +t.getAttribute('data-tree'); (plot.trees[j] = plot.trees[j] || {})[t.getAttribute('data-f')] = t.value; return save(); }
    });
    b.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-help')) {
        var hb = $('help-' + t.getAttribute('data-help')), open = hb.hidden;
        var fld = t.closest('.fld');
        if (open && fld && hb.parentNode === fld.parentNode && hb.parentNode.classList.contains('sec-body')) {
          // open the guidance under the whole row the field sits in, at full width
          var last = fld, x = fld.nextElementSibling, top = fld.offsetTop;
          while (x && (x.classList.contains('help') || (x.classList.contains('fld') && x.offsetTop === top))) { if (x.classList.contains('fld') || !x.hidden) last = x; x = x.nextElementSibling; }
          if (last !== hb) last.parentNode.insertBefore(hb, last.nextSibling);
        }
        hb.hidden = !open; t.setAttribute('aria-expanded', String(open)); return;
      }
      if (t.id === 'gpsBtn') return useGPS();
      if (t.id === 'trsBtn') return fillTRS();
      if (t.hasAttribute('data-size')) {
        var n = +t.getAttribute('data-size');
        $('f-plot_length').value = n; $('f-plot_width').value = n; setSite('plot_length', n); setSite('plot_width', n); return;
      }
      var k = t.getAttribute('data-k'); if (!k) return;
      var v = t.getAttribute('data-v'), on = plot.site[k] === v;
      Array.prototype.forEach.call(t.parentNode.children, function (x) { x.setAttribute('aria-pressed', 'false'); });
      if (!on) t.setAttribute('aria-pressed', 'true');
      setSite(k, on ? '' : v);
    });
  }
  // ----- Township, range, section and quarters from the plot location (same services as the voucher app) -----
  var QMAP = { A: 'NE', B: 'NW', C: 'SW', D: 'SE', '1': 'NE', '2': 'NW', '3': 'SW', '4': 'SE' };
  function fetchT(url, ms) {
    var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, ms);
    return fetch(url, { signal: ctrl.signal }).finally(function () { clearTimeout(tid); });
  }
  function lookupMnGeo(lat, lon) {
    return fetchT('https://imageserver.gisdata.mn.gov/cgi-bin/pls?latitude=' + lat + '&longitude=' + lon, 8000).then(function (r) {
      if (!r.ok) throw new Error('MnGeo ' + r.status);
      return r.text();
    }).then(function (txt) {
      function g(tag) { var m = txt.match(new RegExp('<' + tag + '>([^<]*)</' + tag + '>', 'i')); return m ? m[1].trim() : ''; }
      if (g('e')) throw new Error('MnGeo: ' + g('e'));
      var twp = g('township'), rng = g('range'), q = g('quarters').toUpperCase(), dir = (g('dir') || g('rangedir') || g('range_dir')).toUpperCase();
      if (!twp || !rng) throw new Error('No TRS from MnGeo');
      // "quarters" e.g. "ADDC": 1st letter = quarter of the section, 2nd = quarter-quarter (A NE, B NW, C SW, D SE)
      return { township: parseInt(twp, 10) + 'N', range: parseInt(rng, 10) + (dir === 'E' || dir === '1' ? 'E' : 'W'), section: g('section') ? String(parseInt(g('section'), 10)) : '',
               qrt: QMAP[q[0]] || '', qqrt: QMAP[q[1]] || '', county: g('county') || g('countyname') || g('county_name'), source: 'MnGeo' };
    });
  }
  function lookupBLM(lat, lon) {
    var p = new URLSearchParams({ geometry: lon + ',' + lat, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
      outFields: 'TWNSHPNO,TWNSHPDIR,RANGENO,RANGEDIR,FRSTDIVNO,FRSTDIVTYP,QSEC,QQSEC', returnGeometry: 'false', f: 'json' });
    return fetchT('https://gis.blm.gov/arcgis/rest/services/Cadastral/BLM_Natl_PLSS_CadNSDI/MapServer/3/query?' + p, 12000).then(function (r) {
      if (!r.ok) throw new Error('BLM ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d.features || !d.features.length) throw new Error('No BLM data at this point');
      var f = d.features[0].attributes, twp = parseInt(f.TWNSHPNO || '0', 10);
      if (!twp) throw new Error('No BLM TRS at this point');
      return { township: twp + ((f.TWNSHPDIR || 'N').trim().toUpperCase() === 'S' ? 'S' : 'N'), range: parseInt(f.RANGENO || '0', 10) + ((f.RANGEDIR || '').trim().toUpperCase() === 'E' ? 'E' : 'W'),
               section: f.FRSTDIVNO ? String(parseInt(f.FRSTDIVNO, 10)) : '', qrt: (f.QSEC || '').trim(), qqrt: (f.QQSEC || '').trim(), county: '', source: 'BLM' };
    });
  }
  var trsSeq = 0;
  function fillTRS() {
    var la = +plot.site.latitude, lo = +plot.site.longitude, n = $('gpsNote'), my = ++trsSeq, forPlot = plot.id;
    if (!(la > 24 && la < 50 && lo < -66 && lo > -125)) { if (n) n.textContent = 'Enter latitude and longitude first, or use GPS.'; return; }
    if (n) n.textContent = 'Looking up township, range and section…';
    lookupMnGeo(la, lo).catch(function () { return lookupBLM(la, lo); }).then(function (t) {
      if (my !== trsSeq || plot.id !== forPlot) return;
      ['township', 'range', 'section', 'qqrt', 'qrt'].forEach(function (k) { if (t[k]) { plot.site[k] = t[k]; var el = $('f-' + k); if (el) el.value = t[k]; } });
      if (t.county && !plot.site.county_name) { var c = t.county.replace(/\s+county$/i, ''); plot.site.county_name = c; $('f-county_name').value = c; renderHeader(); }
      save();
      if (n) n.textContent = 'Filled T' + t.township + ' R' + t.range + ' Sec. ' + (t.section || '?') + (t.qqrt && t.qrt ? ', ' + t.qqrt + ' of ' + t.qrt : '') + ' from ' + t.source + '. Check it against your map.';
    }, function (err) {
      if (my !== trsSeq) return;
      if (n) n.textContent = window.claude ? 'The township lookup is blocked in this preview. It runs in the installed (GitHub) version; enter T-R-S by hand here.'
        : (err && err.name === 'AbortError' ? 'The township lookup timed out. Check your signal and press “Fill T-R-S from location” again.' : 'The township lookup did not work (' + (err && err.message || 'no connection') + '). Enter T-R-S by hand, or try again with a signal.');
    });
  }
  function useGPS() {
    var n = $('gpsNote');
    if (!navigator.geolocation) { n.textContent = 'GPS is not available here. Type latitude and longitude instead.'; return; }
    n.textContent = 'Getting location…';
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        var la = +p.coords.latitude.toFixed(6), lo = +p.coords.longitude.toFixed(6);
        $('f-latitude').value = la; $('f-longitude').value = lo; setSite('latitude', la); setSite('longitude', lo);
        var acc = Math.round(p.coords.accuracy); $('f-utm_accuracy').value = acc; setSite('utm_accuracy', acc);
        $('f-location_source_name').value = 'GPS -unscrambled (after 1999)'; setSite('location_source_name', 'GPS -unscrambled (after 1999)');
        n.textContent = 'Location set, accuracy about ' + acc + ' m.'; fillTRS();
      }, function () { n.textContent = 'GPS is blocked in this preview. Type latitude and longitude and the UTM fills in. GPS will work once the app is hosted on GitHub.'; },
      { enableHighAccuracy: true, timeout: 15000 });
    } catch (e) { n.textContent = 'GPS is not available here. Type latitude and longitude instead.'; }
  }

  // ---------- Side 2 ----------
  function renderHeader() {
    var s = plot.site;
    $('s2head').innerHTML = [['Surveyor’s relevé #', s.surveyors_releve_nbr], ['Surveyor', s.lead_surveyors_name], ['Date', s.date_], ['County', s.county_name], ['Place name', s.place_name], ['DNR relevé #', s.dnr_releve_nbr]]
      .map(function (p) { return '<div><b>' + p[0] + ':</b> ' + (p[1] ? esc(p[1]) : '<span class="note">blank</span>') + '</div>'; }).join('');
    $('barTitle').textContent = (s.surveyors_releve_nbr || 'New relevé') + (s.place_name ? ' · ' + s.place_name : '');
    $('barSub').textContent = (s.date_ || '') + (plot.revisitOf ? ' · revisit' : '') + ' · CCES v0.1.7';
  }
  function groupWhat(g) {
    if (!g.phys) return 'Type the life form and height class, for example E4, D1-3 or G2.';
    if (g.minht == null) return 'Copy of a ' + RE.LIFE_FORMS[g.phys].toLowerCase() + ' group. Type its height class after the ' + (g.phys === 'L' ? 'Li' : g.phys) + ', then set covers and delete species not in this layer.';
    var n = RE.NO_LIST[g.phys] ? 'free text entry' : listFor(g.phys).length + ' taxa in list';
    var LO = [null, '0', '0.1', '0.5', '2', '5', '10', '20', '35'], HI = [null, '0.1', '0.5', '2', '5', '10', '20', '35', null];
    var ht = HI[g.maxht] ? LO[g.minht] + '–' + HI[g.maxht] + ' m' : '>' + LO[g.minht] + ' m';
    var clash = plot.groups.filter(function (o) { return o !== g && o.phys === g.phys && o.minht != null && o.minht <= g.maxht && g.minht <= o.maxht; })[0];
    return RE.LIFE_FORMS[g.phys] + ', ' + ht + ' · ' + n + (clash ? ' · Overlaps ' + clash.code + ': both include height class ' + Math.max(clash.minht, g.minht) + '.' : '');
  }
  function rowHTML(g, r) {
    var s = r.sp != null ? SPECIES[r.sp] : null, dis = g.phys ? '' : ' disabled', base = 'r-' + r.id;
    function sel(f, order, lab, cur) { return '<select id="' + base + '-' + f + '" data-f="' + f + '" data-codes="1" aria-label="' + lab + '"' + dis + '>' + codeOpts(f, order, cur) + '</select>'; }
    var meta = '';
    if (s) meta = esc(s[1]) + (s[2] === 'I' ? ' · <span class="i">introduced</span>' : '') + (r.op ? ' · outside plot' : '');
    else if (r.taxon) meta = 'not matched to MNTaxa; left out of FQA';
    if (plot.revisitOf && r.taxon) meta += r.prev == null ? ' · <b>new this visit</b>' : (r.prev !== r.scov ? ' · was ' + esc(r.prev) : '');
    return '<tr data-r="' + r.id + '">' +
      '<td class="c-id">' + sel('relid', ['0', '1', '2', '3', '4', '5', '6', '7'], 'Reliability of identification (blank = 2)', r.relid) + '</td>' +
      '<td class="c-c">' + sel('scov', ['5', '4', '3', '2', '1', '+', 'r'], 'Cover or abundance', r.scov) + '</td>' +
      '<td class="c-s">' + sel('soc', ['5', '4', '3', '2', '1'], 'Sociability', r.soc) + '</td>' +
      '<td><div class="spwrap"><input id="' + base + '-sp" data-f="taxon" type="text" class="' + (r.taxon && !s ? 'free' : '') + '" value="' + esc(r.taxon) + '" placeholder="' + (g.phys ? 'species' : 'enter group code first') + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Species name"' + dis + '></div>' + (meta ? '<div class="spmeta">' + meta + '</div>' : '') + '</td>' +
      '<td class="c-rm"><input id="' + base + '-rm" data-f="remarks" type="text" value="' + esc(r.remarks) + '" placeholder="OP, SD…" autocapitalize="characters" aria-label="Remark codes"' + dis + '></td>' +
      '<td class="c-x">' + (r.taxon ? '<button type="button" class="xbtn" data-del-row="1" aria-label="Remove this species line">×</button>' : '') + '</td></tr>';
  }
  function groupHTML(g) {
    return '<div class="grp" data-g="' + g.id + '"><div class="grp-head">' +
      '<input id="g-' + g.id + '-code" class="code' + (g.code && (!g.phys || g.minht == null) ? ' bad' : '') + '" data-gf="code" type="text" value="' + esc(g.code) + '" placeholder="E4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Life form and height class code">' +
      '<label>cover <select id="g-' + g.id + '-pcov" data-gf="pcov" data-codes="1" aria-label="Group cover">' + codeOpts('pcov', ['c', 'i', 'p', 'r', 'b', 'a'], g.pcov) + '</select></label>' +
      '<label title="Tick for the group or groups that form the tree canopy."><input id="g-' + g.id + '-ca" data-gf="canopy" type="checkbox"' + (g.canopy ? ' checked' : '') + '> Ca (tree canopy)</label>' +
      '<span class="what">' + esc(groupWhat(g)) + '</span>' +
      '<button type="button" class="btn sm" data-dup-group="1" title="Copy this group and its species to a new group for another height class.">Duplicate</button>' +
      '<button type="button" class="xbtn" data-del-group="1" aria-label="Remove this group">×</button></div>' +
      '<table class="rows"><thead><tr><th class="c-id">ID</th><th class="c-c">C</th><th class="c-s">S</th><th>SPECIES NAME</th><th class="c-rm">REMARKS</th><th class="c-x"></th></tr></thead><tbody>' +
      g.rows.map(function (r) { return rowHTML(g, r); }).join('') + '</tbody></table></div>';
  }
  function renderGroups() {
    $('groups').innerHTML = plot.groups.length ? plot.groups.map(groupHTML).join('') : '<p class="note" style="margin:12px 0 0">No groups yet. Add the first one above.</p>';
  }
  function renderGroup(g) {
    var el = document.querySelector('.grp[data-g="' + g.id + '"]'); if (!el) return renderGroups();
    var tmp = document.createElement('div'); tmp.innerHTML = groupHTML(g); el.parentNode.replaceChild(tmp.firstChild, el);
  }
  function rerenderKeepFocus(g) {
    var id = document.activeElement && document.activeElement.id; renderGroup(g);
    if (id) { var el = $(id); if (el) el.focus(); }
  }
  function findG(el) { var n = el.closest('.grp'); return n ? plot.groups.filter(function (g) { return g.id === n.getAttribute('data-g'); })[0] : null; }
  function findR(g, el) { var n = el.closest('tr[data-r]'); return n ? g.rows.filter(function (r) { return r.id === n.getAttribute('data-r'); })[0] : null; }
  function ensureBlank(g) { if (!g.rows.length || g.rows[g.rows.length - 1].taxon) g.rows.push(blankRow()); }

  // species lists per life form
  var LISTS = {};
  function listFor(phys) {
    if (LISTS[phys]) return LISTS[phys];
    var out = [];
    for (var i = 0; i < SPECIES.length; i++) if ((',' + SPECIES[i][3] + ',').indexOf(',' + phys + ',') >= 0) out.push(i);
    return (LISTS[phys] = out);
  }
  function search(q, phys, all) {
    var toks = q.toLowerCase().replace(/[×]/g, '').split(/\s+/).filter(Boolean), pool = all ? null : listFor(phys), res = [];
    var n = pool ? pool.length : SPECIES.length;
    for (var k = 0; k < n; k++) {
      var i = pool ? pool[k] : k, w = IDX[i], score = -1;
      if (!toks.length) score = 0;
      else {
        var pos = true;
        for (var t = 0; t < toks.length; t++) if (!w.s[t] || w.s[t].indexOf(toks[t]) !== 0) { pos = false; break; }
        if (pos) score = 0;
        else if (toks.every(function (tk) { return w.s.some(function (x) { return x.indexOf(tk) === 0; }); })) score = 1;
        else if (toks.every(function (tk) { return w.c.some(function (x) { return x.indexOf(tk) === 0; }); })) score = 2;
      }
      if (score >= 0) res.push([score, i]);
    }
    res.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return res.map(function (r) { return r[1]; });
  }
  var ac = { box: null, input: null, g: null, r: null, items: [], sel: 0, all: false };
  function closeAC() { if (ac.box && ac.box.parentNode) ac.box.parentNode.removeChild(ac.box); ac.box = null; ac.input = null; }
  function openAC(input, g, r) {
    if (RE.NO_LIST[g.phys]) return closeAC();
    var q = input.value.trim(), small = listFor(g.phys).length <= 40;
    if (!q && !small) return closeAC();
    var hits = search(q, g.phys, ac.all && ac.input === input);
    if (ac.input !== input) ac.all = false;
    if (!ac.box || ac.input !== input) { closeAC(); ac.box = document.createElement('div'); ac.box.className = 'ac'; ac.box.setAttribute('role', 'listbox'); input.parentNode.appendChild(ac.box); }
    ac.input = input; ac.g = g; ac.r = r; ac.items = hits.slice(0, 40); ac.sel = 0;
    var h = ac.items.map(function (i, n) {
      var s = SPECIES[i];
      return '<div role="option" data-i="' + i + '" aria-selected="' + (n === 0) + '">' + sci(s[0]) + ' <small>' + esc(s[1]) + (s[2] === 'I' ? ' · introduced' : '') + (ac.all ? ' · ' + esc(s[3]) : '') + '</small></div>';
    }).join('');
    if (hits.length > 40) h += '<div class="more" data-noop="1">' + (hits.length - 40) + ' more. Keep typing to narrow the list.</div>';
    if (!ac.all && q) h += '<div class="more" data-all="1">' + (hits.length ? 'Not here? ' : 'No ' + esc(RE.LIFE_FORMS[g.phys]) + ' match. ') + 'Search all life forms</div>';
    ac.box.innerHTML = h || '<div class="more" data-noop="1">No match in MNTaxa 2026. The name will be kept as typed.</div>';
  }
  function pick(i) {
    var g = ac.g, r = ac.r; if (!g || !r) return;
    r.sp = i; r.taxon = SPECIES[i][0];
    closeAC(); ensureBlank(g); renderGroup(g); save();
    var nx = $('r-' + r.id + '-scov'); if (nx && !r.scov) nx.focus();
    else { var last = g.rows[g.rows.length - 1], el = $('r-' + last.id + '-sp'); if (el) el.focus(); }
  }
  function commitFree(input, g, r) {
    var v = input.value.trim();
    if (r.sp != null && SPECIES[r.sp][0] === v) return;
    if (!v) { if (r.taxon) { r.taxon = ''; r.sp = null; } }
    else { var i = resolveExact(v); r.sp = i; r.taxon = i == null ? v : SPECIES[i][0]; if (i == null && !r.relid && /\bsp\.?$/.test(v)) r.relid = '5'; }
    ensureBlank(g); rerenderKeepFocus(g); save();
  }
  function resolveExact(v) { v = v.toLowerCase(); for (var i = 0; i < SPECIES.length; i++) if (SPECIES[i][0].toLowerCase() === v) return i; return null; }

  function side2Events() {
    var box = $('groups');
    box.addEventListener('input', function (e) {
      var t = e.target, g = findG(t); if (!g) return;
      var gf = t.getAttribute('data-gf');
      if (gf === 'code') {
        g.code = t.value; var p = RE.parseGroupCode(t.value);
        t.classList.toggle('bad', !!t.value && !p);
        return; // applied on change, so typing "D1-3" is not interrupted
      }
      if (gf === 'pcov') { g.pcov = t.value; return save(); }
      if (gf === 'canopy') { g.canopy = t.checked; return save(); }
      var r = findR(g, t), f = t.getAttribute('data-f'); if (!r) return;
      if (f === 'taxon') { ac.all = ac.input === t ? ac.all : false; return openAC(t, g, r); }
      if (f === 'remarks') { r.remarks = t.value.toUpperCase(); r.op = /\bOP\b/.test(r.remarks); return save(); }
      r[f] = t.value; save();
    });
    box.addEventListener('change', function (e) {
      var t = e.target, g = findG(t); if (!g) return;
      if (t.getAttribute('data-gf') === 'code') {
        var p = RE.parseGroupCode(t.value);
        if (p) { g.phys = p.phys; g.minht = p.minht; g.maxht = p.maxht; if (p.pcov) g.pcov = p.pcov; if (p.canopy) g.canopy = true; g.code = p.phys + p.minht + (p.maxht !== p.minht ? '-' + p.maxht : ''); }
        else { g.phys = ''; g.minht = g.maxht = null; }
        renderGroups(); save();
        if (p) { var last = g.rows[g.rows.length - 1], el = $(p.pcov || g.pcov ? 'r-' + last.id + '-sp' : 'g-' + g.id + '-pcov'); if (el) el.focus(); }
        return;
      }
      if (t.getAttribute('data-f') === 'remarks') { var r = findR(g, t); if (r) rerenderKeepFocus(g); }
    });
    box.addEventListener('focusin', function (e) {
      var t = e.target; if (t.getAttribute('data-f') !== 'taxon') return;
      var g = findG(t), r = g && findR(g, t); if (r && !t.value) openAC(t, g, r);
    });
    box.addEventListener('focusout', function (e) {
      var t = e.target; if (t.getAttribute('data-f') !== 'taxon') return;
      var g = findG(t), r = g && findR(g, t); if (!r) return;
      setTimeout(function () { if (ac.input === t && document.activeElement !== t) closeAC(); if (document.activeElement !== t && document.body.contains(t)) commitFree(t, g, r); }, 180);
    });
    box.addEventListener('keydown', function (e) {
      var t = e.target; if (t.getAttribute('data-f') !== 'taxon' || !ac.box) return;
      var opts = ac.box.querySelectorAll('[data-i]');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!opts.length) return;
        opts[ac.sel].setAttribute('aria-selected', 'false');
        ac.sel = (ac.sel + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length;
        opts[ac.sel].setAttribute('aria-selected', 'true'); opts[ac.sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && opts.length) { e.preventDefault(); pick(+opts[ac.sel].getAttribute('data-i')); }
      else if (e.key === 'Escape') closeAC();
    });
    // pointerdown (not click) so the choice lands before the input loses focus
    box.addEventListener('pointerdown', function (e) {
      var o = e.target.closest('.ac div'); if (!o) return;
      e.preventDefault();
      if (o.hasAttribute('data-i')) return pick(+o.getAttribute('data-i'));
      if (o.hasAttribute('data-all')) { ac.all = true; openAC(ac.input, ac.g, ac.r); }
    });
    box.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var g = findG(t); if (!g) return;
      if (t.hasAttribute('data-del-row')) { var r = findR(g, t); g.rows = g.rows.filter(function (x) { return x !== r; }); ensureBlank(g); renderGroup(g); return save(); }
      if (t.hasAttribute('data-dup-group')) {
        // same life form and species; height class, covers and Ca are left for the new layer
        var c = newGroup(); c.phys = g.phys; c.code = g.phys === 'L' ? 'Li' : g.phys;
        c.rows = g.rows.filter(function (x) { return x.taxon; }).map(function (x) { var n = blankRow(); n.taxon = x.taxon; n.sp = x.sp; n.relid = x.relid; return n; });
        ensureBlank(c);
        plot.groups.splice(plot.groups.indexOf(g) + 1, 0, c); renderGroups(); save();
        var ce = $('g-' + c.id + '-code'); if (ce) { ce.focus(); ce.setSelectionRange(ce.value.length, ce.value.length); ce.scrollIntoView({ block: 'center' }); }
        return;
      }
      if (t.hasAttribute('data-del-group')) {
        var has = g.rows.some(function (x) { return x.taxon; });
        if (has && t.getAttribute('data-armed') !== '1') { t.setAttribute('data-armed', '1'); t.textContent = 'Remove group?'; t.style.color = 'var(--bad)'; t.style.fontSize = '13px'; return; }
        plot.groups = plot.groups.filter(function (x) { return x !== g; }); renderGroups(); save();
      }
    });
    function addFromBar() {
      var inp = $('newCode'), msg = $('newMsg'), p = RE.parseGroupCode(inp.value);
      if (!p) {
        msg.textContent = inp.value.trim() ? '"' + inp.value.trim() + '" is not a group code. Use a life-form letter and a height class 1 to 8, for example E3 or D1-3.' : 'Type a group code first, for example E3.';
        msg.classList.add('bad'); inp.focus(); return;
      }
      var g = newGroup();
      g.phys = p.phys; g.minht = p.minht; g.maxht = p.maxht; g.code = p.phys + p.minht + (p.maxht !== p.minht ? '-' + p.maxht : '');
      g.pcov = p.pcov || $('newCov').value; g.canopy = p.canopy || $('newCa').checked;
      // drop an untouched empty starter group so the sheet does not keep a blank one
      plot.groups = plot.groups.filter(function (x) { return x.phys || x.code || x.rows.some(function (r) { return r.taxon; }); });
      plot.groups.push(g); renderGroups(); save();
      inp.value = ''; $('newCov').value = ''; $('newCa').checked = false;
      msg.classList.remove('bad'); msg.textContent = 'Added ' + RE.groupLabel(g) + ' (' + RE.LIFE_FORMS[g.phys] + '). Enter its species below.';
      var el = $('r-' + g.rows[0].id + '-sp'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
    }
    $('addGroup').addEventListener('click', addFromBar);
    $('newCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addFromBar(); } });
    $('addGroup2').addEventListener('click', function () { $('addBar').scrollIntoView({ block: 'center' }); $('newCode').focus(); });
  }
  function renderLegend() {
    function col(t, rows) { return '<div><h3>' + t + '</h3>' + rows.map(function (r) { return '<div><code>' + r[0] + '</code><span>' + r[1] + '</span></div>'; }).join('') + '</div>'; }
    $('legend').innerHTML =
      col('Life form', [['B', 'broadleaf evergreen'], ['D', 'broadleaf deciduous'], ['E', 'needleleaf evergreen'], ['G', 'graminoids'], ['H', 'forbs'], ['L', 'lichens'], ['M', 'mosses & liverworts'], ['C', 'climbers'], ['K', 'stem succulents'], ['F', 'floating-leaved'], ['S', 'submerged'], ['X', 'epiphytes']]) +
      col('Height', [['8', '&gt;35 m'], ['7', '20–35 m'], ['6', '10–20 m'], ['5', '5–10 m'], ['4', '2–5 m'], ['3', '0.5–2 m'], ['2', '0.1–0.5 m'], ['1', '0–0.1 m']]) +
      col('Group cover', [['c', '75–100%'], ['i', '50–75%'], ['p', '25–50%'], ['r', '5–25%'], ['b', '1–5%'], ['a', '&lt;1%']]) +
      col('Species cover / abundance', [['5', '75–100%'], ['4', '50–75%'], ['3', '25–50%'], ['2', '5–25%'], ['1', '&lt;5%, many individuals'], ['+', '&lt;5%, few (2–20)'], ['r', '&lt;5%, single']]) +
      col('Sociability', [['5', 'extensive mat'], ['4', 'small colonies, broken mat'], ['3', 'small patches, cushions'], ['2', 'small dense clumps'], ['1', 'growing singly']]) +
      col('Reliability (ID)', [['0', 'variety certain'], ['1', 'cf. var./subsp.'], ['2', 'species certain (blank = 2)'], ['3', 'species complex'], ['4', 'cf. species'], ['5', 'genus certain'], ['6', 'cf. genus'], ['7', 'unknown']]) +
      col('Remark codes', [['DD', 'dead'], ['DY', 'dying'], ['GE', 'germinating'], ['SD', 'seedling'], ['SP', 'sprout (coppice)'], ['FR', 'fruiting'], ['OP', 'outside plot (&lt;2 m)'], ['##', 'specimen collection #']]);
  }

  // ---------- FQA ----------
  function fmt(v) { return v == null ? '–' : v.toFixed(2); }
  function renderFQA() {
    var f = RE.computeFQA(plot, SPECIES), a = f.all, n = f.native, area = plot.site.plot_area;
    var provs = [['EBF', 'Eastern Broadleaf Forest'], ['LMF', 'Laurentian Mixed Forest'], ['PPA', 'Prairie Parkland'], ['TAP', 'Tallgrass Aspen Parklands (uses Prairie Parkland values)']];
    var h = '<div class="fqa-top"><div class="fld" style="flex:0 1 380px"><label for="prov">ECS province for C-values</label><select id="prov">' + provs.map(function (p) { return '<option value="' + p[0] + '"' + (plot.province === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select><span class="hint">Set by hand in this draft. The hosted app will set it from the plot location.</span></div>' +
      '<div class="note">Plot area: <b>' + (area ? esc(area) + ' m²' : 'not entered') + '</b>. FQI and wFQI are comparable only between plots of the same area.</div></div>';
    h += '<div class="flag ok">' + a.n + ' species with C-values.</div>';
    function row(l, x, y, d) { return '<tr><td>' + l + '</td><td class="num">' + x + '</td><td class="num">' + y + '</td>' + (d ? '<td style="text-align:left" class="note">' + d + '</td>' : '<td></td>') + '</tr>'; }
    h += '<div class="scroll" style="margin-top:10px"><table class="grid mt"><thead><tr><th>Metric</th><th>Native only</th><th>All species (introduced C = 0)</th><th style="text-align:left">Notation</th></tr></thead><tbody>' +
      row('Species richness', n.richness, a.richness, 'S, S<sub>i</sub>') +
      row('Species with a C-value', n.n, a.n, 'used for the means and √S') +
      row('Mean C', fmt(n.meanC), fmt(a.meanC), 'C, C<sub>i</sub>') +
      row('FQI', fmt(n.fqi), fmt(a.fqi), 'mean C × √S') +
      row('Weighted C', fmt(n.wC), fmt(a.wC), 'wC = Σ(p × C), p = relative cover') +
      row('Weighted FQI', fmt(n.wfqi), fmt(a.wfqi), 'wC × √S') +
      '</tbody></table></div>';
    h += '<p class="note" style="margin:8px 0 0">Introduced: ' + (f.pctIntroducedSpecies == null ? '–' : f.pctIntroducedSpecies + '% of species, ' + (f.pctIntroducedCover == null ? '–' : f.pctIntroducedCover + '% of cover')) + '. ' +
      'Left out: ' + f.skipped.outside + ' outside plot, ' + f.skipped.unidentified + ' not identified to species, ' + f.skipped.dead + ' dead, ' + f.skipped.nonvascular + ' moss or lichen. ' +
      (a.noC ? a.noC + ' species have no C-value in this province and are left out of the means. ' : '') +
      'Cover used for weighting: 5 = 87.5, 4 = 62.5, 3 = 37.5, 2 = 15, 1 = 3, + = 0.5, r = 0.1 percent, summed across strata.</p>';
    var lf = Object.keys(f.lifeforms).sort().map(function (k) { return k + ' ' + f.lifeforms[k]; }).join(' · ');
    if (lf) h += '<p class="note" style="margin:4px 0 0">Species by life form: ' + esc(lf) + '</p>';
    h += '<div class="scroll" style="margin-top:12px"><table class="grid"><thead><tr><th>Species</th><th>Common name</th><th>Status</th><th class="num">C</th><th class="num">Cover %</th><th>Strata</th></tr></thead><tbody>' +
      (f.rows.length ? f.rows.map(function (r) {
        var src = { M: 'MN 2007', W: 'Wisconsin', D: 'Dakotas', I: 'Iowa', J: 'CCES' }[r.src];
        return '<tr><td>' + sci(r.name) + '</td><td>' + esc(r.common) + '</td><td>' + (r.nativity === 'I' ? '<span class="pill i">introduced</span>' : r.nativity === 'N' ? 'native' : 'unknown') + '</td><td class="num">' + (r.c == null ? '<span class="note">none</span>' : r.c) + (src ? ' <span class="pill" title="C-value source">' + src + '</span>' : '') + '</td><td class="num">' + r.cover.toFixed(1) + '</td><td>' + esc(r.strata.join(', ')) + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="note">No species entered yet.</td></tr>') + '</tbody></table></div>';
    $('fqaBody').innerHTML = h;
    $('prov').addEventListener('change', function () { plot.province = this.value; save(); renderFQA(); });
  }

  // ---------- Plots, export ----------
  function plotName(p) { return (p.site.surveyors_releve_nbr || 'Untitled') + (p.site.place_name ? ' · ' + p.site.place_name : ''); }
  function renderPlots() {
    var h = '<p><button class="btn pri" id="newPlot">+ New relevé</button></p><div class="scroll"><table class="grid"><thead><tr><th>Relevé</th><th>Date</th><th class="num">Species</th><th class="num">Mean C</th><th class="num">FQI</th><th></th></tr></thead><tbody>';
    store.plots.forEach(function (p) {
      var f = RE.computeFQA(p, SPECIES);
      h += '<tr data-p="' + p.id + '"><td>' + (p.id === plot.id ? '<b>' + esc(plotName(p)) + '</b> <span class="pill">open</span>' : esc(plotName(p))) + (p.revisitOf ? ' <span class="pill">revisit</span>' : '') + '</td><td>' + esc(p.site.date_) + '</td><td class="num">' + f.all.richness + '</td><td class="num">' + fmt(f.all.meanC) + '</td><td class="num">' + fmt(f.all.fqi) + '</td>' +
        '<td><button class="btn" data-act="open">Open</button> <button class="btn" data-act="revisit">Start revisit</button> <button class="btn danger" data-act="del">Delete</button></td></tr>';
    });
    h += '</tbody></table></div><p class="note">Start revisit copies a plot’s site data and species into a new relevé dated today, so you confirm or change each line instead of re-entering it.</p>' +
      '<div class="sec"><h2>EXPORT ALL PLOTS</h2><div class="sec-body"><button class="btn" data-exp="sites">Site table (CSV)</button><button class="btn" data-exp="species">Species table (CSV)</button><button class="btn" data-exp="fqa">FQA table (CSV)</button>' +
      '<div class="fld w3"><span class="hint" id="expNote">Site and species tables use the DNR relevé database column names, with CCES columns added at the end.</span><textarea id="expText" style="display:none;min-height:140px;font:12px var(--mono)" readonly aria-label="Export text"></textarea></div></div></div>';
    $('plotsBody').innerHTML = h;
  }
  function relnumb(p) { return p.site.dnr_releve_nbr || p.site.surveyors_releve_nbr || p.id; }
  function exportData(kind) {
    var rows = [], head;
    if (kind === 'sites') {
      head = SITE_COLS.concat(EXTRA_COLS.map(function (c) { return 'cces_' + c; }), ['cces_soil_layers', 'cces_tree_diameters']);
      store.plots.forEach(function (p) {
        var s = Object.assign({}, p.site), L = p.soil || [];
        if (L[0] && L[0].texture) s.upper_soil_texture_name = TEX[L[0].texture];
        if (L[1] && L[1].texture) s.lower_soil_texture_name = TEX[L[1].texture];
        s.ecs_province = p.province;
        var soil = L.map(function (l, i) { return l && (l.top || l.bottom || l.texture) ? (i + 1) + ': ' + [l.top, l.bottom, l.texture, l.cftype, l.volume].map(function (v) { return v == null ? '' : v; }).join('/') : null; }).filter(Boolean).join('; ');
        var trees = (p.trees || []).filter(function (t) { return t && t.species; }).map(function (t) { return t.species + ' ' + (t.ld || '') + ' ' + (t.dbh || ''); }).join('; ');
        rows.push(SITE_COLS.map(function (c) { return s[c]; }).concat(EXTRA_COLS.map(function (c) { return s[c]; }), [soil, trees]));
      });
    } else if (kind === 'species') {
      head = ['relnumb', 'physcode', 'minht', 'maxht', 'pcov', 'taxon', 'relid', 'scov', 'soc', 'outside_of_plot', 'remarks', 'cces_canopy', 'cces_common_name', 'cces_native_status', 'cces_in_mntaxa'];
      store.plots.forEach(function (p) {
        p.groups.forEach(function (g) {
          g.rows.forEach(function (r) {
            if (!r.taxon) return;
            var s = r.sp != null ? SPECIES[r.sp] : null;
            rows.push([relnumb(p), g.phys === 'L' ? 'Li' : g.phys, g.minht, g.maxht, (g.pcov || '').toUpperCase(), r.taxon, r.relid === '' || r.relid == null ? 2 : r.relid, r.scov || 'x', r.soc, r.op ? 1 : 0, r.remarks, g.canopy ? 'Ca' : '', s ? s[1] : '', s ? s[2] : '', s ? 'yes' : 'no']);
          });
        });
      });
    } else {
      head = ['relnumb', 'place_name', 'date', 'ecs_province', 'plot_area_m2', 'native_richness', 'total_richness', 'native_with_C', 'total_with_C', 'pct_introduced_species', 'pct_introduced_cover', 'mean_C_native', 'mean_C_total', 'FQI_native', 'FQI_total', 'wC_native', 'wC_total', 'wFQI_native', 'wFQI_total'];
      store.plots.forEach(function (p) {
        var f = RE.computeFQA(p, SPECIES);
        rows.push([relnumb(p), p.site.place_name, p.site.date_, p.province, p.site.plot_area, f.native.richness, f.all.richness, f.native.n, f.all.n, f.pctIntroducedSpecies, f.pctIntroducedCover, f.native.meanC, f.all.meanC, f.native.fqi, f.all.fqi, f.native.wC, f.all.wC, f.native.wfqi, f.all.wfqi]);
      });
    }
    return RE.toCSV(head, rows);
  }
  function doExport(kind) {
    var csv = exportData(kind), name = 'releve_' + kind + '_' + today() + '.csv', noteEl = $('expNote'), ta = $('expText');
    function fallback() {
      ta.style.display = 'block'; ta.value = csv; ta.focus(); ta.select();
      noteEl.textContent = 'File saving is not available here, so the table is shown below. Select all and copy it into a spreadsheet.';
    }
    if (window.claude && window.claude.use) {
      noteEl.textContent = 'Preparing ' + name + '…';
      Promise.race([window.claude.use('downloads'), new Promise(function (res) { setTimeout(function () { res(null); }, 4000); })]).then(function (d) {
        if (!d) return fallback();
        return d.save({ filename: name, data: csv }).then(function () { noteEl.textContent = 'Saved ' + name + '.'; }, function (err) {
          if (err && err.code === 'declined') noteEl.textContent = 'Save cancelled.'; else fallback();
        });
      }, fallback);
      return;
    }
    try {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); noteEl.textContent = 'Saved ' + name + '.';
    } catch (e) { fallback(); }
  }
  function plotsEvents() {
    $('plotsBody').addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.id === 'newPlot') { var p = newPlot(); store.plots.push(p); setCurrent(p.id); save(); return go('side-1'); }
      if (t.hasAttribute('data-exp')) return doExport(t.getAttribute('data-exp'));
      var tr = t.closest('tr[data-p]'); if (!tr) return;
      var id = tr.getAttribute('data-p'), src = store.plots.filter(function (x) { return x.id === id; })[0], act = t.getAttribute('data-act');
      if (act === 'open') { setCurrent(id); save(); return go('side-1'); }
      if (act === 'revisit') {
        var c = JSON.parse(JSON.stringify(src)); c.id = uid(); c.revisitOf = src.id; delete c.example; c.created = new Date().toISOString();
        c.site.revisit = 'Yes'; if (src.site.dnr_releve_nbr) c.site.original_releve_nbr = src.site.dnr_releve_nbr; delete c.site.dnr_releve_nbr; c.site.date_ = today();
        c.site.place_name = (c.site.place_name || '').replace(' (EXAMPLE)', '');
        c.groups.forEach(function (g) { g.id = uid(); g.rows.forEach(function (r) { r.id = uid(); if (r.taxon) r.prev = r.scov; }); });
        store.plots.push(c); setCurrent(c.id); save(); return go('side-2');
      }
      if (act === 'del') {
        if (t.getAttribute('data-armed') !== '1') { t.setAttribute('data-armed', '1'); t.textContent = 'Confirm delete'; return; }
        store.plots = store.plots.filter(function (x) { return x.id !== id; });
        if (!store.plots.length) store.plots.push(newPlot());
        setCurrent(plot.id === id ? store.plots[0].id : plot.id); save(); renderPlots();
      }
    });
  }

  // ---------- tabs ----------
  var TABS = ['side-1', 'side-2', 'fqa', 'plots'];
  function go(name) {
    if (TABS.indexOf(name) < 0) name = 'side-1';
    TABS.forEach(function (t) { $(t).classList.toggle('on', t === name); $('tab-' + t).setAttribute('aria-selected', String(t === name)); });
    if (name === 'fqa' && ready) renderFQA();
    if (name === 'plots' && ready) renderPlots();
    try { if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name); } catch (e) {}
    window.scrollTo(0, 0);
  }
  function renderAll() { renderSide1(); renderHeader(); renderGroups(); renderFQA(); renderPlots(); }

  // ---------- start ----------
  function start(list) {
    SPECIES = list;
    IDX = list.map(function (s) { return { s: s[0].toLowerCase().replace(/×/g, '').split(/[\s-]+/), c: s[1].toLowerCase().split(/[\s-]+/) }; });
    load();
    // the form starts blank: drop the example plot that earlier drafts loaded
    store.plots = (store.plots || []).filter(function (p) { return !p.example; });
    if (!store.plots.length) { var np = newPlot(); store.plots = [np]; store.current = np.id; }
    ready = true;
    $('newCov').innerHTML = codeOpts('pcov', ['c', 'i', 'p', 'r', 'b', 'a'], '');
    side1Events(); side2Events(); plotsEvents(); renderLegend();
    setCurrent(store.current);
    go((location.hash || '').slice(1) || 'side-1');
  }
  document.querySelector('.tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) go(b.getAttribute('data-tab')); });
  window.addEventListener('hashchange', function () { go((location.hash || '').slice(1)); });
  fetch('species.json').then(function (r) { return r.json(); }).then(start).catch(function () {
    $('side1Body').innerHTML = '<p class="flag">The species list did not load. Reload the page; if this keeps happening, the species.json file is missing next to this page.</p>';
  });
})();
