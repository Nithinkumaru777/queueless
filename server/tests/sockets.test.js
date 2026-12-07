const http = require('http');
const {
  initSocket,
  getIO,
  emitQueueUpdate,
  emitTokenCalled,
} = require('../src/sockets');

describe('Socket.io Room Broadcaster', () => {
  let httpServer;
  let io;

  beforeAll((done) => {
    process.env.CLIENT_URL = 'http://localhost:5173,https://queueless.vercel.app';
    httpServer = http.createServer();
    io = initSocket(httpServer);
    httpServer.listen(0, done);
  });

  afterAll((done) => {
    io.close();
    httpServer.close(done);
  });

  test('getIO returns initialized Socket.io server instance', () => {
    expect(getIO()).toBe(io);
  });

  test('emitQueueUpdate broadcasts queue:update to hospital and dept rooms without throwing', () => {
    const rooms = [];
    const emitMock = jest.fn();
    const chain = {
      to(r) {
        rooms.push(r);
        return chain;
      },
      emit: emitMock,
    };
    const toSpy = jest.spyOn(io, 'to').mockImplementation((r) => {
      rooms.push(r);
      return chain;
    });

    emitQueueUpdate({
      _id: 'dept_vic_gen',
      hospitalId: 'hosp_victoria',
      currentToken: 12,
      currentLabel: 'A-012',
      waitingCount: 4,
      avgServiceMins: 6,
      status: 'open',
    });

    expect(rooms).toContain('hospital:hosp_victoria');
    expect(rooms).toContain('dept:dept_vic_gen');
    expect(emitMock).toHaveBeenCalledWith(
      'queue:update',
      expect.objectContaining({ departmentId: 'dept_vic_gen', currentToken: 12 })
    );
    toSpy.mockRestore();
  });

  test('emitTokenCalled broadcasts token:called to user, dept, and hospital rooms', () => {
    const rooms = [];
    const emitMock = jest.fn();
    const chain = {
      to(r) {
        rooms.push(r);
        return chain;
      },
      emit: emitMock,
    };
    const toSpy = jest.spyOn(io, 'to').mockImplementation((r) => {
      rooms.push(r);
      return chain;
    });

    emitTokenCalled({
      _id: 'tok_1',
      label: 'A-012',
      number: 12,
      department: 'dept_vic_gen',
      hospital: 'hosp_victoria',
      patient: 'user_1',
    });

    expect(rooms).toContain('hospital:hosp_victoria');
    expect(rooms).toContain('dept:dept_vic_gen');
    expect(rooms).toContain('user:user_1');
    expect(emitMock).toHaveBeenCalledWith(
      'token:called',
      expect.objectContaining({ label: 'A-012', number: 12 })
    );
    toSpy.mockRestore();
  });
});
