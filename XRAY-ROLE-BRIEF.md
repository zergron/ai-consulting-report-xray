# X-ray 보완 작업 — 역할 분담 브리프 (GenTeam 인계용)

작성 2026-11-28 · 대상 저장소 https://github.com/zergron/ai-consulting-report-xray

---

## 0. 먼저 — "코드 위치만 주면 되나?" → 아닙니다. 4개를 같이 줘야 합니다

위치만 주면 에이전트가 **판정 규칙을 "개선"한다는 명목으로 바꿔서** 시연이 깨집니다. 역할별로 반드시 이것을 함께 전달하세요.

| # | 줘야 하는 것 | 없으면 생기는 일 |
|---|---|---|
| 1 | **접근 경로** — 리포 URL + 실행 URL (Public이므로 초대 불필요) | 파일을 못 찾고 추측으로 새로 만듦 |
| 2 | **수정 허용 범위** — 손대도 되는 파일:줄 / 절대 금지 구역 | 판정 로직·템플릿 문구를 임의로 바꿔 M7 시연이 깨짐 |
| 3 | **불변 조건(검증 기준)** — 아래 §3의 5개 수치. 수정 후 이것이 그대로여야 함 | "좋아졌다"고 보고하지만 채점 기준이 달라져 있음 |
| 4 | **산출물 형식** — 브랜치 이름, PR 본문에 적을 것(변경 파일:줄, 불변조건 재확인 결과) | 무엇이 바뀌었는지 추적 불가 |

한 줄 규칙: **"디자인·문구·접근성은 자유, 판정 규칙·점수식·템플릿 자리표시자는 불변."**

---

## 1. 파일 구조와 담당 경계

| 파일 | 크기 | 성격 | 이 파일을 만지는 역할 |
|---|---|---|---|
| `index.html` | 2.7KB | 마크업·DOM id (엔진이 id로 잡음) | 디자이너(구조 추가 시), 프론트 작업자 |
| `styles.css` | 13.5KB | 색상 토큰·레이아웃·인쇄 | **디자이너 전담** |
| `app.js` 상단 (1~553행) | ~25KB | **검사 엔진** (순수 함수, DOM 없음) | **리서처·라이터(근거/문구), 리뷰어(검증)** |
| `app.js` 하단 (554행~) | ~29KB | 화면 렌더·이벤트 | 프론트 작업자, 디자이너(마크업 생성부) |
| `standalone.html` | 70.5KB | 위 3파일 인라인 빌드 | **아무도 직접 수정 금지** — 원본 수정 후 재생성 |
| `README.md` / `FEATURES.md` | — | 문서 | 라이터 |

> `standalone.html`은 손으로 고치면 분리본과 어긋납니다. 재생성 명령은 §5.

---

## 2. 코드 앵커 지도 (함수명 기준 — 줄번호는 편집하면 밀립니다)

### 2-1. 검사 엔진 `app.js`

| 위치 | 심볼 | 역할 | 수정 난이도 |
|---|---|---|---|
| `app.js:7` | `STATUS_LABEL` | 상태 5종의 한국어 라벨 | 낮음 |
| `app.js:9` | `SAMPLES.A` / `SAMPLES.B` | 시연 입력문 (한울정밀 초안·보완본) | **금지** (검증 수치의 기준) |
| `app.js:22` | `RE` | 정규식 사전 30여 개 (placeholder·problem·effect·pilot·delivery 등) | **중간 — 탐지율 개선의 본진** |
| `app.js:55` | `TOPICS` | 문단 내 주제어 공유 판정용 어휘 16개 | 중간 |
| `app.js:57` | `HIGHLIGHT` | 항목별 밑줄 표시용 정규식 | 낮음 |
| `app.js:67` | `TEMPLATES` | 점수별 수정 초안 문구 (`[기록 방식]` 등 자리표시자) | **문구만** 수정 가능, 자리표시자 삭제 금지 |
| `app.js:98` | `QUESTIONS` | 항목별 확인 질문 7개 | 문구만 수정 가능 |
| `app.js:109` | `isPlaceholder` | `○○`/`[담당자]`/`___` 차단 | **금지** |
| `app.js:111` | `splitSentences` | 문장 분리, `12.5%`·`1.2억` 마침표 보존 | **금지** |
| `app.js:139` | `numbersIn` | 수치 추출 | 중간 |
| `app.js:150` | `isTimeLike` | 기한·시각을 효과 수치에서 제외 | **금지** |
| `app.js:160` | `isObservation` | M1 관찰 근거 판정 | 중간 |
| `app.js:166` | `sharesKey` | 문단 내 주제어 공유 | 중간 |
| `app.js:173` | `paraText` / `neighborText` | 같은 문단·인접 문장 보조 근거 | **금지** (근거 범위 규칙) |
| `app.js:196` | `checkM1` | AI 도입 근거 | 중간 |
| `app.js:233` | `checkM2` | 효과 수치의 근거 (출처/산출) | 중간 |
| `app.js:284` | `checkM3` | 현장 업무 부담 [중요] | 중간 |
| `app.js:326` | `checkM4` | 자동 판단의 예외 | 중간 |
| `app.js:355` | `checkM5` | 기존 시스템 연동 [중요] | 중간 |
| `app.js:391` | `checkM6` | 파일럿 완료 기준 (문단 단위) | 중간 |
| `app.js:432` | `checkM7` | 고객 납기 판단 기준 [중요] | **금지** (5요건 AND 구조) |
| `app.js:466` | `guard` | 검사기 예외 격리 → 수동 확인 | 금지 |
| `app.js:487` | `analyze` | 적용 필터 → 점수/만점 → 종합 판정 → 우선 질문 | **금지** (점수식) |

### 2-2. 화면 `app.js:554~`

| 위치 | 심볼 | 역할 |
|---|---|---|
| `app.js:610` | `render` | 결과 전체 조립 (판정 카드·점검표·카드·액션) |
| `app.js:735` | `renderFullText` | 전체 원문 보기 |
| `app.js:751` | `groupCards` | 0·1점 항목을 문장 단위로 묶어 카드화 |
| `app.js:767` | `renderSim` / `app.js:791` `simRender` | 납기 시뮬레이션 (M7 ≠ NA일 때만) |
| `app.js:826` | `renderStale` | "본문이 변경됐습니다" 상태 |
| `app.js:847` | `renderPrint` | A4 요약 시트 생성 |
| `app.js:891` | `instructionText` | 수정 지시문 텍스트 |
| `app.js:919` | `run` / `:930` `loadSample` / `:936` `resetAll` | 실행·샘플·초기화 |
| `app.js:969` | `copyText` | 클립보드 + 실패 시 모달 폴백 |
| `app.js:981` | `bindResult` | 결과 내 이벤트 바인딩 |

### 2-3. 스타일 `styles.css`

| 위치 | 선택자 | 역할 |
|---|---|---|
| `1` | `:root` | **색상 토큰 전부** (`--navy #18343B`, `--teal #00695F`, `--need #A63F2D`, `--partial #855A10`, `--mint`, `--paper` …) |
| `29`, `31` | `.site-head`, `h1`, `h1 .xray` | 헤더, X-ray 민트 강조 |
| `37` | `.layout` | **35% / 65% 그리드** (좌 입력·우 결과) |
| `41` | `.col-input` | 데스크톱 sticky |
| `42` | `@media (max-width:1000px)` | **모바일 1열 전환 + 터치 크기 보정** |
| `58`~`83` | `.panel`, `textarea`, `.btn`, `.btn-primary`, `.btn-xs` | 입력 패널·버튼 |
| `108`~`132` | `.verdict`, `.vbadge`, `.firstq`, `.sec` | 종합 판정 카드 |
| `135`~`158` | `.checks`, `.check`, `.check-body` | M1~M7 점검표 |
| `178`~`198` | `.rcard`, `.draft`, `.addlist` | 원문 카드·수정 초안·추가 항목 |
| `201`~`220` | `.sim`, `table.simtab`, `.actions` | 납기 시뮬레이션·액션 바 |
| `223`~`241` | `.fulltext`, `.modal`, `.toast` | 전체 원문·복사 모달·토스트 |
| `244`~ | `#printSheet`, `@media print` | **A4 인쇄 전용 규칙** |

### 2-4. 마크업 `index.html`

| 위치 | 요소 |
|---|---|
| `11` | `<header class="site-head no-print">` 제품명·태그라인 |
| `19` | `<main class="layout">` |
| `20`~`41` | 입력 열 (`#docInput`, `#btnRun`, `#btnReset`, `#btnSampleA`, `#btnSampleB`, `#charCount`) |
| `43` | `<section id="resultRoot" aria-live="polite">` — **결과 전체가 여기로 주입됨** |
| `51` | `<section id="printSheet">` 인쇄 시트 |
| `54` | `#copyModal` 복사 폴백 모달 |

---

## 3. 불변 조건 — 수정 후 반드시 그대로여야 하는 5개

수정 전/후 모두 확인해서 PR 본문에 적어야 합니다.

| # | 조작 | 기대값 |
|---|---|---|
| 1 | 첫 화면 | `우선 보완` · `1 / 14` · M1=1, M3·M5·M7=0 |
| 2 | `[보완본 검사]` | `점검 기준 충족` · `14 / 14` |
| 3 | 보완본에서 `영업팀장은 고객에게 회신하기 전 수량별 도착 예정시각을 고객 요청시각과 비교합니다.` 삭제 후 재검사 | `13 / 14`, **M7만 2→1**, 나머지 동일 |
| 4 | 납기 무관 문서 입력 | M7 `해당 없음`, 시뮬레이션 카드 없음 |
| 5 | `[입력 항목]`·`○ 시점` 템플릿 입력 | 어떤 항목도 `충족`으로 안 바뀜 |

추가 금지: 외부 요청(`fetch`/CDN/폰트) 추가, `localStorage`·쿠키 도입, 샘플 문자열로 판정을 고정하는 분기, `app.js`의 저장 코드 추가.

---

## 4. 역할별 인계 (복붙용)

### 4-1. 젠실장 — 조정 (`agent_b9x9tqq8px5w`)
```
@젠실장 X-ray 보완 작업 조정 요청.
리포: https://github.com/zergron/ai-consulting-report-xray (Public, 초대 불필요)
실행: https://zergron.github.io/ai-consulting-report-xray/
브리프: 리포의 XRAY-ROLE-BRIEF.md (§2 앵커 지도, §3 불변 조건 5개)
요청: 아래 4건을 담당 1명에게 각각 인계하고, 산출물은 PR로만 받아주세요.
 A. 판정 탐지율 보완 — 리서처(근거 조사) → 라이터(RE/TEMPLATES 문구) : app.js:22 RE, app.js:196~465 checkM1~M7
 B. 화면·접근성 보완 — 디자이너 : styles.css 전체, app.js:610~734 render
 C. 독립 검증 — 리뷰어 : 불변 조건 5개 + 미검증 3건(실제 A4 인쇄/클립보드/실기기 터치)
 D. 재빌드·배포 확인 — 오퍼레이터 : §5 명령, PR 머지 후 Pages 반영 확인
금지: 판정 규칙(analyze·checkM7·splitSentences·isTimeLike·neighborText), 템플릿 자리표시자 삭제, 외부 의존성 추가.
```

### 4-2. 젠구 리서처 — 근거 조사
```
AI 도입 컨설팅 보고서 검토 기준의 공개 근거를 조사해 주세요. 담당 파일은 수정하지 말고 조사 메모만 제출.
조사 범위:
1) AI 도입 타당성 검토에서 "문제 정의→관찰 근거→효과 검증" 구조를 요구하는 공식 가이드/표준 (예: 정부·공공 AI 사업 평가 지표, ISO/IEC AI 관련 문서, 학술 논문)
2) PoC/파일럿 성공 기준(측정지표·담당·기한)을 규정한 1차 자료
3) 제조 현장에서 작업자 입력 부담(이중 입력)이 실제 문제로 보고된 근거
4) MES–ERP 연동 시 식별자·수량 단위 정합성 검증 항목의 실제 사례
산출물: 주장별 근거 + 직접 링크 + 확인 날짜 + 열람 범위/한계. 상관과 인과를 구분해 표기.
용도: app.js:22 RE 사전과 app.js:98 QUESTIONS 문구를 근거 있는 표현으로 다듬는 데 사용.
```

### 4-3. 젠구 라이터 — 탐지율·문구 개선
```
리포: https://github.com/zergron/ai-consulting-report-xray
수정 허용: app.js:22 RE, app.js:55 TOPICS, app.js:67 TEMPLATES(문구만), app.js:98 QUESTIONS(문구만)
수정 금지: app.js:487 analyze, app.js:432 checkM7, app.js:111 splitSentences, app.js:150 isTimeLike, app.js:173 neighborText, app.js:9 SAMPLES
작업 1) RE 어휘 확장 — 아래 미탐지 케이스를 잡아내되 오탐이 늘지 않게:
   · "납기를 맞추지 못하는 일이 잦다" (M7 대상 인식)
   · "정확도가 눈에 띄게 좋아졌다" (수치 없는 효과 주장 → M2 해당 없음 유지)
   · "작업자가 하루 두 번 엑셀에 옮겨 적는다" (M3 기존 업무 관계)
작업 2) TEMPLATES 문구를 더 자연스러운 컨설턴트 문장으로. 단 [기록 방식] 같은 대괄호 자리표시자는 절대 삭제·구체화 금지.
작업 3) QUESTIONS를 현장에서 바로 물을 수 있는 구어체로.
검증: §3 불변 조건 5개 유지. 변경 후 node로 analyze() 직접 실행해 5개 수치 확인하고 PR 본문에 결과 기재.
```

### 4-4. 젠구 디자이너 — 화면·접근성
```
리포: https://github.com/zergron/ai-consulting-report-xray
수정 허용: styles.css 전체, app.js:610~734 render()의 마크업 문자열, index.html 구조
수정 금지: app.js:1~553 엔진, 상태 라벨 의미, 색상 토큰의 의미(아래 유지)
색상 고정: --navy #18343B / --teal #00695F / --need #A63F2D / --partial #855A10 / X-ray 강조 민트
디자인 콘셉트: "컨설턴트의 문서 검토 데스크" — 따뜻한 흰색 배경, 옅은 회색 테두리, 충분한 여백, 데스크톱 35/65, 모바일 1열(입력→결과)
개선 요청:
1) 1000px 이하에서 점검표 행 줄바꿈 정돈 (현재 M5 카드에서 텍스트 겹침 보고됨)
2) 긴 페이지 스크롤 부담 완화 — 결과 상단에 섹션 바로가기(점검표/카드/시뮬레이션) 추가 검토
3) 카드 내부 [수정안 복사] 터치 타깃 40px 이상 유지
4) 인쇄(@media print) 결과가 A4 1장 중심인지 유지 — 입력창·버튼 숨김, 긴 원문 전체 미출력
5) 키보드 포커스 가시성·`aria-live` 유지
검증: §3 불변 조건 5개 + 390px/768px/1440px 캡처. 상태 색과 상태명을 항상 함께 표기(색만으로 구분 금지).
```

### 4-5. 젠구 리뷰어 — 독립 검증
```
검토 대상: https://zergron.github.io/ai-consulting-report-xray/
소스: https://github.com/zergron/ai-consulting-report-xray (app.js checkM1~checkM7, analyze)
검증 1) 불변 조건 5개 재현 (브리프 §3) — 각 수치를 실제 화면에서 확인
검증 2) 미검증 3건 우선 확인: 실제 A4 인쇄물 / 클립보드 자동 복사 / 실기기 터치
검증 3) 오탐 점검 — 아래 문장을 넣어 과대 판정이 없는지:
   · "30일 이내 파일럿을 완료합니다" (기한을 효과 수치로 오판하면 결함)
   · "매일 16시 납기일을 확인합니다" (일상 주기를 파일럿 완료 기한으로 인정하면 결함)
   · "ERP를 조회합니다" (M5 연동으로 오판하면 결함, 해당 없음이 정답)
검증 4) 수정 후 판정이 "왜 바뀌었는지" 화면에서 설명되는지
산출물: 중요한 문제 최대 3개 + 근거(재현 단계 또는 함수명) + 고칠 문장. 해결/잔여 분리.
```

### 4-6. 젠구 오퍼레이터 — 재빌드·배포
```
머지 후 실행 (리포 루트):
1) 단일 파일 재생성 — 아래 §5 명령
2) git add -A && git commit && git push
3) Pages 반영 확인: curl -sL -o /dev/null -w "%{http_code}" https://zergron.github.io/ai-consulting-report-xray/
4) 불변 조건 5개를 배포 URL에서 1회 재확인
주의: standalone.html은 절대 손으로 편집하지 말 것(재생성만). 배포 실패 시 code·status를 그대로 보고.
```

---

## 5. 단일 파일 재생성 명령

`standalone.html`은 `index.html` + `styles.css` + `app.js`를 인라인한 빌드 산출물입니다. 수정 후 반드시 재생성하세요.

```bash
cd <repo>
python3 - <<'PY'
import io, re
html = io.open('index.html', encoding='utf-8').read()
css  = io.open('styles.css', encoding='utf-8').read()
js   = io.open('app.js', encoding='utf-8').read()
out  = html.replace('<link rel="stylesheet" href="./styles.css">', '<style>\n' + css + '</style>')
out  = out.replace('<script src="./app.js"></script>', '<script>\n' + js + '\n</script>')
assert 'href="./styles.css"' not in out and 'src="./app.js"' not in out, '인라인 실패'
assert 'http://' not in out and 'https://' not in out, '외부 참조가 생겼습니다'
io.open('standalone.html', 'w', encoding='utf-8').write(out)
print('standalone.html 재생성 완료', len(out), 'bytes')
PY
```

빌드 검증 3줄:
```bash
grep -c "<script>" standalone.html   # 2 (엔진, 화면)
grep -c "function analyze" standalone.html  # 1
grep -oE "https?://[^\"' )]+" standalone.html | sort -u   # 결과 없어야 함
```

---

## 6. 브랜치·PR 규칙

| 항목 | 규칙 |
|---|---|
| 브랜치 | `feat/engine-<역할>`, `feat/ui-<역할>`, `fix/<이슈>` |
| PR 1개 = 역할 1개 | 엔진과 UI를 한 PR에 섞지 않음 (불변 조건 충돌 시 원인 추적 불가) |
| PR 본문 필수 | 변경 파일:줄 / §3 불변 조건 5개 재확인 결과 표 / 미검증 항목 명시 |
| 머지 조건 | 리뷰어 승인 + 불변 조건 5개 통과 |
| 직접 push | `main` 직접 push 금지, `standalone.html` 수동 편집 금지 |

---

## 7. 우선순위 (해커톤 일정 기준)

| 순위 | 작업 | 이유 |
|---|---|---|
| 1 | 리뷰어 검증 3건(인쇄·클립보드·터치) | 출품 시연에서 바로 사고가 나는 지점 |
| 2 | 디자이너 모바일 1000px 이하 점검표 정돈 | 심사위원이 폰으로 열 가능성 |
| 3 | 라이터 RE 어휘 확장 (미탐지 3케이스) | 과대·과소 판정이 신뢰도를 깎음 |
| 4 | 리서처 근거 조사 | 판정 기준의 정당성 설명 자료 — 발표 Q&A에 사용 |
| 5 | 오퍼레이터 재빌드 파이프라인 | 위 작업이 끝난 뒤 1회 |

디자인 리뉴얼(레이아웃 전면 개편)은 출품 후로 미루는 것을 권합니다. 지금 구조는 사양의 "35/65 + 모바일 1열 + 인쇄 1장" 요건을 이미 만족하고 있어, 바꾸면 불변 조건 재검증 비용만 늘어납니다.
