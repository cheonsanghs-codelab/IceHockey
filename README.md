# CodeLab IceHockey

Mario 프로젝트와 같은 루트 진입점과 운영실 경로를 사용한다. 경기 규칙과 당일 진행은 [인수인계 문서](docs/CodeLab_IceHockey_Handover.md)를 참고한다.

## 기존 Cloudflare 서비스 업데이트

1. 진행 중인 경기를 종료하고 기록 저장을 확인한다. 현재 GitHub 커밋과 기존 배포 설정을 기록해 둔다.
2. 기존 wrangler.jsonc에서 Worker 이름, 실제 d1_databases, durable_objects, migrations를 유지한다. main은 worker.js로 바꾸고 이 ZIP의 assets 항목 전체를 가져온다. YOUR_D1_DATABASE_ID는 예시 값이므로 실제 ID를 덮어쓰지 않는다. RINK_ADMIN은 실행 환경 Secret에 그대로 둔다.
3. GitHub 웹의 새 브랜치에서 정리한 파일을 저장소 최상위에 올린다. 예전 server 폴더와 public 바로 아래의 view.js, network.js, admin.html, admin.js 및 분류 전 중복 리소스를 제거한다. public 폴더는 전체가 공개되므로 개인 파일을 두지 않는다.
4. Cloudflare Workers Builds에서 루트는 저장소 최상위, Build command는 공란, Deploy command는 npx wrangler deploy로 지정한다. 이전 node server/scripts/build.mjs 명령은 제거한다. 변경을 한 번에 운영 브랜치에 병합한다. PC에서 명령어를 실행할 필요는 없다.
5. 배포 성공 후 게임과 운영실을 강력 새로고침한다. /admin과 /admin.html은 /admin/으로 연결된다. 게임 접속, 운영실 로그인, 대기자 배정, 경기 시작, 기록과 랭킹을 점검한다. 기존 D1의 results 테이블은 초기화하지 않는다.

신규 설치라면 D1을 만들고 SQL 콘솔에서 schema.sql을 실행한다. wrangler.jsonc에 실제 DB ID와 이름을 넣고 RINK_ADMIN을 런타임 Secret으로 등록한다. Worker 이름은 icehockey, Durable Object 클래스는 Rink, 바인딩은 RINK와 DB다.

## 파일 찾기

| 파일 | 역할 |
|---|---|
| worker.js | HTTP 요청, WebSocket, Rink 경기장, 관리자 인증과 DB 작업 |
| rank.js | 공개 순위 계산. /api/rankings/ice-rush와 /api/rankings/icehockey 지원 |
| schema.sql | D1 results 테이블 |
| wrangler.jsonc | Worker, D1, Durable Object, 정적 파일 설정 |
| public/index.html | 참가 신청과 도움말, 전체화면 |
| public/game.js | 기존 view.js와 network.js를 합친 화면·입력·참가 처리 |
| public/engine.js | 서버와 브라우저가 공유하는 물리, 배치, AI |
| public/socket.js | 참가자와 운영실 공통 WebSocket 연결 |
| public/admin/index.html 및 admin.js | 운영실 UI와 기록 관리 |
| public/assets | hero 선수, items 퍽, background 경기장·설원, ui 로고, audio 효과음 원본 |
| tests | 메모리 SQLite, 모의 소켓, 화면, 경로, AI와 배치 테스트 |
| tools/export.cjs | 편집용 리소스 재생성 도구. 선택 의존성 @napi-rs/canvas 필요 |

개발 검증은 Node.js 24에서 npm test로 실행한다. 운영 DB와 무관하며 D1 result pending은 의도한 장애 모의 로그다. 배포 과정에는 이미지 생성 의존성이 필요하지 않다.

## 선수 이미지 교체

선수 이미지는 public/assets/hero/에서 불러온다. blue-dash.png는 청팀이 퍽 없이 Space로 태클할 때 최대 0.2초 동안 표시된다. 시작 화면은 blue-idle.png를 사용한다. 투명 PNG 160×128px, 발 기준점 (80,105), 청팀은 오른쪽, 홍팀은 왼쪽을 향하도록 제작한다. 로드 실패 시 기존 캔버스 그림을 사용한다.
