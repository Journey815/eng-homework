/* ============================================================
   영어 숙제함 - ui-common.js
   Shared UI utilities: loading, toast, modal, header
   ============================================================ */

'use strict';

const UI = (() => {
  const app = document.getElementById('app');
  const loadingOverlay = document.getElementById('loading-overlay');
  const toastContainer = document.getElementById('toast-container');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalTitle = document.getElementById('modal-title');
  const modalMessage = document.getElementById('modal-message');
  const modalConfirmBtn = document.getElementById('modal-confirm-btn');
  const modalCancelBtn = document.getElementById('modal-cancel-btn');
  let modalResolve = null;
  let loadingCount = 0;

  // --- Loading ---
  function showLoading() { loadingCount++; loadingOverlay.classList.add('visible'); }
  function hideLoading() { loadingCount = Math.max(0, loadingCount - 1); if (loadingCount === 0) loadingOverlay.classList.remove('visible'); }

  // --- Toast ---
  function showToast(msg, type, duration) {
    type = type || 'info';
    duration = duration || 3500;
    const icons = { success: '\u2713', error: '\u2715', warning: '\u26A0', info: '\u2139' };
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = '<span class="toast-icon">' + (icons[type] || '\u2139') + '</span>' +
      '<span class="toast-msg">' + msg + '</span>' +
      '<button class="toast-close" aria-label="\uB2EB\uAE30">\u2715</button>';
    el.querySelector('.toast-close').addEventListener('click', function () { removeToast(el); });
    toastContainer.appendChild(el);
    setTimeout(function () { removeToast(el); }, duration);
  }

  function removeToast(el) {
    if (!el.parentNode) return;
    el.classList.add('toast-fade-out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
  }

  // --- Modal ---
  function showConfirm(title, message, confirmText, dangerConfirm) {
    confirmText = confirmText || '확인';
    dangerConfirm = dangerConfirm !== false;
    return new Promise(function (resolve) {
      modalTitle.textContent = title;
      modalMessage.textContent = message;
      modalConfirmBtn.textContent = confirmText;
      modalConfirmBtn.className = 'btn ' + (dangerConfirm ? 'btn-danger' : 'btn-primary');
      modalResolve = resolve;
      modalBackdrop.classList.add('visible');
      modalConfirmBtn.focus();
    });
  }

  modalConfirmBtn.addEventListener('click', function () { modalBackdrop.classList.remove('visible'); if (modalResolve) { modalResolve(true); modalResolve = null; } });
  modalCancelBtn.addEventListener('click', function () { modalBackdrop.classList.remove('visible'); if (modalResolve) { modalResolve(false); modalResolve = null; } });
  modalBackdrop.addEventListener('click', function (e) { if (e.target === modalBackdrop) { modalBackdrop.classList.remove('visible'); if (modalResolve) { modalResolve(false); modalResolve = null; } } });

  // --- Render to app ---
  function render(html) {
    app.innerHTML = html;
  }

  // --- Header ---
  function headerHTML(title, options) {
    options = options || {};
    var left = '';
    if (options.back) {
      left = '<button class="btn btn-ghost" onclick="location.hash=\'' + options.back + '\'">&larr;</button>';
    }
    var right = '';
    if (options.logout) {
      right = '<button class="btn btn-ghost" onclick="Auth.logout()" style="font-size:0.85rem">로그아웃</button>';
    }
    if (options.rightHTML) {
      right = options.rightHTML;
    }
    return '<div class="header">' +
      '<div style="display:flex;align-items:center;gap:8px">' + left +
        '<div><div class="header-title">' + title + '</div>' +
        (options.subtitle ? '<div class="header-subtitle">' + options.subtitle + '</div>' : '') +
        '</div></div>' +
      '<div class="header-right">' + right + '</div>' +
    '</div>';
  }

  // --- Empty state ---
  function emptyHTML(icon, text) {
    return '<div class="empty-state"><div class="empty-icon">' + icon + '</div><div class="empty-text">' + text + '</div></div>';
  }

  // --- Format date ---
  function formatDate(dateStr) {
    if (!dateStr) return '';
    var d = new Date(dateStr);
    var m = d.getMonth() + 1;
    var day = d.getDate();
    var weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    var w = weekdays[d.getDay()];
    return m + '/' + day + ' (' + w + ')';
  }

  function isOverdue(dateStr) {
    if (!dateStr) return false;
    var due = new Date(dateStr);
    due.setHours(23, 59, 59, 999);
    return new Date() > due;
  }

  // --- Badge ---
  function badgeHTML(status, dueDate) {
    if (status === 'graded') return '<span class="badge badge-graded">채점완료</span>';
    if (status === 'submitted') return '<span class="badge badge-submitted">제출완료</span>';
    if (dueDate && isOverdue(dueDate)) return '<span class="badge badge-overdue">기한초과</span>';
    return '<span class="badge badge-pending">미제출</span>';
  }

  // --- Image compression ---
  function compressImage(file, maxWidth, quality) {
    maxWidth = maxWidth || 1200;
    quality = quality || 0.7;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (e) {
        var img = new Image();
        img.onload = function () {
          var w = img.width;
          var h = img.height;
          if (w > maxWidth) {
            h = Math.round(h * maxWidth / w);
            w = maxWidth;
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var base64 = canvas.toDataURL('image/jpeg', quality);
          resolve(base64);
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  return {
    showLoading, hideLoading,
    showToast, showConfirm,
    render, headerHTML, emptyHTML,
    formatDate, isOverdue, badgeHTML,
    compressImage,
  };
})();
