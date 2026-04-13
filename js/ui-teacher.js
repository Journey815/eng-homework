/* ============================================================
   영어 숙제함 - ui-teacher.js
   Teacher views: dashboard, assignment CRUD, submission review, student mgmt
   ============================================================ */

'use strict';

const TeacherUI = (() => {

  // --- Dashboard ---
  function renderDashboard() {
    var header = UI.headerHTML(CONFIG.APP_TITLE + ' \u2014 선생님', { logout: true });

    var tabs = '<div class="tab-bar">' +
      tabHTML('dashboard', '대시보드') +
      tabHTML('assignments', '숙제 관리') +
      tabHTML('review', '제출물 확인') +
      tabHTML('students', '학생 관리') +
    '</div>';

    var content = '<div class="page teacher-page">' + tabs;

    if (STATE.teacherTab === 'dashboard') {
      content += renderDashboardTab();
    } else if (STATE.teacherTab === 'assignments') {
      content += renderAssignmentsTab();
    } else if (STATE.teacherTab === 'review') {
      content += renderReviewTab();
    } else if (STATE.teacherTab === 'students') {
      content += renderStudentsTab();
    }

    content += '</div>';
    UI.render(header + content);
  }

  function tabHTML(id, label) {
    return '<button class="tab-btn' + (STATE.teacherTab === id ? ' active' : '') +
      '" onclick="TeacherUI.switchTab(\'' + id + '\')">' + label + '</button>';
  }

  function switchTab(tab) {
    STATE.teacherTab = tab;
    renderDashboard();
  }

  // --- Dashboard Tab ---
  function renderDashboardTab() {
    var totalStudents = STATE.students.length;
    var totalAssignments = STATE.assignments.length;
    var totalSubmissions = STATE.submissions.length;
    var pendingReview = STATE.submissions.filter(function (s) { return s.status === 'submitted'; }).length;

    return '<div class="stat-grid">' +
      statHTML(totalStudents, '학생 수') +
      statHTML(totalAssignments, '숙제 수') +
      statHTML(totalSubmissions, '총 제출') +
      statHTML(pendingReview, '채점 대기') +
    '</div>' +
    '<div class="page-section">' +
      '<div class="page-section-title">최근 제출물</div>' +
      renderRecentSubmissions() +
    '</div>';
  }

  function statHTML(value, label) {
    return '<div class="card stat-card"><div class="stat-value">' + value + '</div><div class="stat-label">' + label + '</div></div>';
  }

  function renderRecentSubmissions() {
    var recent = STATE.submissions
      .filter(function (s) { return s.status === 'submitted'; })
      .sort(function (a, b) { return new Date(b.submittedAt) - new Date(a.submittedAt); })
      .slice(0, 5);

    if (recent.length === 0) return UI.emptyHTML('\u2705', '채점 대기 중인 제출물이 없습니다.');

    var html = '<div class="assignment-list">';
    recent.forEach(function (s) {
      var a = STATE.assignments.find(function (x) { return x.id === s.assignmentId; });
      html += '<div class="card assignment-card" onclick="TeacherUI.reviewSubmission(\'' + s.id + '\')">' +
        '<div class="assignment-icon worksheet">\uD83D\uDCE5</div>' +
        '<div class="assignment-info">' +
          '<div class="assignment-title">' + s.studentName + '</div>' +
          '<div class="assignment-due">' + (a ? a.title : '') + ' \u00B7 ' + UI.formatDate(s.submittedAt) + '</div>' +
        '</div>' +
        UI.badgeHTML(s.status) +
      '</div>';
    });
    html += '</div>';
    return html;
  }

  // --- Assignments Tab ---
  function renderAssignmentsTab() {
    var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">' +
      '<div class="page-section-title" style="margin:0">숙제 목록</div>' +
      '<button class="btn btn-primary" onclick="TeacherUI.showCreateForm()">+ 새 숙제</button>' +
    '</div>';

    if (STATE.assignments.length === 0) {
      return html + UI.emptyHTML('\uD83D\uDCDD', '아직 만든 숙제가 없어요. "새 숙제"를 눌러 만들어보세요.');
    }

    html += '<div class="assignment-list">';
    STATE.assignments.forEach(function (a) {
      var subCount = STATE.submissions.filter(function (s) { return s.assignmentId === a.id; }).length;
      var typeIcon = a.type === 'quiz' ? '\uD83D\uDCA1' : '\uD83D\uDCC4';
      var typeClass = a.type === 'quiz' ? 'quiz' : 'worksheet';

      html += '<div class="card assignment-card">' +
        '<div class="assignment-icon ' + typeClass + '">' + typeIcon + '</div>' +
        '<div class="assignment-info">' +
          '<div class="assignment-title">' + a.title + '</div>' +
          '<div class="assignment-due">' + UI.formatDate(a.dueDate) + ' \u00B7 제출 ' + subCount + '/' + STATE.students.length + '</div>' +
        '</div>' +
        '<button class="btn btn-ghost" onclick="event.stopPropagation();TeacherUI.deleteAssignment(\'' + a.id + '\')" title="삭제">\uD83D\uDDD1</button>' +
      '</div>';
    });
    html += '</div>';
    return html;
  }

  // --- Create Assignment Form ---
  function showCreateForm() {
    STATE.teacherTab = 'create';
    var header = UI.headerHTML('새 숙제 만들기', { back: '#teacher' });

    var content = '<div class="page">' +
      '<div class="form-group">' +
        '<label class="form-label">반 선택</label>' +
        '<select class="form-input" id="assign-class">' +
        STATE.classes.map(function (c) {
          return '<option value="' + c.classCode + '">' + c.className + ' (' + c.classCode + ')</option>';
        }).join('') +
        '</select>' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="form-label">숙제 제목</label>' +
        '<input class="form-input" id="assign-title" placeholder="예: Unit 3 단어 외우기">' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="form-label">숙제 유형</label>' +
        '<select class="form-input" id="assign-type" onchange="TeacherUI.toggleAssignType()">' +
          '<option value="worksheet">워크시트 (PDF 다운 + 사진 제출)</option>' +
          '<option value="quiz">온라인 퀴즈</option>' +
        '</select>' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="form-label">설명 (선택)</label>' +
        '<textarea class="form-input" id="assign-desc" rows="3" placeholder="학생에게 보여줄 안내 메시지"></textarea>' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="form-label">마감일</label>' +
        '<input type="date" class="form-input" id="assign-due">' +
      '</div>' +

      // Worksheet: PDF upload
      '<div id="worksheet-section">' +
        '<div class="form-group">' +
          '<label class="form-label">워크시트 PDF 파일</label>' +
          '<input type="file" id="assign-pdf" accept=".pdf" class="form-input">' +
        '</div>' +
      '</div>' +

      // Quiz: builder
      '<div id="quiz-section" style="display:none">' +
        '<div class="form-group">' +
          '<div class="page-section-title">퀴즈 문제</div>' +
          '<div id="quiz-builder"></div>' +
          '<button class="btn btn-secondary" onclick="TeacherUI.addQuizQuestion()" style="margin-top:8px">+ 문제 추가</button>' +
        '</div>' +
      '</div>' +

      '<button class="btn btn-primary btn-lg" onclick="TeacherUI.submitAssignment()" style="margin-top:16px">숙제 등록</button>' +
    '</div>';

    UI.render(header + content);
    TeacherUI.addQuizQuestion(); // add first question placeholder
  }

  function toggleAssignType() {
    var type = document.getElementById('assign-type').value;
    document.getElementById('worksheet-section').style.display = type === 'worksheet' ? 'block' : 'none';
    document.getElementById('quiz-section').style.display = type === 'quiz' ? 'block' : 'none';
  }

  // --- Quiz Builder ---
  var quizQuestions = [];

  function addQuizQuestion() {
    var index = quizQuestions.length;
    quizQuestions.push({ question: '', options: ['', '', '', ''], correctIndex: 0 });
    renderQuizBuilder();
  }

  function renderQuizBuilder() {
    var container = document.getElementById('quiz-builder');
    if (!container) return;

    var html = '';
    quizQuestions.forEach(function (q, i) {
      html += '<div class="card" style="margin-bottom:10px;padding:14px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<strong>문제 ' + (i + 1) + '</strong>' +
          (quizQuestions.length > 1 ? '<button class="btn btn-ghost" onclick="TeacherUI.removeQuizQuestion(' + i + ')" style="font-size:0.8rem;color:var(--danger)">\uC0AD\uC81C</button>' : '') +
        '</div>' +
        '<input class="form-input" placeholder="문제를 입력하세요" value="' + escapeAttr(q.question) + '" ' +
          'oninput="TeacherUI.updateQuizQuestion(' + i + ',\'question\',this.value)" style="margin-bottom:8px">';

      q.options.forEach(function (opt, j) {
        html += '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">' +
          '<input type="radio" name="correct-' + i + '" ' + (q.correctIndex === j ? 'checked' : '') +
            ' onchange="TeacherUI.updateQuizQuestion(' + i + ',\'correctIndex\',' + j + ')">' +
          '<input class="form-input" placeholder="보기 ' + (j + 1) + '" value="' + escapeAttr(opt) + '" ' +
            'oninput="TeacherUI.updateQuizOption(' + i + ',' + j + ',this.value)" style="flex:1">' +
        '</div>';
      });

      html += '</div>';
    });
    container.innerHTML = html;
  }

  function updateQuizQuestion(index, key, value) {
    quizQuestions[index][key] = value;
  }

  function updateQuizOption(qIndex, optIndex, value) {
    quizQuestions[qIndex].options[optIndex] = value;
  }

  function removeQuizQuestion(index) {
    quizQuestions.splice(index, 1);
    renderQuizBuilder();
  }

  function escapeAttr(str) {
    return (str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  // --- Submit Assignment ---
  async function submitAssignment() {
    var classCode = document.getElementById('assign-class')?.value || STATE.classCode;
    var title = document.getElementById('assign-title').value.trim();
    var type = document.getElementById('assign-type').value;
    var description = document.getElementById('assign-desc').value.trim();
    var dueDate = document.getElementById('assign-due').value;

    if (!title) { UI.showToast('숙제 제목을 입력해주세요.', 'warning'); return; }
    if (!dueDate) { UI.showToast('마감일을 선택해주세요.', 'warning'); return; }

    UI.showLoading();
    try {
      var pdfDriveId = null;
      var quizData = null;

      if (type === 'worksheet') {
        var pdfInput = document.getElementById('assign-pdf');
        if (pdfInput && pdfInput.files[0]) {
          var reader = new FileReader();
          var base64 = await new Promise(function (resolve, reject) {
            reader.onload = function (e) { resolve(e.target.result); };
            reader.onerror = reject;
            reader.readAsDataURL(pdfInput.files[0]);
          });
          var uploadResult = await API.uploadPdf(base64, pdfInput.files[0].name);
          if (uploadResult.error) throw new Error(uploadResult.error);
          pdfDriveId = uploadResult.driveId;
        }
      } else if (type === 'quiz') {
        var valid = quizQuestions.every(function (q) {
          return q.question.trim() && q.options.every(function (o) { return o.trim(); });
        });
        if (!valid) {
          UI.showToast('모든 퀴즈 문제와 보기를 입력해주세요.', 'warning');
          UI.hideLoading();
          return;
        }
        quizData = JSON.stringify(quizQuestions);
      }

      var result = await API.createAssignment({
        classCode: classCode,
        title: title,
        type: type,
        description: description,
        dueDate: dueDate,
        pdfDriveId: pdfDriveId,
        quizData: quizData,
      });

      if (result.error) throw new Error(result.error);

      UI.showToast('숙제가 등록되었습니다!', 'success');
      quizQuestions = [];
      await loadTeacherData();
      STATE.teacherTab = 'assignments';
      renderDashboard();
    } catch (err) {
      UI.showToast('등록 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  async function deleteAssignment(id) {
    var ok = await UI.showConfirm('숙제 삭제', '이 숙제를 삭제하시겠습니까? 학생 제출물도 함께 삭제됩니다.');
    if (!ok) return;

    UI.showLoading();
    try {
      var result = await API.deleteAssignment(id);
      if (result.error) throw new Error(result.error);
      UI.showToast('삭제되었습니다.', 'success');
      await loadTeacherData();
      renderDashboard();
    } catch (err) {
      UI.showToast('삭제 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  // --- Review Tab ---
  function renderReviewTab() {
    var submitted = STATE.submissions.filter(function (s) { return s.status === 'submitted' || s.status === 'graded'; });

    if (submitted.length === 0) {
      return UI.emptyHTML('\uD83D\uDCEC', '아직 제출된 숙제가 없습니다.');
    }

    var html = '<div class="submission-grid">';
    submitted.forEach(function (s) {
      var a = STATE.assignments.find(function (x) { return x.id === s.assignmentId; });
      html += '<div class="card submission-card" onclick="TeacherUI.reviewSubmission(\'' + s.id + '\')">' +
        '<div class="submission-student">' + s.studentName + '</div>' +
        '<div class="submission-time">' + (a ? a.title : '') + ' \u00B7 ' + UI.formatDate(s.submittedAt) + '</div>';

      if (s.photoDriveId) {
        html += '<img class="submission-photo" src="' + API.getFileUrl(s.photoDriveId) + '" alt="제출 사진">';
      }
      if (s.score != null) {
        html += '<div style="margin-top:6px;font-weight:700;color:var(--primary)">' + s.score + '점</div>';
      }

      html += '<div style="margin-top:8px">' + UI.badgeHTML(s.status) + '</div>' +
      '</div>';
    });
    html += '</div>';
    return html;
  }

  // --- Review Single Submission ---
  function reviewSubmission(subId) {
    var sub = STATE.submissions.find(function (s) { return s.id === subId; });
    if (!sub) return;

    var a = STATE.assignments.find(function (x) { return x.id === sub.assignmentId; });

    var header = UI.headerHTML('채점', { back: '#teacher' });

    var content = '<div class="page">' +
      '<div class="card" style="margin-bottom:16px">' +
        '<div style="font-weight:700;font-size:1.1rem;margin-bottom:4px">' + sub.studentName + '</div>' +
        '<div style="font-size:0.85rem;color:var(--text-secondary)">' + (a ? a.title : '') + ' \u00B7 ' + UI.formatDate(sub.submittedAt) + '</div>' +
        UI.badgeHTML(sub.status) +
      '</div>';

    if (sub.photoDriveId) {
      content += '<div class="card" style="margin-bottom:16px;padding:8px">' +
        '<img src="' + API.getFileUrl(sub.photoDriveId) + '" alt="제출 사진" style="width:100%;border-radius:var(--radius)">' +
      '</div>';
    }

    if (sub.quizAnswers) {
      try {
        var answers = JSON.parse(sub.quizAnswers);
        content += '<div class="card" style="margin-bottom:16px">' +
          '<div style="font-weight:700;margin-bottom:8px">퀴즈 답안</div>' +
          '<pre style="font-size:0.85rem;overflow-x:auto">' + JSON.stringify(answers, null, 2) + '</pre>' +
        '</div>';
      } catch (e) { /* ignore */ }
    }

    content += '<div class="form-group">' +
      '<label class="form-label">점수</label>' +
      '<input type="number" class="form-input" id="grade-score" min="0" max="100" value="' + (sub.score != null ? sub.score : '') + '" placeholder="0~100">' +
    '</div>' +
    '<div class="form-group">' +
      '<label class="form-label">코멘트</label>' +
      '<textarea class="form-input" id="grade-comment" rows="3" placeholder="학생에게 보낼 메시지">' + (sub.teacherComment || '') + '</textarea>' +
    '</div>' +
    '<button class="btn btn-success btn-lg" onclick="TeacherUI.submitGrade(\'' + subId + '\')">채점 저장</button>' +
    '</div>';

    UI.render(header + content);
  }

  async function submitGrade(subId) {
    var score = parseInt(document.getElementById('grade-score').value, 10);
    var comment = document.getElementById('grade-comment').value.trim();

    if (isNaN(score) || score < 0 || score > 100) {
      UI.showToast('점수를 0~100 사이로 입력해주세요.', 'warning');
      return;
    }

    UI.showLoading();
    try {
      var result = await API.gradeSubmission(subId, score, comment);
      if (result.error) throw new Error(result.error);
      UI.showToast('채점이 저장되었습니다!', 'success');
      await loadTeacherData();
      STATE.teacherTab = 'review';
      renderDashboard();
    } catch (err) {
      UI.showToast('저장 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  // --- Students Tab ---
  function renderStudentsTab() {
    var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">' +
      '<div class="page-section-title" style="margin:0">학생 관리</div>' +
      '<button class="btn btn-primary" onclick="TeacherUI.showAddStudentForm()">+ 학생 추가</button>' +
    '</div>';

    // Class selector
    if (STATE.classes.length > 0) {
      html += '<div class="form-group">' +
        '<select class="form-input" id="student-class-filter" onchange="TeacherUI.filterStudentsByClass(this.value)">' +
        STATE.classes.map(function (c) {
          return '<option value="' + c.classCode + '"' + (STATE.classCode === c.classCode ? ' selected' : '') + '>' +
            c.className + ' (' + c.classCode + ')</option>';
        }).join('') +
        '</select>' +
      '</div>';
    }

    if (STATE.students.length === 0) {
      return html + UI.emptyHTML('\uD83D\uDC66\uD83D\uDC67', '아직 등록된 학생이 없어요.');
    }

    html += '<div class="student-list">';
    STATE.students.forEach(function (s) {
      html += '<div class="student-row">' +
        '<div><div class="student-name">' + s.name + '</div>' +
          '<div class="student-pin">PIN: ' + s.pin + '</div></div>' +
        '<div style="display:flex;gap:4px">' +
          '<button class="btn btn-ghost" onclick="TeacherUI.deleteStudentConfirm(\'' + s.id + '\',\'' + escapeAttr(s.name) + '\')" title="삭제" style="color:var(--danger)">\uD83D\uDDD1</button>' +
        '</div>' +
      '</div>';
    });
    html += '</div>';
    return html;
  }

  function showAddStudentForm() {
    var name = prompt('학생 이름을 입력하세요:');
    if (!name || !name.trim()) return;
    var pin = prompt('4자리 PIN을 정해주세요 (예: 1234):');
    if (!pin || pin.length !== 4 || isNaN(pin)) {
      UI.showToast('PIN은 4자리 숫자여야 합니다.', 'warning');
      return;
    }
    addStudent(STATE.classCode || STATE.classes[0]?.classCode, name.trim(), pin);
  }

  async function addStudent(classCode, name, pin) {
    UI.showLoading();
    try {
      var result = await API.addStudent(classCode, name, pin);
      if (result.error) throw new Error(result.error);
      UI.showToast(name + '이(가) 추가되었습니다!', 'success');
      await loadTeacherData();
      renderDashboard();
    } catch (err) {
      UI.showToast('추가 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  async function deleteStudentConfirm(id, name) {
    var ok = await UI.showConfirm('학생 삭제', name + '을(를) 삭제하시겠습니까?');
    if (!ok) return;
    UI.showLoading();
    try {
      await API.deleteStudent(id);
      UI.showToast('삭제되었습니다.', 'success');
      await loadTeacherData();
      renderDashboard();
    } catch (err) {
      UI.showToast('삭제 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  async function filterStudentsByClass(classCode) {
    STATE.classCode = classCode;
    UI.showLoading();
    try {
      var result = await API.getStudentsByClass(classCode);
      STATE.students = result.students || [];
      renderDashboard();
    } catch (err) {
      UI.showToast('학생 목록 로드 실패', 'error');
    } finally {
      UI.hideLoading();
    }
  }

  // --- Data loading ---
  async function loadTeacherData() {
    try {
      var classRes = await API.getClasses();
      STATE.classes = classRes.classes || [];

      if (STATE.classes.length > 0) {
        var classCode = STATE.classCode || STATE.classes[0].classCode;
        STATE.classCode = classCode;

        var [studRes, assignRes] = await Promise.all([
          API.getStudentsByClass(classCode),
          API.getAssignments(classCode),
        ]);
        STATE.students = studRes.students || [];
        STATE.assignments = assignRes.assignments || [];

        // Load all submissions for all assignments
        var allSubs = [];
        for (var i = 0; i < STATE.assignments.length; i++) {
          var subRes = await API.getSubmissions(STATE.assignments[i].id);
          allSubs = allSubs.concat(subRes.submissions || []);
        }
        STATE.submissions = allSubs;
      }
    } catch (err) {
      UI.showToast('데이터 로드 실패: ' + err.message, 'error');
    }
  }

  return {
    renderDashboard, switchTab,
    showCreateForm, toggleAssignType, submitAssignment, deleteAssignment,
    addQuizQuestion, updateQuizQuestion, updateQuizOption, removeQuizQuestion,
    reviewSubmission, submitGrade,
    showAddStudentForm, deleteStudentConfirm, filterStudentsByClass,
    loadTeacherData,
  };
})();
