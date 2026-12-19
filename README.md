# IceHockey

## 웹 브라우저로 배포하기

1. Cloudflare 대시보드에서 D1 데이터베이스 ice-rush-db를 만들고 Database ID를 복사합니다. 기존 results 테이블이 같은 구조라면 해당 DB를 그대로 사용해도 됩니다. 이전 arena의 진행 중 경기와 초대 코드는 이전되지 않습니다. 경기를 종료한 뒤 전환하세요.
2. D1의 SQL 콘솔에서 아래 문장을 실행합니다.

```sql
CREATE TABLE IF NOT EXISTS results (id INTEGER PRIMARY KEY, data TEXT NOT NULL);
```

3. 압축을 풀고 최상위 wrangler.jsonc에서 YOUR_D1_DATABASE_ID를 복사한 ID로 교체합니다. RINK 바인딩과 migrations 항목은 그대로 둡니다.
4. GitHub의 새 비공개 저장소에서 Add file → Upload files로 압축을 푼 내용물을 올립니다. 저장소 첫 화면에 wrangler.jsonc, public, server가 나란히 보여야 합니다. 구버전 Vercel 설정은 쓰지 않습니다.
5. Cloudflare Workers & Pages에서 새 Worker를 만들고 GitHub 저장소를 연결합니다. 이름은 ice-rush, 브랜치는 main, 루트는 저장소 최상위로 둡니다. 아래 두 줄은 각각 웹 화면의 입력란에 붙여 넣습니다.

| 입력란 | 값 |
|---|---|
| Build command | `node server/scripts/build.mjs` |
| Deploy command | `npx wrangler deploy` |

6. 배포 후 Worker → Settings → Variables and Secrets에서 RINK_ADMIN을 Secret으로 추가하고 긴 임의의 영문·숫자 키를 저장한 뒤 배포합니다. 키를 GitHub에 올리지 마세요. 빌드 변수가 아닌 실행 시점의 비밀 값입니다.
7. Worker의 Bindings에 DB와 RINK가 있는지 확인합니다. 첫 배포에서 SQLite 기반 Rink 클래스가 생성됩니다. 이 설정은 새 Worker 기준입니다. 기존 Durable Object 마이그레이션이 있다면 해당 이력을 보존하세요.

## 운영 절차

- 배포 주소 뒤에 /admin 을 붙여 로그인합니다. 빈 대기실에서 2인 멀티(청 1, 홍 1), 4인 멀티(청 2, 홍 2), 2인 협동(청 2 대 AI)을 고르고 설정 적용을 누릅니다. 경기 종료 후 다음 경기를 누르면 좌석이 비워집니다.
- 각 PC에서 같은 배포 주소의 첫 화면을 열고 초대 코드를 입력합니다. 별도 창을 복제하면 세션이 공유될 수 있으므로 기기나 브라우저 프로필을 분리하세요. 경기장은 한 개입니다.
- 이동과 조준은 WASD 또는 방향키, 슛과 태클은 Space입니다. 자동 시작은 전원이 준비해야 하고 수동 시작은 전원이 접속해야 합니다.
- /practice 는 로컬 연습입니다. /api/rankings/ice-rush 는 최근 경기 최대 1,000건 중 순위 대상의 JSON입니다. 운영실에서 CSV를 저장할 수 있습니다.
- 경기 중 접속이 끊기면 경기가 멈춥니다. 같은 기기와 탭에서 재접속하세요. 새 탭에서 세션을 잃은 경우 운영자가 무효 처리 후 다음 경기를 시작합니다.
- 결과 저장 중이 지속되면 DB 바인딩, results 테이블, 사용량을 확인합니다. 서버가 약 15초 간격으로 다시 시도합니다. 미저장 결과가 있으면 다음 경기 시작이 차단됩니다.

## 변경 사항과 한계

기존 방식은 플레이어별 HTTP 요청이 들어올 때마다 공유 DB의 경기 상태를 갱신해, 동시 입력 시 쓰기 충돌 및 재시도 가능성이 있었습니다. 이제 /ws 연결을 통해 한 Durable Object가 60Hz 규칙 계산을 맡고 경기 중 약 20Hz로 상태를 보냅니다. 입력 변화와 약 2초 간격의 상태 확인을 보냅니다. 운영자도 같은 경기 상태를 받습니다. 이전 /api/arena 클라이언트와 호환되지 않으므로 배포 후 모든 PC에서 새로고침하세요.

경기 전환, 득점, 운영 명령 및 경기 중 약 5초 간격으로 Durable Object에 복구 상태를 저장합니다. 갑작스러운 서버 재시작 시 최근 수 초가 되돌아갈 수 있습니다. 결과는 경기 ID별로 D1에 한 번 기록합니다. 기존 버전과 새 버전의 순위는 같은 DB를 쓰면 합쳐집니다.

일반 WebSocket과 타이머를 사용하므로 연결이 유지되는 동안 실행 시간과 메시지 사용량이 발생합니다. 행사가 끝나면 운영자와 참가자 탭을 닫으세요. 무료 한도 내 운영은 보장되지 않습니다.

## 검증

Node.js 24에서 선택적으로 저장소 루트에서 node tools/check.cjs 와 npm --prefix server test 로 확인할 수 있습니다. 별도 설치는 필요 없습니다. 테스트 중 D1 result pending은 의도한 장애 모의 로그입니다.

로컬 테스트는 가상 시계, 메모리 소켓, SQLite를 사용합니다. 120초 4인 경기 30회에서 결과 INSERT 30회, 복구 상태 put 906회를 관찰했습니다. 실제 과금량이나 네트워크 성능 측정값이 아닙니다.

축제 전 학교 네트워크에서 PC 4대와 운영자 화면을 연결하고 1vs1과 2vs2를 각각 진행하세요. 한 대의 네트워크를 끊었다 복구하여 정지·재개를 확인하고 종료 후 기록이 한 건씩만 생기는지 확인하세요. 연결 실패 시 개발자 도구 Network에서 /ws의 101 응답, 동일 도메인 HTTPS 사용 여부, 학교망의 WebSocket 차단 여부를 확인하세요. 테스트 후 Cloudflare 사용량과 남은 한도를 확인하세요.
