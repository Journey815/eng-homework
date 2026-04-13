/* ============================================================
   영어 숙제함 - auth.js
   Login / session management
   ============================================================ */

'use strict';

const Auth = (() => {

  async function loginTeacher(password) {
    UI.showLoading();
    try {
      const result = await API.verifyTeacherPassword(password);
      if (result.error) throw new Error(result.error);
      if (!result.verified) {
        UI.showToast('비밀번호가 틀렸습니다.', 'error');
        return false;
      }
      STATE.role = 'teacher';
      STATE.classCode = null;
      LS.saveSession();
      return true;
    } catch (err) {
      UI.showToast('로그인 실패: ' + err.message, 'error');
      return false;
    } finally {
      UI.hideLoading();
    }
  }

  async function loadStudents(classCode) {
    UI.showLoading();
    try {
      const result = await API.getStudentsByClass(classCode);
      if (result.error) throw new Error(result.error);
      STATE.students = result.students || [];
      STATE.classCode = classCode;
      return STATE.students;
    } catch (err) {
      UI.showToast('학생 목록을 불러올 수 없습니다: ' + err.message, 'error');
      return null;
    } finally {
      UI.hideLoading();
    }
  }

  async function loginStudent(studentId, pin) {
    UI.showLoading();
    try {
      const result = await API.verifyStudentPin(studentId, pin);
      if (result.error) throw new Error(result.error);
      if (!result.verified) {
        UI.showToast('PIN이 틀렸습니다.', 'error');
        return false;
      }
      STATE.role = 'student';
      STATE.studentId = studentId;
      STATE.studentName = result.name || STATE.students.find(s => s.id === studentId)?.name || '';
      LS.saveSession();
      return true;
    } catch (err) {
      UI.showToast('로그인 실패: ' + err.message, 'error');
      return false;
    } finally {
      UI.hideLoading();
    }
  }

  function logout() {
    LS.clearSession();
    STATE.assignments = [];
    STATE.submissions = [];
    STATE.students = [];
    STATE.classes = [];
    STATE.currentAssignmentId = null;
    location.hash = '#login';
  }

  function isLoggedIn() {
    return !!STATE.role;
  }

  function isTeacher() {
    return STATE.role === 'teacher';
  }

  function isStudent() {
    return STATE.role === 'student';
  }

  return { loginTeacher, loadStudents, loginStudent, logout, isLoggedIn, isTeacher, isStudent };
})();
