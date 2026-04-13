/* ============================================================
   영어 숙제함 - api.js
   Google Apps Script fetch wrappers
   ============================================================ */

'use strict';

const API = (() => {

  async function get(action, params) {
    if (!CONFIG.API_URL) throw new Error('API_URL이 설정되지 않았습니다. CONFIG.API_URL을 확인하세요.');
    const url = new URL(CONFIG.API_URL);
    url.searchParams.set('action', action);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v != null) url.searchParams.set(k, v);
      });
    }
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error('API 오류: ' + res.status);
    return res.json();
  }

  async function post(action, data) {
    if (!CONFIG.API_URL) throw new Error('API_URL이 설정되지 않았습니다. CONFIG.API_URL을 확인하세요.');
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ action, ...data }),
    });
    if (!res.ok) throw new Error('API 오류: ' + res.status);
    return res.json();
  }

  // --- Auth ---
  function verifyTeacherPassword(password) {
    return get('verifyTeacherPassword', { password });
  }

  function getStudentsByClass(classCode) {
    return get('getStudents', { classCode });
  }

  function verifyStudentPin(studentId, pin) {
    return get('verifyStudentPin', { studentId, pin });
  }

  // --- Classes ---
  function getClasses() {
    return get('getClasses');
  }

  function addClass(classCode, className) {
    return post('addClass', { classCode, className });
  }

  // --- Students ---
  function addStudent(classCode, name, pin) {
    return post('addStudent', { classCode, name, pin });
  }

  function updateStudent(id, data) {
    return post('updateStudent', { id, ...data });
  }

  function deleteStudent(id) {
    return post('deleteStudent', { id });
  }

  // --- Assignments ---
  function getAssignments(classCode) {
    return get('getAssignments', { classCode });
  }

  function createAssignment(data) {
    return post('createAssignment', data);
  }

  function deleteAssignment(id) {
    return post('deleteAssignment', { id });
  }

  // --- File Upload ---
  function uploadPdf(base64Data, fileName) {
    return post('uploadPdf', { base64Data, fileName });
  }

  function uploadPhoto(assignmentId, studentId, base64Data) {
    return post('submitPhoto', { assignmentId, studentId, base64Data });
  }

  // --- Submissions ---
  function getSubmissions(assignmentId) {
    return get('getSubmissions', { assignmentId });
  }

  function getStudentSubmissions(studentId) {
    return get('getStudentSubmissions', { studentId });
  }

  function submitQuiz(assignmentId, studentId, answers) {
    return post('submitQuiz', { assignmentId, studentId, answers: JSON.stringify(answers) });
  }

  function gradeSubmission(submissionId, score, comment) {
    return post('gradeSubmission', { submissionId, score, comment });
  }

  // --- File Access ---
  function getFileUrl(driveId) {
    if (!CONFIG.API_URL) return '';
    const url = new URL(CONFIG.API_URL);
    url.searchParams.set('action', 'getFile');
    url.searchParams.set('driveId', driveId);
    return url.toString();
  }

  return {
    get, post,
    verifyTeacherPassword, getStudentsByClass, verifyStudentPin,
    getClasses, addClass,
    addStudent, updateStudent, deleteStudent,
    getAssignments, createAssignment, deleteAssignment,
    uploadPdf, uploadPhoto,
    getSubmissions, getStudentSubmissions, submitQuiz, gradeSubmission,
    getFileUrl,
  };
})();
