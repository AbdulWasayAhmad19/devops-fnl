const request = require('supertest');

// The database layer is mocked so these tests run without PostgreSQL.
jest.mock('../src/db');
const db = require('../src/db');
const app = require('../src/app');
const auth = require('../src/auth');

// A valid login token, sent with every request to the protected student routes
const TOKEN = auth.signToken({ id: 1, email: 'admin@example.com', full_name: 'Admin User' });
const AUTH = ['Authorization', `Bearer ${TOKEN}`];

const student = {
  full_name: 'Ali Khan',
  reg_no: 'FA23-BCS-001',
  email: 'ali.khan@example.com',
  phone: '03001234567',
  department: 'Computer Science',
  semester: 6,
  gender: 'Male',
  dob: '2004-05-10',
  address: 'Lahore',
};

beforeEach(() => jest.resetAllMocks());

describe('GET /api/health', () => {
  test('returns ok when the database responds', async () => {
    db.ping.mockResolvedValue();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  test('returns 503 when the database is down', async () => {
    db.ping.mockRejectedValue(new Error('connection refused'));
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.database).toBe('disconnected');
  });
});

describe('GET /api/students', () => {
  test('returns the list of students', async () => {
    db.listStudents.mockResolvedValue([{ id: 1, ...student }]);
    const res = await request(app).get('/api/students').set(...AUTH);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].reg_no).toBe('FA23-BCS-001');
  });

  test('passes the search term to the database layer', async () => {
    db.listStudents.mockResolvedValue([]);
    await request(app).get('/api/students?search=ali').set(...AUTH);
    expect(db.listStudents).toHaveBeenCalledWith('ali');
  });
});

describe('POST /api/students', () => {
  test('creates a student', async () => {
    db.createStudent.mockResolvedValue({ id: 1, ...student });
    const res = await request(app).post('/api/students').set(...AUTH).send(student);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(1);
    expect(db.createStudent).toHaveBeenCalledTimes(1);
  });

  test('rejects an invalid payload without touching the database', async () => {
    const res = await request(app).post('/api/students').set(...AUTH).send({ full_name: 'A' });
    expect(res.status).toBe(400);
    expect(res.body.errors.full_name).toBeDefined();
    expect(db.createStudent).not.toHaveBeenCalled();
  });

  test('returns 409 for a duplicate registration number', async () => {
    db.createStudent.mockRejectedValue({ code: '23505', constraint: 'students_reg_no_key' });
    const res = await request(app).post('/api/students').set(...AUTH).send(student);
    expect(res.status).toBe(409);
    expect(res.body.errors.reg_no).toBeDefined();
  });
});

describe('DELETE /api/students/:id', () => {
  test('deletes an existing student', async () => {
    db.deleteStudent.mockResolvedValue(true);
    const res = await request(app).delete('/api/students/1').set(...AUTH);
    expect(res.status).toBe(204);
  });

  test('returns 404 for a missing student', async () => {
    db.deleteStudent.mockResolvedValue(false);
    const res = await request(app).delete('/api/students/99').set(...AUTH);
    expect(res.status).toBe(404);
  });

  test('returns 400 for a non-numeric id', async () => {
    const res = await request(app).delete('/api/students/abc').set(...AUTH);
    expect(res.status).toBe(400);
  });
});

describe('Authentication', () => {
  const account = { full_name: 'Admin User', email: 'admin@example.com', password: 'secret123' };

  test('student routes reject requests without a token', async () => {
    const res = await request(app).get('/api/students');
    expect(res.status).toBe(401);
    expect(db.listStudents).not.toHaveBeenCalled();
  });

  test('student routes reject a tampered token', async () => {
    const res = await request(app).get('/api/students').set('Authorization', `Bearer ${TOKEN}x`);
    expect(res.status).toBe(401);
  });

  test('register creates an account with a hashed password and returns a token', async () => {
    db.createUser.mockImplementation(async (u) => ({ id: 5, full_name: u.full_name, email: u.email }));
    const res = await request(app).post('/api/auth/register').send(account);
    expect(res.status).toBe(201);
    expect(auth.verifyToken(res.body.token).email).toBe('admin@example.com');
    const saved = db.createUser.mock.calls[0][0];
    expect(saved.password_hash).not.toContain('secret123');
    expect(auth.verifyPassword('secret123', saved.password_hash)).toBe(true);
  });

  test('register rejects a short password', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...account, password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors.password).toBeDefined();
    expect(db.createUser).not.toHaveBeenCalled();
  });

  test('register returns 409 for an email that already has an account', async () => {
    db.createUser.mockRejectedValue({ code: '23505', constraint: 'users_email_key' });
    const res = await request(app).post('/api/auth/register').send(account);
    expect(res.status).toBe(409);
    expect(res.body.errors.email).toBeDefined();
  });

  test('login succeeds with the correct password', async () => {
    db.findUserByEmail.mockResolvedValue({
      id: 5, full_name: 'Admin User', email: 'admin@example.com',
      password_hash: auth.hashPassword('secret123'),
    });
    const res = await request(app).post('/api/auth/login').send({ email: 'Admin@Example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('admin@example.com');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(auth.verifyToken(res.body.token)).not.toBeNull();
  });

  test('login fails with a wrong password', async () => {
    db.findUserByEmail.mockResolvedValue({
      id: 5, full_name: 'Admin User', email: 'admin@example.com',
      password_hash: auth.hashPassword('secret123'),
    });
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  test('login fails for an unknown email', async () => {
    db.findUserByEmail.mockResolvedValue(null);
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
  });
});
