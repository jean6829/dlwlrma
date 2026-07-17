# dlwlrma

유선우의 개인 소개 사이트입니다. Firebase Hosting과 Firestore를 사용합니다.

## 주요 기능

- 반응형 개인 소개 페이지
- Firestore 기반 방명록
- Google 관리자 로그인 및 관리자 전용 댓글 삭제
- 관리자 전용 오늘의 기록 작성·수정·삭제
- 기록과 방명록 수에 따라 자라는 인터랙티브 성장 나무

## Firebase 배포

```bash
firebase login
firebase use dlwlrma-46cf0
firebase deploy --only firestore:rules,hosting
```

배포 주소: <https://dlwlrma-46cf0.web.app>
