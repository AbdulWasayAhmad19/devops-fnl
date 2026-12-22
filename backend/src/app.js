const express = require('express');
const cors = require('cors');
const db = require('./db');
const { validateStudent, DEPARTMENTS } = require('./validate');

const app = express();
app.use(cors());
app.use(express.json());

// PostgreSQL unique-violation error code
const UNIQUE_VIOLATION = '23505';

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ message: 'Invalid student id.' });
    return null;
  }
  return id;
}

function handleDbError(err, res) {
  if (err.code === UNIQUE_VIOLATION) {
    const field = String(err.constraint || '').includes('email') ? 'email' : 'reg_no';
    const label = field === 'email' ? 'email' : 'registration number';
    return res.status(409).json({
      message: `A student with this ${label} is already registered.`,
      errors: { [field]: `This ${label} is already registered.` },
    });
  }
  console.error(err);
  return res.status(500).json({ message: 'Internal server error.' });
}

app.get('/api/health', async (req, res) => {
  try {
    await db.ping();
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.get('/api/departments', (req, res) => {
  res.json(DEPARTMENTS);
});

app.get('/api/students', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    res.json(await db.listStudents(search));
  } catch (err) {
    handleDbError(err, res);
  }
});

app.get('/api/students/:id', async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  try {
    const student = await db.getStudent(id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });
    res.json(student);
  } catch (err) {
    handleDbError(err, res);
  }
});

app.post('/api/students', async (req, res) => {
  const { errors, value } = validateStudent(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Validation failed.', errors });
  }
  try {
    res.status(201).json(await db.createStudent(value));
  } catch (err) {
    handleDbError(err, res);
  }
});

app.put('/api/students/:id', async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const { errors, value } = validateStudent(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Validation failed.', errors });
  }
  try {
    const student = await db.updateStudent(id, value);
    if (!student) return res.status(404).json({ message: 'Student not found.' });
    res.json(student);
  } catch (err) {
    handleDbError(err, res);
  }
});

app.delete('/api/students/:id', async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  try {
    const deleted = await db.deleteStudent(id);
    if (!deleted) return res.status(404).json({ message: 'Student not found.' });
    res.status(204).end();
  } catch (err) {
    handleDbError(err, res);
  }
});

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

module.exports = app;
