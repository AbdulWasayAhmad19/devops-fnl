(function () {
  'use strict';

  const API = '/api';
  const FIELDS = ['full_name', 'reg_no', 'email', 'phone', 'department', 'semester', 'gender', 'dob', 'address'];

  const form = document.getElementById('student-form');
  const formTitle = document.getElementById('form-title');
  const formMessage = document.getElementById('form-message');
  const listMessage = document.getElementById('list-message');
  const submitBtn = document.getElementById('submit-btn');
  const resetBtn = document.getElementById('reset-btn');
  const tbody = document.getElementById('students-body');
  const countEl = document.getElementById('student-count');
  const emptyState = document.getElementById('empty-state');
  const searchInput = document.getElementById('search');
  const apiStatus = document.getElementById('api-status');
  const sections = {
    register: document.getElementById('register-section'),
    students: document.getElementById('students-section'),
  };
  const navLinks = {
    register: document.getElementById('nav-register'),
    students: document.getElementById('nav-students'),
  };

  let editingId = null;

  /* ---------- helpers ---------- */

  function showMessage(el, text, ok) {
    el.textContent = text;
    el.className = 'message ' + (ok ? 'success' : 'failure');
    el.hidden = false;
  }

  function hideMessage(el) {
    el.hidden = true;
    el.textContent = '';
  }

  function setErrors(errors) {
    FIELDS.forEach(function (name) {
      const errorEl = document.getElementById('error-' + name);
      const text = errors[name] || '';
      errorEl.textContent = text;
      errorEl.closest('.field').classList.toggle('invalid', Boolean(text));
    });
  }

  function readForm() {
    const data = {};
    FIELDS.forEach(function (name) {
      data[name] = form.elements[name].value.trim();
    });
    return data;
  }

  // Client-side checks; the backend repeats them and is the source of truth.
  function validate(data) {
    const errors = {};
    if (data.full_name.length < 3) errors.full_name = 'Full name must be at least 3 characters.';
    if (!/^(FA|SP)[0-9]{2}-[A-Z]{2,4}-[0-9]{3}$/i.test(data.reg_no)) {
      errors.reg_no = 'Registration number must look like FA23-BCS-001.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Enter a valid email address.';
    if (!/^\+?[0-9]{10,13}$/.test(data.phone)) errors.phone = 'Phone must be 10 to 13 digits.';
    if (!data.department) errors.department = 'Select a department.';
    if (!data.semester) errors.semester = 'Select a semester.';
    if (!data.gender) errors.gender = 'Select a gender.';
    if (!data.dob) errors.dob = 'Enter a valid date of birth.';
    else if (new Date(data.dob) > new Date()) errors.dob = 'Date of birth cannot be in the future.';
    return errors;
  }

  async function request(path, options) {
    const res = await fetch(API + path, options);
    const body = res.status === 204 ? null : await res.json().catch(function () { return null; });
    return { ok: res.ok, status: res.status, body: body };
  }

  /* ---------- navigation ---------- */

  function showView(name) {
    const view = name === 'students' ? 'students' : 'register';
    Object.keys(sections).forEach(function (key) {
      sections[key].hidden = key !== view;
      navLinks[key].classList.toggle('active', key === view);
    });
    if (view === 'students') loadStudents();
  }

  window.addEventListener('hashchange', function () {
    showView(location.hash.replace('#', ''));
  });

  /* ---------- API status ---------- */

  async function checkHealth() {
    try {
      const res = await request('/health');
      if (res.ok && res.body && res.body.database === 'connected') {
        apiStatus.textContent = 'API online · DB connected';
        apiStatus.className = 'status status-ok';
      } else {
        apiStatus.textContent = 'API online · DB unavailable';
        apiStatus.className = 'status status-error';
      }
    } catch (err) {
      apiStatus.textContent = 'API offline';
      apiStatus.className = 'status status-error';
    }
  }

  /* ---------- student list ---------- */

  function cell(text) {
    const td = document.createElement('td');
    td.textContent = text;
    return td;
  }

  function button(label, className, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.className = 'btn btn-small ' + className;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderStudents(students) {
    tbody.replaceChildren();
    students.forEach(function (s) {
      const tr = document.createElement('tr');
      tr.dataset.regNo = s.reg_no;
      tr.append(
        cell(s.reg_no), cell(s.full_name), cell(s.email), cell(s.phone),
        cell(s.department), cell(s.semester), cell(s.gender)
      );
      const actions = document.createElement('td');
      actions.className = 'row-actions';
      actions.append(
        button('Edit', 'btn-ghost edit-btn', function () { startEdit(s); }),
        button('Delete', 'btn-danger delete-btn', function () { removeStudent(s); })
      );
      tr.append(actions);
      tbody.append(tr);
    });
    countEl.textContent = students.length;
    emptyState.hidden = students.length > 0;
  }

  async function loadStudents() {
    try {
      const term = searchInput.value.trim();
      const res = await request('/students' + (term ? '?search=' + encodeURIComponent(term) : ''));
      if (!res.ok) throw new Error('Request failed');
      renderStudents(res.body);
    } catch (err) {
      showMessage(listMessage, 'Could not load students. Is the backend running?', false);
    }
  }

  async function removeStudent(student) {
    if (!window.confirm('Delete ' + student.full_name + ' (' + student.reg_no + ')?')) return;
    const res = await request('/students/' + student.id, { method: 'DELETE' });
    if (res.ok) {
      showMessage(listMessage, 'Student ' + student.reg_no + ' deleted.', true);
      loadStudents();
    } else {
      showMessage(listMessage, (res.body && res.body.message) || 'Could not delete the student.', false);
    }
  }

  let searchTimer;
  searchInput.addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadStudents, 250);
  });

  /* ---------- form ---------- */

  function resetForm() {
    form.reset();
    editingId = null;
    setErrors({});
    formTitle.textContent = 'Register a student';
    submitBtn.textContent = 'Register student';
  }

  function startEdit(student) {
    editingId = student.id;
    FIELDS.forEach(function (name) {
      form.elements[name].value = student[name];
    });
    setErrors({});
    hideMessage(formMessage);
    formTitle.textContent = 'Edit student ' + student.reg_no;
    submitBtn.textContent = 'Save changes';
    location.hash = '#register';
  }

  resetBtn.addEventListener('click', function () {
    resetForm();
    hideMessage(formMessage);
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    hideMessage(formMessage);

    const data = readForm();
    const errors = validate(data);
    setErrors(errors);
    if (Object.keys(errors).length > 0) {
      showMessage(formMessage, 'Please fix the highlighted fields.', false);
      return;
    }

    submitBtn.disabled = true;
    try {
      const res = await request(editingId ? '/students/' + editingId : '/students', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const verb = editingId ? 'updated' : 'registered';
        resetForm();
        showMessage(formMessage, 'Student ' + res.body.reg_no + ' ' + verb + ' successfully.', true);
      } else {
        setErrors((res.body && res.body.errors) || {});
        showMessage(formMessage, (res.body && res.body.message) || 'Could not save the student.', false);
      }
    } catch (err) {
      showMessage(formMessage, 'Could not reach the backend API.', false);
    } finally {
      submitBtn.disabled = false;
    }
  });

  /* ---------- start ---------- */

  checkHealth();
  showView(location.hash.replace('#', ''));
})();
