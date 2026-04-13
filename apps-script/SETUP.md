# Google Apps Script 설정 가이드

## 1단계: Google Sheets 만들기

1. [Google Sheets](https://sheets.google.com)에서 새 스프레드시트 생성
2. 이름: `영어숙제함_DB`
3. 아래 5개 시트 만들기 (하단 탭에서 시트 추가):

### config 시트
| key | value |
|-----|-------|
| teacherPassword | (원하는 비밀번호) |
| appTitle | 영어 숙제함 |

### classes 시트
| classCode | className | createdAt |
|-----------|-----------|-----------|

### students 시트
| id | classCode | name | pin | isActive |
|----|-----------|------|-----|----------|

### assignments 시트
| id | classCode | title | type | description | dueDate | createdAt | pdfDriveId | quizData |
|----|-----------|-------|------|-------------|---------|-----------|------------|----------|

### submissions 시트
| id | assignmentId | studentId | studentName | classCode | type | status | submittedAt | photoDriveId | quizAnswers | score | teacherComment | reviewedAt |
|----|-------------|-----------|-------------|-----------|------|--------|-------------|-------------|-------------|-------|----------------|------------|

> 각 시트의 1행에 위 헤더를 정확히 입력하세요.

## 2단계: Apps Script 배포

1. 스프레드시트에서 **확장 프로그램 > Apps Script** 클릭
2. 기본 `Code.gs` 파일의 내용을 이 폴더의 `Code.gs`로 교체
3. **배포 > 새 배포** 클릭
4. 유형: **웹 앱** 선택
5. 설정:
   - 설명: `영어숙제함 API`
   - 실행 사용자: **나 (본인 계정)**
   - 액세스 권한: **모든 사용자**
6. **배포** 클릭 → 웹 앱 URL 복사

## 3단계: 프론트엔드 연결

`eng-homework/js/state.js` 파일에서 API_URL을 설정:

```javascript
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/여기에-배포ID/exec',
  APP_TITLE: '영어 숙제함',
};
```

## 4단계: 테스트 데이터 입력

### classes 시트에 반 추가
| classCode | className | createdAt |
|-----------|-----------|-----------|
| ENG-3A | 3학년 A반 | 2026-04-13 |

### students 시트에 학생 추가
| id | classCode | name | pin | isActive |
|----|-----------|------|-----|----------|
| (아무 텍스트) | ENG-3A | 김민준 | 1234 | TRUE |
| (아무 텍스트) | ENG-3A | 이서연 | 5678 | TRUE |

> id는 아무 고유 문자열이면 됩니다. 앱에서 학생을 추가하면 자동 UUID가 생성됩니다.

## 5단계: 확인

1. 로컬에서 `python3 -m http.server 8080` 실행
2. 브라우저에서 `http://localhost:8080` 접속
3. 선생님 비밀번호로 로그인 → 반 목록 확인
4. 학생 로그인 → 반코드 입력 → 이름 선택 → PIN 입력

## 코드 수정 후 재배포

Apps Script 코드를 수정하면:
1. Apps Script 에디터에서 **배포 > 배포 관리**
2. 기존 배포 옆 연필 아이콘 → **새 버전** → **배포**

> 배포 URL은 변경되지 않습니다.

## 문제 해결

- **CORS 오류**: `Content-Type: text/plain`으로 POST (JSON 아님)
- **권한 오류**: 배포 시 "모든 사용자" 액세스 확인
- **데이터가 안 보임**: 시트 헤더 철자 확인 (대소문자 정확히)
- **파일 업로드 실패**: Google Drive 용량 확인 (15GB 무료)
