/* ============================================================
   영어 숙제함 - state.js
   Global state + localStorage session
   ============================================================ */

'use strict';

const CONFIG = {
  API_URL: '', // Google Apps Script web app URL
  APP_TITLE: '영어 숙제함',
};

const STATE = {
  // Auth
  role: null,           // 'teacher' | 'student' | null
  classCode: null,
  studentId: null,
  studentName: null,

  // Data
  classes: [],
  students: [],
  assignments: [],
  submissions: [],

  // Teacher UI
  teacherTab: 'dashboard', // 'dashboard' | 'assignments' | 'review' | 'students'

  // Current assignment detail
  currentAssignmentId: null,
};

const LS = {
  SESSION_KEY: 'eng_homework_session',

  saveSession() {
    localStorage.setItem(LS.SESSION_KEY, JSON.stringify({
      role: STATE.role,
      classCode: STATE.classCode,
      studentId: STATE.studentId,
      studentName: STATE.studentName,
    }));
  },

  loadSession() {
    const raw = localStorage.getItem(LS.SESSION_KEY);
    if (!raw) return false;
    try {
      const s = JSON.parse(raw);
      STATE.role = s.role || null;
      STATE.classCode = s.classCode || null;
      STATE.studentId = s.studentId || null;
      STATE.studentName = s.studentName || null;
      return !!STATE.role;
    } catch { return false; }
  },

  clearSession() {
    localStorage.removeItem(LS.SESSION_KEY);
    STATE.role = null;
    STATE.classCode = null;
    STATE.studentId = null;
    STATE.studentName = null;
  },
};
