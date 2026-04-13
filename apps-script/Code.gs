/**
 * 영어 숙제함 — Google Apps Script Backend
 *
 * Sheets:
 *   config      : key | value
 *   classes     : classCode | className | createdAt
 *   students    : id | classCode | name | pin | isActive
 *   assignments : id | classCode | title | type | description | dueDate | createdAt | pdfDriveId | quizData
 *   submissions : id | assignmentId | studentId | studentName | classCode | type | status | submittedAt | photoDriveId | quizAnswers | score | teacherComment | reviewedAt
 */

// ─────────────────────────────────────────
// Constants
// ─────────────────────────────────────────

var SHEET_CONFIG      = 'config';
var SHEET_CLASSES     = 'classes';
var SHEET_STUDENTS    = 'students';
var SHEET_ASSIGNMENTS = 'assignments';
var SHEET_SUBMISSIONS = 'submissions';

// Google Drive folder name for uploaded files
var DRIVE_FOLDER_NAME = '영어숙제함_파일';

// ─────────────────────────────────────────
// Entry Point: GET
// ─────────────────────────────────────────

function doGet(e) {
  try {
    var action = e.parameter.action;

    if (action === 'verifyTeacherPassword') return jsonResponse(verifyTeacherPassword(e.parameter.password));
    if (action === 'getClasses')            return jsonResponse(getClasses());
    if (action === 'getStudents')           return jsonResponse(getStudents(e.parameter.classCode));
    if (action === 'verifyStudentPin')      return jsonResponse(verifyStudentPin(e.parameter.studentId, e.parameter.pin));
    if (action === 'getAssignments')        return jsonResponse(getAssignments(e.parameter.classCode));
    if (action === 'getSubmissions')        return jsonResponse(getSubmissions(e.parameter.assignmentId));
    if (action === 'getStudentSubmissions') return jsonResponse(getStudentSubmissions(e.parameter.studentId));
    if (action === 'getFile')              return serveFile(e.parameter.driveId);

    return jsonResponse({ error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

// ─────────────────────────────────────────
// Entry Point: POST
// ─────────────────────────────────────────

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var action = body.action;

    if (action === 'addClass')          return jsonResponse(addClass(body));
    if (action === 'addStudent')        return jsonResponse(addStudent(body));
    if (action === 'updateStudent')     return jsonResponse(updateStudent(body));
    if (action === 'deleteStudent')     return jsonResponse(deleteStudent(body.id));
    if (action === 'createAssignment')  return jsonResponse(createAssignment(body));
    if (action === 'deleteAssignment')  return jsonResponse(deleteAssignment(body.id));
    if (action === 'uploadPdf')         return jsonResponse(uploadPdf(body));
    if (action === 'submitPhoto')       return jsonResponse(submitPhoto(body));
    if (action === 'submitQuiz')        return jsonResponse(submitQuiz(body));
    if (action === 'gradeSubmission')   return jsonResponse(gradeSubmission(body));

    return jsonResponse({ error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

// ─────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

function getAllRows(sheetName) {
  var sheet = getSheet(sheetName);
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; // header only
  var headers = data[0];
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = data[i][j];
    }
    rows.push(obj);
  }
  return rows;
}

function uuid() {
  return Utilities.getUuid();
}

function now() {
  return new Date().toISOString();
}

function getOrCreateFolder() {
  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

// ─────────────────────────────────────────
// Config / Auth
// ─────────────────────────────────────────

function verifyTeacherPassword(password) {
  var rows = getAllRows(SHEET_CONFIG);
  var pwRow = rows.find(function(r) { return r.key === 'teacherPassword'; });
  if (!pwRow) return { verified: false, error: 'teacherPassword not set in config sheet' };
  return { verified: pwRow.value === password };
}

// ─────────────────────────────────────────
// Classes
// ─────────────────────────────────────────

function getClasses() {
  return { classes: getAllRows(SHEET_CLASSES) };
}

function addClass(body) {
  var sheet = getSheet(SHEET_CLASSES);
  sheet.appendRow([body.classCode, body.className, now()]);
  return { success: true };
}

// ─────────────────────────────────────────
// Students
// ─────────────────────────────────────────

function getStudents(classCode) {
  var all = getAllRows(SHEET_STUDENTS);
  var filtered = all.filter(function(s) { return s.classCode === classCode && s.isActive !== false; });
  return { students: filtered };
}

function verifyStudentPin(studentId, pin) {
  var all = getAllRows(SHEET_STUDENTS);
  var student = all.find(function(s) { return s.id === studentId; });
  if (!student) return { verified: false };
  return { verified: String(student.pin) === String(pin), name: student.name };
}

function addStudent(body) {
  var sheet = getSheet(SHEET_STUDENTS);
  var id = uuid();
  sheet.appendRow([id, body.classCode, body.name, body.pin, true]);
  return { success: true, id: id };
}

function updateStudent(body) {
  var sheet = getSheet(SHEET_STUDENTS);
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var idCol = headers.indexOf('id');

  for (var i = 1; i < data.length; i++) {
    if (data[i][idCol] === body.id) {
      if (body.name !== undefined)     sheet.getRange(i + 1, headers.indexOf('name') + 1).setValue(body.name);
      if (body.pin !== undefined)      sheet.getRange(i + 1, headers.indexOf('pin') + 1).setValue(body.pin);
      if (body.isActive !== undefined) sheet.getRange(i + 1, headers.indexOf('isActive') + 1).setValue(body.isActive);
      return { success: true };
    }
  }
  return { error: 'Student not found' };
}

function deleteStudent(id) {
  var sheet = getSheet(SHEET_STUDENTS);
  var data = sheet.getDataRange().getValues();
  var idCol = data[0].indexOf('id');

  for (var i = 1; i < data.length; i++) {
    if (data[i][idCol] === id) {
      sheet.deleteRow(i + 1);
      return { success: true };
    }
  }
  return { error: 'Student not found' };
}

// ─────────────────────────────────────────
// Assignments
// ─────────────────────────────────────────

function getAssignments(classCode) {
  var all = getAllRows(SHEET_ASSIGNMENTS);
  var filtered = all.filter(function(a) { return a.classCode === classCode; });
  // Sort by dueDate desc
  filtered.sort(function(a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  return { assignments: filtered };
}

function createAssignment(body) {
  var sheet = getSheet(SHEET_ASSIGNMENTS);
  var id = uuid();
  sheet.appendRow([
    id,
    body.classCode,
    body.title,
    body.type,
    body.description || '',
    body.dueDate || '',
    now(),
    body.pdfDriveId || '',
    body.quizData || '',
  ]);
  return { success: true, id: id };
}

function deleteAssignment(id) {
  // Delete assignment row
  var sheet = getSheet(SHEET_ASSIGNMENTS);
  var data = sheet.getDataRange().getValues();
  var idCol = data[0].indexOf('id');

  for (var i = 1; i < data.length; i++) {
    if (data[i][idCol] === id) {
      sheet.deleteRow(i + 1);
      break;
    }
  }

  // Also delete related submissions
  var subSheet = getSheet(SHEET_SUBMISSIONS);
  if (subSheet) {
    var subData = subSheet.getDataRange().getValues();
    var assignCol = subData[0].indexOf('assignmentId');
    for (var j = subData.length - 1; j >= 1; j--) {
      if (subData[j][assignCol] === id) {
        subSheet.deleteRow(j + 1);
      }
    }
  }

  return { success: true };
}

// ─────────────────────────────────────────
// File Upload (PDF & Photos)
// ─────────────────────────────────────────

function uploadPdf(body) {
  var folder = getOrCreateFolder();
  var base64 = body.base64Data.split(',')[1] || body.base64Data;
  var decoded = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(decoded, 'application/pdf', body.fileName || 'worksheet.pdf');
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { success: true, driveId: file.getId() };
}

function submitPhoto(body) {
  var folder = getOrCreateFolder();
  var base64 = body.base64Data.split(',')[1] || body.base64Data;
  var decoded = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(decoded, 'image/jpeg', 'photo_' + now().replace(/[:.]/g, '-') + '.jpg');
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var photoDriveId = file.getId();

  // Find student name
  var students = getAllRows(SHEET_STUDENTS);
  var student = students.find(function(s) { return s.id === body.studentId; });
  var studentName = student ? student.name : '';

  // Find assignment
  var assignments = getAllRows(SHEET_ASSIGNMENTS);
  var assignment = assignments.find(function(a) { return a.id === body.assignmentId; });
  var classCode = assignment ? assignment.classCode : '';

  // Check existing submission
  var subSheet = getSheet(SHEET_SUBMISSIONS);
  var subData = subSheet.getDataRange().getValues();
  var headers = subData[0];
  var assignCol = headers.indexOf('assignmentId');
  var studCol = headers.indexOf('studentId');

  for (var i = 1; i < subData.length; i++) {
    if (subData[i][assignCol] === body.assignmentId && subData[i][studCol] === body.studentId) {
      // Update existing
      subSheet.getRange(i + 1, headers.indexOf('photoDriveId') + 1).setValue(photoDriveId);
      subSheet.getRange(i + 1, headers.indexOf('status') + 1).setValue('submitted');
      subSheet.getRange(i + 1, headers.indexOf('submittedAt') + 1).setValue(now());
      return { success: true, photoDriveId: photoDriveId };
    }
  }

  // New submission
  var id = uuid();
  subSheet.appendRow([
    id, body.assignmentId, body.studentId, studentName, classCode,
    'worksheet', 'submitted', now(), photoDriveId, '', '', '', ''
  ]);

  return { success: true, photoDriveId: photoDriveId };
}

// ─────────────────────────────────────────
// Quiz Submission
// ─────────────────────────────────────────

function submitQuiz(body) {
  var students = getAllRows(SHEET_STUDENTS);
  var student = students.find(function(s) { return s.id === body.studentId; });
  var studentName = student ? student.name : '';

  var assignments = getAllRows(SHEET_ASSIGNMENTS);
  var assignment = assignments.find(function(a) { return a.id === body.assignmentId; });
  var classCode = assignment ? assignment.classCode : '';

  // Auto-score
  var score = 0;
  if (assignment && assignment.quizData) {
    try {
      var questions = JSON.parse(assignment.quizData);
      var answers = JSON.parse(body.answers);
      var correct = 0;
      questions.forEach(function(q, i) {
        if (answers[i] === q.correctIndex) correct++;
      });
      score = Math.round((correct / questions.length) * 100);
    } catch (e) {
      score = 0;
    }
  }

  // Check existing
  var subSheet = getSheet(SHEET_SUBMISSIONS);
  var subData = subSheet.getDataRange().getValues();
  var headers = subData[0];
  var assignCol = headers.indexOf('assignmentId');
  var studCol = headers.indexOf('studentId');

  for (var i = 1; i < subData.length; i++) {
    if (subData[i][assignCol] === body.assignmentId && subData[i][studCol] === body.studentId) {
      // Update
      subSheet.getRange(i + 1, headers.indexOf('quizAnswers') + 1).setValue(body.answers);
      subSheet.getRange(i + 1, headers.indexOf('score') + 1).setValue(score);
      subSheet.getRange(i + 1, headers.indexOf('status') + 1).setValue('submitted');
      subSheet.getRange(i + 1, headers.indexOf('submittedAt') + 1).setValue(now());
      return { success: true, score: score };
    }
  }

  // New
  var id = uuid();
  subSheet.appendRow([
    id, body.assignmentId, body.studentId, studentName, classCode,
    'quiz', 'submitted', now(), '', body.answers, score, '', ''
  ]);

  return { success: true, score: score };
}

// ─────────────────────────────────────────
// Submissions
// ─────────────────────────────────────────

function getSubmissions(assignmentId) {
  var all = getAllRows(SHEET_SUBMISSIONS);
  var filtered = all.filter(function(s) { return s.assignmentId === assignmentId; });
  return { submissions: filtered };
}

function getStudentSubmissions(studentId) {
  var all = getAllRows(SHEET_SUBMISSIONS);
  var filtered = all.filter(function(s) { return s.studentId === studentId; });
  return { submissions: filtered };
}

function gradeSubmission(body) {
  var sheet = getSheet(SHEET_SUBMISSIONS);
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var idCol = headers.indexOf('id');

  for (var i = 1; i < data.length; i++) {
    if (data[i][idCol] === body.submissionId) {
      sheet.getRange(i + 1, headers.indexOf('score') + 1).setValue(body.score);
      sheet.getRange(i + 1, headers.indexOf('teacherComment') + 1).setValue(body.comment || '');
      sheet.getRange(i + 1, headers.indexOf('status') + 1).setValue('graded');
      sheet.getRange(i + 1, headers.indexOf('reviewedAt') + 1).setValue(now());
      return { success: true };
    }
  }
  return { error: 'Submission not found' };
}

// ─────────────────────────────────────────
// Serve File from Drive
// ─────────────────────────────────────────

function serveFile(driveId) {
  try {
    var file = DriveApp.getFileById(driveId);
    var blob = file.getBlob();
    var base64 = Utilities.base64Encode(blob.getBytes());
    var mimeType = blob.getContentType();
    return ContentService
      .createTextOutput(JSON.stringify({ data: 'data:' + mimeType + ';base64,' + base64 }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonResponse({ error: 'File not found: ' + err.message });
  }
}
