// PropertyHub demo API.
// Runs as a Vercel serverless function (api/[...path].js) in the same project as
// the Angular app. Seed data lives in memory per instance and resets when the
// instance is recycled, which is fine for a showcase demo.
'use strict';

const SECRET = 'propertyhub-demo-signing';
const DEMO_PASSWORD = 'Demo@12345';

/* ---------- helpers ---------- */
function b64(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64url');
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'base64url').toString('utf8');
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(s)));
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
function makeToken(user) {
  const payload = b64(JSON.stringify({
    id: user.id, email: user.email, role: user.role,
    ownerId: user.ownerId ?? null, tenantId: user.tenantId ?? null,
    exp: Date.now() + 12 * 3600 * 1000
  }));
  return payload + '.' + hash(payload + SECRET);
}
function readToken(header) {
  const raw = String(header || '').replace(/^Bearer\s+/i, '').trim();
  if (!raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig || hash(payload + SECRET) !== sig) return null;
  try {
    const claims = JSON.parse(unb64(payload));
    if (!claims.exp || claims.exp < Date.now()) return null;
    return claims;
  } catch { return null; }
}
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- dates as plain YYYY-MM-DD (matches DateOnly on the wire) ---------- */
const pad = (n) => String(n).padStart(2, '0');
function d2s(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
function parse(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
function addDays(s, n) { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return d2s(d); }
function addMonths(s, n) { const d = parse(s); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return d2s(d); }
function today() { const d = new Date(); return d2s(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); }
function diffDays(a, b) { return Math.round((parse(a) - parse(b)) / 86400000); }
function monthStart(s) { return s.slice(0, 7) + '-01'; }
const iso = (d) => new Date(d).toISOString();

/* ---------- seed ---------- */
function seed() {
  const todayStr = today();
  const monthStartStr = monthStart(todayStr);
  const rnd = rng(7);

  const owners = [
    { id: 1, fullName: 'Nile Real Estate Holdings', phone: '+20 100 111 2233', email: 'ops@nileholdings.example', company: 'Nile Holdings' },
    { id: 2, fullName: 'Hassan El-Sayed', phone: '+20 122 555 8899', email: 'hassan@example.com', company: 'Private owner' }
  ];
  const properties = [
    { id: 1, name: 'Palm Residence', address: '12 El-Nasr St, New Maadi', city: 'Cairo', type: 'Residential', ownerId: 1 },
    { id: 2, name: 'Business Bay Tower', address: '5th Settlement, 90th St', city: 'Cairo', type: 'Commercial', ownerId: 1 },
    { id: 3, name: 'Corniche Apartments', address: 'Corniche El Nil, Beni Suef', city: 'Beni Suef', type: 'Residential', ownerId: 2 }
  ];
  const units = [
    { id: 1, propertyId: 1, code: 'A-101', bedrooms: 2, bathrooms: 1, areaSqm: 95, monthlyRent: 8500, status: 'Occupied' },
    { id: 2, propertyId: 1, code: 'A-102', bedrooms: 2, bathrooms: 1, areaSqm: 92, monthlyRent: 8200, status: 'Vacant' },
    { id: 3, propertyId: 1, code: 'A-201', bedrooms: 3, bathrooms: 2, areaSqm: 130, monthlyRent: 11500, status: 'Occupied' },
    { id: 4, propertyId: 1, code: 'A-202', bedrooms: 3, bathrooms: 2, areaSqm: 128, monthlyRent: 11000, status: 'Vacant' },
    { id: 5, propertyId: 1, code: 'A-301', bedrooms: 4, bathrooms: 3, areaSqm: 175, monthlyRent: 16000, status: 'UnderMaintenance' },
    { id: 6, propertyId: 2, code: 'B-G01', bedrooms: 0, bathrooms: 1, areaSqm: 60, monthlyRent: 18000, status: 'Occupied' },
    { id: 7, propertyId: 2, code: 'B-G02', bedrooms: 0, bathrooms: 1, areaSqm: 58, monthlyRent: 17500, status: 'Occupied' },
    { id: 8, propertyId: 2, code: 'B-101', bedrooms: 0, bathrooms: 2, areaSqm: 110, monthlyRent: 26000, status: 'Vacant' },
    { id: 9, propertyId: 3, code: 'C-01', bedrooms: 3, bathrooms: 2, areaSqm: 140, monthlyRent: 7000, status: 'Occupied' },
    { id: 10, propertyId: 3, code: 'C-02', bedrooms: 2, bathrooms: 1, areaSqm: 88, monthlyRent: 5200, status: 'Occupied' }
  ];
  const tenants = [
    { id: 1, fullName: 'Ahmed Kamal', phone: '+20 111 234 5678', email: 'ahmed.kamal@example.com' },
    { id: 2, fullName: 'Mona Adel', phone: '+20 100 987 6543', email: 'mona.adel@example.com' },
    { id: 3, fullName: 'Sara Fathy', phone: '+20 106 445 1122', email: 'sara.fathy@example.com' },
    { id: 4, fullName: 'Tarek Nabil', phone: '+20 128 776 3344', email: 'tarek.nabil@example.com' },
    { id: 5, fullName: 'Delta Retail LLC', phone: '+20 2 2511 8899', email: 'finance@deltaretail.example' },
    { id: 6, fullName: 'Hala Mostafa', phone: '+20 109 330 7711', email: 'hala.mostafa@example.com' }
  ];
  const leases = [
    { id: 1, unitId: 1, tenantId: 1, startDate: addMonths(todayStr, -10), endDate: addDays(todayStr, 45), monthlyRent: 8500, deposit: 17000, autoRenew: true, notes: '' },
    { id: 2, unitId: 2, tenantId: 2, startDate: addMonths(todayStr, -14), endDate: addMonths(todayStr, -2), monthlyRent: 8200, deposit: 16400, autoRenew: false, notes: '' },
    { id: 3, unitId: 3, tenantId: 3, startDate: addMonths(todayStr, -4), endDate: addMonths(todayStr, 8), monthlyRent: 11500, deposit: 23000, autoRenew: true, notes: '' },
    { id: 4, unitId: 6, tenantId: 5, startDate: addMonths(todayStr, -6), endDate: addMonths(todayStr, 6), monthlyRent: 18000, deposit: 54000, autoRenew: false, notes: '' },
    { id: 5, unitId: 7, tenantId: 4, startDate: addMonths(todayStr, -3), endDate: addMonths(todayStr, 9), monthlyRent: 17500, deposit: 52500, autoRenew: false, notes: '' },
    { id: 6, unitId: 9, tenantId: 6, startDate: addMonths(todayStr, -8), endDate: addMonths(todayStr, 4), monthlyRent: 7000, deposit: 14000, autoRenew: false, notes: '' },
    { id: 7, unitId: 10, tenantId: 2, startDate: addMonths(todayStr, -1), endDate: addMonths(todayStr, 11), monthlyRent: 5200, deposit: 10400, autoRenew: true, notes: '' }
  ];

  const invoices = [];
  let invoiceId = 1;
  for (const lease of leases) {
    for (let m = 5; m >= 0; m--) {
      const periodDate = addMonths(monthStartStr, -m);
      const period = periodDate.slice(0, 7);
      const roll = rnd();
      let paid;
      if (m > 0) paid = roll < 0.82 ? lease.monthlyRent : (roll < 0.93 ? Math.round(lease.monthlyRent * 0.5) : 0);
      else paid = roll < 0.55 ? lease.monthlyRent : 0;
      invoices.push({ id: invoiceId++, leaseId: lease.id, period, dueDate: addDays(periodDate, 4), amount: lease.monthlyRent, amountPaid: paid });
    }
  }

  const maintenance = [
    { id: 1, unitId: 5, title: 'Full repaint and kitchen refit', description: 'Unit is being prepared for re-letting. Repaint all rooms, replace kitchen cabinet doors.', priority: 'Medium', status: 'InProgress', cost: 18500, reportedBy: 'Operations', reportedAt: iso(Date.now() - 9 * 86400000), closedAt: null },
    { id: 2, unitId: 1, title: 'Water heater leaking', description: 'Tenant reports water pooling under the heater in the second bathroom.', priority: 'High', status: 'Open', cost: null, reportedBy: 'Ahmed Kamal', reportedAt: iso(Date.now() - 2 * 86400000), closedAt: null },
    { id: 3, unitId: 6, title: 'Shop front shutter stuck', description: 'Roller shutter jams halfway. Needs service before opening hours.', priority: 'High', status: 'Resolved', cost: 1200, reportedBy: 'Delta Retail LLC', reportedAt: iso(Date.now() - 16 * 86400000), closedAt: iso(Date.now() - 14 * 86400000) },
    { id: 4, unitId: 9, title: 'Air conditioner not cooling', description: 'Living room AC runs but does not cool. Gas refill likely.', priority: 'Medium', status: 'Closed', cost: 750, reportedBy: 'Hala Mostafa', reportedAt: iso(Date.now() - 25 * 86400000), closedAt: iso(Date.now() - 22 * 86400000) },
    { id: 5, unitId: 3, title: 'Broken window latch', description: 'Bedroom window does not lock properly.', priority: 'Low', status: 'Open', cost: null, reportedBy: 'Sara Fathy', reportedAt: iso(Date.now() - 1 * 86400000), closedAt: null }
  ];

  const users = [
    { id: 1, email: 'manager@propertyhub.demo', fullName: 'Omar Tarek', role: 'Manager', ownerId: null, tenantId: null },
    { id: 2, email: 'owner@propertyhub.demo', fullName: 'Nile Holdings', role: 'Owner', ownerId: 1, tenantId: null },
    { id: 3, email: 'tenant@propertyhub.demo', fullName: 'Ahmed Kamal', role: 'Tenant', ownerId: null, tenantId: 1 }
  ];

  return { owners, properties, units, tenants, leases, invoices, maintenance, users, seq: { property: 4, unit: 11, tenant: 7, lease: 8, invoice: invoiceId, maintenance: 6 } };
}

let db = seed();

/* ---------- mapping ---------- */
function leaseStatus(l) {
  const t = today();
  if (l.status === 'Terminated') return 'Terminated';
  if (l.endDate < t) return 'Expired';
  return l.endDate <= addDays(t, 60) ? 'Expiring' : 'Active';
}
function invoiceStatus(i) {
  const t = today();
  if (i.amountPaid >= i.amount) return 'Paid';
  if (i.dueDate < t) return 'Overdue';
  return i.amountPaid > 0 ? 'Partial' : 'Unpaid';
}
const unitOf = (id) => db.units.find((u) => u.id === id);
const propOf = (id) => db.properties.find((p) => p.id === id);
const tenantOf = (id) => db.tenants.find((t) => t.id === id);
const ownerOf = (id) => db.owners.find((o) => o.id === id);
const leaseOf = (id) => db.leases.find((l) => l.id === id);
const invoicesOfLease = (id) => db.invoices.filter((i) => i.leaseId === id);

function invoiceDto(i) {
  const lease = leaseOf(i.leaseId);
  const unit = lease ? unitOf(lease.unitId) : null;
  const tenant = lease ? tenantOf(lease.tenantId) : null;
  return {
    id: i.id, leaseId: i.leaseId,
    unitCode: unit ? unit.code : '', tenantName: tenant ? tenant.fullName : '',
    period: i.period, dueDate: i.dueDate, amount: i.amount, amountPaid: i.amountPaid,
    balance: i.amount - i.amountPaid, status: invoiceStatus(i)
  };
}
function leaseDto(l) {
  const unit = unitOf(l.unitId);
  const property = unit ? propOf(unit.propertyId) : null;
  const tenant = tenantOf(l.tenantId);
  return {
    id: l.id, unitId: l.unitId, unitCode: unit ? unit.code : '', propertyName: property ? property.name : '',
    tenantId: l.tenantId, tenantName: tenant ? tenant.fullName : '',
    startDate: l.startDate, endDate: l.endDate, monthlyRent: l.monthlyRent, deposit: l.deposit,
    status: leaseStatus(l), autoRenew: l.autoRenew,
    daysToExpiry: diffDays(l.endDate, today()),
    outstanding: invoicesOfLease(l.id).reduce((s, i) => s + (i.amount - i.amountPaid), 0)
  };
}
function unitDto(u) {
  const t = today();
  const property = propOf(u.propertyId);
  const lease = db.leases
    .filter((l) => l.unitId === u.id && l.status !== 'Terminated' && l.startDate <= t && l.endDate >= t)
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))[0];
  const tenant = lease ? tenantOf(lease.tenantId) : null;
  return {
    id: u.id, propertyId: u.propertyId, propertyName: property ? property.name : '', code: u.code,
    bedrooms: u.bedrooms, bathrooms: u.bathrooms, areaSqm: u.areaSqm, monthlyRent: u.monthlyRent,
    status: u.status, currentTenant: tenant ? tenant.fullName : null, leaseEnd: lease ? lease.endDate : null
  };
}
function propertyDto(p) {
  const owner = ownerOf(p.ownerId);
  const units = db.units.filter((u) => u.propertyId === p.id);
  const occupied = units.filter((u) => u.status === 'Occupied');
  return {
    id: p.id, name: p.name, address: p.address, city: p.city, type: p.type, ownerId: p.ownerId,
    ownerName: owner ? owner.fullName : '', unitCount: units.length, occupiedCount: occupied.length,
    monthlyRentRoll: occupied.reduce((s, u) => s + u.monthlyRent, 0)
  };
}
function maintenanceDto(m) {
  const unit = unitOf(m.unitId);
  const property = unit ? propOf(unit.propertyId) : null;
  return {
    id: m.id, unitId: m.unitId, unitCode: unit ? unit.code : '', propertyName: property ? property.name : '',
    title: m.title, description: m.description, priority: m.priority, status: m.status,
    cost: m.cost, reportedBy: m.reportedBy, reportedAt: m.reportedAt, closedAt: m.closedAt
  };
}
function ownerDto(o) {
  const properties = db.properties.filter((p) => p.ownerId === o.id);
  return {
    id: o.id, fullName: o.fullName, phone: o.phone, email: o.email, company: o.company,
    propertyCount: properties.length,
    unitCount: properties.reduce((s, p) => s + db.units.filter((u) => u.propertyId === p.id).length, 0)
  };
}
function userDto(u) { return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, ownerId: u.ownerId ?? null, tenantId: u.tenantId ?? null }; }

/* ---------- role scoping ---------- */
function scopedUnits(me) {
  if (me.role === 'Owner') {
    const mine = db.properties.filter((p) => p.ownerId === me.ownerId).map((p) => p.id);
    return db.units.filter((u) => mine.includes(u.propertyId));
  }
  if (me.role === 'Tenant') {
    const unitIds = db.leases.filter((l) => l.tenantId === me.tenantId).map((l) => l.unitId);
    return db.units.filter((u) => unitIds.includes(u.id));
  }
  return db.units;
}
function scopedLeases(me) {
  if (me.role === 'Owner') {
    const mine = db.properties.filter((p) => p.ownerId === me.ownerId).map((p) => p.id);
    const unitIds = db.units.filter((u) => mine.includes(u.propertyId)).map((u) => u.id);
    return db.leases.filter((l) => unitIds.includes(l.unitId));
  }
  if (me.role === 'Tenant') return db.leases.filter((l) => l.tenantId === me.tenantId);
  return db.leases;
}
function scopedInvoices(me) {
  const leaseIds = scopedLeases(me).map((l) => l.id);
  return db.invoices.filter((i) => leaseIds.includes(i.leaseId));
}
function scopedMaintenance(me) {
  if (me.role === 'Owner') {
    const mine = db.properties.filter((p) => p.ownerId === me.ownerId).map((p) => p.id);
    const unitIds = db.units.filter((u) => mine.includes(u.propertyId)).map((u) => u.id);
    return db.maintenance.filter((m) => unitIds.includes(m.unitId));
  }
  if (me.role === 'Tenant') {
    const unitIds = db.leases.filter((l) => l.tenantId === me.tenantId).map((l) => l.unitId);
    return db.maintenance.filter((m) => unitIds.includes(m.unitId));
  }
  return db.maintenance;
}
function buildInvoices(lease, start, end) {
  const out = [];
  let cursor = monthStart(start);
  while (cursor <= end) {
    out.push({ id: db.seq.invoice++, leaseId: lease.id, period: cursor.slice(0, 7), dueDate: addDays(cursor, 4), amount: lease.monthlyRent, amountPaid: 0 });
    cursor = addMonths(cursor, 1);
  }
  return out;
}

/* ---------- handler ---------- */
function handle(req) {
  const method = (req.method || 'GET').toUpperCase();
  const query = req.query || {};
  const body = req.body || {};
  const path = ('/' + String(req.path || '').replace(/^\/+/, '')).replace(/\/+$/, '') || '/';
  const claims = readToken(req.auth);
  const me = claims ? db.users.find((u) => u.id === claims.id) : null;
  const seg = path.split('/').filter(Boolean);
  const route = seg.slice(1).join('/');
  const id = seg[2] ? parseInt(seg[2], 10) : null;

  const need = (roles) => {
    if (!me) return { status: 401, body: { message: 'Unauthorized' } };
    if (roles && !roles.includes(me.role)) return { status: 403, body: { message: 'Not allowed for your role.' } };
    return null;
  };

  /* auth */
  if (route === 'auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === email);
    if (!user || String(body.password || '') !== DEMO_PASSWORD) return { status: 401, body: { message: 'Wrong email or password.' } };
    return { status: 200, body: { token: makeToken(user), user: userDto(user) } };
  }
  if (route === 'auth/me' && method === 'GET') {
    const bad = need(); if (bad) return bad;
    return { status: 200, body: userDto(me) };
  }
  if (route === 'health') return { status: 200, body: { status: 'ok', service: 'propertyhub-demo-api', time: iso(Date.now()) } };

  /* dashboard */
  if (route === 'dashboard/summary' && method === 'GET') {
    const bad = need(); if (bad) return bad;
    const t = today();
    const units = scopedUnits(me);
    const leases = scopedLeases(me);
    const invoices = scopedInvoices(me);
    const maintenance = scopedMaintenance(me);
    const activeLeases = leases.filter((l) => ['Active', 'Expiring'].includes(leaseStatus(l)));
    const occupied = units.filter((u) => u.status === 'Occupied').length;
    const vacant = units.filter((u) => u.status === 'Vacant').length;
    const underMaintenance = units.filter((u) => u.status === 'UnderMaintenance').length;
    const trend = [];
    for (let m = 5; m >= 0; m--) {
      const period = addMonths(monthStart(t), -m).slice(0, 7);
      const monthInvoices = invoices.filter((i) => i.period === period);
      trend.push({
        period,
        expected: monthInvoices.reduce((s, i) => s + i.amount, 0),
        collected: monthInvoices.reduce((s, i) => s + i.amountPaid, 0)
      });
    }
    return {
      status: 200,
      body: {
        totalUnits: units.length, occupied, vacant, underMaintenance,
        occupancyRate: units.length === 0 ? 0 : Math.round((1000 * occupied) / units.length) / 10,
        monthlyRentRoll: activeLeases.reduce((s, l) => s + l.monthlyRent, 0),
        collectedThisMonth: invoices.filter((i) => i.period === monthStart(t).slice(0, 7)).reduce((s, i) => s + i.amountPaid, 0),
        outstanding: invoices.reduce((s, i) => s + (i.amount - i.amountPaid), 0),
        openMaintenance: maintenance.filter((m) => ['Open', 'InProgress'].includes(m.status)).length,
        leasesExpiringSoon: leases.filter((l) => leaseStatus(l) === 'Expiring').length,
        collectionTrend: trend,
        unitMix: [{ label: 'Occupied', value: occupied }, { label: 'Vacant', value: vacant }, { label: 'Maintenance', value: underMaintenance }]
      }
    };
  }

  /* properties */
  if (seg[1] === 'properties') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET' && !id) {
      let list = db.properties;
      if (me.role === 'Owner') list = list.filter((p) => p.ownerId === me.ownerId);
      if (me.role === 'Tenant') {
        const unitIds = db.leases.filter((l) => l.tenantId === me.tenantId).map((l) => l.unitId);
        const propIds = db.units.filter((u) => unitIds.includes(u.id)).map((u) => u.propertyId);
        list = list.filter((p) => propIds.includes(p.id));
      }
      return { status: 200, body: list.slice().sort((a, b) => (a.name < b.name ? -1 : 1)).map(propertyDto) };
    }
    if (method === 'GET' && id) {
      const p = propOf(id);
      if (!p) return { status: 404, body: { message: 'Not found' } };
      return { status: 200, body: propertyDto(p) };
    }
    if (method === 'POST') {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      if (!ownerOf(Number(body.ownerId))) return { status: 400, body: { message: 'Unknown owner.' } };
      const p = {
        id: db.seq.property++, name: String(body.name || '').trim(), address: String(body.address || '').trim(),
        city: String(body.city || '').trim(), type: String(body.type || '').trim() || 'Residential', ownerId: Number(body.ownerId)
      };
      db.properties.push(p);
      return { status: 200, body: propertyDto(p) };
    }
  }

  /* units */
  if (seg[1] === 'units') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET' && !id) {
      let list = scopedUnits(me);
      if (query.status) list = list.filter((u) => u.status.toLowerCase() === String(query.status).toLowerCase());
      if (query.propertyId) list = list.filter((u) => u.propertyId === Number(query.propertyId));
      list = list.slice().sort((a, b) => (a.propertyId - b.propertyId) || (a.code < b.code ? -1 : 1));
      return { status: 200, body: list.map(unitDto) };
    }
    if (method === 'GET' && id) {
      const u = unitOf(id);
      if (!u) return { status: 404, body: { message: 'Not found' } };
      if (me.role === 'Owner' && propOf(u.propertyId).ownerId !== me.ownerId) return { status: 403, body: { message: 'Not allowed for your role.' } };
      return { status: 200, body: unitDto(u) };
    }
    if (method === 'POST') {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      if (!propOf(Number(body.propertyId))) return { status: 400, body: { message: 'Unknown property.' } };
      const u = {
        id: db.seq.unit++, propertyId: Number(body.propertyId), code: String(body.code || '').trim(),
        bedrooms: Number(body.bedrooms) || 0, bathrooms: Number(body.bathrooms) || 0,
        areaSqm: Number(body.areaSqm) || 0, monthlyRent: Number(body.monthlyRent) || 0,
        status: ['Vacant', 'Occupied', 'UnderMaintenance'].find((s) => s.toLowerCase() === String(body.status || 'Vacant').toLowerCase()) || 'Vacant'
      };
      db.units.push(u);
      return { status: 200, body: unitDto(u) };
    }
    if (method === 'PUT' && id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const u = unitOf(id);
      if (!u) return { status: 404, body: { message: 'Not found' } };
      u.code = String(body.code || '').trim();
      u.bedrooms = Number(body.bedrooms) || 0;
      u.bathrooms = Number(body.bathrooms) || 0;
      u.areaSqm = Number(body.areaSqm) || 0;
      u.monthlyRent = Number(body.monthlyRent) || 0;
      const st = ['Vacant', 'Occupied', 'UnderMaintenance'].find((s) => s.toLowerCase() === String(body.status || '').toLowerCase());
      if (st) u.status = st;
      return { status: 200, body: unitDto(u) };
    }
    if (method === 'PATCH' && seg[3] === 'status' && id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const u = unitOf(id);
      if (!u) return { status: 404, body: { message: 'Not found' } };
      const st = ['Vacant', 'Occupied', 'UnderMaintenance'].find((s) => s.toLowerCase() === String(body.status || '').toLowerCase());
      if (!st) return { status: 400, body: { message: 'Unknown status.' } };
      u.status = st;
      return { status: 200, body: unitDto(u) };
    }
  }

  /* tenants */
  if (seg[1] === 'tenants') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET') {
      let list = db.tenants.map((t) => {
        const active = db.leases.filter((l) => l.tenantId === t.id && ['Active', 'Expiring'].includes(leaseStatus(l)));
        return {
          id: t.id, fullName: t.fullName, phone: t.phone, email: t.email, activeLeases: active.length,
          outstanding: active.reduce((s, l) => s + invoicesOfLease(l.id).reduce((x, i) => x + (i.amount - i.amountPaid), 0), 0)
        };
      });
      if (me.role === 'Owner') {
        const mine = db.properties.filter((p) => p.ownerId === me.ownerId).map((p) => p.id);
        const unitIds = db.units.filter((u) => mine.includes(u.propertyId)).map((u) => u.id);
        const visible = db.leases.filter((l) => unitIds.includes(l.unitId)).map((l) => l.tenantId);
        list = list.filter((r) => visible.includes(r.id));
      }
      if (me.role === 'Tenant') list = list.filter((r) => r.id === me.tenantId);
      return { status: 200, body: list.sort((a, b) => (a.fullName < b.fullName ? -1 : 1)) };
    }
    if (method === 'POST') {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const t = { id: db.seq.tenant++, fullName: String(body.fullName || '').trim(), phone: String(body.phone || '').trim(), email: String(body.email || '').trim() };
      db.tenants.push(t);
      return { status: 200, body: { id: t.id, fullName: t.fullName, phone: t.phone, email: t.email, activeLeases: 0, outstanding: 0 } };
    }
  }

  /* leases */
  if (seg[1] === 'leases') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET' && !id) {
      let list = scopedLeases(me).map(leaseDto).sort((a, b) => (a.endDate < b.endDate ? -1 : 1));
      if (query.status) list = list.filter((l) => l.status.toLowerCase() === String(query.status).toLowerCase());
      return { status: 200, body: list };
    }
    if (method === 'POST' && !id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      if (String(body.endDate) <= String(body.startDate)) return { status: 400, body: { message: 'Lease end date must be after the start date.' } };
      const unit = unitOf(Number(body.unitId));
      if (!unit) return { status: 400, body: { message: 'Unknown unit.' } };
      const tenant = tenantOf(Number(body.tenantId));
      if (!tenant) return { status: 400, body: { message: 'Unknown tenant.' } };
      const overlapping = db.leases.some((l) => l.unitId === unit.id && l.status !== 'Terminated' && l.startDate <= body.endDate && l.endDate >= body.startDate);
      if (overlapping) return { status: 400, body: { message: 'This unit already has a lease covering those dates.' } };
      const t = today();
      const lease = {
        id: db.seq.lease++, unitId: unit.id, tenantId: tenant.id,
        startDate: String(body.startDate), endDate: String(body.endDate),
        monthlyRent: Number(body.monthlyRent) || 0, deposit: Number(body.deposit) || 0,
        autoRenew: !!body.autoRenew, notes: body.notes || '',
        status: String(body.endDate) < t ? 'Expired' : (String(body.endDate) <= addDays(t, 60) ? 'Expiring' : 'Active')
      };
      db.leases.push(lease);
      db.invoices.push(...buildInvoices(lease, lease.startDate, lease.endDate));
      unit.status = 'Occupied';
      return { status: 200, body: leaseDto(lease) };
    }
    if (method === 'POST' && seg[3] === 'renew' && id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const months = Number(body.months);
      if (!(months > 0)) return { status: 400, body: { message: 'Renewal must be at least one month.' } };
      const lease = leaseOf(id);
      if (!lease) return { status: 404, body: { message: 'Not found' } };
      const newStart = addDays(lease.endDate, 1);
      const newEnd = addMonths(lease.endDate, months);
      lease.endDate = newEnd;
      if (body.newRent && Number(body.newRent) > 0) lease.monthlyRent = Number(body.newRent);
      lease.status = 'Active';
      db.invoices.push(...buildInvoices(lease, newStart, newEnd));
      return { status: 200, body: leaseDto(lease) };
    }
    if (method === 'POST' && seg[3] === 'terminate' && id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const lease = leaseOf(id);
      if (!lease) return { status: 404, body: { message: 'Not found' } };
      lease.status = 'Terminated';
      const unit = unitOf(lease.unitId);
      if (unit) unit.status = 'Vacant';
      return { status: 200, body: { message: 'Lease terminated.' } };
    }
  }

  /* invoices */
  if (seg[1] === 'invoices') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET' && !id) {
      let list = scopedInvoices(me);
      if (query.period) list = list.filter((i) => i.period === String(query.period));
      if (query.leaseId) list = list.filter((i) => i.leaseId === Number(query.leaseId));
      let dtos = list.slice()
        .sort((a, b) => (a.period === b.period ? a.leaseId - b.leaseId : (a.period < b.period ? 1 : -1)))
        .map(invoiceDto);
      if (query.status) dtos = dtos.filter((d) => d.status.toLowerCase() === String(query.status).toLowerCase());
      return { status: 200, body: dtos };
    }
    if (method === 'POST' && seg[3] === 'payments' && id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const invoice = db.invoices.find((i) => i.id === id);
      if (!invoice) return { status: 404, body: { message: 'Not found' } };
      const amount = Number(body.amount);
      const balance = invoice.amount - invoice.amountPaid;
      if (!(amount > 0)) return { status: 400, body: { message: 'Payment amount must be positive.' } };
      if (amount > balance + 0.01) return { status: 400, body: { message: `Payment is more than the remaining balance (${balance.toFixed(2)}).` } };
      invoice.amountPaid += amount;
      return { status: 200, body: invoiceDto(invoice) };
    }
  }

  /* maintenance */
  if (seg[1] === 'maintenance') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET') {
      let list = scopedMaintenance(me);
      if (query.status) list = list.filter((m) => m.status.toLowerCase() === String(query.status).toLowerCase());
      return { status: 200, body: list.slice().sort((a, b) => (a.reportedAt < b.reportedAt ? 1 : -1)).map(maintenanceDto) };
    }
    if (method === 'POST') {
      const unit = unitOf(Number(body.unitId));
      if (!unit) return { status: 400, body: { message: 'Unknown unit.' } };
      if (me.role === 'Owner' && propOf(unit.propertyId).ownerId !== me.ownerId) return { status: 403, body: { message: 'Not allowed for your role.' } };
      if (me.role === 'Tenant' && !db.leases.some((l) => l.unitId === unit.id && l.tenantId === me.tenantId)) return { status: 403, body: { message: 'Not allowed for your role.' } };
      const m = {
        id: db.seq.maintenance++, unitId: unit.id,
        title: String(body.title || '').trim(), description: String(body.description || '').trim(),
        priority: ['Low', 'Medium', 'High'].find((p) => p.toLowerCase() === String(body.priority || '').toLowerCase()) || 'Medium',
        status: 'Open', cost: null,
        reportedBy: String(body.reportedBy || '').trim() || 'Tenant',
        reportedAt: iso(Date.now()), closedAt: null
      };
      db.maintenance.push(m);
      return { status: 200, body: maintenanceDto(m) };
    }
    if (method === 'PATCH' && id) {
      const roleBad = need(['Manager']); if (roleBad) return roleBad;
      const m = db.maintenance.find((x) => x.id === id);
      if (!m) return { status: 404, body: { message: 'Not found' } };
      if (body.status) {
        const st = ['Open', 'InProgress', 'Resolved', 'Closed'].find((s) => s.toLowerCase() === String(body.status).toLowerCase());
        if (!st) return { status: 400, body: { message: 'Unknown status.' } };
        m.status = st;
        const unit = unitOf(m.unitId);
        if (st === 'Resolved' || st === 'Closed') {
          m.closedAt = iso(Date.now());
          if (unit && unit.status === 'UnderMaintenance') unit.status = 'Vacant';
        }
        if ((st === 'Open' || st === 'InProgress') && unit && unit.status === 'Vacant') unit.status = 'UnderMaintenance';
      }
      if (body.cost !== undefined && body.cost !== null) m.cost = Number(body.cost);
      return { status: 200, body: maintenanceDto(m) };
    }
  }

  /* owners */
  if (seg[1] === 'owners') {
    const bad = need(); if (bad) return bad;
    if (method === 'GET' && !id) {
      let list = db.owners.map(ownerDto).sort((a, b) => (a.fullName < b.fullName ? -1 : 1));
      if (me.role === 'Owner') list = list.filter((o) => o.id === me.ownerId);
      return { status: 200, body: list };
    }
    if (method === 'GET' && seg[3] === 'statement' && id) {
      if (me.role === 'Owner' && me.ownerId !== id) return { status: 403, body: { message: 'Not allowed for your role.' } };
      const owner = ownerOf(id);
      if (!owner) return { status: 404, body: { message: 'Not found' } };
      const t = today();
      const since = addDays(t, -90);
      const properties = db.properties.filter((p) => p.ownerId === id);
      const unitIds = db.units.filter((u) => properties.map((p) => p.id).includes(u.propertyId)).map((u) => u.id);
      const leases = db.leases.filter((l) => unitIds.includes(l.unitId));
      const invoices = db.invoices.filter((i) => leases.map((l) => l.id).includes(i.leaseId));
      const maintenance = db.maintenance.filter((m) => unitIds.includes(m.unitId) && m.reportedAt.slice(0, 10) >= since);
      const units = db.units.filter((u) => unitIds.includes(u.id));
      return {
        status: 200,
        body: {
          ownerId: owner.id, ownerName: owner.fullName,
          properties: properties.length, units: units.length,
          occupied: units.filter((u) => u.status === 'Occupied').length,
          monthlyRentRoll: units.filter((u) => u.status === 'Occupied').reduce((s, u) => s + u.monthlyRent, 0),
          collectedLast90Days: invoices.filter((i) => i.dueDate >= since).reduce((s, i) => s + i.amountPaid, 0),
          outstanding: invoices.reduce((s, i) => s + (i.amount - i.amountPaid), 0),
          maintenanceCostLast90Days: maintenance.reduce((s, m) => s + (m.cost || 0), 0),
          propertyList: properties.map(propertyDto),
          recentInvoices: invoices.slice().sort((a, b) => (a.period < b.period ? 1 : -1)).slice(0, 12).map(invoiceDto)
        }
      };
    }
  }

  return { status: 404, body: { message: `No demo route for ${method} ${path}` } };
}

module.exports = { handle, seed: () => { db = seed(); return db; }, _db: () => db };
