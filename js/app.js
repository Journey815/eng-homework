/* ============================================================
   영어 숙제함 - app.js
   Init & hash routing
   ============================================================ */

'use strict';

const App = (() => {

  async function init() {
    // Restore session
    var hasSession = LS.loadSession();

    if (hasSession && Auth.isTeacher()) {
      UI.showLoading();
      await TeacherUI.loadTeacherData();
      UI.hideLoading();
    } else if (hasSession && Auth.isStudent()) {
      UI.showLoading();
      await StudentUI.loadStudentData();
      UI.hideLoading();
    }

    route();
    window.addEventListener('hashchange', route);
  }

  function route() {
    var hash = location.hash || '#login';

    // Auth guard
    if (!Auth.isLoggedIn() && hash !== '#login') {
      location.hash = '#login';
      return;
    }

    // Route to login if not authenticated
    if (hash === '#login' || hash === '') {
      if (Auth.isLoggedIn()) {
        location.hash = Auth.isTeacher() ? '#teacher' : '#student';
        return;
      }
      renderLogin();
      return;
    }

    // Student routes
    if (hash === '#student') {
      if (!Auth.isStudent()) { location.hash = '#login'; return; }
      StudentUI.renderList();
    } else if (hash === '#assignment') {
      if (!Auth.isStudent()) { location.hash = '#login'; return; }
      StudentUI.renderDetail();
    } else if (hash === '#quiz') {
      if (!Auth.isStudent()) { location.hash = '#login'; return; }
      renderQuiz();
    }

    // Teacher routes
    else if (hash === '#teacher') {
      if (!Auth.isTeacher()) { location.hash = '#login'; return; }
      TeacherUI.renderDashboard();
    }
  }

  // ─── Login Screen ───

  var loginStep = 'role'; // 'role' | 'classCode' | 'selectName' | 'pin' | 'teacherPassword'

  function renderLogin() {
    var html = '<div class="login-container"><div class="login-card">' +
      '<div class="login-logo">\uD83D\uDCDA</div>' +
      '<h1 class="login-title">' + CONFIG.APP_TITLE + '</h1>' +
      '<p class="login-subtitle">영어 숙제를 쉽고 빠르게</p>';

    // Step: Role selection
    html += '<div class="login-step' + (loginStep === 'role' ? ' active' : '') + '" id="step-role">' +
      '<button class="btn btn-primary btn-lg" onclick="App.chooseRole(\'student\')" style="margin-bottom:10px">' +
        '\uD83D\uDC66 학생으로 로그인</button>' +
      '<button class="btn btn-secondary btn-lg" onclick="App.chooseRole(\'teacher\')">' +
        '\uD83D\uDC69\u200D\uD83C\uDFEB 선생님으로 로그인</button>' +
    '</div>';

    // Step: Class code
    html += '<div class="login-step' + (loginStep === 'classCode' ? ' active' : '') + '" id="step-classCode">' +
      '<div class="form-group">' +
        '<label class="form-label">반 코드를 입력하세요</label>' +
        '<input class="form-input" id="input-classCode" placeholder="예: ENG-3A" autocapitalize="characters" style="text-transform:uppercase">' +
      '</div>' +
      '<button class="btn btn-primary btn-lg" onclick="App.submitClassCode()">다음</button>' +
      '<button class="btn btn-ghost" onclick="App.backToRole()" style="margin-top:8px;width:100%">\u2190 처음으로</button>' +
    '</div>';

    // Step: Select name
    html += '<div class="login-step' + (loginStep === 'selectName' ? ' active' : '') + '" id="step-selectName">' +
      '<div class="form-label" style="margin-bottom:12px">이름을 선택하세요</div>' +
      '<div class="name-grid" id="name-grid"></div>' +
      '<button class="btn btn-ghost" onclick="App.backToClassCode()" style="margin-top:12px;width:100%">\u2190 반 코드 다시 입력</button>' +
    '</div>';

    // Step: PIN
    html += '<div class="login-step' + (loginStep === 'pin' ? ' active' : '') + '" id="step-pin">' +
      '<div class="form-label" style="margin-bottom:4px"><span id="pin-student-name"></span></div>' +
      '<div class="form-group">' +
        '<label class="form-label">4자리 PIN을 입력하세요</label>' +
        '<input class="form-input form-input-lg" id="input-pin" type="tel" maxlength="4" placeholder="****" inputmode="numeric" autocomplete="off">' +
      '</div>' +
      '<button class="btn btn-primary btn-lg" onclick="App.submitPin()">로그인</button>' +
      '<button class="btn btn-ghost" onclick="App.backToSelectName()" style="margin-top:8px;width:100%">\u2190 이름 다시 선택</button>' +
    '</div>';

    // Step: Teacher password
    html += '<div class="login-step' + (loginStep === 'teacherPassword' ? ' active' : '') + '" id="step-teacherPassword">' +
      '<div class="form-group">' +
        '<label class="form-label">비밀번호를 입력하세요</label>' +
        '<input class="form-input" id="input-teacher-pw" type="password" placeholder="선생님 비밀번호">' +
      '</div>' +
      '<button class="btn btn-primary btn-lg" onclick="App.submitTeacherPassword()">로그인</button>' +
      '<button class="btn btn-ghost" onclick="App.backToRole()" style="margin-top:8px;width:100%">\u2190 처음으로</button>' +
    '</div>';

    html += '</div></div>';
    UI.render(html);

    // Auto-focus on inputs
    setTimeout(function () {
      var focusMap = { classCode: 'input-classCode', pin: 'input-pin', teacherPassword: 'input-teacher-pw' };
      var el = document.getElementById(focusMap[loginStep]);
      if (el) el.focus();
    }, 100);

    // Enter key handlers
    setTimeout(function () {
      var cc = document.getElementById('input-classCode');
      if (cc) cc.addEventListener('keydown', function (e) { if (e.key === 'Enter') App.submitClassCode(); });
      var pin = document.getElementById('input-pin');
      if (pin) pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') App.submitPin(); });
      var pw = document.getElementById('input-teacher-pw');
      if (pw) pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') App.submitTeacherPassword(); });
    }, 100);
  }

  var selectedStudentId = null;

  function chooseRole(role) {
    if (role === 'student') {
      loginStep = 'classCode';
    } else {
      loginStep = 'teacherPassword';
    }
    renderLogin();
  }

  function backToRole() { loginStep = 'role'; renderLogin(); }
  function backToClassCode() { loginStep = 'classCode'; renderLogin(); }
  function backToSelectName() { loginStep = 'selectName'; renderLogin(); renderNameGrid(); }

  async function submitClassCode() {
    var code = (document.getElementById('input-classCode').value || '').trim().toUpperCase();
    if (!code) { UI.showToast('반 코드를 입력해주세요.', 'warning'); return; }

    var students = await Auth.loadStudents(code);
    if (!students) return;
    if (students.length === 0) {
      UI.showToast('해당 반에 등록된 학생이 없습니다.', 'error');
      return;
    }

    loginStep = 'selectName';
    renderLogin();
    renderNameGrid();
  }

  function renderNameGrid() {
    var grid = document.getElementById('name-grid');
    if (!grid) return;
    grid.innerHTML = STATE.students.map(function (s) {
      return '<button class="name-btn" onclick="App.selectStudent(\'' + s.id + '\',\'' +
        s.name.replace(/'/g, "\\'") + '\')">' + s.name + '</button>';
    }).join('');
  }

  function selectStudent(id, name) {
    selectedStudentId = id;
    loginStep = 'pin';
    renderLogin();
    var el = document.getElementById('pin-student-name');
    if (el) el.textContent = name;
  }

  async function submitPin() {
    var pin = (document.getElementById('input-pin').value || '').trim();
    if (pin.length !== 4) { UI.showToast('4자리 PIN을 입력해주세요.', 'warning'); return; }

    var ok = await Auth.loginStudent(selectedStudentId, pin);
    if (ok) {
      UI.showLoading();
      await StudentUI.loadStudentData();
      UI.hideLoading();
      location.hash = '#student';
    }
  }

  async function submitTeacherPassword() {
    var pw = (document.getElementById('input-teacher-pw').value || '').trim();
    if (!pw) { UI.showToast('비밀번호를 입력해주세요.', 'warning'); return; }

    var ok = await Auth.loginTeacher(pw);
    if (ok) {
      UI.showLoading();
      await TeacherUI.loadTeacherData();
      UI.hideLoading();
      location.hash = '#teacher';
    }
  }

  // ─── Quiz Screen ───

  function renderQuiz() {
    var a = STATE.assignments.find(function (x) { return x.id === STATE.currentAssignmentId; });
    if (!a || a.type !== 'quiz' || !a.quizData) {
      location.hash = '#student';
      return;
    }

    // Init quiz if first render
    if (QuizEngine.getTotalQuestions() === 0) {
      try {
        var data = typeof a.quizData === 'string' ? JSON.parse(a.quizData) : a.quizData;
        QuizEngine.init(data);
      } catch (e) {
        UI.showToast('퀴즈 데이터를 불러올 수 없습니다.', 'error');
        location.hash = '#assignment';
        return;
      }
    }

    var total = QuizEngine.getTotalQuestions();
    var idx = QuizEngine.getCurrentIndex();
    var q = QuizEngine.getQuestion(idx);
    var selectedAns = QuizEngine.getAnswer(idx);

    var header = UI.headerHTML(a.title, { back: '#assignment' });

    var content = '<div class="page">';

    // Progress
    content += '<div class="quiz-progress"><div class="quiz-progress-bar" style="width:' +
      Math.round(((idx + 1) / total) * 100) + '%"></div></div>';
    content += '<div class="quiz-counter">' + (idx + 1) + ' / ' + total + '</div>';

    // Question
    content += '<div class="quiz-question">' + q.question + '</div>';

    // Options
    content += '<div class="quiz-options">';
    q.options.forEach(function (opt, j) {
      var cls = 'quiz-option';
      if (selectedAns === j) cls += ' selected';
      content += '<button class="' + cls + '" onclick="App.quizSelectOption(' + j + ')">' + opt + '</button>';
    });
    content += '</div>';

    // Navigation
    content += '<div style="display:flex;gap:10px;margin-top:24px">';
    if (idx > 0) {
      content += '<button class="btn btn-secondary" onclick="App.quizPrev()" style="flex:1">\u2190 이전</button>';
    }
    if (QuizEngine.isLastQuestion()) {
      var allDone = QuizEngine.isAllAnswered();
      content += '<button class="btn btn-primary' + (allDone ? '' : ' btn-secondary') + '" onclick="App.quizSubmit()" style="flex:1"' +
        (allDone ? '' : ' disabled') + '>제출하기</button>';
    } else {
      content += '<button class="btn btn-primary" onclick="App.quizNext()" style="flex:1">다음 \u2192</button>';
    }
    content += '</div>';

    content += '</div>';
    UI.render(header + content);
  }

  function quizSelectOption(optionIndex) {
    QuizEngine.selectAnswer(QuizEngine.getCurrentIndex(), optionIndex);
    renderQuiz();
  }

  function quizNext() {
    QuizEngine.goNext();
    renderQuiz();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function quizPrev() {
    QuizEngine.goPrev();
    renderQuiz();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function quizSubmit() {
    if (!QuizEngine.isAllAnswered()) {
      UI.showToast('모든 문제에 답해주세요.', 'warning');
      return;
    }

    var ok = await UI.showConfirm('퀴즈 제출', '제출하면 수정할 수 없어요. 제출하시겠습니까?', '제출', false);
    if (!ok) return;

    UI.showLoading();
    try {
      var score = QuizEngine.calculateScore();
      var answers = QuizEngine.getAnswersForSubmission();

      var result = await API.submitQuiz(STATE.currentAssignmentId, STATE.studentId, answers);
      if (result.error) throw new Error(result.error);

      // Show result
      await StudentUI.loadStudentData();
      QuizEngine.init([]); // reset
      location.hash = '#assignment';
      UI.showToast('제출 완료! ' + score + '점', 'success');
    } catch (err) {
      UI.showToast('제출 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  return {
    init, route,
    chooseRole, backToRole, backToClassCode, backToSelectName,
    submitClassCode, selectStudent, submitPin, submitTeacherPassword,
    quizSelectOption, quizNext, quizPrev, quizSubmit,
  };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
