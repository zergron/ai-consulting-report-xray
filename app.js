/* ===== app.js — 검사 엔진 + 화면 (단일 파일 빌드와 동일 코드) ===== */
/* ===========================================================
   AI 도입 컨설팅 보고서 X-ray — 검사 엔진 (순수 함수, DOM 없음)
   =========================================================== */
'use strict';

var STATUS_LABEL = { 2: '충족', 1: '일부 충족', 0: '보완 필요', NA: '해당 없음', MANUAL: '수동 확인' };

var SAMPLES = {
  A: '한울정밀의 납기 지연은 수요예측 부정확과 생산실적 입력 지연에서 비롯됩니다. 이를 개선하기 위해 AI 기반 수요예측 시스템을 도입합니다.\n\n' +
     '예측 정확도를 30% 향상시켜 납기 준수율을 95%로 높일 수 있습니다. 영업팀장은 매일 16시 ERP 납기일을 확인해 생산팀과 공유합니다.\n\n' +
     '현장 작업자가 생산실적을 실시간으로 입력하는 체계를 마련합니다. 긴급수주 발생 시에도 AI가 자동으로 대응합니다.\n\n' +
     'MES와 ERP를 연동하여 AI 예측 모듈을 개발합니다. 파일럿을 거쳐 전사로 확대합니다.',
  B: '한울정밀은 수요예측 오차와 납기 지연의 관련성을 검증하기 위해 AI 수요예측을 도입합니다. ERP 주문 이력과 당시의 예측 버전 대조표를 집계한 결과, 최근 3개월 지연 주문 42건 중 31건에서 예측 오차가 20%를 초과했습니다. 납기 준수 주문과 비교하고 자재 결품·설비 차질을 따로 분류합니다.\n\n' +
     'SCM혁신팀은 30일 이내에 수요예측 파일럿을 평가합니다. 완료 기준은 같은 기간·품목에서 기존 방식 대비 가중절대백분율오차(WAPE)가 상대적으로 10% 이상 개선되는 것입니다. 이는 파일럿 시작 전에 설정한 목표입니다.\n\n' +
     '납기는 고객이 요청한 시각까지 고객 사업장에 도착하는 것을 기준으로 정의합니다. 영업팀장은 고객에게 회신하기 전 수량별 도착 예정시각을 고객 요청시각과 비교합니다. 일부 수량만 충족하면 고객의 분할 납품 허용 여부와 물류팀의 배차 확정 여부를 확인합니다.\n\n' +
     '현장 작업자는 기존 바코드 스캔 1회로 생산실적을 기록하며 수기 입력을 대체합니다. 긴급수주는 잔여 생산 가능 수량의 10% 이내에서만 자동 접수하고, 초과하면 생산팀장이 검토·승인합니다.\n\n' +
     '시스템 담당자는 MES 표준 API와 기존 ERP 인터페이스를 연동하기 전에 주문 식별자와 수량 단위가 일치하는지 시험합니다.'
};

/* ---------------- 정규식 사전 ---------------- */
var RE = {
  placeholder: /([○◯ㅇ]{2,}|(?<![A-Za-z])O{2,}(?![A-Za-z])|(?<![A-Za-z])X{2,}(?![A-Za-z])|_{2,}|＜[^＞\n]{0,24}＞|\[(?:업\s*무|현\s*상|측\s*정\s*방\s*법|기\s*간|측\s*정\s*값|건\s*수|후\s*보|검\s*증\s*방\s*법|기\s*록\s*·\s*자\s*료|수\s*치|산\s*출\s*대\s*상|산\s*출\s*방\s*법|출\s*처|가\s*정|기\s*록\s*방\s*식|입\s*력\s*단\s*계|유\s*지\s*·\s*대\s*체\s*·\s*폐\s*지|방\s*법|담\s*당|주\s*기|소\s*요\s*시\s*간|처\s*리\s*대\s*상|예\s*외\s*조\s*건|대\s*체\s*처\s*리\s*주\s*체|검\s*토\s*·\s*승\s*인|시\s*스\s*템\s*A|시\s*스\s*템\s*B|A\s*P\s*I\s*·\s*인\s*터\s*페\s*이\s*스|식\s*별\s*자\s*·\s*수\s*량\s*단\s*위\s*·\s*접\s*근\s*권\s*한\s*·\s*갱\s*신\s*주\s*기|시\s*험\s*방\s*법|시\s*험\s*항\s*목|범\s*위|측\s*정\s*지\s*표|기\s*준\s*값|기\s*한|생\s*산\s*완\s*료\s*·\s*공\s*장\s*출\s*하\s*·\s*고\s*객\s*도\s*착|기\s*준\s*시\s*점|도\s*착\s*예\s*정\s*시\s*각|고\s*객\s*요\s*청\s*시\s*각|조\s*치)\])/,
  problem: /(지연|불량|오류|과다|부족|증가|감소|문제|어려움|리스크|위험|병목|미준수|차질|손실|클레임|재작업|편차|누락|지체|과부하|불일치|미달|실패)/,
  aiProposal: /(AI|인공지능|자동화|머신러닝|딥러닝|알고리즘|예측\s*모델)/,
  aiAdopt: /(도입|구축|개발|적용|활용|확대|전환|마련|추진|고도화)/,
  measure: /(집계|대조|조사|측정|기록|데이터|표본|샘플|로그|통계|실측|대장|이력|분석\s*결과|버전\s*대조|비교한\s*결과)/,
  quantity: /(\d[\d,.]*\s*(건|%|％|명|회|시간|일|개|배|원|톤|EA|점|분))/,
  effect: /(향상|개선|절감|단축|증가|감소|상승|하락|높일|높이|낮출|낮추|줄일|줄이|줄어|개선되|향상되|절감되|단축되|감소되|증가되|높아|낮아)/,
  effectNoise: /개선\s*(과제|방안|안|계획|항목|요구|포인트)/g,
  source: /(출처|근거\s*자료|조사|집계|대조|데이터|실측|통계|벤치마크|파일럿\s*결과|기존\s*방식\s*대비|참고\s*자료|리포트|문헌|인터뷰|설문|로그|이력)/,
  basis: /(산출|계산|공식|지표|정의|가정|모집단|표본|비교\s*기준|동일\s*(기간|품목)|WAPE|가중절대백분율오차|대비|측정\s*방법|산식)/,
  target: /(목표|기준은|기준치|설정한|이상\s*개선|이상\s*달성|달성하고자|목표치)/,
  person: /(작업자|담당자|직원|인력|현장|실무자|기사|검사원|팀장|관리자|스태프|팀원|매니저)/,
  input: /(입력|기록|등록|작성|분류|태깅|촬영|스캔|체크|보고|업데이트|기재)/,
  auto: /자동\s*(?:으로)?\s*(승인|접수|판정|대응|분류|발주|배정|결정|처리|결제|거절|반려|할당|전송|발송|통보|갱신)/,
  exception: /(예외|초과|이내|한도|임계|미달|이상이면|조건을\s*벗어|제외|한정|범위를\s*넘|단,\s)/,
  fallback: /(담당자|팀장|책임자|관리자|검토|승인|사람이|수동|이관|에스컬레이션|확인\s*후|위원회)/,
  system: /(ERP|MES|WMS|SCM|CRM|PLM|그룹웨어|기간계|레거시|POS|WCS|TMS|QMS)/,
  integrate: /(연동|통합|이관|인터페이스|API|연계)/,
  path: /(API|인터페이스|연계\s*규격|ETL|DB\s*링크|표준\s*API|커넥터|웹서비스|파일\s*연계|전문)/,
  verify: /(식별자|ID|코드\s*체계|수량\s*단위|단위|권한|갱신\s*주기|매핑|정합성|시험|테스트|검증|동기화)/,
  pilot: /(파일럿|PoC|POC|시범\s*적용|시범\s*운영|선행\s*검증|테스트\s*운영|1단계\s*적용|소규모\s*적용|시범\s*도입)/,
  criteria: /(성공\s*기준|완료\s*기준|판정\s*기준|목표\s*수준|기준\s*이상|이상\s*개선|이상\s*달성)/,
  owner: /(팀장|담당자|팀|위원회|책임자|평가단|심의|매니저)/,
  deadline: /(\d+\s*(일|주|개월)\s*(이내|내|후|까지|안에))|(까지\s*(평가|완료|종료|마감|제출))|(\d{4}\s*년\s*\d{1,2}\s*월)|(\d{1,2}\s*월\s*\d{1,2}\s*일)/,
  delivery: /(납기|납품|납입|출하|도착|준수율|고객\s*요청|배송|배차)/,
  timepoint: /(생산\s*완료|공장\s*출하|출하|고객\s*(사업장|공장|창고)?\s*(에\s*)?도착|도착하는\s*것|도착\s*시점)/,
  replyBefore: /(회신|답변|약속|확정)\s*(하기\s*)?(전|이전)/,
  compare: /(비교|대조|확인)/,
  planTime: /(예정\s*시각|도착\s*예정|예정\s*도착)/,
  requestTime: /(요청\s*시각|요청\s*납기|고객\s*요청)/
};

var TOPICS = ['수요예측', '예측', '생산실적', '납기', '재고', '품질', '불량', '주문', '설비', '자재', '배송', '물류', '검사', '작업', '실적', '출하'];

var HIGHLIGHT = {
  M1: [/(지연|불량|오류|과다|부족|문제|병목|미준수|차질|손실|재작업)/g],
  M2: [/\d[\d,.]*\s*(%|％|퍼센트|배)/g],
  M3: [/(입력|기록|등록|작성)/g],
  M4: [/(자동\s*(?:으로)?\s*(?:승인|접수|판정|대응|분류|발주|배정|결정|처리))/g],
  M5: [/(연동|통합|이관|인터페이스|API)/g],
  M6: [/(파일럿|PoC|POC|시범\s*적용|시범\s*운영)/g],
  M7: [/(납기|납품|도착|회신)/g]
};

var TEMPLATES = {
  M1: {
    0: '현재 [업무]에서 [현상]이 [측정 방법]으로 확인되었습니다. [기간] 동안 [측정값]이 기준을 벗어난 사례가 [건수] 있었고, 원인 후보는 [후보]입니다. 원인을 확정하기 전에는 [검증 방법]으로 확인합니다.',
    1: '현재 [업무]에서 [현상]이 발생합니다. [기간]의 [기록·자료]를 집계해 [측정값]을 확인하고, 원인 후보 [후보]는 [검증 방법]으로 구분합니다.'
  },
  M2: {
    0: '[수치]는 [산출 대상]을 [산출 방법]으로 계산한 결과이며, 기준 자료는 [출처]입니다. 산출에 사용한 가정은 [가정]입니다.',
    1: '[수치]의 출처는 [출처]이며, 산출 방법 [산출 방법]과 가정 [가정]을 함께 적습니다.'
  },
  M3: {
    0: '생산실적은 [기록 방식]으로 남긴다. 기존 [입력 단계]는 [유지·대체·폐지]하며, 추가 작업시간은 [방법]으로 확인한다.',
    1: '담당자 [담당]이 [주기]마다 [소요시간]을 들여 기록한다. 기존 [입력 단계]는 [유지·대체·폐지]하며, 추가 부담은 [측정 방법]으로 확인한다.'
  },
  M4: {
    0: '자동 [처리 대상]은 [예외 조건]에 해당할 때만 수행하고, 그 외에는 [대체 처리 주체]가 [검토·승인]한다.',
    1: '자동 [처리 대상]의 예외 조건과, 예외일 때 [대체 처리 주체]의 처리 절차를 함께 적는다.'
  },
  M5: {
    0: '[시스템 A]와 [시스템 B]의 연동 경로는 [API·인터페이스]이며, 연동 전에 [식별자·수량 단위·접근권한·갱신 주기]를 [시험 방법]으로 검증한다.',
    1: '[시스템 A]와 [시스템 B]의 연동 경로는 [API·인터페이스]이며, 연동 후 [시험 항목]을 [시험 방법]으로 확인한다.'
  },
  M6: {
    0: '파일럿은 [기간] 동안 [범위]에서 수행하며, 성공 기준은 [측정 지표]가 [기준값] 이상인 경우입니다. 평가 담당은 [담당]이고 완료 기한은 [기한]입니다.',
    1: '파일럿의 성공 기준은 [측정 지표]가 [기준값] 이상인 경우이며, 평가 담당은 [담당], 완료 기한은 [기한]입니다.'
  },
  M7: {
    0: '납기는 [생산 완료·공장 출하·고객 도착] 중 [기준 시점]을 기준으로 정의한다. 영업은 고객 회신 전에 수량별 [도착 예정시각]과 [고객 요청시각]을 비교하고, 충족하지 못하는 수량은 [조치]한다.',
    1: '영업은 고객 회신 전에 수량별 도착 예정시각을 고객 요청시각과 비교하고, 충족하지 못하는 수량은 [조치]한다.'
  }
};

var QUESTIONS = {
  M1: '이 문제가 실제로 발생한다는 것을 보여주는 기록(기간·건수·측정값)은 무엇이며, 어디에서 확인할 수 있습니까?',
  M2: '이 수치의 산출에 사용한 원자료와 계산 방식은 무엇이며, 그 수치가 의미하는 범위는 무엇입니까?',
  M3: '현재 작업자는 생산실적을 어디에 몇 번 기록하며, 도입 후 어떤 입력이 없어집니까?',
  M4: '자동 판단이 틀렸을 때 어떤 조건에서 누가 최종 승인하며, 그 예외는 어떤 기준으로 구분합니까?',
  M5: '연동 대상 시스템의 주문 식별자와 수량 단위가 동일한지, 누가 어떤 시험으로 확인합니까?',
  M6: '이 파일럿의 성공 기준을 누가, 언제까지, 어떤 지표로 판정합니까?',
  M7: '고객에게 회신하기 전에 수량별 도착 예정시각을 누가 어떤 기준 시점으로 비교합니까?'
};

/* ---------------- 유틸 ---------------- */
function isPlaceholder(t) { return RE.placeholder.test(t || ''); }

function splitSentences(text) {
  var out = [];
  var paras = String(text || '').split(/\n+/)
    .map(function (p) { return p.replace(/^\s*\d{1,2}[.)]\s+/, '').trim(); })
    .filter(Boolean);
  paras.forEach(function (p, pi) {
    var buf = '';
    for (var i = 0; i < p.length; i++) {
      var ch = p[i];
      buf += ch;
      if (/[.!?。]/.test(ch)) {
        var prev = p[i - 1] || '';
        var next = p[i + 1] || '';
        if (/\d/.test(prev) && /[\d억만]/.test(next)) continue;   // 12.5%  1.2억
        if (/[.!?。」]/.test(next)) continue;
        if (next === '' || /\s/.test(next)) {
          var t = buf.trim();
          if (t) out.push({ text: t, para: pi });
          buf = '';
        }
      }
    }
    var rest = buf.trim();
    if (rest) out.push({ text: rest, para: pi });
  });
  return out;
}

function numbersIn(t) {
  var out = [];
  var re = /(\d[\d,]*(?:\.\d+)?)\s*(%|％|퍼센트|배|건|개|명|시간|분|일|주|개월|년|원|만원|억|톤|EA|점|회)?/g;
  var m;
  while ((m = re.exec(t))) {
    out.push({ val: m[1], unit: m[2] || '', index: m.index, end: re.lastIndex });
    if (re.lastIndex === m.index) re.lastIndex++;
  }
  return out;
}

function isTimeLike(t, n) {
  if (n.unit === '시' || n.unit === '분') return true;
  var after = t.slice(n.end, n.end + 14);
  if (/^\s*(일|주|개월|년|시간|초)\s*(이내|내|까지|후|이후|전|전에|안에|뒤|만에)/.test(after)) return true;
  if (/^\s*시\s*(까지|에|경|까지는)/.test(after)) return true;
  var before = t.slice(Math.max(0, n.index - 6), n.index);
  if (/(매일|매주|매월|하루|매년)\s*$/.test(before)) return true;
  return false;
}

function isObservation(t) {
  if (!/\d/.test(t)) return false;
  if (!RE.measure.test(t)) return false;
  return RE.quantity.test(t) || /\d+\s*건/.test(t) || /\d+\s*%/.test(t);
}

function sharesKey(a, b) {
  for (var i = 0; i < TOPICS.length; i++) {
    if (a.indexOf(TOPICS[i]) >= 0 && b.indexOf(TOPICS[i]) >= 0) return true;
  }
  return false;
}

function paraText(ctx, para) {
  return ctx.S.filter(function (s) { return s.para === para; }).map(function (s) { return s.text; }).join(' ');
}

function neighborText(ctx, s) {
  return ctx.S.filter(function (x) {
    return x.para === s.para && x.sid !== s.sid && Math.abs(x.sid - s.sid) <= 1;
  }).map(function (x) { return x.text; }).join(' ');
}

function ev(list) {
  return list.filter(function (s) { return s && !isPlaceholder(s.text); })
    .map(function (s) { return { sid: s.sid, text: s.text }; });
}

function res(status, reason, extra) {
  var o = { status: status, reason: reason, evidence: [], missing: [], notes: [], cases: [] };
  if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
  return o;
}
function na(reason) { return res('NA', reason); }

/* ---------------- M1 ---------------- */
function checkM1(ctx) {
  var S = ctx.S;
  var proposals = S.filter(function (s) { return !isPlaceholder(s.text) && RE.aiProposal.test(s.text) && RE.aiAdopt.test(s.text); });
  if (!proposals.length) return na('AI 도입을 제안하는 문장이 없어 검사하지 않았습니다.');

  var problems = S.filter(function (s) { return !isPlaceholder(s.text) && RE.problem.test(s.text); });
  if (!problems.length) {
    return res(0, '업무 문제나 현상 없이 AI 도입을 먼저 제안했습니다. 도입 전에 어떤 현상이 문제인지 확인할 수 없습니다.', {
      evidence: ev(proposals).slice(0, 2), missing: ['업무 문제·현상', '관찰·측정 기록']
    });
  }

  var problemText = problems.map(function (p) { return p.text; }).join(' ');
  var obs = S.filter(function (s) { return !isPlaceholder(s.text) && isObservation(s.text); });
  var linked = obs.filter(function (o) { return RE.problem.test(o.text) || sharesKey(o.text, problemText); });

  if (linked.length) {
    return res(2, '업무 문제를 구체적인 기록·관찰·측정 자료와 연결합니다.', {
      evidence: ev(linked).slice(0, 2)
    });
  }

  var notes = [];
  if (problems.some(function (p) { return /(분석|원인이다|원인입니다|원인으로\s*판단)/.test(p.text); })) {
    notes.push('‘분석했다·원인이다’ 같은 표현만으로는 관찰 근거로 올리지 않았습니다.');
  }
  if (problems.some(function (p) { return /(함께|동시에)\s*발생/.test(p.text); })) {
    notes.push('함께 발생했다는 기록은 인과관계의 증명이 아닙니다.');
  }
  return res(1, '문제 또는 원인 후보는 제시했지만, 그 문제가 실제로 발생한다는 관찰·측정 기록이 없습니다.', {
    evidence: ev(problems).slice(0, 2),
    missing: ['관찰·측정 기록(기간·건수·측정값)'],
    notes: notes
  });
}

/* ---------------- M2 ---------------- */
function checkM2(ctx) {
  var claims = [];
  ctx.S.forEach(function (s) {
    if (isPlaceholder(s.text)) return;
    var clean = s.text.replace(RE.effectNoise, '');
    if (!/\d/.test(clean)) return;
    if (!RE.effect.test(clean)) return;
    var nums = numbersIn(clean).filter(function (n) { return !isTimeLike(clean, n); });
    if (!nums.length) return;
    claims.push({ s: s, nums: nums });
  });

  if (!claims.length) return na('관측·예상 효과를 주장하는 수치가 없어 검사하지 않았습니다.');

  var worst = 2, cards = [], notes = [], missing = [], withSource = null;
  claims.forEach(function (c) {
    var t = c.s.text;
    var pt = paraText(ctx, c.s.para);
    var nb = neighborText(ctx, c.s);
    var hasSource = RE.source.test(t) || RE.source.test(nb);
    var hasBasis = RE.basis.test(t) || RE.basis.test(nb);
    var isTarget = RE.target.test(t) || /목표/.test(pt);
    var sc;
    if (hasSource && hasBasis) sc = 2;
    else if (hasSource || hasBasis) sc = 1;
    else sc = isTarget ? 1 : 0;

    if (isTarget && sc === 1) {
      notes.push('목표 수치는 설정 목표로 보아 출처 없는 실적으로 낮추지 않았지만, 측정 지표·산출 기준이 없어 근거를 확인할 수 없습니다.');
    }
    if (c.nums.length >= 2 && (hasSource || hasBasis)) {
      notes.push('한 문장에 수치가 여러 개여서 어느 수치를 출처가 뒷받침하는지 구분이 필요합니다.');
    }
    if (sc < 2) {
      cards.push(c.s);
      if (!hasSource) missing.push('수치의 출처(원자료·기준 자료)');
      if (!hasBasis) missing.push('산출 근거(계산 방법·가정·비교 기준)');
    }
    if (sc === 2 && !withSource) withSource = c.s;
    if (sc < worst) worst = sc;
  });

  var evidence = worst === 2 ? ev(withSource ? [withSource] : []) : ev(cards).slice(0, 2);
  var uniqMissing = missing.filter(function (v, i, a) { return a.indexOf(v) === i; });

  if (worst === 2) return res(2, '효과 수치에 출처와 산출 근거가 함께 연결되어 있습니다.', { evidence: evidence, notes: notes });
  if (worst === 1) return res(1, '효과 수치에 출처와 산출 근거 중 한쪽만 확인됩니다.', { evidence: evidence, missing: uniqMissing, notes: notes });
  return res(0, '효과 수치를 주장하지만 출처와 산출 근거를 모두 확인할 수 없습니다.', { evidence: evidence, missing: uniqMissing, notes: notes });
}

/* ---------------- M3 ---------------- */
function checkM3(ctx) {
  var cases = ctx.S.filter(function (s) { return !isPlaceholder(s.text) && RE.person.test(s.text) && RE.input.test(s.text); });
  if (!cases.length) return na('작업자·담당자에게 부과하는 추가 입력·기록 업무가 없어 검사하지 않았습니다.');

  var min = 2, evidence = [], missing = [], notes = [], rows = [];
  cases.forEach(function (s) {
    var t = s.text;
    var hasExisting = /(기존|현재|수기|중복|원래|종이|엑셀|이중)/.test(t);
    var hasReplace = /(대체|폐지|없어|줄어|생략|이관|자동\s*수집|자동\s*기록|통합)/.test(t);
    var hasMeasure = /(추가\s*(작업)?\s*(시간|부담)|부담을\s*(측정|확인|산정)|작업시간을\s*(측정|확인)|소요\s*시간을\s*(측정|확인))/.test(t);
    var hasBasic = /(\d+\s*(분|시간|회|건))|(건당|하루|매일|주\s*\d|월\s*\d)|담당자/.test(t);
    var sc, reason;
    if (hasReplace && hasExisting) {
      sc = 2; reason = '기존 업무를 대체·폐지한다는 관계를 밝히고 있습니다.';
    } else if (hasMeasure) {
      sc = 2; reason = '추가 부담을 측정하는 방법을 밝히고 있습니다.';
    } else if (hasBasic) {
      sc = 1; reason = '담당자·소요시간·주기는 제시했지만, 기존 업무를 대체·폐지하는지 또는 추가 부담을 어떻게 측정하는지 확인할 수 없습니다.';
    } else {
      sc = 0; reason = '기존 실적 기록을 대체하는지, 작업자가 한 번 더 입력하는지 확인하기 어렵습니다.';
    }
    rows.push({ sid: s.sid, score: sc, reason: reason, text: s.text });
    if (sc < 2) {
      evidence.push(s);
      if (!hasExisting) missing.push('기존 업무와의 관계');
      if (!hasReplace) missing.push('대체·폐지하는 기존 입력 단계');
      if (!hasMeasure) missing.push('추가 부담의 측정 방법');
    }
    if (sc < min) min = sc;
  });

  var uniqMissing = missing.filter(function (v, i, a) { return a.indexOf(v) === i; });
  var reason = rows.filter(function (r) { return r.score === min; })[0].reason;
  return res(min, reason, {
    evidence: ev(evidence).slice(0, 3),
    missing: uniqMissing,
    cases: rows,
    notes: rows.length > 1 ? ['입력 업무가 여러 과제에 걸쳐 있어 과제별로 판정하고, 항목 점수는 가장 낮은 적용 점수를 사용했습니다.'] : []
  });
}

/* ---------------- M4 ---------------- */
function checkM4(ctx) {
  var cases = ctx.S.filter(function (s) { return !isPlaceholder(s.text) && RE.auto.test(s.text); });
  if (!cases.length) return na('자동 승인·접수·판정·대응을 제안하는 문장이 없어 검사하지 않았습니다.');

  var min = 2, evidence = [], missing = [], rows = [];
  cases.forEach(function (s) {
    var hasExc = RE.exception.test(s.text);
    var hasFb = RE.fallback.test(s.text);
    var sc, reason;
    if (hasExc && hasFb) { sc = 2; reason = '예외 조건과 대체 처리 주체를 함께 밝히고 있습니다.'; }
    else if (hasExc) { sc = 1; reason = '예외 조건은 있지만, 예외일 때 누가 처리하는지 확인할 수 없습니다.'; }
    else if (hasFb) { sc = 1; reason = '대체 처리 주체는 있지만, 어떤 조건에서 자동 처리를 멈추는지 확인할 수 없습니다.'; }
    else { sc = 0; reason = '자동 처리의 예외 조건과 대체 처리 주체를 모두 확인할 수 없습니다.'; }
    rows.push({ sid: s.sid, score: sc, reason: reason, text: s.text });
    if (sc < 2) {
      evidence.push(s);
      if (!hasExc) missing.push('예외 조건');
      if (!hasFb) missing.push('대체 처리 주체');
    }
    if (sc < min) min = sc;
  });

  var uniqMissing = missing.filter(function (v, i, a) { return a.indexOf(v) === i; });
  return res(min, rows.filter(function (r) { return r.score === min; })[0].reason, {
    evidence: ev(evidence).slice(0, 3), missing: uniqMissing, cases: rows
  });
}

/* ---------------- M5 ---------------- */
function checkM5(ctx) {
  var raw = ctx.S.filter(function (s) { return !isPlaceholder(s.text) && RE.system.test(s.text) && RE.integrate.test(s.text); });
  var cases = raw.filter(function (s) {
    var queryOnly = /(조회|열람)/.test(s.text) && !/(연동|통합|이관|인터페이스|API)/.test(s.text);
    return !queryOnly;
  });
  if (!cases.length) {
    if (raw.length) return na('ERP를 조회하는 수준의 언급이라 연동 제안으로 보지 않았습니다.');
    return na('ERP·MES·WMS 등과 AI 기능의 연동·통합을 제안하는 문장이 없어 검사하지 않았습니다.');
  }

  var min = 2, evidence = [], missing = [], rows = [];
  cases.forEach(function (s) {
    var hasPath = RE.path.test(s.text);
    var hasVerify = RE.verify.test(s.text);
    var sc, reason;
    if (hasPath && hasVerify) { sc = 2; reason = '연동 경로와 연동 전 시험 항목을 함께 밝히고 있습니다.'; }
    else if (hasPath) { sc = 1; reason = '연동 경로는 있지만, 연동 전에 무엇을 시험하는지 확인할 수 없습니다.'; }
    else if (hasVerify) { sc = 1; reason = '시험 항목은 있지만, 어떤 경로로 연동하는지 확인할 수 없습니다.'; }
    else { sc = 0; reason = '연동 가능성을 확인할 근거가 부족합니다.'; }
    rows.push({ sid: s.sid, score: sc, reason: reason, text: s.text });
    if (sc < 2) {
      evidence.push(s);
      if (!hasPath) missing.push('연동 경로(API·인터페이스)');
      if (!hasVerify) missing.push('연동 전 검증 항목(식별자·수량 단위·권한·갱신 주기)');
    }
    if (sc < min) min = sc;
  });

  var uniqMissing = missing.filter(function (v, i, a) { return a.indexOf(v) === i; });
  return res(min, rows.filter(function (r) { return r.score === min; })[0].reason, {
    evidence: ev(evidence).slice(0, 3), missing: uniqMissing, cases: rows
  });
}

/* ---------------- M6 ---------------- */
function checkM6(ctx) {
  var pilots = ctx.S.filter(function (s) { return !isPlaceholder(s.text) && RE.pilot.test(s.text); });
  if (!pilots.length) return na('파일럿·PoC·시범 적용 계획이 없어 검사하지 않았습니다.');

  var paras = [];
  pilots.forEach(function (p) { if (paras.indexOf(p.para) < 0) paras.push(p.para); });

  var min = 2, evidence = [], missing = [], rows = [];
  paras.forEach(function (pi) {
    var t = ctx.S.filter(function (s) { return s.para === pi; }).map(function (s) { return s.text; }).join(' ');
    var hasCriteria = RE.criteria.test(t) && /(\d|WAPE|정확도|오차|준수율|건수)/.test(t);
    var hasOwner = RE.owner.test(t);
    var hasDeadline = RE.deadline.test(t);
    var sc, reason;
    if (hasCriteria && hasOwner && hasDeadline) { sc = 2; reason = '평가 담당·완료 기한·측정 가능한 성공 기준을 모두 갖추고 있습니다.'; }
    else if (hasCriteria) {
      sc = 1;
      var lack = [];
      if (!hasOwner) lack.push('평가 담당');
      if (!hasDeadline) lack.push('완료 기한');
      reason = '성공 기준은 있지만 ' + lack.join('·') + '이(가) 빠져 있습니다.';
    } else { sc = 0; reason = '파일럿의 측정 가능한 성공 기준을 확인할 수 없습니다.'; }
    rows.push({ sid: pilots[0].sid, score: sc, reason: reason, text: ctx.S.filter(function (s) { return s.para === pi; }).map(function (s) { return s.text; }).join(' ') });
    if (sc < 2) {
      evidence = evidence.concat(ctx.S.filter(function (s) { return s.para === pi; }));
      if (!hasCriteria) missing.push('측정 가능한 성공 기준');
      if (!hasOwner) missing.push('평가 담당');
      if (!hasDeadline) missing.push('완료 기한');
    }
    if (sc < min) min = sc;
  });

  var uniqMissing = missing.filter(function (v, i, a) { return a.indexOf(v) === i; });
  var reason = rows.filter(function (r) { return r.score === min; })[0].reason;
  return res(min, reason, {
    evidence: ev(evidence).slice(0, 3), missing: uniqMissing, cases: rows,
    notes: ['‘매일 16시 확인’ 같은 일상 업무 주기는 파일럿 완료 기한으로 보지 않았습니다.']
  });
}

/* ---------------- M7 ---------------- */
function checkM7(ctx) {
  var deliveryDocs = ctx.S.filter(function (s) { return !isPlaceholder(s.text) && RE.delivery.test(s.text); });
  if (!deliveryDocs.length) return na('고객 납기·납품 준수율을 다루지 않아 검사하지 않았습니다.');

  var basisSent = null, procSent = null;
  ctx.S.forEach(function (s) {
    if (isPlaceholder(s.text)) return;
    if (!basisSent && RE.timepoint.test(s.text) && /(기준|정의|시점|봅니다|말합니다|의미)/.test(s.text)) basisSent = s;
    if (!procSent && RE.replyBefore.test(s.text) && /(수량별|주문별|건별|품목별|로트별|수량\s*단위)/.test(s.text) &&
        RE.compare.test(s.text) && RE.planTime.test(s.text) && RE.requestTime.test(s.text)) procSent = s;
  });

  if (basisSent && procSent) {
    return res(2, '납기 기준 시점을 정의하고, 회신 전에 수량별로 비교하는 절차까지 갖추고 있습니다.', {
      evidence: ev([basisSent, procSent])
    });
  }
  if (basisSent) {
    return res(1, '납기의 뜻은 정했지만, 영업이 회신 전에 수량별로 확인하는 절차는 찾기 어렵습니다.', {
      evidence: ev([basisSent]), missing: ['회신 전 수량별 예정시각·요청시각 비교 절차']
    });
  }
  if (procSent) {
    return res(1, '회신 전 비교 절차는 있지만, 어떤 시점을 납기로 보는지 정의가 없습니다.', {
      evidence: ev([procSent]), missing: ['납기 기준 시점(생산 완료·공장 출하·고객 도착)']
    });
  }
  return res(0, '보고서에서 고객 납기를 판단할 시점을 확인하기 어렵습니다.', {
    evidence: [],
    missing: ['납기 기준 시점(생산 완료·공장 출하·고객 도착)', '회신 전 수량별 비교 절차']
  });
}

/* ---------------- 종합 ---------------- */
function guard(id, name, ctx, fn, important) {
  try {
    var r = fn(ctx) || {};
    return {
      id: id, name: name, important: !!important,
      status: r.status, reason: r.reason || '',
      evidence: r.evidence || [], missing: r.missing || [],
      notes: r.notes || [], cases: r.cases || [],
      question: QUESTIONS[id],
      draft: (TEMPLATES[id] || {})[r.status] || ''
    };
  } catch (e) {
    return {
      id: id, name: name, important: !!important, status: 'MANUAL',
      reason: '검사 중 오류가 발생해 수동 확인이 필요합니다.',
      evidence: [], missing: [], notes: [], cases: [],
      question: QUESTIONS[id], draft: ''
    };
  }
}

function analyze(rawText) {
  var text = String(rawText == null ? '' : rawText).replace(/\r/g, '').trim();
  var sentences = splitSentences(text);
  var S = sentences.map(function (s, i) { return { text: s.text, para: s.para, sid: i }; });
  var ctx = { text: text, S: S };

  var items = [
    guard('M1', 'AI 도입 근거', ctx, checkM1, false),
    guard('M2', '효과 수치의 근거', ctx, checkM2, false),
    guard('M3', '현장 업무 부담', ctx, checkM3, true),
    guard('M4', 'AI 자동 판단의 예외', ctx, checkM4, false),
    guard('M5', '기존 시스템 연동', ctx, checkM5, true),
    guard('M6', '파일럿 완료 기준', ctx, checkM6, false),
    guard('M7', '고객 납기 판단 기준', ctx, checkM7, true)
  ];

  var applicable = items.filter(function (i) { return i.status !== 'NA' && i.status !== 'MANUAL'; });
  var manual = items.filter(function (i) { return i.status === 'MANUAL'; });
  var score = applicable.reduce(function (a, i) { return a + i.status; }, 0);
  var max = applicable.length * 2;

  var verdict;
  if (text.replace(/\s/g, '').length < 30 || applicable.length <= 1) verdict = '검토 범위 부족';
  else if (manual.length) verdict = '판정 보류';
  else {
    var importantZero = items.some(function (i) {
      return i.important && i.status === 0;
    });
    var ratio = max ? score / max : 0;
    if (importantZero) verdict = '우선 보완';
    else if (ratio >= 12 / 14) verdict = '점검 기준 충족';
    else if (ratio >= 7 / 14) verdict = '일부 보완';
    else verdict = '우선 보완';
  }

  /* 가장 먼저 확인할 질문 */
  var priority = ['M3', 'M5', 'M7', 'M1', 'M2', 'M4', 'M6'];
  var deficient = items.filter(function (i) { return i.status === 0 || i.status === 1; });
  var first = null;
  if (deficient.length) {
    var lowest = Math.min.apply(null, deficient.map(function (i) { return i.status; }));
    var pool = deficient.filter(function (i) { return i.status === lowest; });
    pool.sort(function (a, b) { return priority.indexOf(a.id) - priority.indexOf(b.id); });
    first = { id: pool[0].id, name: pool[0].name, question: pool[0].question };
  } else {
    first = { id: '—', name: '제출 전 최종 확인', question: '충족 판정된 문장의 수치와 절차를 실제 기록으로 확인한 담당자가 누구인지 문서에 남겼습니까?' };
  }

  var deliveryRelated = items[6].status !== 'NA';

  return {
    text: text, sentences: S, items: items, applicable: applicable, manual: manual,
    score: score, max: max, verdict: verdict, firstQuestion: first,
    deliveryRelated: deliveryRelated, m7: items[6].status
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { analyze: analyze, splitSentences: splitSentences, SAMPLES: SAMPLES, STATUS_LABEL: STATUS_LABEL, HIGHLIGHT: HIGHLIGHT };
}
if (typeof window !== 'undefined') {
  window.XRay = { analyze: analyze, splitSentences: splitSentences, SAMPLES: SAMPLES, STATUS_LABEL: STATUS_LABEL, HIGHLIGHT: HIGHLIGHT };
}

/* ===========================================================
   AI 도입 컨설팅 보고서 X-ray — 화면
   =========================================================== */
(function () {
  'use strict';
  var X = window.XRay;
  var $ = function (id) { return document.getElementById(id); };
  var root = $('resultRoot');
  var input = $('docInput');
  var NARROW = 1000; /* CSS 1열 전환 기준과 동일 */
  var state = { result: null, checkedText: '', stale: false, showFull: false, printMode: 'summary' };

  var VERDICT_CLASS = {
    '점검 기준 충족': 'v-ok',
    '일부 보완': 'v-partial',
    '우선 보완': 'v-need',
    '검토 범위 부족': 'v-neutral',
    '판정 보류': 'v-neutral'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function underline(text, patterns) {
    var ranges = [];
    (patterns || []).forEach(function (p) {
      var re = new RegExp(p.source, 'g'), m;
      while ((m = re.exec(text)) && m[0].length) {
        ranges.push([m.index, m.index + m[0].length]);
        if (m.index === re.lastIndex) re.lastIndex++;
      }
    });
    if (!ranges.length) return esc(text);
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push([r[0], r[1]]);
    });
    var out = '', cur = 0;
    merged.forEach(function (r) {
      out += esc(text.slice(cur, r[0])) + '<u>' + esc(text.slice(r[0], r[1])) + '</u>';
      cur = r[1];
    });
    return out + esc(text.slice(cur));
  }

  function statusPill(st) {
    var label = X.STATUS_LABEL[st];
    var num = typeof st === 'number' ? ' ' + st + '점' : '';
    return '<span class="pill s-' + st + '">' + label + num + '</span>';
  }

  function countLabel(n) { return '적용 ' + n + '개 항목'; }

  /* ---------------- 렌더 ---------------- */
  function render(res) {
    state.result = res;
    state.stale = false;
    state.checkedText = input.value;

    var naCount = res.items.filter(function (i) { return i.status === 'NA'; }).length;
    var manualCount = res.manual.length;
    var vClass = VERDICT_CLASS[res.verdict] || 'v-neutral';

    var adds = res.items.filter(function (it) {
      return (it.status === 0 || it.status === 1) && it.missing.length && (it.evidence.length === 0 || it.id === 'M6');
    });

    var PR = ['M3', 'M5', 'M7', 'M1', 'M2', 'M4', 'M6'];
    var pqItems = res.items.filter(function (i) { return i.status === 0 || i.status === 1; });
    pqItems.sort(function (a, b) { return (a.status - b.status) || (PR.indexOf(a.id) - PR.indexOf(b.id)); });
    var pqTop = pqItems.slice(0, 3);

    var pqHtml = '<div class="pqs"><span class="lbl">' +
      (pqTop.length ? '가장 먼저 확인할 질문 ' + pqTop.length + '개' : '제출 전 최종 확인') + '</span><ol>';
    if (pqTop.length) {
      pqHtml += pqTop.map(function (it, i) {
        return '<li class="pq"><span class="pqrank">' + (i + 1) + '</span><div>' +
          '<span class="qtext">' + esc(it.question) + '</span>' +
          '<span class="who">' + it.id + ' · ' + esc(it.name) + ' · ' + X.STATUS_LABEL[it.status] +
          (typeof it.status === 'number' ? ' ' + it.status + '점' : '') + '</span>' +
        '</div></li>';
      }).join('');
    } else {
      pqHtml += '<li class="pq"><span class="pqrank">1</span><div><span class="qtext">' +
        esc(res.firstQuestion.question) + '</span></div></li>';
    }
    pqHtml += '</ol></div>';

    var html = '';
    html += '<nav class="secnav" aria-label="결과 섹션 바로가기"><span class="secnav-lbl">바로가기</span>' +
      '<a href="#secVerdict">종합판정</a>' +
      '<a href="#secChecks">점검표</a>' +
      '<a href="#secCards">원문카드</a>' +
      (adds.length ? '<a href="#secAdds">추가내용</a>' : '') +
      (res.deliveryRelated ? '<a href="#secSim">시뮬레이션</a>' : '') +
      '</nav>';
    html += '<div class="result-head"><h2 id="resultTitle" tabindex="-1">검사 결과</h2>' +
            '<p class="result-sub">' + (res.applicable.length ? countLabel(res.applicable.length) + ' 기준 · 만점 ' + res.max + '점' : '적용 항목 없음') + '</p></div>';

    html += '<div class="verdict" id="secVerdict">' +
      '<div class="verdict-top">' +
        '<span class="vbadge ' + vClass + '">' + esc(res.verdict) + '</span>' +
        '<div class="vscore"><strong>' + res.score + '</strong><span>/ ' + res.max + '</span></div>' +
      '</div>' +
      '<p class="score-note">' + countLabel(res.applicable.length) + ' · 해당 없음 ' + naCount + '개 · 수동 확인 ' + manualCount +
        '개 (해당 없음과 수동 확인은 점수 계산에서 제외) · ' + res.sentences.length + '개 문장 검사</p>' +
      pqHtml +
    '</div>';

    /* 점검표 */
    html += '<section class="sec" id="secChecks"><div class="sec-head"><h3>점검표</h3><p class="sec-note">항목을 누르면 판정 이유와 근거 원문이 펼쳐집니다.</p></div>';
    html += '<ol class="checks">';
    res.items.forEach(function (it) {
      var evHtml = '';
      if (it.evidence && it.evidence.length) {
        evHtml = '<div class="ev"><span class="lbl">근거 원문</span>' +
          it.evidence.map(function (e) {
            return '<blockquote>' + underline(e.text, X.HIGHLIGHT[it.id]) + '</blockquote>';
          }).join('') + '</div>';
      }
      var casesHtml = '';
      if (it.cases && it.cases.length > 1) {
        casesHtml = '<div class="cases"><table><thead><tr><th>과제 문장</th><th>판정</th></tr></thead><tbody>' +
          it.cases.map(function (c) {
            return '<tr><td>' + esc(c.text.length > 90 ? c.text.slice(0, 90) + '…' : c.text) + '</td><td>' +
              X.STATUS_LABEL[c.score] + (typeof c.score === 'number' ? ' ' + c.score + '점' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      var notesHtml = (it.notes && it.notes.length)
        ? '<ul class="notes">' + it.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '';
      var qHtml = (it.status === 0 || it.status === 1)
        ? '<p class="qline"><span class="lbl">확인 질문</span>' + esc(it.question) + '</p>' : '';

      html += '<li><details class="check">' +
        '<summary><span class="mid">' + it.id + '</span><span class="mname">' + esc(it.name) + '</span>' + statusPill(it.status) + '</summary>' +
        '<div class="check-body">' +
          '<p class="reason">' + esc(it.reason) + '</p>' + notesHtml + casesHtml + evHtml + qHtml +
        '</div></details></li>';
    });
    html += '</ol></section>';

    /* 원문별 카드 */
    var groups = groupCards(res);
    html += '<section class="sec" id="secCards"><div class="sec-head"><h3>원문별 검토 카드</h3>' +
      '<p class="sec-note">' + (groups.length ? '보완이 필요한 ' + groups.length + '개 문장만 표시합니다.' : '보완이 필요한 문장이 없습니다.') + '</p>' +
      '<button type="button" class="linkbtn" id="btnFull">' + (state.showFull ? '전체 원문 접기' : '전체 원문 보기') + '</button></div>';

    if (state.showFull) html += renderFullText(res);

    if (!groups.length) {
      html += '<div class="empty" style="padding:26px"><strong>지적된 문장이 없습니다.</strong>모든 적용 항목이 충족으로 판정되었습니다. 다만 제출 전 원문에 미작성 표시가 남아 있지 않은지 확인하세요.</div>';
    } else {
      html += '<div class="cards">' + groups.map(function (g) {
        var patterns = [];
        g.entries.forEach(function (e) { patterns = patterns.concat(X.HIGHLIGHT[e.id] || []); });
        var minStatus = Math.min.apply(null, g.entries.map(function (e) { return e.status; }));
        return '<article class="rcard' + (minStatus === 1 ? ' p1' : '') + '">' +
          '<div>' + g.entries.map(function (e) { return '<span class="tag">' + e.id + ' ' + esc(e.name) + '</span>'; }).join('') + '</div>' +
          '<blockquote class="src">' + underline(g.text, patterns) + '</blockquote>' +
          g.entries.map(function (e) {
            return '<div class="entry">' +
              '<p class="why"><span class="lbl">확인할 수 없는 조건</span>' + esc(e.reason) + '</p>' +
              '<p class="ask"><span class="lbl">현장 담당자에게 물을 질문</span><span class="qtext">' + esc(e.question) + '</span></p>' +
              (e.draft ? '<div class="draft"><span class="lbl">수정 초안</span><p class="draft-text">' + esc(e.draft) + '</p>' +
                '<button type="button" class="btn btn-xs" data-copy="' + esc(e.draft) + '">수정안 복사</button></div>' : '') +
            '</div>';
          }).join('') +
        '</article>';
      }).join('') + '</div>';
    }
    html += '</section>';

    /* 문서에 추가할 내용 (adds는 위에서 계산) */
    if (adds.length) {
      html += '<section class="sec" id="secAdds"><div class="sec-head"><h3>문서에 추가할 내용</h3>' +
        '<p class="sec-note">대응하는 원문 자체가 없는 조건입니다. 새 문장으로 보완해야 합니다.</p></div><ul class="addlist">';
      adds.forEach(function (it) {
        html += '<li>' +
          '<span class="tag">' + it.id + ' ' + esc(it.name) + '</span>' +
          '<p class="miss"><b>없는 항목:</b> ' + it.missing.map(esc).join(' · ') + '</p>' +
          '<p class="ask" style="margin-top:8px"><span class="lbl">확인 질문</span><span class="qtext">' + esc(it.question) + '</span></p>' +
          (it.draft ? '<div class="draft"><span class="lbl">추가할 문장 초안</span><p class="draft-text">' + esc(it.draft) + '</p>' +
            '<button type="button" class="btn btn-xs" data-copy="' + esc(it.draft) + '">수정안 복사</button></div>' : '') +
        '</li>';
      });
      html += '</ul></section>';
    }

    /* 지난 주문 시뮬레이션 */
    if (res.deliveryRelated) html += renderSim(res);

    /* 액션 */
    html += '<div class="actions no-print">' +
      '<button type="button" class="btn btn-primary" id="btnCopyInstruction">검토 요청문 복사</button>' +
      '<button type="button" class="btn" id="btnRecheck">다시 검사</button>' +
      '<button type="button" class="btn small" id="btnPrintSummary">요약 1장 인쇄</button>' +
      '<button type="button" class="btn small" id="btnPrintList">지적사항 목록 인쇄</button>' +
    '</div>';

    root.innerHTML = html;
    bindResult(res);
    renderPrint(res);
    if (res.deliveryRelated) simRender(res);
  }

  function renderFullText(res) {
    var tags = {};
    res.items.forEach(function (it) {
      (it.evidence || []).forEach(function (e) {
        if (!tags[e.sid]) tags[e.sid] = [];
        if (tags[e.sid].indexOf(it.id) < 0) tags[e.sid].push(it.id);
      });
    });
    return '<div class="fulltext"><ol>' + res.sentences.map(function (s) {
      var t = (tags[s.sid] || []).map(function (id) { return '<span class="tag">' + id + '</span>'; }).join('');
      var patterns = [];
      (tags[s.sid] || []).forEach(function (id) { patterns = patterns.concat(X.HIGHLIGHT[id] || []); });
      return '<li>' + underline(s.text, patterns) + (t ? '<div style="margin-top:6px">' + t + '</div>' : '') + '</li>';
    }).join('') + '</ol></div>';
  }

  function groupCards(res) {
    var map = new Map();
    res.items.forEach(function (it) {
      if (it.status !== 0 && it.status !== 1) return;
      (it.evidence || []).slice(0, 3).forEach(function (e) {
        if (!map.has(e.sid)) map.set(e.sid, { sid: e.sid, text: e.text, entries: [] });
        var card = map.get(e.sid);
        if (!card.entries.some(function (x) { return x.id === it.id; })) {
          card.entries.push({ id: it.id, name: it.name, status: it.status, reason: it.reason, question: it.question, draft: it.draft });
        }
      });
    });
    return Array.from(map.values()).sort(function (a, b) { return a.sid - b.sid; });
  }

  /* ---------------- 시뮬레이션 ---------------- */
  function renderSim(res) {
    var link = {
      0: '보고서에서 고객 납기를 판단할 시점을 확인하기 어렵습니다.',
      1: '납기의 뜻은 정했지만, 영업이 회신 전에 수량별로 확인하는 절차는 찾기 어렵습니다.',
      2: '보고서에 적힌 비교 절차를 적용하면 전량 약속 전에 200개 부족을 식별할 수 있습니다.'
    }[res.m7] || '';
    return '<section class="sim" id="secSim"><h3>이 보고서의 납기 기준을 지난 주문에 적용하면?</h3>' +
      '<p class="sim-note">가상 주문 · 보고서 점수와 별도 계산</p>' +
      '<dl class="cond">' +
        '<div><dt>고객 요청</dt><dd>금요일 15시까지 500개 도착</dd></div>' +
        '<div><dt>분할 납품 허용 시 최소 수량</dt><dd>300개</dd></div>' +
        '<div><dt>300개</dt><dd>목요일 12시 포장 완료 · 금요일 09시 출발 배차 확정</dd></div>' +
        '<div><dt>200개</dt><dd>금요일 16시 생산 완료 예정 · 포장·배차 미확정</dd></div>' +
        '<div><dt>운송시간</dt><dd>3시간</dd></div>' +
      '</dl>' +
      '<div class="switches">' +
        '<label><input type="checkbox" id="simSplit" checked><span>고객이 분할 납품 허용</span></label>' +
        '<label><input type="checkbox" id="simDispatch" checked><span>300개 금요일 09시 출발 확정</span></label>' +
      '</div>' +
      '<div id="simBody"></div>' +
      '<p class="m7link"><strong>M7 ' + X.STATUS_LABEL[res.m7] + ' 연결:</strong> ' + esc(link) + '</p>' +
    '</section>';
  }

  function simRender(res) {
    if (!res || !res.deliveryRelated) return;
    var split = $('simSplit'), dispatch = $('simDispatch'), body = $('simBody');
    if (!split || !dispatch || !body) return;
    var s = split.checked, d = dispatch.checked;

    var row300 = {
      arrival: d ? '금요일 12:00 도착 예정' : '배차 미확정 (물류팀 배차 확인 필요)',
      margin: d ? '3시간 여유' : '미확정',
      promise: s ? '선납 제안 가능' : '분할 불가'
    };
    var row200 = {
      arrival: '금요일 19:00 (생산 직후 출발 기준, 실제 도착시각 미확정)',
      margin: '최소 4시간 초과',
      promise: s ? '일정 재협의' : '분할 불가'
    };
    var row500 = {
      arrival: '미확정',
      margin: '마감 내 전량 납품 불가',
      promise: s ? '전량 일정 재협의' : '분할 불가 · 전량 일정 재협의'
    };
    var finalAction = !s ? '분할 납품이 불가하므로 전량 일정 재협의'
      : (d ? '300개 선납 제안, 200개는 일정 재협의'
           : '300개 배차 확정 여부를 먼저 확인한 뒤 선납 제안, 200개는 일정 재협의');

    function row(q, r) {
      return '<tr><td class="qty">' + q + '</td><td>' + esc(r.arrival) + '</td><td>' + esc(r.margin) + '</td><td>' + esc(r.promise) + '</td></tr>';
    }

    body.innerHTML = '<table class="simtab"><thead><tr><th>수량</th><th>도착 예정</th><th>마감(금 15시) 대비</th><th>고객 약속 판정</th></tr></thead><tbody>' +
      row('300개', row300) + row('200개', row200) + row('500개', row500) + '</tbody></table>' +
      '<p class="final">최종 조치: ' + esc(finalAction) + '</p>';
  }

  /* ---------------- 미작성/빈 상태 ---------------- */
  function renderStale() {
    state.stale = true;
    root.innerHTML = '<div class="stale-box">' +
      '<h2>본문이 변경됐습니다. 다시 검사해 주세요.</h2>' +
      '<p>입력한 본문이 마지막 검사 시점과 달라졌습니다. 이전 점수와 판정은 현재 문서의 결과가 아니므로 표시하지 않습니다.</p>' +
      '<button type="button" class="btn btn-primary" id="btnStaleRun">다시 검사</button>' +
      '</div>';
    $('btnStaleRun').addEventListener('click', run);
    var ps = $('printSheet');
    if (ps) ps.innerHTML = '';
  }

  function renderEmpty() {
    state.result = null;
    state.stale = false;
    root.innerHTML = '<div class="empty"><strong>아직 검사한 보고서가 없습니다.</strong>' +
      '보고서를 첨부하거나 본문을 붙여 넣으면, 가장 먼저 보완할 문장과 확인 질문이 표시됩니다.</div>';
    $('printSheet').innerHTML = '';
  }

  /* ---------------- 인쇄 ---------------- */
  function renderPrint(res) {
    if (!res) { $('printSheet').innerHTML = ''; return; }
    if (state.printMode === 'list') { renderPrintList(res); return; }
    var deficient = res.items.filter(function (i) { return i.status === 0 || i.status === 1; });
    deficient.sort(function (a, b) {
      var pr = ['M3', 'M5', 'M7', 'M1', 'M2', 'M4', 'M6'];
      return (a.status - b.status) || (pr.indexOf(a.id) - pr.indexOf(b.id));
    });
    var top = deficient.slice(0, 3);

    function cut(t, n) { return t.length > n ? t.slice(0, n) + '…' : t; }

    var html = '<h1>AI 도입 컨설팅 보고서 X-ray</h1>' +
      '<p class="sub">제출 전 점검 요약 · ' + new Date().toLocaleDateString('ko-KR') + '</p>' +
      '<div class="box"><table style="border:none"><tr>' +
        '<td style="border:none;width:50%"><div style="font-size:9pt;color:#555">종합 판정</div><div class="big">' + esc(res.verdict) + '</div></td>' +
        '<td style="border:none"><div style="font-size:9pt;color:#555">계산 점수</div><div class="big">' + res.score + ' / ' + res.max + '</div>' +
        '<div style="font-size:8.5pt;color:#555">' + countLabel(res.applicable.length) + ' 기준</div></td>' +
      '</tr></table></div>' +
      '<h2>항목별 점수</h2><table><thead><tr><th style="width:8%">번호</th><th style="width:27%">항목</th><th style="width:13%">판정</th><th>사유</th></tr></thead><tbody>';

    res.items.forEach(function (it) {
      html += '<tr><td>' + it.id + '</td><td>' + esc(it.name) + '</td><td>' +
        X.STATUS_LABEL[it.status] + (typeof it.status === 'number' ? ' ' + it.status + '점' : '') +
        '</td><td>' + esc(it.reason) + '</td></tr>';
    });
    html += '</tbody></table>';

    html += '<h2>우선 확인할 근거와 질문</h2>';
    if (!top.length) {
      html += '<p class="item">지적된 항목이 없습니다. 제출 전 미작성 표시가 남아 있지 않은지 확인하십시오.</p>';
    } else {
      top.forEach(function (it) {
        var src = (it.evidence && it.evidence[0]) ? cut(it.evidence[0].text, 110) : '문서에 대응하는 원문이 없습니다.';
        html += '<div class="item"><div><strong>' + it.id + ' ' + esc(it.name) + '</strong> · ' + X.STATUS_LABEL[it.status] +
          (typeof it.status === 'number' ? ' ' + it.status + '점' : '') + '</div>' +
          '<div class="src">원문: ' + esc(src) + '</div>' +
          '<div class="q">질문: ' + esc(it.question) + '</div></div>';
      });
    }
    html += '<p class="foot">이 요약은 브라우저 안에서 실행된 규칙 검사 결과입니다. 해당 없음·수동 확인 항목은 점수 계산에서 제외됩니다.</p>';
    $('printSheet').innerHTML = html;
  }

  /* 인쇄 2종: 고객사 전달용 지적사항 목록 */
  function renderPrintList(res) {
    var PR = ['M3', 'M5', 'M7', 'M1', 'M2', 'M4', 'M6'];
    var deficient = res.items.filter(function (i) { return i.status === 0 || i.status === 1; });
    deficient.sort(function (a, b) {
      return (a.status - b.status) || (PR.indexOf(a.id) - PR.indexOf(b.id));
    });
    function cut(t, n) { return t.length > n ? t.slice(0, n) + '…' : t; }

    var html = '<h1>AI 도입 컨설팅 보고서 — 지적사항 목록</h1>' +
      '<p class="sub">제출 전 검토 지적 ' + deficient.length + '건 · ' + new Date().toLocaleDateString('ko-KR') + '</p>';

    if (!deficient.length) {
      html += '<p class="item">지적된 항목이 없습니다. 원문의 미작성 표시가 남아 있지 않은지만 확인해 주십시오.</p>';
    }

    deficient.forEach(function (it, i) {
      var src = (it.evidence && it.evidence.length)
        ? it.evidence.slice(0, 2).map(function (e) { return '“' + esc(cut(e.text, 150)) + '”'; }).join(' ')
        : '문서에 대응하는 원문이 없습니다. 새 문장으로 보완해야 합니다.';
      html += '<div class="citem">' +
        '<div class="chead">' + (i + 1) + '. ' + it.id + ' ' + esc(it.name) + '</div>' +
        '<div class="src">지적 원문: ' + src + '</div>' +
        '<div class="ask">확인이 필요한 점: ' + esc(it.reason) + '</div>' +
        '<div class="q">요청: ' + esc(it.question) + '</div>' +
        (it.draft ? '<div class="draft">수정 초안: ' + esc(it.draft) + '</div>' : '') +
      '</div>';
    });

    html += '<p class="foot">이 목록은 문서 검토 결과이며, 지적 근거는 원문 인용으로 표시했습니다.</p>';
    $('printSheet').innerHTML = html;
  }

  /* ---------------- 수정 지시문 ---------------- */
  function instructionText(res) {
    var PR = ['M3', 'M5', 'M7', 'M1', 'M2', 'M4', 'M6'];
    var deficient = res.items.filter(function (i) { return i.status === 0 || i.status === 1; });
    var ranked = deficient.slice().sort(function (a, b) {
      return (a.status - b.status) || (PR.indexOf(a.id) - PR.indexOf(b.id));
    });
    var top = ranked.slice(0, 3);

    var lines = [];
    lines.push('[AI 도입 컨설팅 보고서 X-ray] 수정 요청');
    lines.push('');

    /* 1) 한 문단 요약 — 총평 + 우선 3건 + 요청 사항 */
    var head = '제출 전 검토 결과, ' + countLabel(res.applicable.length) + ' 기준 ' + res.score + '/' + res.max +
      '점으로 "' + res.verdict + '" 판정입니다.';
    if (!deficient.length) {
      head += ' 보완이 필요한 항목은 없으며, 원문에 남은 미작성 표시만 확인해 주시면 됩니다.';
      lines.push(head);
      return lines.join('\n');
    }
    head += ' 지적 ' + deficient.length + '건 가운데 우선 ' + top.length + '건(' +
      top.map(function (it) { return it.id + ' ' + it.name; }).join(', ') + ')을 먼저 확인 부탁드립니다.';
    lines.push(head);
    lines.push('');

    lines.push('요청 사항');
    top.forEach(function (it, i) {
      lines.push((i + 1) + '. [' + it.id + ' ' + it.name + '] ' + it.question);
    });
    lines.push('');
    lines.push('--- 항목별 상세 ---');
    lines.push('');

    /* 2) 항목별 상세 — 판정 이유·원문·빠진 조건·초안 (기존 문구 그대로) */
    deficient.forEach(function (it) {
      lines.push('[' + it.id + ' ' + it.name + '] ' + X.STATUS_LABEL[it.status] + ' ' + it.status + '점');
      lines.push('- 판정 이유: ' + it.reason);
      if (it.evidence && it.evidence.length) {
        it.evidence.slice(0, 3).forEach(function (e) { lines.push('- 해당 원문: "' + e.text + '"'); });
      } else {
        lines.push('- 해당 원문: 없음 (문서에 추가해야 합니다)');
      }
      if (it.missing && it.missing.length) lines.push('- 빠진 조건: ' + it.missing.join(', '));
      lines.push('- 확인 질문: ' + it.question);
      if (it.draft) lines.push('- 수정 초안: ' + it.draft);
      lines.push('');
    });
    return lines.join('\n');
  }

  /* ---------------- 액션 ---------------- */
  function run() {
    var text = input.value;
    if (String(text || '').replace(/\s/g, '').length < 30) {
      input.focus();
      toast('검사할 보고서 본문을 30자 이상 붙여 넣어 주세요.');
      return;
    }
    var res = X.analyze(text);
    state.showFull = false;
    render(res);
    if (window.innerWidth < NARROW) {
      var t = $('resultTitle');
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); try { t.focus({ preventScroll: true }); } catch (e) { } }
    }
  }

  function loadSample(key) {
    input.value = X.SAMPLES[key];
    updateCount();
    run();
  }

  function resetAll() {
    input.value = '';
    state.checkedText = '';
    updateCount();
    state.showFull = false;
    renderEmpty();
    closeModal();
    toast('초기화했습니다.');
    input.focus();
  }

  function updateCount() {
    $('charCount').textContent = input.value.length.toLocaleString('ko-KR') + '자';
  }

  /* ---------------- 복사 ---------------- */
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  function openModal(text) {
    $('copyArea').value = text;
    $('copyModal').hidden = false;
    var a = $('copyArea');
    a.focus();
    a.select();
  }
  function closeModal() { $('copyModal').hidden = true; }

  function copyText(text, btn) {
    var done = function () { if (btn) { var o = btn.textContent; btn.textContent = '복사됨'; setTimeout(function () { btn.textContent = o; }, 1400); } toast('복사했습니다.'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { openModal(text); });
      } else {
        openModal(text);
      }
    } catch (e) { openModal(text); }
  }

  /* ---------------- 이벤트 ---------------- */
  function doPrint(res, mode) {
    state.printMode = mode;
    renderPrint(res);
    var restore = function () {
      window.removeEventListener('afterprint', restore);
      state.printMode = 'summary';
      renderPrint(res);
    };
    window.addEventListener('afterprint', restore);
    window.print();
  }

  function bindResult(res) {
    var full = $('btnFull');
    if (full) full.addEventListener('click', function () {
      state.showFull = !state.showFull;
      render(res);
    });
    var copyBtn = $('btnCopyInstruction');
    if (copyBtn) copyBtn.addEventListener('click', function () { copyText(instructionText(res), copyBtn); });
    var re = $('btnRecheck');
    if (re) re.addEventListener('click', run);
    var ps = $('btnPrintSummary');
    if (ps) ps.addEventListener('click', function () { doPrint(res, 'summary'); });
    var pl = $('btnPrintList');
    if (pl) pl.addEventListener('click', function () { doPrint(res, 'list'); });

    root.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () { copyText(b.getAttribute('data-copy'), b); });
    });
    var s1 = $('simSplit'), s2 = $('simDispatch');
    if (s1) s1.addEventListener('change', function () { simRender(res); });
    if (s2) s2.addEventListener('change', function () { simRender(res); });
  }

  input.addEventListener('input', function () {
    updateCount();
    if (state.result && input.value !== state.checkedText && !state.stale) renderStale();
  });

  $('btnRun').addEventListener('click', run);
  $('btnReset').addEventListener('click', resetAll);
  $('btnSampleA').addEventListener('click', function () { loadSample('A'); });
  $('btnPaste').addEventListener('click', function () {
    input.focus();
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('btnSample').addEventListener('click', function () { loadSample('A'); });
  $('btnSampleB').addEventListener('click', function () { loadSample('B'); });
  $('copyClose').addEventListener('click', closeModal);
  /* ---- 파일 업로드 (pptx / txt) ---- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

  function unzipIndex(buf) {
    var b = new Uint8Array(buf), eocd = -1;
    for (var i = b.length - 22; i >= 0 && i > b.length - 66000; i--) {
      if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('압축 구조를 읽지 못했습니다.');
    var count = u16(b, eocd + 10), cdOff = u32(b, eocd + 16), out = {}, p = cdOff;
    for (var k = 0; k < count; k++) {
      if (u32(b, p) !== 0x02014b50) break;
      var method = u16(b, p + 10), csize = u32(b, p + 20),
          nlen = u16(b, p + 28), elen = u16(b, p + 30), clen = u16(b, p + 32),
          loff = u32(b, p + 42),
          name = new TextDecoder('utf-8').decode(b.subarray(p + 46, p + 46 + nlen));
      out[name] = { method: method, csize: csize, loff: loff };
      p += 46 + nlen + elen + clen;
    }
    return out;
  }

  async function inflateEntry(b, ent) {
    var nlen = u16(b, ent.loff + 26), elen = u16(b, ent.loff + 28),
        start = ent.loff + 30 + nlen + elen,
        raw = b.subarray(start, start + ent.csize);
    if (ent.method === 0) return raw;
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 압축 해제를 지원하지 않습니다.');
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([raw]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /* XML 문자 참조 해석: openpyxl 등은 한글을 &#54637; 형태로 저장한다 */
  function xmlUnescape(s) {
    return s.replace(/&#x([0-9a-fA-F]+);/g, function (_, h) { return String.fromCodePoint(parseInt(h, 16)); })
            .replace(/&#(\d+);/g, function (_, d) { return String.fromCodePoint(parseInt(d, 10)); })
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }

  function xmlToText(xml) {
    var txt = new TextDecoder('utf-8').decode(xml);
    var paras = txt.split(/<\/a:p>/);
    return paras.map(function (p) {
      var m = p.match(/<a:t>[\s\S]*?<\/a:t>/g) || [];
      return m.map(function (t) { return xmlUnescape(t.replace(/<[^>]+>/g, '')); }).join(' ').trim();
    }).filter(Boolean).join('\n');
  }

  async function pptxToText(file) {
    var buf = await file.arrayBuffer(), idx = unzipIndex(buf);
    var slides = Object.keys(idx).filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); });
    if (!slides.length) throw new Error('슬라이드 텍스트를 찾지 못했습니다. PPTX 파일인지 확인해 주세요.');
    slides.sort(function (a, b) { return parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10); });
    var out = [];
    for (var i = 0; i < slides.length; i++) {
      var xml = await inflateEntry(new Uint8Array(buf), idx[slides[i]]);
      var t = xmlToText(xml);
      if (t) out.push('[' + (i + 1) + '페이지]\n' + t);
    }
    if (!out.length) throw new Error('슬라이드에서 텍스트를 찾지 못했습니다. 이미지로만 된 PPT는 읽을 수 없습니다.');
    return out.join('\n\n');
  }

  /* 문서 공통: zip 안의 특정 확장자 XML 모으기 */
  async function zipText(file, pick, tagList, label) {
    var buf = await file.arrayBuffer(), b = new Uint8Array(buf), idx = unzipIndex(buf);
    var names = Object.keys(idx).filter(pick).sort();
    if (!names.length) throw new Error(label + ' 문서 구조를 읽지 못했습니다.');
    var out = [];
    for (var i = 0; i < names.length; i++) {
      var xml = new TextDecoder('utf-8').decode(await inflateEntry(b, idx[names[i]]));
      var t = xmlBlockText(xml, tagList);
      if (t) out.push(names.length > 1 ? ('[' + baseName(names[i]) + ']\n' + t) : t);
    }
    if (!out.length) throw new Error(label + ' 문서에서 텍스트를 찾지 못했습니다.');
    return out.join('\n\n');
  }

  function baseName(n) { return n.split('/').pop().replace(/\.xml$/i, ''); }

  /* 지정 태그들의 텍스트만, 문단 단위로 이어 붙임 */
  function xmlBlockText(xml, tags) {
    var paras = xml.split(/<\/(?:w:p|a:p|hp:p|row)>/);
    var re = new RegExp('<(?:' + tags.join('|') + ')(?:\\s[^>]*)?>([\\s\\S]*?)</(?:' + tags.join('|') + ')>', 'g');
    return paras.map(function (p) {
      var out = '', m;
      re.lastIndex = 0;
      while ((m = re.exec(p))) out += xmlUnescape(m[1].replace(/<[^>]+>/g, ''));
      return out.replace(/\s+/g, ' ').trim();
    }).filter(Boolean).join('\n');
  }

  async function docxToText(file) {
    return await zipText(file, function (n) { return n === 'word/document.xml'; }, ['w:t'], 'DOCX');
  }

  async function xlsxToText(file) {
    var buf = await file.arrayBuffer(), b = new Uint8Array(buf), idx = unzipIndex(buf);
    /* 공유 문자열 */
    var shared = [];
    if (idx['xl/sharedStrings.xml']) {
      var sx = new TextDecoder('utf-8').decode(await inflateEntry(b, idx['xl/sharedStrings.xml']));
      shared = sx.split(/<\/si>/).map(function (si) {
        var m = si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
        return m.map(function (t) { return xmlUnescape(t.replace(/<[^>]+>/g, '')); }).join('');
      });
    }
    var sheets = Object.keys(idx).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort();
    if (!sheets.length) throw new Error('엑셀 시트를 찾지 못했습니다.');
    var out = [];
    for (var s = 0; s < sheets.length; s++) {
      var sx2 = new TextDecoder('utf-8').decode(await inflateEntry(b, idx[sheets[s]]));
      var rows = sx2.split(/<\/row>/), lines = [];
      rows.forEach(function (row) {
        var cells = row.match(/<c[^>]*>[\s\S]*?<\/c>/g) || [];
        var vals = cells.map(function (c) {
          var v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
          var t = (c.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1];
          if (t !== undefined) return xmlUnescape(t.replace(/<[^>]+>/g, ''));
          if (v === undefined) return '';
          if (/t="s"/.test(c)) return shared[parseInt(v, 10)] || '';
          return v;
        }).filter(function (x) { return x !== ''; });
        if (vals.length) lines.push(vals.join(' | '));
      });
      if (lines.length) out.push('[' + baseName(sheets[s]) + ']\n' + lines.join('\n'));
    }
    if (!out.length) throw new Error('엑셀에서 텍스트를 찾지 못했습니다.');
    return out.join('\n\n');
  }

  async function hwpxToText(file) {
    return await zipText(file, function (n) { return /^Contents\/section\d*\.xml$/.test(n); }, ['hp:t', 't'], 'HWPX');
  }

  async function pdfToText(file) {
    var buf = await file.arrayBuffer(), b = new Uint8Array(buf);
    /* 압축 스트림 풀기 → 텍스트 연산자 추출 */
    var latin = new TextDecoder('latin1').decode(b);
    var chunks = [], re = /stream\r?\n/g, m;
    while ((m = re.exec(latin))) {
      var start = m.index + m[0].length, end = latin.indexOf('endstream', start);
      if (end < 0) continue;
      var raw = b.subarray(start, end);
      try {
        var ds = new DecompressionStream('deflate');
        var st = new Blob([raw]).stream().pipeThrough(ds);
        var dec = new TextDecoder('latin1').decode(new Uint8Array(await new Response(st).arrayBuffer()));
        chunks.push(dec);
      } catch (e) { /* 압축 안 된 스트림은 무시 */ }
    }
    var text = '';
    chunks.forEach(function (c) {
      var t, pre = /\((?:\\.|[^\\()])*\)\s*Tj|\[(?:[^\]]|\\.)*\]\s*TJ/g;
      while ((t = pre.exec(c))) {
        var s = t[0];
        if (s.charAt(0) === '[') {
          var inner = s.match(/\((?:\\.|[^\\()])*\)/g) || [];
          text += inner.map(function (x) { return x.slice(1, -1); }).join('') + ' ';
        } else {
          text += s.replace(/\)\s*Tj$/, '').slice(1) + ' ';
        }
      }
      text += '\n';
    });
    if (text.replace(/\s/g, '').length < 30) {
      /* 압축되지 않은 스트림 폴백 */
      var rt = /\(((?:\\.|[^\\()])*)\)\s*Tj/g, tm;
      while ((tm = rt.exec(latin))) text += tm[1] + ' ';
    }
    text = text.replace(/\\[()\\]/g, ' ').replace(/[ \t]+/g, ' ').trim();
    if (text.replace(/\s/g, '').length < 30) {
      throw new Error('PDF 본문을 읽지 못했습니다. 현재 한글 PDF(글꼴이 글자 코드로만 저장된 경우)와 일부 압축 방식은 지원되지 않습니다. 어려우면 본문을 복사해 붙여넣어 주세요.');
    }
    return '[PDF]\n' + text;
  }

  async function readUpload(file) {
    var name = (file.name || '').toLowerCase();
    if (/\.(txt|md|csv)$/.test(name)) {
      var rawTxt = await file.text();
      if ((rawTxt.match(/\uFFFD/g) || []).length > 3) {
        throw new Error('파일 인코딩을 읽지 못했습니다. UTF-8로 저장한 뒤 다시 올려 주세요.');
      }
      return rawTxt;
    }
    if (/\.pptx$/.test(name)) return await pptxToText(file);
    if (/\.docx$/.test(name)) return await docxToText(file);
    if (/\.xlsx$/.test(name)) return await xlsxToText(file);
    if (/\.hwpx$/.test(name)) return await hwpxToText(file);
    if (/\.pdf$/.test(name)) return await pdfToText(file);
    if (/\.(ppt|xls|doc)$/.test(name)) throw new Error('구형 ' + name.split('.').pop() + ' 형식은 지원하지 않습니다. 같은 파일을 .pptx·.xlsx·.docx로 저장해 올려 주세요.');
    if (/\.hwp$/.test(name)) throw new Error('구형 .hwp는 지원하지 않습니다. 한글에서 .hwpx 또는 PDF로 저장해 올려 주세요.');
    throw new Error('지원하지 않는 형식입니다. PPTX · DOCX · XLSX · HWPX · PDF · TXT를 올려 주세요.');
  }


  /* ---- 첨부 처리 (드래그·선택 → 추출 → 자동 검사) ---- */
  var uploadSeq = 0;
  var lastExtract = null;

  function attStage(step, on) {
    var box = $('attStage');
    if (!box) return;
    box.hidden = false;
    box.querySelectorAll('li').forEach(function (li) {
      var d = li.getAttribute('data-step');
      var si = on ? on.indexOf(step) : -1, end = si > -1 ? si : 99;
      li.classList.toggle('on', d === step);
      li.classList.remove('err');
      li.classList.toggle('passed', !!on && on.indexOf(d) > -1 && on.indexOf(d) < end);
    });
  }
  function attStageHide() { var b = $('attStage'); if (b) { b.hidden = true; } }

  function resetAttachmentView() {
    $('attInfo').hidden = true;
    $('attName').textContent = '—';
    $('attMeta').textContent = '';
    $('attBadge').textContent = '';
    attStageHide();
  }

  function clearResultForNewFile() {
    state.result = null;
    state.checkedText = '';
    renderEmpty();
  }

  function extOf(name) { return (name.split('.').pop() || '').toUpperCase(); }

  function handleFile(f) {
    if (!f) return;
    var seq = ++uploadSeq;
    clearResultForNewFile();
    resetAttachmentView();
    attStage('read', []);

    $('attInfo').hidden = false;
    $('attBadge').textContent = extOf(f.name);
    $('attName').textContent = f.name;
    $('attMeta').textContent = (f.size / 1024).toFixed(0) + 'KB · 읽는 중…';

    readUpload(f).then(function (text) {
      if (seq !== uploadSeq) return;              /* 더 최근 파일이 있으면 무시 */
      if (!text || !text.replace(/\s/g, '')) throw new Error('본문이 비어 있습니다.');
      attStage('extract', ['read', 'extract']);
      input.value = text;
      updateCount();
      lastExtract = { name: f.name, text: text };
      $('attMeta').textContent = (f.size / 1024).toFixed(0) + 'KB · ' +
        text.replace(/\s/g, '').length + '자 추출';
      attStage('check', ['read', 'extract']);
      var res = X.analyze(text);
      if (seq !== uploadSeq) return;
      render(res);
      state.checkedText = input.value;
      attStage('done', ['read', 'extract', 'check']);
      $('attMeta').textContent = (f.size / 1024).toFixed(0) + 'KB · ' +
        text.replace(/\s/g, '').length + '자 · ' + res.score + '/' + res.max + ' 검사 완료';
    })['catch'](function (e) {
      if (seq !== uploadSeq) return;
      attStage('extract', ['read']);
      var failLi = document.querySelector('#attStage li[data-step="extract"]');
      if (failLi) failLi.classList.add('err');
      $('attMeta').textContent = '본문 추출 실패';
      toast((e && e.message) || '파일을 읽지 못했습니다.');
    });
  }

  $('btnAttach').addEventListener('click', function () { $('fileInput').click(); });
  $('btnReplace').addEventListener('click', function () { $('fileInput').click(); });
  $('fileInput').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    handleFile(f);
  });
  $('btnDetach').addEventListener('click', function () {
    uploadSeq++;
    lastExtract = null;
    input.value = '';
    updateCount();
    resetAttachmentView();
    clearResultForNewFile();
    toast('첨부를 해제했습니다.');
  });
  $('btnShowText').addEventListener('click', function () {
    input.focus();
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (input.setSelectionRange) { input.setSelectionRange(0, 0); }
  });

  /* 드래그 앤 드롭: 첨부 영역 + 본문칸 */
  ['attZone', 'docInput'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    ['dragenter', 'dragover'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.preventDefault(); el.classList.add('drop-hover'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.preventDefault(); el.classList.remove('drop-hover'); });
    });
    el.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
  });

  /* ---- 사용 매뉴얼 ---- */
  function openManual() { $('manualModal').hidden = false; $('manualClose').focus(); }
  function closeManual() { $('manualModal').hidden = true; $('btnManual').focus(); }
  $('btnManual').addEventListener('click', openManual);
  $('manualClose').addEventListener('click', closeManual);
  $('manualModal').addEventListener('click', function (e) { if (e.target === $('manualModal')) closeManual(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('manualModal').hidden) closeManual();
  });
  $('copyModal').addEventListener('click', function (e) { if (e.target === $('copyModal')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  /* 첫 실행: 가상 초안 입력 + 검사 완료 상태 */
  loadSample('A');
})();
