const { validateStudent } = require('../src/validate');

const valid = {
  full_name: 'Ali Khan',
  reg_no: 'fa23-bcs-001',
  email: 'Ali.Khan@Example.com',
  phone: '03001234567',
  department: 'Computer Science',
  semester: 6,
  gender: 'Male',
  dob: '2004-05-10',
  address: 'Lahore',
};

describe('validateStudent', () => {
  test('accepts a valid student and normalises fields', () => {
    const { errors, value } = validateStudent(valid);
    expect(errors).toEqual({});
    expect(value.reg_no).toBe('FA23-BCS-001');
    expect(value.email).toBe('ali.khan@example.com');
    expect(value.semester).toBe(6);
  });

  test('reports every missing field for an empty payload', () => {
    const { errors } = validateStudent({});
    expect(Object.keys(errors).sort()).toEqual(
      ['department', 'dob', 'email', 'full_name', 'gender', 'phone', 'reg_no', 'semester'].sort()
    );
  });

  test('rejects a badly formatted registration number', () => {
    const { errors } = validateStudent({ ...valid, reg_no: '12345' });
    expect(errors.reg_no).toBeDefined();
  });

  test('rejects an invalid email', () => {
    const { errors } = validateStudent({ ...valid, email: 'not-an-email' });
    expect(errors.email).toBeDefined();
  });

  test('rejects a semester outside 1-8', () => {
    expect(validateStudent({ ...valid, semester: 9 }).errors.semester).toBeDefined();
    expect(validateStudent({ ...valid, semester: 0 }).errors.semester).toBeDefined();
  });

  test('rejects a date of birth in the future', () => {
    const { errors } = validateStudent({ ...valid, dob: '2999-01-01' });
    expect(errors.dob).toBeDefined();
  });
});
