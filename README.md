# IceRush | Cloudflare WebSocket 버전

## 웹 브라우저로 배포하기

1. Cloudflare 대시보드에서 D1 데이터베이스 ice-rush-db를 만들고 Database ID를 복사합니다. 기존 results 테이블이 같은 구조라면 해당 DB를 그대로 사용해도 됩니다. 이전 arena의 진행 중 경기와 초대 코드는 이전되지 않습니다. 경기를 종료한 뒤 전환하세요.
2. D1의 SQL 콘솔에서 아래 문장을 실행합니다.

```sql
CREATE TABLE IF NOT EXISTS results (id INTEGER PRIMARY KEY, data TEXT NOT NULL);
```

3. 압축을 풀고 최상위 wrangler.jsonc에서 YOUR_D1_DATABASE_ID를 복사한 ID로 교체합니다. RINK 바인딩과 migrations 항목은 그대로 둡니다.
4. GitHub의 새 비공개 저장소에서 Add file → Upload files로 압축을 푼 내용물을 올립니다. 저장소 첫 화면에 wrangler.jsonc, public, server가 나란히 보여야 합니다. 구버전 Vercel 설정은 쓰지 않습니다.
5. Cloudflare Workers & Pages에서 새 Worker를 만들고 GitHub 저장소를 연결합니다. 이름은 icehockey, 브랜치는 main, 루트는 저장소 최상위로 둡니다. 아래 두 줄은 각각 웹 화면의 입력란에 붙여 넣습니다.

| 입력란 | 값 |
|---|---|
| Build command | `node server/scripts/build.mjs` |
| Deploy command | `npx wrangler deploy` |

6. 배포 후 Worker → Settings → Variables and Secrets에서 RINK_ADMIN을 Secret으로 추가하고 긴 임의의 영문·숫자 키를 저장한 뒤 배포합니다. 키를 GitHub에 올리지 마세요. 빌드 변수가 아닌 실행 시점의 비밀 값입니다.
7. Worker의 Bindings에 DB와 RINK가 있는지 확인합니다. 첫 배포에서 SQLite 기반 Rink 클래스가 생성됩니다. 이 설정은 새 Worker 기준입니다. 기존 Durable Object 마이그레이션이 있다면 해당 이력을 보존하세요.

## 기존 icehockey 업데이트

진행 중인 경기를 종료하고 다음 경기로 좌석을 비운 뒤 배포하세요. 기존 저장소의 wrangler.jsonc는 실제 D1 ID가 들어 있으므로 유지하세요. 새 압축 파일은 ID 자리에 예시 값이 있습니다. public, server, tools 폴더를 업데이트하고 기존 public/practice.js와 public/practice.html은 제거하세요. 남아 있어도 빌드에서 제외됩니다. 기존 RINK_ADMIN과 D1 results 테이블을 그대로 사용합니다. 배포 후 모든 기기를 새로고침하세요.

## 축제 진행

1. 게임 주소 뒤에 /admin 입력 → 운영실 로그인 → 경기 설정에서 1vs1, 2vs2 또는 온라인 2인 협동을 선택합니다. 배정 전에는 대기자가 있어도 설정을 바꿀 수 있습니다.
2. 참가자는 실제 게임을 할 PC에서 닉네임과 휴대전화 번호를 입력합니다. 신청한 탭을 유지하세요. 다른 기기로 배정이 이동하지 않습니다.
3. 운영실의 배정 대기에서 닉네임과 번호 끝 4자리를 확인한 후 청팀 배정 또는 홍팀 배정을 누릅니다. 빈자리는 팀 안에서 자동 결정됩니다. 배정 취소를 누르면 참가자가 명단으로 돌아갑니다. 제외는 등록을 취소합니다.
4. 필요하면 팀명을 저장합니다. 운영자가 직접 시작하거나 모두 준비하면 자동 시작합니다. 경기 중에도 다음 참가자를 접수할 수 있습니다.
5. 종료 후 다음 경기를 누르면 배정된 참가자만 해제됩니다. 대기 중인 참가자는 유지됩니다. 종료 후에도 자리에 남은 경우 자동 시작 모드에서는 전원 준비로 재경기가 가능합니다.

## 정보 처리

참가 신청 시 닉네임과 휴대전화 전체 번호를 전송합니다. 대기 및 배정 상태는 Durable Object에 저장하고 운영실 명단에 끝 네 자리만 표시합니다. 경기 종료 시 연습 및 무효 경기를 포함해 D1 results의 data JSON에 팀별 members를 저장합니다. 운영실 → 경기 기록 → 팀원 보기 또는 CSV 저장에서 전체 번호를 확인합니다. 이전 경기 기록의 누락된 정보는 복원되지 않습니다. 기존 D1 스키마 변경은 필요 없습니다. 참가자와 공개 랭킹에는 번호를 보내지 않습니다.

기록과 다운로드한 CSV는 자동 삭제되지 않습니다. 행사 전에 보관 기간과 삭제 담당자를 정하고 참가자에게 안내하세요. 운영자 화면 공유 시 상세 보기를 닫아 두세요. 기존 대기 인원을 모두 정리한 후 배포하고 각 PC에서 새로고침하세요.

## 검증

Node.js 24로 node tools/check.cjs 및 npm --prefix server test를 사용했습니다. D1 result pending은 의도한 저장 장애 테스트입니다. 모의 소켓과 SQLite로 30경기 연속 진행을 검사했습니다. 실제 행사 전 PC 4대에서 신청, 배정, 경기, 재접속, 결과 저장을 확인하세요.

## 경기 기록 관리

운영실 /admin → 경기 기록에서 해당 행의 삭제를 누른 뒤 경기 번호와 점수를 확인하세요. 전체 초기화는 목록에 표시되지 않는 과거 기록까지 포함한 저장 건수를 보여줍니다. 전체 초기화 문구를 그대로 입력하면 D1 results의 모든 기록이 삭제됩니다. 확인 중 건수나 최신 경기 번호가 바뀌면 취소됩니다.

삭제된 경기의 팀원 정보와 점수는 이후 CSV 및 공개 순위에서 제외됩니다. 이미 다운로드한 CSV는 별도로 관리하세요. 진행 중인 경기, 저장 대기 중인 결과, 대기 명단과 배정 상태, 경기 설정은 유지됩니다. 운영실에서 삭제를 취소하거나 복구할 수 없습니다. 필요한 기록은 먼저 내보내세요.

기존 Entry UI v2에서 업데이트할 때 public/admin.html, public/admin.js, server/src/server.js를 교체한 뒤 재배포하고 운영실을 새로고침하세요. 기존 wrangler.jsonc를 유지하세요.

## 싱글플레이 1vs1

운영실 → 경기 설정 → 싱글플레이 (1vs1 · AI) → 설정 적용 후 대기자 한 명을 청팀에 배정합니다. 홍팀은 AI 한 명입니다. 자동 시작은 참가자 준비 시, 관리자 시작은 운영자가 경기 시작을 누를 때 시작합니다. 참가자는 온라인 연결을 유지하세요. 기록과 CSV에 저장되며 공개 순위에서는 제외합니다.

Record Manager 버전에서 업데이트할 때 public/admin.html, public/admin.js, public/engine.js, public/view.js, public/network.js, server/src/server.js를 교체하고 재배포하세요. 기존 wrangler.jsonc를 유지하세요.

## 싱글 설정 수정본
이전 Solo 1vs1 버전에서는 public/admin.js와 server/src/server.js를 같은 커밋으로 교체하세요. 이전 버전과 설정 전송 방식이 다릅니다. 배포 완료 후 운영실에서 Ctrl+Shift+R을 누르세요.

## F11 전체화면
Solo Fix 버전에서 public/index.html을 교체한 후 재배포하세요. F11로 전체화면에 들어가면 도움말은 경기장 우측 상단에 표시됩니다. 화면 비율에 따라 여백이 있을 수 있습니다. 다시 F11을 누르면 일반 창으로 돌아옵니다.

## 무작위 시작 위치
F11 버전에서 public/engine.js를 교체하고 Worker를 다시 빌드 및 배포한 뒤 모든 게임 탭을 새로고침하세요. 시작, 재경기, 득점 후에만 팀별 대칭 위치를 추첨합니다. 2인 팀의 앞뒤 순서도 무작위입니다. 배치 검증은 node tools/faceoff.cjs로 실행합니다.

## AI 난이도
싱글과 협동전은 매 경기 시작 시 서버에서 쉬움, 보통, 어려움 중 하나를 동일 확률로 추첨합니다. 협동전 AI는 같은 난이도를 사용합니다. 운영실과 경기 기록에서 확인 가능합니다. 직전 무작위 배치 버전에서는 public/engine.js, public/admin.js, server/src/server.js를 함께 교체하고 재배포하세요. 기존 wrangler.jsonc는 유지하세요.
