#!/usr/bin/env node
/**
 * Builds compact, lazily-loadable JSON from Adelaide Metro's official open GTFS feed.
 *
 *   node scripts/build-gtfs.js            # downloads the latest feed
 *   node scripts/build-gtfs.js feed.zip   # uses a local zip
 *
 * Output (public/gtfs/):
 *   index.json          every stop, every route, service calendars
 *   routes/<id>.json    per-route stopping patterns, every trip's times, simplified shapes
 *
 * Data © Government of South Australia (DIT) / Adelaide Metro, CC BY.
 */
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const FEED_URL = 'https://gtfs.adelaidemetro.com.au/v1/static/latest/google_transit.zip';
const OUT = path.join(__dirname, '..', 'public', 'gtfs');

function parseLine(line) {
  if (line.indexOf('"') === -1) return line.split(',');
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else q = false;
      } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function* rows(text) {
  const lines = text.split(/\r?\n/);
  const header = parseLine(lines[0].replace(/^\uFEFF/, ''));
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const v = parseLine(lines[i]);
    const o = {};
    for (let j = 0; j < header.length; j++) o[header[j]] = v[j];
    yield o;
  }
}

const toSec = (t) => {
  if (!t) return null;
  const p = t.split(':');
  return (+p[0]) * 3600 + (+p[1]) * 60 + (+p[2] || 0);
};

// Douglas-Peucker on a flat [lat,lon,...] array (planar approximation is fine at city scale).
function simplify(pts, tol) {
  const n = pts.length / 2;
  if (n <= 2) return pts;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  const cosLat = Math.cos((pts[0] * Math.PI) / 180);
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0, idx = -1;
    const ax = pts[2 * a + 1] * cosLat, ay = pts[2 * a];
    const bx = pts[2 * b + 1] * cosLat, by = pts[2 * b];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const px = pts[2 * i + 1] * cosLat, py = pts[2 * i];
      let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(+pts[2 * i].toFixed(5), +pts[2 * i + 1].toFixed(5));
  return out;
}

async function main() {
  let buf;
  if (process.argv[2]) buf = fs.readFileSync(process.argv[2]);
  else {
    console.log('Downloading', FEED_URL);
    buf = Buffer.from(await (await fetch(FEED_URL)).arrayBuffer());
  }
  const zip = new AdmZip(buf);
  const read = (name) => {
    const e = zip.getEntry(name);
    if (!e) throw new Error('Missing ' + name);
    return zip.readAsText(e);
  };

  // ---- routes
  const routes = []; // kept routes
  const routeIdx = new Map();
  for (const r of rows(read('routes.txt'))) {
    const type = +r.route_type;
    if (type === 4) continue; // ferry (Kangaroo Island) - not bus/train/tram
    const mode = type === 0 ? 'tram' : type === 2 ? 'train' : /o-?bahn/i.test(r.route_desc || '') ? 'obahn' : 'bus';
    const def = { tram: 'D92766', train: 'E87722', obahn: '22A856', bus: '0096D6' }[mode];
    routeIdx.set(r.route_id, routes.length);
    routes.push({
      id: r.route_id,
      c: r.route_short_name || r.route_id,
      n: r.route_long_name || '',
      d: r.route_desc || '',
      m: mode,
      col: '#' + (r.route_color || def),
      t: type,
    });
  }

  // ---- stops
  const stopsRaw = [];
  const stopIdx = new Map();
  for (const s of rows(read('stops.txt'))) {
    stopIdx.set(s.stop_id, stopsRaw.length);
    stopsRaw.push(s);
  }

  // ---- services
  const serviceKeys = [];
  const serviceIdx = new Map();
  const services = [];
  for (const c of rows(read('calendar.txt'))) {
    serviceIdx.set(c.service_id, services.length);
    serviceKeys.push(c.service_id);
    services.push({
      d: [c.monday, c.tuesday, c.wednesday, c.thursday, c.friday, c.saturday, c.sunday].join(''),
      s: +c.start_date, e: +c.end_date, a: [], x: [],
    });
  }
  for (const c of rows(read('calendar_dates.txt'))) {
    let i = serviceIdx.get(c.service_id);
    if (i === undefined) { // service defined only via calendar_dates
      i = services.length; serviceIdx.set(c.service_id, i); serviceKeys.push(c.service_id);
      services.push({ d: '0000000', s: 0, e: 0, a: [], x: [] });
    }
    (c.exception_type === '1' ? services[i].a : services[i].x).push(+c.date);
  }

  // ---- trips
  const trips = new Map();
  for (const t of rows(read('trips.txt'))) {
    if (!routeIdx.has(t.route_id)) continue;
    trips.set(t.trip_id, {
      id: t.trip_id, route: t.route_id, service: serviceIdx.get(t.service_id), head: t.trip_headsign || '',
      dir: +t.direction_id || 0, shape: t.shape_id, times: [],
    });
  }

  // ---- stop_times
  console.log('Reading stop_times…');
  for (const st of rows(read('stop_times.txt'))) {
    const t = trips.get(st.trip_id);
    if (!t) continue;
    const si = stopIdx.get(st.stop_id);
    if (si === undefined) continue;
    const dep = toSec(st.departure_time), arr = toSec(st.arrival_time);
    t.times.push([+st.stop_sequence, si, dep == null ? arr : dep]);
  }

  // ---- group trips by route / pattern
  const perRoute = new Map(); // route_id -> {patterns, patKey, trips, shapes:Set}
  const routeStopSet = new Map(); // route_id -> Set(stop idx)
  for (const t of trips.values()) {
    if (t.times.length < 2) continue;
    t.times.sort((a, b) => a[0] - b[0]);
    const stopsSeq = t.times.map((x) => x[1]);
    const first = t.times[0][2];
    const offs = t.times.map((x) => x[2] - first);
    let pr = perRoute.get(t.route);
    if (!pr) { pr = { patterns: [], patKey: new Map(), trips: [], shapes: new Set() }; perRoute.set(t.route, pr); }
    const key = stopsSeq.join(',') + '|' + t.shape + '|' + t.head;
    let pi = pr.patKey.get(key);
    if (pi === undefined) {
      pi = pr.patterns.length;
      pr.patKey.set(key, pi);
      pr.patterns.push({ h: t.head, d: t.dir, s: stopsSeq, o: offs, sh: t.shape });
      if (t.shape) pr.shapes.add(t.shape);
    }
    const base = pr.patterns[pi].o;
    const same = base.length === offs.length && base.every((v, i) => v === offs[i]);
    const tr = { i: t.id, p: pi, s: first, v: t.service };
    if (!same) tr.o = offs;
    pr.trips.push(tr);
    let rs = routeStopSet.get(t.route);
    if (!rs) { rs = new Set(); routeStopSet.set(t.route, rs); }
    for (const s of stopsSeq) rs.add(s);
  }

  // ---- shapes (only those referenced)
  console.log('Reading shapes…');
  const needed = new Set();
  for (const pr of perRoute.values()) for (const s of pr.shapes) needed.add(s);
  const rawShapes = new Map();
  for (const sp of rows(read('shapes.txt'))) {
    if (!needed.has(sp.shape_id)) continue;
    let a = rawShapes.get(sp.shape_id);
    if (!a) { a = []; rawShapes.set(sp.shape_id, a); }
    a.push([+sp.shape_pt_sequence, +sp.shape_pt_lat, +sp.shape_pt_lon]);
  }
  const shapeOut = new Map();
  for (const [id, pts] of rawShapes) {
    pts.sort((a, b) => a[0] - b[0]);
    const flat = [];
    for (const p of pts) flat.push(p[1], p[2]);
    shapeOut.set(id, simplify(flat, 0.00005)); // ~5 m
  }

  // ---- write per-route files
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'routes'), { recursive: true });
  let routeBytes = 0;
  for (const [rid, pr] of perRoute) {
    const shapeList = [...pr.shapes];
    const shapeLocal = new Map(shapeList.map((s, i) => [s, i]));
    const payload = {
      id: rid,
      patterns: pr.patterns.map((p) => ({ h: p.h, d: p.d, s: p.s, o: p.o, sh: shapeLocal.has(p.sh) ? shapeLocal.get(p.sh) : -1 })),
      trips: pr.trips,
      shapes: shapeList.map((s) => shapeOut.get(s) || []),
    };
    const json = JSON.stringify(payload);
    routeBytes += json.length;
    fs.writeFileSync(path.join(OUT, 'routes', encodeURIComponent(rid) + '.json'), json);
  }

  // ---- stop -> routes, parents
  const stopRoutes = stopsRaw.map(() => []);
  for (const [rid, set] of routeStopSet) {
    const ri = routeIdx.get(rid);
    for (const s of set) stopRoutes[s].push(ri);
  }
  const parentOf = stopsRaw.map((s) => (s.parent_station && stopIdx.has(s.parent_station) ? stopIdx.get(s.parent_station) : -1));
  // parents inherit children's routes
  stopsRaw.forEach((s, i) => {
    const p = parentOf[i];
    if (p >= 0) for (const r of stopRoutes[i]) if (!stopRoutes[p].includes(r)) stopRoutes[p].push(r);
  });

  const stopsOut = [];
  const remap = new Map();
  stopsRaw.forEach((s, i) => {
    if (!stopRoutes[i].length) return; // no service in this feed
    remap.set(i, stopsOut.length);
    stopsOut.push(i);
  });
  // NOTE: route files reference ORIGINAL stop indexes; keep a stable mapping by emitting original index.
  const stops = stopsOut.map((i) => {
    const s = stopsRaw[i];
    const desc = s.stop_desc || '';
    const suburb = desc.includes(',') ? desc.split(',').pop().trim() : '';
    return {
      x: i, // original index (used by route files)
      i: s.stop_id, c: s.stop_code || '', n: s.stop_name, a: desc, s: suburb,
      la: +(+s.stop_lat).toFixed(6), lo: +(+s.stop_lon).toFixed(6),
      p: parentOf[i], t: s.location_type === '1' ? 1 : 0, r: stopRoutes[i].sort((a, b) => a - b),
    };
  });

  const feedInfo = [...rows(read('feed_info.txt'))][0] || {};
  const index = {
    version: feedInfo.feed_version, start: +feedInfo.feed_start_date, end: +feedInfo.feed_end_date,
    built: new Date().toISOString(), routes, stops, services,
  };
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
  fs.writeFileSync(
    path.join(OUT, 'meta.json'),
    JSON.stringify({
      version: String(index.version || ''),
      start: index.start || 0,
      end: index.end || 0,
      built: index.built,
      routes: routes.length,
      stops: stops.length,
    })
  );

  const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
  const byMode = routes.reduce((a, r) => ((a[r.m] = (a[r.m] || 0) + 1), a), {});
  console.log(`Stops with service: ${stops.length} (of ${stopsRaw.length}); stations: ${stops.filter((s) => s.t).length}`);
  console.log(`Routes: ${routes.length}`, byMode, `route files: ${perRoute.size} (${mb(routeBytes)})`);
  console.log(`index.json: ${mb(fs.statSync(path.join(OUT, 'index.json')).size)}; feed v${index.version} ${index.start}-${index.end}`);
}

main().catch((e) => { console.error(e); process.exit(1); });

