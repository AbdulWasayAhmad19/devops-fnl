const DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Electrical Engineering',
  'Business Administration',
  'Mathematics',
];

const GENDERS = ['Male', 'Female', 'Other'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{10,13}$/;
// e.g. FA23-BCS-001
const REG_NO_RE = /^(FA|SP)[0-9]{2}-[A-Z]{2,4}-[0-9]{3}$/;

/**
 * Validates and normalises a student payload.
 * Returns { errors, value } - errors is an object keyed by field name.
 */
function validateStudent(body) {
  const input = body || {};
  const errors = {};

  const value = {
    full_name: String(input.full_name || '').trim(),
    reg_no: String(input.reg_no || '').trim().toUpperCase(),
    email: String(input.email || '').trim().toLowerCase(),
    phone: String(input.phone || '').trim(),
    department: String(input.department || '').trim(),
    semester: Number(input.semester),
    gender: String(input.gender || '').trim(),
    dob: String(input.dob || '').trim(),
    address: String(input.address || '').trim(),
  };

  if (value.full_name.length < 3) {
    errors.full_name = 'Full name must be at least 3 characters.';
  }
  if (!REG_NO_RE.test(value.reg_no)) {
    errors.reg_no = 'Registration number must look like FA23-BCS-001.';
  }
  if (!EMAIL_RE.test(value.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!PHONE_RE.test(value.phone)) {
    errors.phone = 'Phone must be 10 to 13 digits.';
  }
  if (!DEPARTMENTS.includes(value.department)) {
    errors.department = 'Select a department.';
  }
  if (!Number.isInteger(value.semester) || value.semester < 1 || value.semester > 8) {
    errors.semester = 'Semester must be between 1 and 8.';
  }
  if (!GENDERS.includes(value.gender)) {
    errors.gender = 'Select a gender.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.dob) || Number.isNaN(Date.parse(value.dob))) {
    errors.dob = 'Enter a valid date of birth.';
  } else if (new Date(value.dob) > new Date()) {
    errors.dob = 'Date of birth cannot be in the future.';
  }
  if (value.address.length > 255) {
    errors.address = 'Address must be 255 characters or fewer.';
  }

  return { errors, value };
}

module.exports = { validateStudent, DEPARTMENTS, GENDERS };
