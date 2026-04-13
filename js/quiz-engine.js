/* ============================================================
   영어 숙제함 - quiz-engine.js
   Quiz state & scoring (adapted from photo-quiz)
   ============================================================ */

'use strict';

const QuizEngine = (() => {
  let questions = [];
  let answers = {};
  let currentIndex = 0;

  function init(data) {
    questions = data || [];
    answers = {};
    currentIndex = 0;
  }

  function getQuestion(index) {
    return questions[index] || null;
  }

  function getTotalQuestions() {
    return questions.length;
  }

  function getCurrentIndex() {
    return currentIndex;
  }

  function setCurrentIndex(i) {
    if (i >= 0 && i < questions.length) currentIndex = i;
  }

  function selectAnswer(questionIndex, optionIndex) {
    answers[questionIndex] = optionIndex;
  }

  function getAnswer(questionIndex) {
    return answers[questionIndex] !== undefined ? answers[questionIndex] : null;
  }

  function goNext() {
    if (currentIndex < questions.length - 1) {
      currentIndex++;
      return true;
    }
    return false;
  }

  function goPrev() {
    if (currentIndex > 0) {
      currentIndex--;
      return true;
    }
    return false;
  }

  function isLastQuestion() {
    return currentIndex === questions.length - 1;
  }

  function isAllAnswered() {
    for (var i = 0; i < questions.length; i++) {
      if (answers[i] === undefined) return false;
    }
    return true;
  }

  function calculateScore() {
    var correct = 0;
    questions.forEach(function (q, i) {
      if (answers[i] === q.correctIndex) correct++;
    });
    return Math.round((correct / questions.length) * 100);
  }

  function getResults() {
    var results = [];
    questions.forEach(function (q, i) {
      results.push({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex: answers[i] !== undefined ? answers[i] : null,
        isCorrect: answers[i] === q.correctIndex,
      });
    });
    return results;
  }

  function getAnswersForSubmission() {
    return Object.assign({}, answers);
  }

  return {
    init, getQuestion, getTotalQuestions,
    getCurrentIndex, setCurrentIndex,
    selectAnswer, getAnswer,
    goNext, goPrev, isLastQuestion, isAllAnswered,
    calculateScore, getResults, getAnswersForSubmission,
  };
})();
