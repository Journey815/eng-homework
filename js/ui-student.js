/* ============================================================
   영어 숙제함 - ui-student.js
   Student views: homework list, detail, photo upload
   ============================================================ */

'use strict';

const StudentUI = (() => {

  // --- Homework List ---
  function renderList() {
    var header = UI.headerHTML(CONFIG.APP_TITLE, {
      subtitle: STATE.studentName + ' (' + STATE.classCode + ')',
      logout: true,
    });

    var content = '<div class="page">';

    if (STATE.assignments.length === 0) {
      content += UI.emptyHTML('\uD83D\uDCDA', '아직 숙제가 없어요!');
    } else {
      content += '<div class="assignment-list">';
      STATE.assignments.forEach(function (a) {
        var sub = (STATE.submissions || []).find(function (s) { return s.assignmentId === a.id; });
        var status = sub ? sub.status : 'pending';
        var typeIcon = a.type === 'quiz' ? '\uD83D\uDCA1' : '\uD83D\uDCC4';
        var typeClass = a.type === 'quiz' ? 'quiz' : 'worksheet';
        var dueText = UI.formatDate(a.dueDate);
        var isLate = UI.isOverdue(a.dueDate);

        content += '<div class="card assignment-card" onclick="StudentUI.openAssignment(\'' + a.id + '\')">' +
          '<div class="assignment-icon ' + typeClass + '">' + typeIcon + '</div>' +
          '<div class="assignment-info">' +
            '<div class="assignment-title">' + a.title + '</div>' +
            '<div class="assignment-due' + (isLate && status === 'pending' ? ' overdue' : '') + '">' +
              (a.type === 'quiz' ? '온라인 퀴즈' : '워크시트') + ' \u00B7 ' + dueText +
            '</div>' +
          '</div>' +
          UI.badgeHTML(status, a.dueDate) +
        '</div>';
      });
      content += '</div>';
    }

    content += '</div>';
    UI.render(header + content);
  }

  function openAssignment(id) {
    STATE.currentAssignmentId = id;
    location.hash = '#assignment';
  }

  // --- Assignment Detail ---
  function renderDetail() {
    var a = STATE.assignments.find(function (x) { return x.id === STATE.currentAssignmentId; });
    if (!a) {
      location.hash = '#student';
      return;
    }

    var sub = (STATE.submissions || []).find(function (s) { return s.assignmentId === a.id; });
    var status = sub ? sub.status : 'pending';
    var typeIcon = a.type === 'quiz' ? '\uD83D\uDCA1' : '\uD83D\uDCC4';

    var header = UI.headerHTML(a.title, { back: '#student' });

    var content = '<div class="page">';
    content += '<div class="detail-header">' +
      '<div class="detail-icon">' + typeIcon + '</div>' +
      '<div class="detail-title">' + a.title + '</div>' +
      '<div class="detail-due">' + UI.formatDate(a.dueDate) + '까지 ' + UI.badgeHTML(status, a.dueDate) + '</div>' +
    '</div>';

    if (a.description) {
      content += '<div class="detail-description">' + a.description + '</div>';
    }

    content += '<div class="detail-actions">';

    if (a.type === 'worksheet') {
      // PDF download
      if (a.pdfDriveId) {
        content += '<a class="btn btn-primary btn-lg" href="' + API.getFileUrl(a.pdfDriveId) + '" target="_blank">' +
          '\uD83D\uDCC4 워크시트 다운로드</a>';
      }

      // Photo upload
      if (status === 'pending' || status === 'submitted') {
        content += '<div class="form-group" style="margin-top:20px">' +
          '<label class="form-label">완성한 숙제 사진 제출</label>';

        if (sub && sub.photoDriveId) {
          content += '<div class="upload-area has-image" id="upload-area">' +
            '<img class="upload-preview" id="upload-preview" src="' + API.getFileUrl(sub.photoDriveId) + '" alt="제출한 사진">' +
          '</div>' +
          '<p style="font-size:0.8rem;color:var(--text-muted);margin-top:6px;text-align:center">다시 제출하려면 아래 버튼을 눌러주세요</p>';
        } else {
          content += '<div class="upload-area" id="upload-area" onclick="document.getElementById(\'photo-input\').click()">' +
            '<div class="upload-icon">\uD83D\uDCF7</div>' +
            '<div class="upload-text">사진을 찍거나 선택하세요</div>' +
            '<div class="upload-hint">탭하면 카메라가 열려요</div>' +
          '</div>';
        }

        content += '<input type="file" id="photo-input" accept="image/*" capture="camera" style="display:none" onchange="StudentUI.handlePhotoSelect(this)">' +
          '</div>';

        content += '<button class="btn btn-success btn-lg" id="submit-photo-btn" onclick="StudentUI.submitPhoto()" ' +
          'style="display:none">사진 제출하기</button>';
      }

      // Show grade/comment if graded
      if (sub && sub.status === 'graded') {
        content += '<div class="card" style="margin-top:16px;border-color:var(--success)">' +
          '<div style="font-weight:700;color:var(--success);margin-bottom:4px">채점 결과</div>';
        if (sub.score != null) {
          content += '<div style="font-size:1.5rem;font-weight:900;color:var(--primary)">' + sub.score + '점</div>';
        }
        if (sub.teacherComment) {
          content += '<div style="margin-top:8px;font-size:0.9rem;color:var(--text-secondary)">' + sub.teacherComment + '</div>';
        }
        content += '</div>';
      }

    } else if (a.type === 'quiz') {
      if (sub && (sub.status === 'submitted' || sub.status === 'graded')) {
        // Already taken
        content += '<div class="result-card card">' +
          '<div class="result-score">' + (sub.score != null ? sub.score : '-') + '</div>' +
          '<div class="result-label">점</div>' +
          '<div class="result-message">' + (sub.score >= 80 ? '잘했어요! \uD83C\uDF89' : '다음엔 더 잘할 수 있어요! \uD83D\uDCAA') + '</div>' +
        '</div>';
        if (sub.teacherComment) {
          content += '<div class="card" style="margin-top:12px">' +
            '<div style="font-weight:600;font-size:0.85rem;color:var(--text-secondary);margin-bottom:4px">선생님 코멘트</div>' +
            '<div style="font-size:0.95rem">' + sub.teacherComment + '</div>' +
          '</div>';
        }
      } else {
        content += '<button class="btn btn-primary btn-lg" onclick="location.hash=\'#quiz\'">' +
          '\uD83D\uDCA1 퀴즈 시작하기</button>';
      }
    }

    content += '</div></div>';
    UI.render(header + content);
  }

  // --- Photo handling ---
  var pendingPhotoBase64 = null;

  function handlePhotoSelect(input) {
    var file = input.files[0];
    if (!file) return;

    UI.showLoading();
    UI.compressImage(file, 1200, 0.7).then(function (base64) {
      pendingPhotoBase64 = base64;

      var area = document.getElementById('upload-area');
      area.className = 'upload-area has-image';
      area.innerHTML = '<img class="upload-preview" src="' + base64 + '" alt="미리보기">';
      area.onclick = function () { document.getElementById('photo-input').click(); };

      var btn = document.getElementById('submit-photo-btn');
      if (btn) btn.style.display = 'flex';

      UI.hideLoading();
    }).catch(function () {
      UI.hideLoading();
      UI.showToast('사진을 불러올 수 없습니다.', 'error');
    });
  }

  async function submitPhoto() {
    if (!pendingPhotoBase64) {
      UI.showToast('사진을 먼저 선택해주세요.', 'warning');
      return;
    }

    UI.showLoading();
    try {
      var result = await API.uploadPhoto(STATE.currentAssignmentId, STATE.studentId, pendingPhotoBase64);
      if (result.error) throw new Error(result.error);

      UI.showToast('제출 완료!', 'success');
      pendingPhotoBase64 = null;

      // Refresh submissions
      await loadStudentData();
      renderDetail();
    } catch (err) {
      UI.showToast('제출 실패: ' + err.message, 'error');
    } finally {
      UI.hideLoading();
    }
  }

  // --- Data loading ---
  async function loadStudentData() {
    try {
      var [assignRes, subRes] = await Promise.all([
        API.getAssignments(STATE.classCode),
        API.getStudentSubmissions(STATE.studentId),
      ]);
      STATE.assignments = assignRes.assignments || [];
      STATE.submissions = subRes.submissions || [];
    } catch (err) {
      UI.showToast('데이터를 불러올 수 없습니다: ' + err.message, 'error');
    }
  }

  return {
    renderList, renderDetail,
    openAssignment, handlePhotoSelect, submitPhoto,
    loadStudentData,
  };
})();
