# 펫수첩 · Google Play 출시 준비 메모 (v1.0.0)

> 현재 상태: **웹앱(PWA) 배포 완료 — Google Play에는 아직 제출하지 않음.**
> Play Console 계정 ID `8672577250859504922`는 계정 신원 확인·전화번호 인증 대기 중입니다.
> 인증이 끝나면 아래 순서대로 진행하면 됩니다.

## 1. 이미 준비되어 있는 것

| 항목 | 상태 | 위치 |
|---|---|---|
| 독립 웹앱 (가입·로그인 없음) | ✅ 라이브 | https://sys771215.github.io/pet-notebook/ |
| 개인정보 처리방침 URL | ✅ 라이브 | https://sys771215.github.io/pet-notebook/privacy.html |
| 웹 앱 매니페스트 (standalone, 아이콘 192/512) | ✅ | `manifest.webmanifest` |
| 서비스 워커 (오프라인 셸 캐시) | ✅ | `sw.js` |
| 앱 아이콘 512×512 | ✅ | `assets/icon-512.png` |
| 앱 아이콘 192×192 / 애플 터치 180×180 | ✅ | `assets/icon-192.png`, `assets/apple-touch-icon.png` |
| 데이터 안전성(Data Safety) 답변 근거 | ✅ 서버 전송·수집 없음, localStorage만 사용 | `privacy.html` 참고 |
| 광고 | ✅ 없음 (광고 SDK·배너 0개) | — |

## 2. Play Console 인증이 끝난 뒤 할 일

1. **앱 만들기 (Create app)**
   - 앱 이름: `펫수첩 - 우리 아이 건강수첩`
   - 기본 언어: 한국어
   - 앱 또는 게임: 앱 / 무료
2. **앱 내용(App content) 설문**
   - 개인정보처리방침 URL: `https://sys771215.github.io/pet-notebook/privacy.html`
   - 데이터 안전성: **수집하거나 공유하는 데이터 없음**으로 응답 (모든 데이터는 기기 localStorage에만 저장, 전송 없음). “데이터 삭제 요청 방법”은 앱 내 `통계 → 전체 데이터 초기화`로 안내.
   - 광고 포함 여부: **아니요**
   - 앱 액세스: **로그인 없음** (모든 기능이 가입 없이 동작)
   - 콘텐츠 등급 설문: 폭력·성·도박 등 없음 → 전체 이용가
   - 타깃층: 전체 연령(어린이 전용 아님) 권장
3. **스토어 등록정보**
   - 앱 아이콘: `assets/icon-512.png` (512×512 PNG)
   - 대표 이미지(Feature graphic) 1024×500 PNG — 새로 제작 필요
   - 휴대전화 스크린샷 최소 2장 (홈·기록·일정·통계 화면, 9:16 권장) — QA 스크린샷을 폰 비율로 다시 캡처해 사용
   - 짧은 설명(80자 이내): `식사·산책·배변·체중·접종 일정까지. 가입 없이 바로 쓰는 반려동물 건강수첩, 펫수첩.`
4. **앱 패키지(AAB) 만들기** — 웹앱을 그대로 감싸는 두 가지 길 중 선택
   - **A. TWA (Trusted Web Activity, 권장)**
     - `bubblewrap init --manifest https://sys771215.github.io/pet-notebook/manifest.webmanifest` 로 프로젝트 생성 후 `bubblewrap build`로 서명된 AAB 생성.
     - 패키지 이름 예: `com.sgeduplus.petnotebook` (한 번 정하면 변경 불가)
     - 디지털 자산 연결: 서명 키의 SHA-256 지문으로 만든 `assetlinks.json`을 `https://sys771215.github.io/.well-known/assetlinks.json` 에 올려야 상단 주소창 없이 전체 화면 앱으로 실행됨. → 저장소 루트에 `.well-known/` 폴더를 **추가**하는 작업이므로 기존 폴더(`barun-saju/` 등)는 건드리지 않음. 키스토어는 사용자만 보관.
   - **B. Capacitor (오프라인 완전 내장)**
     - `npx cap init` → `pet-notebook/` 폴더를 `www`로 복사 → Android 프로젝트 생성 → Android Studio에서 서명 AAB 빌드.
     - 장점: 서체까지 내장하면 인터넷 없이도 100% 동일하게 동작. 단점: 웹 수정 시마다 AAB 재빌드 필요.
5. **출시 트랙**
   - 먼저 **내부 테스트(Internal testing)** 트랙에 AAB 업로드 → 본인 폰에서 설치 확인 → 프로덕션 출시.
6. **출시 후 확인**
   - Play Console > 데이터 안전성에 “수집 없음”이 실제 표시되는지 확인
   - 앱 검색 노출까지 보통 수 시간~며칠 소요

## 3. 참고 사실

- 이 웹앱은 별도 서버·로그인·결제·광고·분석 도구가 없습니다 (index.html + app.js + localStorage).
- 글꼴은 공개 CDN(Pretendard jsDelivr, Noto Sans KR Google Fonts)을 불러오며, 오프라인일 때는 기기 기본 한글 글꼴로 자동 대체됩니다.
- 브라우저 저장소 특성상 기기·브라우저마다 데이터가 따로 저장되므로, 스마트폰에서는 “홈 화면에 추가” 후 사용하고 기기를 바꿀 때는 `통계 → 백업 내보내기/불러오기`를 이용하도록 안내합니다.
