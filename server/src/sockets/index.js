const { Server } = require('socket.io');

let ioInstance = null;

function parseAllowedOrigins() {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

function isAllowedRoom(room) {
  if (typeof room !== 'string') return false;
  return (
    room.startsWith('hospital:') ||
    room.startsWith('dept:') ||
    room.startsWith('user:')
  );
}

function initSocket(httpServer) {
  const allowedOrigins = parseAllowedOrigins();

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.on('connection', (socket) => {
    socket.on('join', (room) => {
      if (isAllowedRoom(room)) {
        socket.join(room);
      }
    });

    socket.on('leave', (room) => {
      if (isAllowedRoom(room)) {
        socket.leave(room);
      }
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitQueueUpdate(deptView) {
  if (!ioInstance || !deptView) return;

  const payload = {
    departmentId: String(deptView._id),
    hospitalId: String(deptView.hospitalId),
    currentToken: Number(deptView.currentToken) || 0,
    currentLabel: deptView.currentLabel,
    waitingCount: Number(deptView.waitingCount) || 0,
    avgServiceMins: Number(deptView.avgServiceMins) || 6,
    status: deptView.status,
  };

  // Chaining .to() ensures sockets joined to both rooms receive a single event
  ioInstance
    .to(`hospital:${payload.hospitalId}`)
    .to(`dept:${payload.departmentId}`)
    .emit('queue:update', payload);
}

function emitTokenCalled(tokenDoc) {
  if (!ioInstance || !tokenDoc) return;

  const departmentId = String(
    tokenDoc.department && typeof tokenDoc.department === 'object'
      ? tokenDoc.department._id
      : tokenDoc.department
  );
  const hospitalId = String(
    tokenDoc.hospital && typeof tokenDoc.hospital === 'object'
      ? tokenDoc.hospital._id
      : tokenDoc.hospital
  );
  const userId = String(
    tokenDoc.patient && typeof tokenDoc.patient === 'object'
      ? tokenDoc.patient._id
      : tokenDoc.patient
  );

  const payload = {
    tokenId: String(tokenDoc._id),
    label: tokenDoc.label,
    number: Number(tokenDoc.number),
    departmentId,
    hospitalId,
    userId,
    patientName: tokenDoc.patientName || 'Patient',
  };

  ioInstance
    .to(`hospital:${hospitalId}`)
    .to(`dept:${departmentId}`)
    .to(`user:${userId}`)
    .emit('token:called', payload);
}

module.exports = {
  initSocket,
  getIO,
  emitQueueUpdate,
  emitTokenCalled,
};
