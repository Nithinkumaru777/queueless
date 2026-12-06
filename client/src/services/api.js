import axios from 'axios';
import { loadMockDb, saveMockDb, resetMockDb, formatTokenLabel } from './mockSeed';
import { emitMockServerEvent } from './socket';

export const IS_MOCK_MODE =
  String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() === 'true';
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const TOKEN_STORAGE_KEY = 'queueless_token';
export const USER_STORAGE_KEY = 'queueless_user';

// Axios instance for real backend mode
const http = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('queueless:unauthorized'));
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/register')
      ) {
        window.location.href = '/login';
      }
    }
    const message =
      error?.response?.data?.message || error?.message || 'Request could not be completed.';
    const normalized = new Error(message);
    normalized.status = error?.response?.status || 500;
    normalized.response = error?.response;
    return Promise.reject(normalized);
  }
);

// ---------------------------------------------------------------------------
// Mock Helpers (exact mirror of docs/API_CONTRACT.md rules)
// ---------------------------------------------------------------------------

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createApiError(status, message) {
  const err = new Error(message);
  err.status = status;
  err.response = { status, data: { message } };
  if (status === 401 && typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('queueless:unauthorized'));
  }
  return err;
}

function encodeMockJwt(userId, role) {
  const payload = btoa(JSON.stringify({ sub: userId, role, iat: Date.now() }));
  return `mock_jwt.${payload}.queueless`;
}

function decodeMockUser(db) {
  const rawToken = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!rawToken) {
    throw createApiError(401, 'Authentication required. Please sign in.');
  }
  try {
    const parts = rawToken.split('.');
    const decoded = JSON.parse(atob(parts[1]));
    const user = db.users.find((u) => u._id === decoded.sub);
    if (!user) {
      throw createApiError(401, 'Session expired or user no longer exists.');
    }
    return user;
  } catch (e) {
    if (e.status === 401) throw e;
    throw createApiError(401, 'Invalid authentication token.');
  }
}

function sanitizeUser(user, db) {
  const hospital = user.hospitalId
    ? db.hospitals.find((h) => h._id === user.hospitalId)
    : undefined;
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    createdAt: user.createdAt,
    ...(hospital
      ? {
          hospital: {
            _id: hospital._id,
            name: hospital.name,
            nameKn: hospital.nameKn,
            area: hospital.area,
            code: hospital.code,
          },
        }
      : {}),
  };
}

function computeDepartmentView(dept, db) {
  const waitingCount = db.tokens.filter(
    (t) => t.departmentId === dept._id && t.status === 'waiting'
  ).length;
  dept.waitingCount = waitingCount;
  return {
    _id: dept._id,
    hospitalId: dept.hospitalId,
    name: dept.name,
    nameKn: dept.nameKn || dept.name,
    prefix: dept.prefix,
    room: dept.room || `Counter ${dept.prefix}`,
    currentToken: dept.currentToken || 0,
    currentLabel: formatTokenLabel(dept.prefix, dept.currentToken || 0),
    lastIssuedToken: dept.lastIssuedToken || 0,
    avgServiceMins: dept.avgServiceMins || 6,
    servedToday: dept.servedToday || 0,
    skippedToday: dept.skippedToday || 0,
    status: dept.status || 'open',
    waitingCount,
  };
}

function computeHospitalView(hospital, db) {
  const depts = db.departments
    .filter((d) => d.hospitalId === hospital._id)
    .map((d) => computeDepartmentView(d, db));
  const totalWaiting = depts.reduce((acc, d) => acc + d.waitingCount, 0);
  return {
    ...hospital,
    totalWaiting,
    departments: depts,
  };
}

// Contract rule: ETA = peopleAhead * avgServiceMins
function enrichToken(token, db) {
  const dept = db.departments.find((d) => d._id === token.departmentId);
  const hospital = db.hospitals.find((h) => h._id === token.hospitalId);
  const avgServiceMins = dept?.avgServiceMins || 6;

  let peopleAhead = 0;
  if (token.status === 'waiting') {
    const hasServing = db.tokens.some(
      (t) => t.departmentId === token.departmentId && t.status === 'serving'
    );
    const waitingAhead = db.tokens.filter(
      (t) =>
        t.departmentId === token.departmentId &&
        t.status === 'waiting' &&
        t.number < token.number
    ).length;
    peopleAhead = waitingAhead + (hasServing ? 1 : 0);
  } else if (token.status === 'serving') {
    peopleAhead = 0;
  }

  const etaMinutes = token.status === 'waiting' ? peopleAhead * avgServiceMins : 0;

  return {
    _id: token._id,
    number: token.number,
    label: token.label,
    status: token.status,
    peopleAhead,
    etaMinutes,
    issuedAt: token.issuedAt,
    calledAt: token.calledAt || null,
    completedAt: token.completedAt || null,
    skippedAt: token.skippedAt || null,
    cancelledAt: token.cancelledAt || null,
    patientName: token.patientName,
    patientPhone: token.patientPhone,
    hospital: hospital
      ? {
          _id: hospital._id,
          name: hospital.name,
          nameKn: hospital.nameKn,
          area: hospital.area,
          code: hospital.code,
          address: hospital.address,
        }
      : { _id: token.hospitalId, name: 'Hospital' },
    department: dept
      ? {
          _id: dept._id,
          name: dept.name,
          nameKn: dept.nameKn,
          prefix: dept.prefix,
          room: dept.room,
          currentToken: dept.currentToken,
          currentLabel: formatTokenLabel(dept.prefix, dept.currentToken),
          avgServiceMins: dept.avgServiceMins,
          status: dept.status,
        }
      : { _id: token.departmentId, name: 'Department', prefix: 'A' },
  };
}

// Contract §6 scope rule: staff may only touch departments of their own hospital.
function assertStaffScope(user, dept) {
  if (user.role === 'staff' && dept.hospitalId !== user.hospitalId) {
    throw createApiError(403, 'Staff may only manage departments at their assigned hospital.');
  }
}

function updateRollingAvg(dept) {
  if (!dept.servingStartedAt) return;
  const elapsedMins = Math.max(
    2,
    Math.min(18, Math.round((Date.now() - new Date(dept.servingStartedAt).getTime()) / 60000))
  );
  const durations = Array.isArray(dept.recentDurations) ? [...dept.recentDurations] : [6];
  durations.push(elapsedMins || dept.avgServiceMins || 6);
  while (durations.length > 10) durations.shift();
  dept.recentDurations = durations;
  const sum = durations.reduce((a, b) => a + b, 0);
  dept.avgServiceMins = Math.max(2, Math.round(sum / durations.length));
}

// ---------------------------------------------------------------------------
// Unified API Methods (Mock or Real HTTP)
// ---------------------------------------------------------------------------

export const api = {
  isMock: IS_MOCK_MODE,

  resetDemoData() {
    if (!IS_MOCK_MODE) return;
    resetMockDb();
  },

  // --- AUTH ---
  async register({ name, email, phone, password }) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post('/auth/register', { name, email, phone, password });
      return data;
    }
    await delay();
    const db = loadMockDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!name || !normalizedEmail || !password) {
      throw createApiError(400, 'Name, email, and password are required.');
    }
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw createApiError(409, 'An account with this email already exists.');
    }
    const newUser = {
      _id: `user_${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      password,
      role: 'patient',
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveMockDb(db);
    const token = encodeMockJwt(newUser._id, newUser.role);
    return { token, user: sanitizeUser(newUser, db) };
  },

  async login({ email, password }) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post('/auth/login', { email, password });
      return data;
    }
    await delay(220);
    const db = loadMockDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || user.password !== password) {
      throw createApiError(401, 'Invalid email or password. Try Demo@123 for demo accounts.');
    }
    const token = encodeMockJwt(user._id, user.role);
    return { token, user: sanitizeUser(user, db) };
  },

  async getMe() {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get('/auth/me');
      return data;
    }
    await delay(100);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    return { user: sanitizeUser(user, db) };
  },

  // --- HOSPITALS & DEPARTMENTS ---
  async getHospitals() {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get('/hospitals');
      return data;
    }
    await delay(150);
    const db = loadMockDb();
    return db.hospitals.map((h) => computeHospitalView(h, db));
  },

  async getHospitalById(hospitalId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get(`/hospitals/${hospitalId}`);
      return data;
    }
    await delay(120);
    const db = loadMockDb();
    const hospital = db.hospitals.find((h) => h._id === hospitalId);
    if (!hospital) throw createApiError(404, 'Hospital not found.');
    return computeHospitalView(hospital, db);
  },

  async createHospital(payload) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post('/hospitals', payload);
      return data;
    }
    await delay(200);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    if (!payload?.name || !payload?.area) {
      throw createApiError(400, 'Hospital name and area are required.');
    }
    const newHospital = {
      _id: `hosp_${Date.now()}`,
      name: payload.name.trim(),
      nameKn: payload.nameKn?.trim() || payload.name.trim(),
      code:
        payload.code?.trim().toUpperCase() ||
        `BLR-${payload.name.slice(0, 3).toUpperCase()}-${String(db.hospitals.length + 1).padStart(2, '0')}`,
      area: payload.area.trim(),
      address: payload.address?.trim() || `${payload.area.trim()}, Bengaluru`,
      phone: payload.phone?.trim() || '080-2222-0100',
      established: Number(payload.established) || 1995,
    };
    db.hospitals.push(newHospital);
    saveMockDb(db);
    return computeHospitalView(newHospital, db);
  },

  async updateHospital(hospitalId, payload) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.put(`/hospitals/${hospitalId}`, payload);
      return data;
    }
    await delay(180);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    const idx = db.hospitals.findIndex((h) => h._id === hospitalId);
    if (idx === -1) throw createApiError(404, 'Hospital not found.');
    db.hospitals[idx] = {
      ...db.hospitals[idx],
      name: payload.name?.trim() ?? db.hospitals[idx].name,
      nameKn: payload.nameKn?.trim() ?? db.hospitals[idx].nameKn,
      code: payload.code?.trim() ?? db.hospitals[idx].code,
      area: payload.area?.trim() ?? db.hospitals[idx].area,
      address: payload.address?.trim() ?? db.hospitals[idx].address,
      phone: payload.phone?.trim() ?? db.hospitals[idx].phone,
    };
    saveMockDb(db);
    return computeHospitalView(db.hospitals[idx], db);
  },

  async deleteHospital(hospitalId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.delete(`/hospitals/${hospitalId}`);
      return data;
    }
    await delay(180);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    const exists = db.hospitals.some((h) => h._id === hospitalId);
    if (!exists) throw createApiError(404, 'Hospital not found.');
    db.hospitals = db.hospitals.filter((h) => h._id !== hospitalId);
    const removedDeptIds = new Set(
      db.departments.filter((d) => d.hospitalId === hospitalId).map((d) => d._id)
    );
    db.departments = db.departments.filter((d) => d.hospitalId !== hospitalId);
    db.tokens = db.tokens.filter((t) => !removedDeptIds.has(t.departmentId));
    saveMockDb(db);
    return { message: 'Hospital and its departments deleted.' };
  },

  async getDepartmentsByHospital(hospitalId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get(`/hospitals/${hospitalId}/departments`);
      return data;
    }
    await delay(120);
    const db = loadMockDb();
    return db.departments
      .filter((d) => d.hospitalId === hospitalId)
      .map((d) => computeDepartmentView(d, db));
  },

  async createDepartment(hospitalId, payload) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post(`/hospitals/${hospitalId}/departments`, payload);
      return data;
    }
    await delay(180);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    const hospital = db.hospitals.find((h) => h._id === hospitalId);
    if (!hospital) throw createApiError(404, 'Hospital not found.');
    const prefix = String(payload.prefix || 'G')
      .trim()
      .toUpperCase()
      .slice(0, 2);
    if (
      db.departments.some(
        (d) => d.hospitalId === hospitalId && d.prefix.toUpperCase() === prefix
      )
    ) {
      throw createApiError(409, `Prefix "${prefix}" is already used in ${hospital.name}.`);
    }
    const newDept = {
      _id: `dept_${Date.now()}`,
      hospitalId,
      name: payload.name.trim(),
      nameKn: payload.nameKn?.trim() || payload.name.trim(),
      prefix,
      room: payload.room?.trim() || `OPD Counter ${prefix}`,
      currentToken: 0,
      lastIssuedToken: 0,
      avgServiceMins: Math.max(1, Number(payload.avgServiceMins) || 6),
      recentDurations: [Math.max(1, Number(payload.avgServiceMins) || 6)],
      servedToday: 0,
      skippedToday: 0,
      status: payload.status || 'open',
      waitingCount: 0,
    };
    db.departments.push(newDept);
    saveMockDb(db);
    return computeDepartmentView(newDept, db);
  },

  async updateDepartment(hospitalId, departmentId, payload) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.put(
        `/hospitals/${hospitalId}/departments/${departmentId}`,
        payload
      );
      return data;
    }
    await delay(160);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Department not found.');
    if (payload.name !== undefined) dept.name = payload.name.trim();
    if (payload.nameKn !== undefined) dept.nameKn = payload.nameKn.trim();
    if (payload.prefix !== undefined)
      dept.prefix = payload.prefix.trim().toUpperCase().slice(0, 2);
    if (payload.room !== undefined) dept.room = payload.room.trim();
    if (payload.avgServiceMins !== undefined)
      dept.avgServiceMins = Math.max(1, Number(payload.avgServiceMins) || 6);
    if (payload.status !== undefined) dept.status = payload.status;
    saveMockDb(db);
    return computeDepartmentView(dept, db);
  },

  async deleteDepartment(hospitalId, departmentId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.delete(`/hospitals/${hospitalId}/departments/${departmentId}`);
      return data;
    }
    await delay(160);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    db.departments = db.departments.filter((d) => d._id !== departmentId);
    db.tokens = db.tokens.filter((t) => t.departmentId !== departmentId);
    saveMockDb(db);
    return { message: 'Department deleted.' };
  },

  // --- PUBLIC WAITING HALL BOARD ---
  async getPublicBoard(hospitalId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get(`/public/board/${hospitalId}`);
      return data;
    }
    await delay(120);
    const db = loadMockDb();
    const hospital = db.hospitals.find((h) => h._id === hospitalId);
    if (!hospital) throw createApiError(404, 'Hospital board not found.');
    const departments = db.departments
      .filter((d) => d.hospitalId === hospitalId)
      .map((d) => computeDepartmentView(d, db));
    return {
      hospital,
      departments,
      serverTime: new Date().toISOString(),
    };
  },

  // --- PATIENT TOKENS ---
  async createToken({ departmentId }) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post('/tokens', { departmentId });
      return data;
    }
    await delay(320); // Slight tactile thermal-print feel
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'patient') {
      throw createApiError(403, 'Only patients may book OPD tokens.');
    }
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Selected department does not exist.');
    if (dept.status === 'closed') {
      throw createApiError(400, 'This OPD counter is closed for the day.');
    }

    // Rule: Patients may hold only one active token per department
    const existingActive = db.tokens.find(
      (t) =>
        t.userId === user._id &&
        t.departmentId === departmentId &&
        (t.status === 'waiting' || t.status === 'serving')
    );
    if (existingActive) {
      throw createApiError(
        409,
        `You already hold active token ${existingActive.label} in ${dept.name}.`
      );
    }

    const nextNum = (dept.lastIssuedToken || 0) + 1;
    dept.lastIssuedToken = nextNum;

    const newToken = {
      _id: `tok_${Date.now()}`,
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      userId: user._id,
      patientName: user.name,
      patientPhone: user.phone || '',
      number: nextNum,
      label: formatTokenLabel(dept.prefix, nextNum),
      status: 'waiting',
      issuedAt: new Date().toISOString(),
    };

    db.tokens.push(newToken);
    const deptView = computeDepartmentView(dept, db);
    saveMockDb(db);

    emitMockServerEvent('queue:update', {
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      currentToken: deptView.currentToken,
      currentLabel: deptView.currentLabel,
      waitingCount: deptView.waitingCount,
      avgServiceMins: deptView.avgServiceMins,
      status: deptView.status,
    });

    return enrichToken(newToken, db);
  },

  async getMyTokens() {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get('/tokens/me');
      return data;
    }
    await delay(130);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    const myTokens = db.tokens
      .filter((t) => t.userId === user._id)
      .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime())
      .map((t) => enrichToken(t, db));

    return myTokens;
  },

  async cancelToken(tokenId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.patch(`/tokens/${tokenId}/cancel`);
      return data;
    }
    await delay(180);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    const token = db.tokens.find((t) => t._id === tokenId);
    if (!token) throw createApiError(404, 'Token not found.');
    if (token.userId !== user._id && user.role !== 'admin') {
      throw createApiError(403, 'You can only cancel your own token.');
    }
    if (token.status !== 'waiting' && token.status !== 'serving') {
      throw createApiError(400, `Cannot cancel a token with status "${token.status}".`);
    }

    token.status = 'cancelled';
    token.cancelledAt = new Date().toISOString();

    const dept = db.departments.find((d) => d._id === token.departmentId);
    if (dept) {
      const deptView = computeDepartmentView(dept, db);
      saveMockDb(db);
      emitMockServerEvent('queue:update', {
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        currentToken: deptView.currentToken,
        currentLabel: deptView.currentLabel,
        waitingCount: deptView.waitingCount,
        avgServiceMins: deptView.avgServiceMins,
        status: deptView.status,
      });
    } else {
      saveMockDb(db);
    }

    return enrichToken(token, db);
  },

  // --- STAFF / ADMIN QUEUE OPERATIONS ---
  async getDepartmentQueue(departmentId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get(`/queue/${departmentId}`);
      return data;
    }
    await delay(130);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw createApiError(403, 'Staff or admin access required.');
    }
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Department not found.');
    assertStaffScope(user, dept);

    const deptTokens = db.tokens.filter((t) => t.departmentId === departmentId);
    const currentServing = deptTokens.find((t) => t.status === 'serving') || null;
    const waitingQueue = deptTokens
      .filter((t) => t.status === 'waiting')
      .sort((a, b) => a.number - b.number)
      .map((t) => enrichToken(t, db));
    const skippedQueue = deptTokens
      .filter((t) => t.status === 'skipped')
      .sort(
        (a, b) =>
          new Date(b.skippedAt || b.issuedAt).getTime() -
          new Date(a.skippedAt || a.issuedAt).getTime()
      )
      .slice(0, 6)
      .map((t) => enrichToken(t, db));

    const deptView = computeDepartmentView(dept, db);
    const hospital = db.hospitals.find((h) => h._id === dept.hospitalId);

    return {
      department: deptView,
      hospital,
      currentServing: currentServing ? enrichToken(currentServing, db) : null,
      waitingQueue,
      skippedQueue,
      stats: {
        servedToday: deptView.servedToday,
        skippedToday: deptView.skippedToday,
        avgServiceMins: deptView.avgServiceMins,
        waitingCount: deptView.waitingCount,
      },
    };
  },

  async callNextToken(departmentId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post(`/queue/${departmentId}/next`);
      return data;
    }
    await delay(160);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw createApiError(403, 'Staff or admin access required.');
    }
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Department not found.');
    assertStaffScope(user, dept);
    if (dept.status !== 'open') {
      throw createApiError(400, 'Resume the department before calling the next token.');
    }

    const serving = db.tokens.find(
      (t) => t.departmentId === departmentId && t.status === 'serving'
    );
    if (serving) {
      serving.status = 'done';
      serving.completedAt = new Date().toISOString();
      dept.servedToday = (dept.servedToday || 0) + 1;
      updateRollingAvg(dept);
    }

    const nextWaiting = db.tokens
      .filter((t) => t.departmentId === departmentId && t.status === 'waiting')
      .sort((a, b) => a.number - b.number)[0];

    if (!nextWaiting) {
      dept.servingStartedAt = null;
      const deptView = computeDepartmentView(dept, db);
      saveMockDb(db);
      emitMockServerEvent('queue:update', {
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        currentToken: deptView.currentToken,
        currentLabel: deptView.currentLabel,
        waitingCount: 0,
        avgServiceMins: deptView.avgServiceMins,
        status: deptView.status,
      });
      return this.getDepartmentQueue(departmentId);
    }

    nextWaiting.status = 'serving';
    nextWaiting.calledAt = new Date().toISOString();
    dept.currentToken = nextWaiting.number;
    dept.servingStartedAt = nextWaiting.calledAt;

    const deptView = computeDepartmentView(dept, db);
    saveMockDb(db);

    emitMockServerEvent('queue:update', {
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      currentToken: deptView.currentToken,
      currentLabel: deptView.currentLabel,
      waitingCount: deptView.waitingCount,
      avgServiceMins: deptView.avgServiceMins,
      status: deptView.status,
    });

    emitMockServerEvent('token:called', {
      tokenId: nextWaiting._id,
      label: nextWaiting.label,
      number: nextWaiting.number,
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      userId: nextWaiting.userId,
      patientName: nextWaiting.patientName,
    });

    return this.getDepartmentQueue(departmentId);
  },

  async skipCurrentToken(departmentId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post(`/queue/${departmentId}/skip`);
      return data;
    }
    await delay(160);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw createApiError(403, 'Staff or admin access required.');
    }
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Department not found.');
    assertStaffScope(user, dept);

    const serving = db.tokens.find(
      (t) => t.departmentId === departmentId && t.status === 'serving'
    );
    if (!serving) {
      throw createApiError(400, 'No token is currently being served to skip.');
    }

    serving.status = 'skipped';
    serving.skippedAt = new Date().toISOString();
    dept.skippedToday = (dept.skippedToday || 0) + 1;

    const nextWaiting = db.tokens
      .filter((t) => t.departmentId === departmentId && t.status === 'waiting')
      .sort((a, b) => a.number - b.number)[0];

    if (nextWaiting && dept.status === 'open') {
      nextWaiting.status = 'serving';
      nextWaiting.calledAt = new Date().toISOString();
      dept.currentToken = nextWaiting.number;
      dept.servingStartedAt = nextWaiting.calledAt;

      emitMockServerEvent('token:called', {
        tokenId: nextWaiting._id,
        label: nextWaiting.label,
        number: nextWaiting.number,
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        userId: nextWaiting.userId,
        patientName: nextWaiting.patientName,
      });
    }

    const deptView = computeDepartmentView(dept, db);
    saveMockDb(db);

    emitMockServerEvent('queue:update', {
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      currentToken: deptView.currentToken,
      currentLabel: deptView.currentLabel,
      waitingCount: deptView.waitingCount,
      avgServiceMins: deptView.avgServiceMins,
      status: deptView.status,
    });

    return this.getDepartmentQueue(departmentId);
  },

  async recallToken(departmentId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post(`/queue/${departmentId}/recall`);
      return data;
    }
    await delay(160);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw createApiError(403, 'Staff or admin access required.');
    }
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Department not found.');
    assertStaffScope(user, dept);

    const latestSkipped = db.tokens
      .filter((t) => t.departmentId === departmentId && t.status === 'skipped')
      .sort(
        (a, b) =>
          new Date(b.skippedAt || b.issuedAt).getTime() -
          new Date(a.skippedAt || a.issuedAt).getTime()
      )[0];

    const currentServing = db.tokens.find(
      (t) => t.departmentId === departmentId && t.status === 'serving'
    );

    if (latestSkipped) {
      // Return current serving token gently to front of waiting queue while serving recalled patient
      if (currentServing) {
        currentServing.status = 'waiting';
      }
      latestSkipped.status = 'serving';
      latestSkipped.calledAt = new Date().toISOString();
      dept.currentToken = latestSkipped.number;
      dept.servingStartedAt = latestSkipped.calledAt;
      dept.skippedToday = Math.max(0, (dept.skippedToday || 1) - 1);

      const deptView = computeDepartmentView(dept, db);
      saveMockDb(db);

      emitMockServerEvent('queue:update', {
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        currentToken: deptView.currentToken,
        currentLabel: deptView.currentLabel,
        waitingCount: deptView.waitingCount,
        avgServiceMins: deptView.avgServiceMins,
        status: deptView.status,
      });

      emitMockServerEvent('token:called', {
        tokenId: latestSkipped._id,
        label: latestSkipped.label,
        number: latestSkipped.number,
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        userId: latestSkipped.userId,
        patientName: latestSkipped.patientName,
      });

      return this.getDepartmentQueue(departmentId);
    }

    if (currentServing) {
      // Re-announce current token on waiting hall board
      emitMockServerEvent('token:called', {
        tokenId: currentServing._id,
        label: currentServing.label,
        number: currentServing.number,
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        userId: currentServing.userId,
        patientName: currentServing.patientName,
      });
      return this.getDepartmentQueue(departmentId);
    }

    throw createApiError(400, 'No skipped or active token available to recall.');
  },

  async updateDepartmentStatus(departmentId, status) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.patch(`/queue/${departmentId}/status`, { status });
      return data;
    }
    await delay(140);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw createApiError(403, 'Staff or admin access required.');
    }
    if (!['open', 'paused', 'closed'].includes(status)) {
      throw createApiError(400, 'Status must be open, paused, or closed.');
    }
    const dept = db.departments.find((d) => d._id === departmentId);
    if (!dept) throw createApiError(404, 'Department not found.');
    assertStaffScope(user, dept);
    dept.status = status;
    const deptView = computeDepartmentView(dept, db);
    saveMockDb(db);

    emitMockServerEvent('queue:update', {
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      currentToken: deptView.currentToken,
      currentLabel: deptView.currentLabel,
      waitingCount: deptView.waitingCount,
      avgServiceMins: deptView.avgServiceMins,
      status: deptView.status,
    });

    return deptView;
  },

  // --- ADMIN ENDPOINTS ---
  async getAdminUsers() {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get('/admin/users');
      return data;
    }
    await delay(140);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    return db.users.map((u) => sanitizeUser(u, db));
  },

  async createStaffAccount({ name, email, phone, password, hospitalId }) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.post('/admin/staff', {
        name,
        email,
        phone,
        password,
        hospitalId,
      });
      return data;
    }
    await delay(200);
    const db = loadMockDb();
    const user = decodeMockUser(db);
    if (user.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!name || !normalizedEmail || !password || !hospitalId) {
      throw createApiError(400, 'Name, email, password, and assigned hospital are required.');
    }
    const hospital = db.hospitals.find((h) => h._id === hospitalId);
    if (!hospital) throw createApiError(404, 'Assigned hospital not found.');
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw createApiError(409, 'Email address is already registered.');
    }

    const staffUser = {
      _id: `user_staff_${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      password,
      role: 'staff',
      hospitalId,
      createdAt: new Date().toISOString(),
    };
    db.users.push(staffUser);
    saveMockDb(db);
    return sanitizeUser(staffUser, db);
  },

  async deleteUser(userId) {
    if (!IS_MOCK_MODE) {
      const { data } = await http.delete(`/admin/users/${userId}`);
      return data;
    }
    await delay(150);
    const db = loadMockDb();
    const caller = decodeMockUser(db);
    if (caller.role !== 'admin') throw createApiError(403, 'Admin privileges required.');
    if (caller._id === userId) {
      throw createApiError(400, 'Cannot delete your own active admin account.');
    }
    const target = db.users.find((u) => u._id === userId);
    if (!target) throw createApiError(404, 'User not found.');
    db.users = db.users.filter((u) => u._id !== userId);
    saveMockDb(db);
    return { message: 'User removed.' };
  },

  async getAdminStats() {
    if (!IS_MOCK_MODE) {
      const { data } = await http.get('/admin/stats');
      return data;
    }
    await delay(160);
    const db = loadMockDb();
    const caller = decodeMockUser(db);
    if (caller.role !== 'admin') throw createApiError(403, 'Admin privileges required.');

    const deptViews = db.departments.map((d) => computeDepartmentView(d, db));
    const activeWaiting = deptViews.reduce((acc, d) => acc + d.waitingCount, 0);
    const servedToday = deptViews.reduce((acc, d) => acc + (d.servedToday || 0), 0);
    const totalTokensToday = servedToday + activeWaiting;
    const openDepts = deptViews.filter((d) => d.status === 'open');
    const avgWaitMins = openDepts.length
      ? Math.round(
          openDepts.reduce((acc, d) => acc + d.waitingCount * d.avgServiceMins, 0) /
            openDepts.length
        )
      : 0;

    const avgWaitByHospital = db.hospitals.map((h) => {
      const hDepts = deptViews.filter((d) => d.hospitalId === h._id);
      const waitSum = hDepts.reduce((acc, d) => acc + d.waitingCount * d.avgServiceMins, 0);
      const avgWait = hDepts.length ? Math.round(waitSum / hDepts.length) : 0;
      const waiting = hDepts.reduce((acc, d) => acc + d.waitingCount, 0);
      return {
        hospitalId: h._id,
        shortName: h.name.replace(' Hospital', '').replace(' & Lady Curzon', ''),
        name: h.name,
        area: h.area,
        avgWaitMins: avgWait,
        waitingCount: waiting,
      };
    });

    // Aggregate load across canonical department names
    const loadMap = new Map();
    deptViews.forEach((d) => {
      const prev = loadMap.get(d.name) || { department: d.name, waiting: 0, served: 0 };
      prev.waiting += d.waitingCount;
      prev.served += d.servedToday;
      loadMap.set(d.name, prev);
    });

    return {
      totals: {
        hospitalsCount: db.hospitals.length,
        departmentsCount: deptViews.length,
        openDepartments: openDepts.length,
        totalTokensToday,
        servedToday,
        activeWaiting,
        avgWaitMins,
        usersCount: db.users.length,
      },
      tokensByHour: db.tokensByHour || [],
      avgWaitByHospital,
      departmentLoad: Array.from(loadMap.values()),
    };
  },
};

export default api;
