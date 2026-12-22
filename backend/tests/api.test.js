const request = require('supertest');

// The database layer is mocked so these tests run without PostgreSQL.
jest.mock('../src/db');
const db = require('../src/db');
const app = require('../src/app');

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
    const res = await request(app).get('/api/students');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].reg_no).toBe('FA23-BCS-001');
  });

  test('passes the search term to the database layer', async () => {
    db.listStudents.mockResolvedValue([]);
    await request(app).get('/api/students?search=ali');
    expect(db.listStudents).toHaveBeenCalledWith('ali');
  });
});

describe('POST /api/students', () => {
  test('creates a student', async () => {
    db.createStudent.mockResolvedValue({ id: 1, ...student });
    const res = await request(app).post('/api/students').send(student);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(1);
    expect(db.createStudent).toHaveBeenCalledTimes(1);
  });

  test('rejects an invalid payload without touching the database', async () => {
    const res = await request(app).post('/api/students').send({ full_name: 'A' });
    expect(res.status).toBe(400);
    expect(res.body.errors.full_name).toBeDefined();
    expect(db.createStudent).not.toHaveBeenCalled();
  });

  test('returns 409 for a duplicate registration number', async () => {
    db.createStudent.mockRejectedValue({ code: '23505', constraint: 'students_reg_no_key' });
    const res = await request(app).post('/api/students').send(student);
    expect(res.status).toBe(409);
    expect(res.body.errors.reg_no).toBeDefined();
  });
});

describe('DELETE /api/students/:id', () => {
  test('deletes an existing student', async () => {
    db.deleteStudent.mockResolvedValue(true);
    const res = await request(app).delete('/api/students/1');
    expect(res.status).toBe(204);
  });

  test('returns 404 for a missing student', async () => {
    db.deleteStudent.mockResolvedValue(false);
    const res = await request(app).delete('/api/students/99');
    expect(res.status).toBe(404);
  });

  test('returns 400 for a non-numeric id', async () => {
    const res = await request(app).delete('/api/students/abc');
    expect(res.status).toBe(400);
  });
});
