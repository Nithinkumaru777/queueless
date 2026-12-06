import { io } from 'socket.io-client';
import { loadMockDb, saveMockDb, formatTokenLabel } from './mockSeed';

const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() === 'true';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// Local + cross-tab pub/sub for mock socket events
const listeners = new Map(); // event -> Set<callback>
const joinedRooms = new Set();
let mockIntervalId = null;
let realSocket = null;
let broadcastChannel = null;

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel('queueless_socket_bus_v1');
    broadcastChannel.onmessage = (ev) => {
      const { event, payload } = ev.data || {};
      if (event) {
        notifyLocalListeners(event, payload);
      }
    };
  } catch {
    broadcastChannel = null;
  }
}

function notifyLocalListeners(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  set.forEach((cb) => {
    try {
      cb(payload);
    } catch (err) {
      console.error('[QueueLess Socket] listener error:', err);
    }
  });
}

export function emitMockServerEvent(event, payload) {
  notifyLocalListeners(event, payload);
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({ event, payload });
    } catch {
      // ignore broadcast errors
    }
  }
}

function advanceRandomMockDepartment() {
  const db = loadMockDb();
  const openDepts = db.departments.filter((d) => d.status === 'open');
  if (openDepts.length === 0) return;

  const dept = openDepts[Math.floor(Math.random() * openDepts.length)];
  const deptTokens = db.tokens
    .filter((t) => t.departmentId === dept._id)
    .sort((a, b) => a.number - b.number);

  // Occasionally add a new walk-in registration so queues remain organic
  const waitingBefore = deptTokens.filter((t) => t.status === 'waiting');
  if (waitingBefore.length < 3) {
    const nextNum = dept.lastIssuedToken + 1;
    dept.lastIssuedToken = nextNum;
    const guestNames = [
      'Ramesh Gowda',
      'Sowmya Bhat',
      'Abdul Razak',
      'Savitha Kulkarni',
      'Girish Naik',
      'Roopa Shenoy',
    ];
    const newTok = {
      _id: `tok_${dept._id}_${nextNum}_${Date.now()}`,
      departmentId: dept._id,
      hospitalId: dept.hospitalId,
      userId: `guest_${nextNum}`,
      patientName: guestNames[nextNum % guestNames.length],
      patientPhone: '+91 98452 77014',
      number: nextNum,
      label: formatTokenLabel(dept.prefix, nextNum),
      status: 'waiting',
      issuedAt: new Date().toISOString(),
    };
    db.tokens.push(newTok);
  }

  // Complete current serving token and advance to next waiting token
  const serving = db.tokens.find(
    (t) => t.departmentId === dept._id && t.status === 'serving'
  );
  const nextWaiting = db.tokens
    .filter((t) => t.departmentId === dept._id && t.status === 'waiting')
    .sort((a, b) => a.number - b.number)[0];

  if (!nextWaiting) {
    saveMockDb(db);
    return;
  }

  // Avoid auto-completing the demo patient's token if it is currently serving so they can see "NOW SERVING"
  if (serving && serving.userId === 'user_patient_demo') {
    return;
  }

  if (serving) {
    serving.status = 'done';
    serving.completedAt = new Date().toISOString();
    dept.servedToday = (dept.servedToday || 0) + 1;
  }

  nextWaiting.status = 'serving';
  nextWaiting.calledAt = new Date().toISOString();
  dept.currentToken = nextWaiting.number;
  dept.servingStartedAt = nextWaiting.calledAt;

  const remainingWaiting = db.tokens.filter(
    (t) => t.departmentId === dept._id && t.status === 'waiting'
  ).length;
  dept.waitingCount = remainingWaiting;

  saveMockDb(db);

  emitMockServerEvent('queue:update', {
    departmentId: dept._id,
    hospitalId: dept.hospitalId,
    currentToken: dept.currentToken,
    currentLabel: formatTokenLabel(dept.prefix, dept.currentToken),
    waitingCount: dept.waitingCount,
    avgServiceMins: dept.avgServiceMins,
    status: dept.status,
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
}

function ensureMockTickerStarted() {
  if (mockIntervalId || typeof window === 'undefined') return;
  mockIntervalId = window.setInterval(() => {
    advanceRandomMockDepartment();
  }, 15000);
}

class SocketService {
  connect() {
    if (USE_MOCK) {
      ensureMockTickerStarted();
      return this;
    }

    if (!realSocket) {
      const token = localStorage.getItem('queueless_token');
      realSocket = io(SOCKET_URL, {
        autoConnect: true,
        transports: ['websocket', 'polling'],
        auth: token ? { token } : undefined,
      });

      realSocket.on('connect', () => {
        joinedRooms.forEach((room) => {
          realSocket.emit('join', room);
        });
      });
    }
    return this;
  }

  join(room) {
    if (!room) return;
    joinedRooms.add(room);
    if (USE_MOCK) {
      ensureMockTickerStarted();
      return;
    }
    this.connect();
    if (realSocket?.connected) {
      realSocket.emit('join', room);
    }
  }

  leave(room) {
    if (!room) return;
    joinedRooms.delete(room);
    if (!USE_MOCK && realSocket?.connected) {
      realSocket.emit('leave', room);
    }
  }

  on(event, callback) {
    this.connect();
    if (USE_MOCK) {
      if (!listeners.has(event)) {
        listeners.set(event, new Set());
      }
      listeners.get(event).add(callback);
      return () => this.off(event, callback);
    }

    realSocket?.on(event, callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (USE_MOCK) {
      const set = listeners.get(event);
      if (set) {
        set.delete(callback);
      }
      return;
    }
    realSocket?.off(event, callback);
  }

  disconnect() {
    if (!USE_MOCK && realSocket) {
      realSocket.disconnect();
      realSocket = null;
    }
  }
}

export const socketService = new SocketService();
export default socketService;
