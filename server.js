const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 10000;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml"
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  let filePath = path.join(PUBLIC_DIR, urlPath === "/" ? "index.html" : urlPath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      filePath = path.join(PUBLIC_DIR, "index.html");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
});

// 1~2세대 타입 상성표 (공격타입 -> 방어타입 배율)
// 미기재 조합은 1배
const TYPE_CHART = {
  노말: { 바위: 0.5, 강철: 0.5, 고스트: 0 },
  불: { 풀: 2, 얼음: 2, 벌레: 2, 강철: 2, 불: 0.5, 물: 0.5, 바위: 0.5, 드래곤: 0.5 },
  물: { 불: 2, 땅: 2, 바위: 2, 물: 0.5, 풀: 0.5, 드래곤: 0.5 },
  풀: { 물: 2, 땅: 2, 바위: 2, 불: 0.5, 풀: 0.5, 독: 0.5, 비행: 0.5, 벌레: 0.5, 드래곤: 0.5, 강철: 0.5 },
  전기: { 물: 2, 비행: 2, 풀: 0.5, 전기: 0.5, 드래곤: 0.5, 땅: 0 },
  얼음: { 풀: 2, 땅: 2, 비행: 2, 드래곤: 2, 불: 0.5, 물: 0.5, 얼음: 0.5, 강철: 0.5 },
  격투: { 노말: 2, 얼음: 2, 바위: 2, 악: 2, 강철: 2, 독: 0.5, 비행: 0.5, 에스퍼: 0.5, 벌레: 0.5, 고스트: 0 },
  독: { 풀: 2, 독: 0.5, 땅: 0.5, 바위: 0.5, 고스트: 0.5, 강철: 0 },
  땅: { 불: 2, 전기: 2, 독: 2, 바위: 2, 강철: 2, 풀: 0.5, 벌레: 0.5, 비행: 0 },
  비행: { 풀: 2, 격투: 2, 벌레: 2, 전기: 0.5, 바위: 0.5, 강철: 0.5 },
  에스퍼: { 격투: 2, 독: 2, 에스퍼: 0.5, 강철: 0.5, 악: 0 },
  벌레: { 풀: 2, 에스퍼: 2, 악: 2, 불: 0.5, 격투: 0.5, 독: 0.5, 비행: 0.5, 고스트: 0.5, 강철: 0.5 },
  바위: { 불: 2, 얼음: 2, 비행: 2, 벌레: 2, 격투: 0.5, 땅: 0.5, 강철: 0.5 },
  고스트: { 에스퍼: 2, 고스트: 2, 악: 0.5, 강철: 0.5, 노말: 0 },
  드래곤: { 드래곤: 2, 강철: 0.5 },
  악: { 에스퍼: 2, 고스트: 2, 격투: 0.5, 악: 0.5, 강철: 0.5 },
  강철: { 얼음: 2, 바위: 2, 불: 0.5, 물: 0.5, 전기: 0.5, 강철: 0.5 }
};

function getTypeEffectiveness(moveType, defTypes) {
  let mult = 1;
  const row = TYPE_CHART[moveType] || {};
  for (const t of defTypes) {
    if (Object.prototype.hasOwnProperty.call(row, t)) {
      mult *= row[t];
    }
  }
  return mult;
}

// 기술 데이터베이스
const MOVES = {
  몸통박치기: { name: "몸통박치기", type: "노말", power: 40, acc: 100, cat: "물리" },
  할퀴기: { name: "할퀴기", type: "노말", power: 40, acc: 100, cat: "물리" },
  전광석화: { name: "전광석화", type: "노말", power: 40, acc: 100, cat: "물리", priority: 1 },
  깨물어부수기: { name: "깨물어부수기", type: "악", power: 80, acc: 100, cat: "물리", defDrop: 1 },
  누르기: { name: "누르기", type: "노말", power: 85, acc: 100, cat: "물리", paraChance: 0.25 },
  파괴광선: { name: "파괴광선", type: "노말", power: 120, acc: 85, cat: "특수" },
  은혜갚기: { name: "은혜갚기", type: "노말", power: 95, acc: 100, cat: "물리" },
  삼색펀치_불꽃: { name: "불꽃펀치", type: "불", power: 75, acc: 100, cat: "물리", burnChance: 0.15 },
  불꽃세례: { name: "불꽃세례", type: "불", power: 40, acc: 100, cat: "특수", burnChance: 0.1 },
  화염방사: { name: "화염방사", type: "불", power: 90, acc: 100, cat: "특수", burnChance: 0.15 },
  불대문자: { name: "불대문자", type: "불", power: 115, acc: 85, cat: "특수", burnChance: 0.2 },
  신성불꽃: { name: "신성불꽃", type: "불", power: 100, acc: 95, cat: "물리", burnChance: 0.45 },

  물대포: { name: "물대포", type: "물", power: 40, acc: 100, cat: "특수" },
  거품광선: { name: "거품광선", type: "물", power: 65, acc: 100, cat: "특수" },
  파도타기: { name: "파도타기", type: "물", power: 90, acc: 100, cat: "특수" },
  하이드로펌프: { name: "하이드로펌프", type: "물", power: 115, acc: 80, cat: "특수" },
  폭포오르기: { name: "폭포오르기", type: "물", power: 80, acc: 100, cat: "물리" },
  소용돌이: { name: "소용돌이", type: "물", power: 55, acc: 95, cat: "특수" },

  덩굴채찍: { name: "덩굴채찍", type: "풀", power: 45, acc: 100, cat: "물리" },
  잎날가르기: { name: "잎날가르기", type: "풀", power: 60, acc: 95, cat: "물리", highCrit: true },
  솔라빔: { name: "솔라빔", type: "풀", power: 110, acc: 90, cat: "특수" },
  기가드레인: { name: "기가드레인", type: "풀", power: 75, acc: 100, cat: "특수", drain: 0.5 },

  전기쇼크: { name: "전기쇼크", type: "전기", power: 40, acc: 100, cat: "특수", paraChance: 0.1 },
  번개펀치: { name: "번개펀치", type: "전기", power: 75, acc: 100, cat: "물리", paraChance: 0.15 },
  "10만볼트": { name: "10만볼트", type: "전기", power: 90, acc: 100, cat: "특수", paraChance: 0.15 },
  번개: { name: "번개", type: "전기", power: 115, acc: 75, cat: "특수", paraChance: 0.25 },
  전자포: { name: "전자포", type: "전기", power: 100, acc: 70, cat: "특수", paraChance: 0.8 },

  냉동빔: { name: "냉동빔", type: "얼음", power: 90, acc: 100, cat: "특수" },
  눈보라: { name: "눈보라", type: "얼음", power: 110, acc: 75, cat: "특수" },
  냉동펀치: { name: "냉동펀치", type: "얼음", power: 75, acc: 100, cat: "물리" },
  얼음뭉치: { name: "얼음뭉치", type: "얼음", power: 45, acc: 100, cat: "물리", priority: 1 },

  무릎차기: { name: "무릎차기", type: "격투", power: 70, acc: 95, cat: "물리" },
  지구던지기: { name: "지구던지기", type: "격투", power: 75, acc: 100, cat: "물리" },
  크로스촙: { name: "크로스촙", type: "격투", power: 100, acc: 85, cat: "물리", highCrit: true },
  메가혼: { name: "메가혼", type: "벌레", power: 120, acc: 85, cat: "물리" },
  시그널빔: { name: "시그널빔", type: "벌레", power: 75, acc: 100, cat: "특수" },
  연속자르기: { name: "연속자르기", type: "벌레", power: 65, acc: 95, cat: "물리" },

  오물폭탄: { name: "오물폭탄", type: "독", power: 90, acc: 100, cat: "특수", psnChance: 0.3 },
  독찌르기: { name: "독찌르기", type: "독", power: 65, acc: 100, cat: "물리", psnChance: 0.3 },

  구멍파기: { name: "구멍파기", type: "땅", power: 80, acc: 100, cat: "물리" },
  지진: { name: "지진", type: "땅", power: 100, acc: 100, cat: "물리" },
  진흙뿌리기: { name: "진흙뿌리기", type: "땅", power: 40, acc: 100, cat: "특수" },

  제비반환: { name: "제비반환", type: "비행", power: 65, acc: 100, cat: "물리" },
  공중날기: { name: "공중날기", type: "비행", power: 90, acc: 95, cat: "물리" },
  에어로블라스트: { name: "에어로블라스트", type: "비행", power: 100, acc: 95, cat: "특수", highCrit: true },
  폭풍: { name: "폭풍", type: "비행", power: 105, acc: 80, cat: "특수" },

  사이코키네시스: { name: "사이코키네시스", type: "에스퍼", power: 90, acc: 100, cat: "특수", spDefDrop: 1 },
  환상빔: { name: "환상빔", type: "에스퍼", power: 65, acc: 100, cat: "특수" },
  미래예지: { name: "미래예지", type: "에스퍼", power: 100, acc: 95, cat: "특수" },

  섀도볼: { name: "섀도볼", type: "고스트", power: 80, acc: 100, cat: "특수", spDefDrop: 1 },
  병목치기: { name: "병목치기", type: "고스트", power: 55, acc: 100, cat: "물리" },

  암석봉인: { name: "암석봉인", type: "바위", power: 60, acc: 90, cat: "물리" },
  스톤샤워: { name: "스톤샤워", type: "바위", power: 80, acc: 90, cat: "물리" },
  원시의힘: { name: "원시의힘", type: "바위", power: 65, acc: 100, cat: "특수" },

  아이언테일: { name: "아이언테일", type: "강철", power: 100, acc: 80, cat: "물리", defDrop: 1 },
  메탈크로우: { name: "메탈크로우", type: "강철", power: 55, acc: 95, cat: "물리", atkUp: 1 },
  강철날개: { name: "강철날개", type: "강철", power: 75, acc: 90, cat: "물리" },

  용의숨결: { name: "용의숨결", type: "드래곤", power: 65, acc: 100, cat: "특수", paraChance: 0.2 },
  역린: { name: "역린", type: "드래곤", power: 110, acc: 90, cat: "물리" },

  악의파동: { name: "악의파동", type: "악", power: 80, acc: 100, cat: "특수" },
  바크아웃: { name: "바크아웃", type: "악", power: 60, acc: 95, cat: "특수", spAtkDrop: 1 },
  기습: { name: "기습", type: "악", power: 70, acc: 100, cat: "물리", priority: 1 },

  // 회복/버프/디버프 기술(위력 0 또는 보조)
  치유파동_회복: { name: "아침햇살", type: "노말", power: 0, acc: 100, cat: "변화", healRatio: 0.5 },
  달의빛_회복: { name: "달의빛", type: "노말", power: 0, acc: 100, cat: "변화", healRatio: 0.5 },
  우유마시기: { name: "우유마시기", type: "노말", power: 0, acc: 100, cat: "변화", healRatio: 0.5 },
  칼춤: { name: "칼춤", type: "노말", power: 0, acc: 100, cat: "변화", atkUp: 2 },
  고속이동: { name: "고속이동", type: "에스퍼", power: 0, acc: 100, cat: "변화", spdUp: 2 },
  명상: { name: "명상", type: "에스퍼", power: 0, acc: 100, cat: "변화", spAtkUp: 1, spDefUp: 1 },
  단단해지기: { name: "단단해지기", type: "노말", power: 0, acc: 100, cat: "변화", defUp: 1 },
  도발_위협: { name: "으르렁거리기", type: "악", power: 0, acc: 100, cat: "변화", atkDrop: 1 }
};

function defaultMovesForTypes(types, role = "balanced") {
  const mainType = types[0];
  const subType = types[1];
  const typeAttackMap = {
    노말: ["몸통박치기", "전광석화", "누르기", "파괴광선"],
    불: ["불꽃세례", "삼색펀치_불꽃", "화염방사", "불대문자"],
    물: ["물대포", "거품광선", "파도타기", "하이드로펌프"],
    풀: ["덩굴채찍", "잎날가르기", "기가드레인", "솔라빔"],
    전기: ["전기쇼크", "번개펀치", "10만볼트", "번개"],
    얼음: ["얼음뭉치", "냉동펀치", "냉동빔", "눈보라"],
    격투: ["무릎차기", "지구던지기", "크로스촙", "역린"],
    독: ["독찌르기", "오물폭탄", "섀도볼", "몸통박치기"],
    땅: ["진흙뿌리기", "구멍파기", "지진", "스톤샤워"],
    비행: ["제비반환", "강철날개", "공중날기", "폭풍"],
    에스퍼: ["환상빔", "사이코키네시스", "미래예지", "섀도볼"],
    벌레: ["연속자르기", "시그널빔", "메가혼", "지진"],
    바위: ["암석봉인", "원시의힘", "스톤샤워", "지진"],
    고스트: ["병목치기", "섀도볼", "사이코키네시스", "악의파동"],
    드래곤: ["용의숨결", "화염방사", "파도타기", "역린"],
    악: ["기습", "바크아웃", "깨물어부수기", "악의파동"],
    강철: ["메탈크로우", "강철날개", "아이언테일", "지진"]
  };

  const pool = [];
  const primaryList = typeAttackMap[mainType] || typeAttackMap.노말;
  pool.push({ lv: 1, moveId: primaryList[0] });
  pool.push({ lv: 16, moveId: primaryList[1] });
  pool.push({ lv: 28, moveId: primaryList[2] });
  pool.push({ lv: 42, moveId: primaryList[3] });

  if (subType && typeAttackMap[subType]) {
    const subList = typeAttackMap[subType];
    pool.push({ lv: 22, moveId: subList[1] || subList[0] });
    pool.push({ lv: 36, moveId: subList[2] || subList[1] });
  }

  if (role === "tank") {
    pool.push({ lv: 30, moveId: "우유마시기" });
    pool.push({ lv: 24, moveId: "단단해지기" });
  } else if (role === "sweeper") {
    pool.push({ lv: 26, moveId: "칼춤" });
    pool.push({ lv: 20, moveId: "전광석화" });
  } else {
    pool.push({ lv: 32, moveId: "명상" });
    pool.push({ lv: 18, moveId: "기습" });
  }

  return pool;
}

// 1~2세대 포켓몬 풀(대표 시그니처 + 251종 전체 커버)
const CUSTOM_SPECIES = {
  1: { name: "이상해씨", types: ["풀", "독"], base: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 }, learnset: [{ lv: 1, moveId: "몸통박치기" }, { lv: 13, moveId: "덩굴채찍" }, { lv: 27, moveId: "잎날가르기" }, { lv: 38, moveId: "기가드레인" }, { lv: 50, moveId: "솔라빔" }] },
  3: { name: "이상해꽃", types: ["풀", "독"], base: { hp: 80, atk: 82, def: 83, spa: 100, spd: 100, spe: 80 }, learnset: [{ lv: 1, moveId: "덩굴채찍" }, { lv: 20, moveId: "오물폭탄" }, { lv: 32, moveId: "잎날가르기" }, { lv: 42, moveId: "기가드레인" }, { lv: 52, moveId: "솔라빔" }] },
  4: { name: "파이리", types: ["불"], base: { hp: 39, atk: 52, def: 43, spa: 60, spd: 50, spe: 65 }, learnset: [{ lv: 1, moveId: "할퀴기" }, { lv: 13, moveId: "불꽃세례" }, { lv: 24, moveId: "삼색펀치_불꽃" }, { lv: 36, moveId: "화염방사" }, { lv: 48, moveId: "불대문자" }] },
  6: { name: "리자몽", types: ["불", "비행"], base: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 }, learnset: [{ lv: 1, moveId: "불꽃세례" }, { lv: 18, moveId: "용의숨결" }, { lv: 34, moveId: "화염방사" }, { lv: 42, moveId: "공중날기" }, { lv: 50, moveId: "불대문자" }] },
  7: { name: "꼬부기", types: ["물"], base: { hp: 44, atk: 48, def: 65, spa: 50, spd: 64, spe: 43 }, learnset: [{ lv: 1, moveId: "몸통박치기" }, { lv: 13, moveId: "물대포" }, { lv: 24, moveId: "거품광선" }, { lv: 36, moveId: "파도타기" }, { lv: 48, moveId: "하이드로펌프" }] },
  9: { name: "거북왕", types: ["물"], base: { hp: 79, atk: 83, def: 100, spa: 85, spd: 105, spe: 78 }, learnset: [{ lv: 1, moveId: "물대포" }, { lv: 20, moveId: "냉동빔" }, { lv: 32, moveId: "파도타기" }, { lv: 42, moveId: "아이언테일" }, { lv: 50, moveId: "하이드로펌프" }] },
  25: { name: "피카츄", types: ["전기"], base: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, learnset: [{ lv: 1, moveId: "전기쇼크" }, { lv: 11, moveId: "전광석화" }, { lv: 22, moveId: "번개펀치" }, { lv: 33, moveId: "10만볼트" }, { lv: 46, moveId: "번개" }] },
  26: { name: "라이츄", types: ["전기"], base: { hp: 60, atk: 90, def: 55, spa: 90, spd: 80, spe: 110 }, learnset: [{ lv: 1, moveId: "전광석화" }, { lv: 18, moveId: "번개펀치" }, { lv: 30, moveId: "10만볼트" }, { lv: 40, moveId: "아이언테일" }, { lv: 50, moveId: "번개" }] },
  58: { name: "가디", types: ["불"], base: { hp: 55, atk: 70, def: 45, spa: 70, spd: 50, spe: 60 }, learnset: [{ lv: 1, moveId: "물대포" ? "불꽃세례" : "불꽃세례" }, { lv: 16, moveId: "깨물어부수기" }, { lv: 28, moveId: "화염방사" }, { lv: 38, moveId: "바크아웃" }, { lv: 48, moveId: "불대문자" }] },
  59: { name: "윈디", types: ["불"], base: { hp: 90, atk: 110, def: 80, spa: 100, spd: 80, spe: 95 }, learnset: [{ lv: 1, moveId: "전광석화" }, { lv: 20, moveId: "깨물어부수기" }, { lv: 32, moveId: "화염방사" }, { lv: 42, moveId: "신성불꽃" }, { lv: 52, moveId: "불대문자" }] },
  65: { name: "후딘", types: ["에스퍼"], base: { hp: 55, atk: 50, def: 45, spa: 135, spd: 95, spe: 120 }, learnset: [{ lv: 1, moveId: "환상빔" }, { lv: 20, moveId: "사이코키네시스" }, { lv: 32, moveId: "섀도볼" }, { lv: 42, moveId: "미래예지" }, { lv: 50, moveId: "명상" }] },
  68: { name: "괴력몬", types: ["격투"], base: { hp: 90, atk: 130, def: 80, spa: 65, spd: 85, spe: 55 }, learnset: [{ lv: 1, moveId: "무릎차기" }, { lv: 20, moveId: "지구던지기" }, { lv: 32, moveId: "크로스촙" }, { lv: 42, moveId: "지진" }, { lv: 50, moveId: "스톤샤워" }] },
  94: { name: "팬텀", types: ["고스트", "독"], base: { hp: 60, atk: 65, def: 60, spa: 130, spd: 75, spe: 110 }, learnset: [{ lv: 1, moveId: "병목치기" }, { lv: 20, moveId: "오물폭탄" }, { lv: 32, moveId: "섀도볼" }, { lv: 42, moveId: "사이코키네시스" }, { lv: 50, moveId: "악의파동" }] },
  130: { name: "갸라도스", types: ["물", "비행"], base: { hp: 95, atk: 125, def: 79, spa: 60, spd: 100, spe: 81 }, learnset: [{ lv: 1, moveId: "물대포" }, { lv: 20, moveId: "깨물어부수기" }, { lv: 30, moveId: "폭포오르기" }, { lv: 40, moveId: "지진" }, { lv: 50, moveId: "역린" }] },
  131: { name: "라프라스", types: ["물", "얼음"], base: { hp: 130, atk: 85, def: 80, spa: 85, spd: 95, spe: 60 }, learnset: [{ lv: 1, moveId: "물대포" }, { lv: 20, moveId: "냉동빔" }, { lv: 32, moveId: "파도타기" }, { lv: 42, moveId: "눈보라" }, { lv: 50, moveId: "사이코키네시스" }] },
  143: { name: "잠만보", types: ["노말"], base: { hp: 160, atk: 110, def: 65, spa: 65, spd: 110, spe: 30 }, learnset: [{ lv: 1, moveId: "누르기" }, { lv: 20, moveId: "지진" }, { lv: 30, moveId: "우유마시기" }, { lv: 40, moveId: "깨물어부수기" }, { lv: 50, moveId: "파괴광선" }] },
  149: { name: "망나뇽", types: ["드래곤", "비행"], base: { hp: 91, atk: 134, def: 95, spa: 100, spd: 100, spe: 80 }, learnset: [{ lv: 1, moveId: "용의숨결" }, { lv: 22, moveId: "화염방사" }, { lv: 34, moveId: "공중날기" }, { lv: 44, moveId: "역린" }, { lv: 52, moveId: "지진" }] },
  223: { name: "총어", types: ["물"], base: { hp: 35, atk: 65, def: 35, spa: 65, spd: 35, spe: 65 }, learnset: [{ lv: 1, moveId: "물대포" }, { lv: 15, moveId: "거품광선" }, { lv: 26, moveId: "사이코키네시스" }, { lv: 36, moveId: "화염방사" }, { lv: 46, moveId: "하이드로펌프" }] },
  224: { name: "대포무노", types: ["물"], base: { hp: 75, atk: 105, def: 75, spa: 105, spd: 75, spe: 45 }, learnset: [{ lv: 1, moveId: "거품광선" }, { lv: 22, moveId: "냉동빔" }, { lv: 32, moveId: "파도타기" }, { lv: 42, moveId: "화염방사" }, { lv: 50, moveId: "하이드로펌프" }] },
  248: { name: "마기라스", types: ["바위", "악"], base: { hp: 100, atk: 134, def: 110, spa: 95, spd: 100, spe: 61 }, learnset: [{ lv: 1, moveId: "암석봉인" }, { lv: 22, moveId: "깨물어부수기" }, { lv: 34, moveId: "스톤샤워" }, { lv: 44, moveId: "지진" }, { lv: 52, moveId: "역린" }] },
  249: { name: "루기아", types: ["에스퍼", "비행"], base: { hp: 106, atk: 90, def: 130, spa: 90, spd: 154, spe: 110 }, learnset: [{ lv: 1, moveId: "환상빔" }, { lv: 24, moveId: "사이코키네시스" }, { lv: 36, moveId: "에어로블라스트" }, { lv: 46, moveId: "우유마시기" }, { lv: 54, moveId: "폭풍" }] },
  250: { name: "칠색조", types: ["불", "비행"], base: { hp: 106, atk: 130, def: 90, spa: 110, spd: 154, spe: 90 }, learnset: [{ lv: 1, moveId: "불꽃세례" }, { lv: 24, moveId: "신성불꽃" }, { lv: 36, moveId: "공중날기" }, { lv: 46, moveId: "지진" }, { lv: 54, moveId: "화염방사" }] }
};

const GEN12_BASE_NAMES = [
  "이상해씨","이상해풀","이상해꽃","파이리","리자드","리자몽","꼬부기","어니부기","거북왕","캐터피",
  "단데기","버터플","뿔충이","딱충이","독침붕","구구","피죤","피죤투","꼬렛","레트라",
  "깨비참","깨비드릴조","아보","아보크","피카츄","라이츄","모래두지","고지","니드런♀","니드리나",
  "니드퀸","니드런♂","니드리노","니드킹","삐삐","픽시","식스테일","나인테일","푸린","푸크린",
  "주뱃","골뱃","뚜벅쵸","냄새꼬","라플레시아","파라스","파라섹트","콘팡","도나리","디그다",
  "닥트리오","나옹","페르시안","고라파덕","골덕","망키","성원숭","가디","윈디","발챙이",
  "슈륙챙이","강챙이","캐이시","윤겔라","후딘","알통몬","근육몬","괴력몬","모다피","우츠동",
  "우츠보트","왕눈해","독파리","꼬마돌","데구리","딱구리","포니타","날쌩마","야돈","야도란",
  "코일","레어코일","파오리","두두","두트리오","쥬쥬","쥬레곤","질퍽이","질뻐기","셀러",
  "파르셀","고오스","고우스트","팬텀","롱스톤","슬리프","슬리퍼","크랩","킹크랩","찌리리공",
  "붐볼","아라리","나시","탕구리","텅구리","시라소몬","홍수몬","내루미","또가스","또도가스",
  "뿔카노","코뿌리","럭키","덩구리","캥카","쏘드라","시드라","콘치","왕콘치","별가사리",
  "아쿠스타","마임맨","스라크","루주라","에레브","마그마","쁘사이저","켄타로스","잉어킹","갸라도스",
  "라프라스","메타몽","이브이","샤미드","쥬피썬더","부스터","폴리곤","암나이트","암스타","투구",
  "투구푸스","프테라","잠만보","프리져","썬더","파이어","미뇽","신뇽","망나뇽","뮤츠",
  "뮤","치코리타","베이리프","메가니움","브케인","마그케인","블레이범","리아코","엘리게이","장크로다일",
  "꼬리선","다꼬리","부우부","야부엉","레디바","레디안","페이검","아리아도스","크로뱃","초라피",
  "랜턴","피츄","삐","푸푸린","토게피","토게틱","네이티","네이티오","메리프","보송송",
  "전룡","아르코","해피너스","둥글리","솜솜코","점점코","장리","해너츠","해루미","왕자리",
  "우파","누오","에브이","블래키","니로우","무우마","안농","마자용","키링키","피콘",
  "쏘콘","노고치","글라이거","강철톤","블루","그랑블루","침바루","핫삼","단단지","뚜벅쵸_2",
  "헤라크로스","포푸니","깜지곰","링곰","마그마그","마그카르고","꾸꾸리","메꾸리","코산호","총어",
  "대포무노","딜리버드","만타인","무장조","델빌","헬가","킹드라","코코리","코리갑","폴리곤2",
  "노라키","사철록_2","루브도","배루키","카포에라","뽀뽀라","에레키드","마그비","밀탱크","해피너스_2",
  "라이코","앤테이","스이쿤","애버라스","데기라스","마기라스","루기아","칠색조","세레비"
];

const ALL_TYPES = ["노말","불","물","풀","전기","얼음","격투","독","땅","비행","에스퍼","벌레","바위","고스트","드래곤","악","강철"];

const POKEDEX = GEN12_BASE_NAMES.map((rawName, idx) => {
  const id = idx + 1;
  if (CUSTOM_SPECIES[id]) {
    return { id, ...CUSTOM_SPECIES[id] };
  }
  const cleanName = rawName.replace(/_\d+$/, "");
  const t1 = ALL_TYPES[(id * 3) % ALL_TYPES.length];
  const t2 = id % 3 === 0 ? ALL_TYPES[(id * 7 + 2) % ALL_TYPES.length] : null;
  const types = t2 && t2 !== t1 ? [t1, t2] : [t1];
  const tier = 55 + ((id * 13) % 45);
  const role = id % 3 === 0 ? "sweeper" : id % 3 === 1 ? "tank" : "balanced";
  return {
    id,
    name: cleanName,
    types,
    base: {
      hp: Math.max(40, Math.min(135, tier + ((id * 7) % 25) - 10)),
      atk: Math.max(40, Math.min(130, tier + ((id * 11) % 25) - 10)),
      def: Math.max(40, Math.min(125, tier + ((id * 5) % 25) - 10)),
      spa: Math.max(40, Math.min(130, tier + ((id * 17) % 25) - 10)),
      spd: Math.max(40, Math.min(125, tier + ((id * 3) % 25) - 10)),
      spe: Math.max(35, Math.min(125, tier + ((id * 19) % 25) - 10))
    },
    learnset: defaultMovesForTypes(types, role)
  };
});

// 현재 라운드 레벨에 맞춰 배울 수 있는 기술 중 4개를 뽑아 편성
function buildMovesForLevel(species, level) {
  const sorted = [...species.learnset].sort((a, b) => a.lv - b.lv);
  const eligible = sorted.filter(m => m.lv <= level);
  const chosenIds = [];

  // 레벨 이하 기술 중 최신/주력 위주로 최대 4개 선택
  for (let i = eligible.length - 1; i >= 0 && chosenIds.length < 4; i--) {
    const mid = eligible[i].moveId;
    if (!chosenIds.includes(mid) && MOVES[mid]) {
      chosenIds.push(mid);
    }
  }

  // 레벨이 낮아서 4개가 안 채워지면 전체 learnset에서 보충
  for (let i = 0; i < sorted.length && chosenIds.length < 4; i++) {
    const mid = sorted[i].moveId;
    if (!chosenIds.includes(mid) && MOVES[mid]) {
      chosenIds.push(mid);
    }
  }

  return chosenIds.map(mid => {
    const mv = MOVES[mid];
    return {
      id: mid,
      name: mv.name,
      type: mv.type,
      power: mv.power,
      acc: mv.acc,
      cat: mv.cat,
      priority: mv.priority || 0
    };
  });
}

function calcStats(species, level) {
  const maxHp = Math.floor(((2 * species.base.hp * level) / 100)) + level + 15;
  const stat = (b) => Math.max(10, Math.floor(((2 * b * level) / 100)) + 5);
  return {
    maxHp,
    hp: maxHp,
    atk: stat(species.base.atk),
    def: stat(species.base.def),
    spa: stat(species.base.spa),
    spd: stat(species.base.spd),
    spe: stat(species.base.spe)
  };
}

function createInstance(species, level, uid) {
  const st = calcStats(species, level);
  return {
    uid,
    id: species.id,
    name: species.name,
    types: [...species.types],
    level,
    ...st,
    fainted: false,
    status: null, // 'brn' | 'par' | 'psn'
    stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    moves: buildMovesForLevel(species, level)
  };
}

function stageMult(stage) {
  const clamped = Math.max(-6, Math.min(6, stage));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

function samplePool6(level) {
  const copy = [...POKEDEX];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 6).map((sp, idx) => createInstance(sp, level, `${sp.id}-${idx}-${Math.random().toString(36).slice(2, 6)}`));
}

const ROUND_LEVELS = [15, 25, 35, 45, 55];
const rooms = new Map();

function makeRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function safeSend(ws, obj) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(obj));
  }
}

function startRound(room) {
  room.roundNum += 1;
  room.level = ROUND_LEVELS[(room.roundNum - 1) % ROUND_LEVELS.length];
  room.phase = "draft";
  room.logs = [];
  room.lastAction = null;

  for (const p of room.players) {
    p.ready = false;
    p.pool6 = samplePool6(room.level);
    p.team5 = [];
    p.draftSubmitted = false;
    p.activeIndex = 0;
    p.pendingAction = null;
    p.forcedSwitch = false;
  }

  pushLog(room, `=== 제${room.roundNum}판 시작! (동일 레벨 Lv.${room.level} · 랜덤 6마리 중 5마리 픽) ===`, "sys");
}

function pushLog(room, text, cls = "") {
  room.logs.push({ text, cls, ts: Date.now() });
  if (room.logs.length > 80) room.logs.shift();
}

function serializeForPlayer(room, playerIdx) {
  const me = room.players[playerIdx];
  const opp = room.players[playerIdx === 0 ? 1 : 0];

  const sanitizeMon = (m, hideMoves = false) => m ? {
    uid: m.uid,
    id: m.id,
    name: m.name,
    types: m.types,
    level: m.level,
    hp: m.hp,
    maxHp: m.maxHp,
    atk: m.atk,
    def: m.def,
    spa: m.spa,
    spd: m.spd,
    spe: m.spe,
    fainted: m.fainted,
    status: m.status,
    moves: hideMoves ? [] : m.moves
  } : null;

  return {
    type: "ROOM_STATE",
    code: room.code,
    phase: room.phase,
    roundNum: room.roundNum,
    level: room.level,
    targetWins: 3,
    scores: room.players.map(p => p.wins),
    logs: room.logs,
    lastAction: room.lastAction,
    me: me ? {
      idx: playerIdx,
      name: me.name,
      ready: me.ready,
      pool6: me.pool6.map(m => sanitizeMon(m, false)),
      draftSubmitted: me.draftSubmitted,
      team5: me.team5.map(m => sanitizeMon(m, false)),
      activeIndex: me.activeIndex,
      actionSubmitted: Boolean(me.pendingAction),
      forcedSwitch: me.forcedSwitch
    } : null,
    opp: opp ? {
      idx: playerIdx === 0 ? 1 : 0,
      name: opp.name,
      ready: opp.ready,
      draftSubmitted: opp.draftSubmitted,
      teamCount: opp.team5.length,
      aliveCount: opp.team5.filter(m => !m.fainted).length,
      activeMon: sanitizeMon(opp.team5[opp.activeIndex], true),
      actionSubmitted: Boolean(opp.pendingAction),
      forcedSwitch: opp.forcedSwitch
    } : null
  };
}

function broadcastRoom(room) {
  room.players.forEach((p, idx) => {
    if (p.ws) safeSend(p.ws, serializeForPlayer(room, idx));
  });
}

function effectiveSpe(mon) {
  let s = mon.spe * stageMult(mon.stages.spe);
  if (mon.status === "par") s *= 0.5;
  return Math.max(1, s);
}

function executeSingleMove(room, atkPlayerIdx, defPlayerIdx, moveObj) {
  const atkPlayer = room.players[atkPlayerIdx];
  const defPlayer = room.players[defPlayerIdx];
  const attacker = atkPlayer.team5[atkPlayer.activeIndex];
  const defender = defPlayer.team5[defPlayer.activeIndex];

  if (!attacker || attacker.fainted || !defender || defender.fainted) return;

  const mv = MOVES[moveObj.id] || MOVES.몸통박치기;

  // 마비 행동불능 체크
  if (attacker.status === "par" && Math.random() < 0.25) {
    pushLog(room, `${attacker.name}은(는) 마비 때문에 몸이 굳어 공격하지 못했다!`, "warn");
    room.lastAction = {
      attackerIdx: atkPlayerIdx,
      defenderIdx: defPlayerIdx,
      moveName: mv.name,
      type: mv.type,
      effectiveness: 1,
      missed: true,
      seq: Date.now() + Math.random()
    };
    return;
  }

  // 명중 판정
  if (Math.random() * 100 > mv.acc) {
    pushLog(room, `${attacker.name}의 ${mv.name}! 하지만 빗나갔다!`, "warn");
    room.lastAction = {
      attackerIdx: atkPlayerIdx,
      defenderIdx: defPlayerIdx,
      moveName: mv.name,
      type: mv.type,
      effectiveness: 1,
      missed: true,
      seq: Date.now() + Math.random()
    };
    return;
  }

  // 변화기(회복/버프/디버프)
  if (mv.cat === "변화" || mv.power === 0) {
    let effText = "";
    if (mv.healRatio && attacker.hp < attacker.maxHp) {
      const heal = Math.max(1, Math.floor(attacker.maxHp * mv.healRatio));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      effText = `체력을 ${heal} 회복했다!`;
    }
    if (mv.atkUp) {
      attacker.stages.atk = Math.min(6, attacker.stages.atk + mv.atkUp);
      effText = `공격이 올라갔다!`;
    }
    if (mv.defUp) {
      attacker.stages.def = Math.min(6, attacker.stages.def + mv.defUp);
      effText = `방어가 올라갔다!`;
    }
    if (mv.spAtkUp) {
      attacker.stages.spa = Math.min(6, attacker.stages.spa + mv.spAtkUp);
      effText = `특수공격이 올라갔다!`;
    }
    if (mv.spDefUp) {
      attacker.stages.spd = Math.min(6, attacker.stages.spd + mv.spDefUp);
      effText = `특수방어가 올라갔다!`;
    }
    if (mv.spdUp) {
      attacker.stages.spe = Math.min(6, attacker.stages.spe + mv.spdUp);
      effText = `스피드가 크게 올라갔다!`;
    }
    if (mv.atkDrop) {
      defender.stages.atk = Math.max(-6, defender.stages.atk - mv.atkDrop);
      effText = `${defender.name}의 공격이 떨어졌다!`;
    }

    pushLog(room, `${attacker.name}의 ${mv.name}! ${effText}`, "buff");
    room.lastAction = {
      attackerIdx: atkPlayerIdx,
      defenderIdx: defPlayerIdx,
      moveName: mv.name,
      type: mv.type,
      effectiveness: 1,
      isStatusMove: true,
      seq: Date.now() + Math.random()
    };
    return;
  }

  const eff = getTypeEffectiveness(mv.type, defender.types);
  if (eff === 0) {
    pushLog(room, `${attacker.name}의 ${mv.name}! ${defender.name}에게는 효과가 없는 것 같다...`, "immune");
    room.lastAction = {
      attackerIdx: atkPlayerIdx,
      defenderIdx: defPlayerIdx,
      moveName: mv.name,
      type: mv.type,
      effectiveness: 0,
      seq: Date.now() + Math.random()
    };
    return;
  }

  const isSpecial = mv.cat === "특수";
  let atkStat = isSpecial
    ? attacker.spa * stageMult(attacker.stages.spa)
    : attacker.atk * stageMult(attacker.stages.atk);
  if (!isSpecial && attacker.status === "brn") atkStat *= 0.5;

  const defStat = Math.max(1, isSpecial
    ? defender.spd * stageMult(defender.stages.spd)
    : defender.def * stageMult(defender.stages.def));

  const stab = attacker.types.includes(mv.type) ? 1.35 : 1;
  const critChance = mv.highCrit ? 0.22 : 0.08;
  const isCrit = Math.random() < critChance;
  const critMult = isCrit ? 1.5 : 1;
  const randMult = 0.88 + Math.random() * 0.12;

  const baseDmg = (((2 * attacker.level) / 5 + 2) * mv.power * (atkStat / defStat)) / 36 + 2;
  const finalDmg = Math.max(1, Math.floor(baseDmg * stab * eff * critMult * randMult));

  defender.hp = Math.max(0, defender.hp - finalDmg);
  if (defender.hp === 0) defender.fainted = true;

  let effLabel = "";
  let logCls = "hit";
  if (eff >= 2) {
    effLabel = " (효과가 굉장했다!)";
    logCls = "super";
  } else if (eff < 1) {
    effLabel = " (효과가 별로인 듯하다...)";
    logCls = "resist";
  }
  if (isCrit) {
    effLabel += " [급소 명중!]";
    logCls = "crit";
  }

  pushLog(room, `${attacker.name}의 [${mv.type}] ${mv.name}! ${defender.name}에게 ${finalDmg} 데미지!${effLabel}`, logCls);

  if (mv.drain && !attacker.fainted && attacker.hp < attacker.maxHp) {
    const drainHeal = Math.max(1, Math.floor(finalDmg * mv.drain));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + drainHeal);
    pushLog(room, `${attacker.name}은(는) 흡수한 에너지로 체력을 ${drainHeal} 회복했다!`, "buff");
  }

  if (!defender.fainted && !defender.status) {
    if (mv.burnChance && !defender.types.includes("불") && Math.random() < mv.burnChance) {
      defender.status = "brn";
      pushLog(room, `${defender.name}은(는) 화상을 입었다!`, "warn");
    } else if (mv.paraChance && !defender.types.includes("전기") && Math.random() < mv.paraChance) {
      defender.status = "par";
      pushLog(room, `${defender.name}은(는) 마비되어 스피드가 떨어졌다!`, "warn");
    } else if (mv.psnChance && !defender.types.includes("독") && !defender.types.includes("강철") && Math.random() < mv.psnChance) {
      defender.status = "psn";
      pushLog(room, `${defender.name}은(는) 독에 중독되었다!`, "warn");
    }
  }

  if (defender.fainted) {
    pushLog(room, `${defender.name}은(는) 쓰러졌다!`, "ko");
  }

  room.lastAction = {
    attackerIdx: atkPlayerIdx,
    defenderIdx: defPlayerIdx,
    moveName: mv.name,
    type: mv.type,
    damage: finalDmg,
    effectiveness: eff,
    isCrit,
    ko: defender.fainted,
    seq: Date.now() + Math.random()
  };
}

function endTurnEffects(room) {
  for (let i = 0; i < room.players.length; i++) {
    const p = room.players[i];
    const mon = p.team5[p.activeIndex];
    if (mon && !mon.fainted && (mon.status === "brn" || mon.status === "psn")) {
      const chip = Math.max(1, Math.floor(mon.maxHp / 10));
      mon.hp = Math.max(0, mon.hp - chip);
      if (mon.hp === 0) mon.fainted = true;
      const reason = mon.status === "brn" ? "화상" : "독";
      pushLog(room, `${mon.name}은(는) ${reason}으로 ${chip} 데미지를 입었다!`, "warn");
      if (mon.fainted) {
        pushLog(room, `${mon.name}은(는) 쓰러졌다!`, "ko");
      }
    }
  }
}

function checkRoundOutcome(room) {
  const p0Alive = room.players[0].team5.some(m => !m.fainted);
  const p1Alive = room.players[1].team5.some(m => !m.fainted);

  if (!p0Alive && !p1Alive) {
    pushLog(room, `제${room.roundNum}판 무승부!`, "sys");
    room.phase = "round_end";
    room.players.forEach(p => { p.ready = false; p.forcedSwitch = false; });
    return true;
  }
  if (!p0Alive || !p1Alive) {
    const winnerIdx = p1Alive ? 1 : 0;
    const loserIdx = winnerIdx === 0 ? 1 : 0;
    room.players[winnerIdx].wins += 1;
    pushLog(room, `🏆 ${room.players[winnerIdx].name}님이 제${room.roundNum}판 승리! (현재 ${room.players[0].wins} : ${room.players[1].wins})`, "win");

    room.players.forEach(p => { p.ready = false; p.forcedSwitch = false; });

    if (room.players[winnerIdx].wins >= 3) {
      room.phase = "match_over";
      pushLog(room, `🎉 최종 5판 3선승 달성! 승자: ${room.players[winnerIdx].name}님!`, "win");
    } else {
      room.phase = "round_end";
    }
    return true;
  }

  let anyForced = false;
  for (const p of room.players) {
    const cur = p.team5[p.activeIndex];
    if (!cur || cur.fainted) {
      p.forcedSwitch = true;
      anyForced = true;
    } else {
      p.forcedSwitch = false;
    }
  }
  return anyForced;
}

function resolveTurn(room) {
  const a0 = room.players[0].pendingAction;
  const a1 = room.players[1].pendingAction;
  room.players[0].pendingAction = null;
  room.players[1].pendingAction = null;

  const order = [];
  if (a0?.kind === "switch") {
    const target = room.players[0].team5[a0.index];
    if (target && !target.fainted) {
      room.players[0].activeIndex = a0.index;
      pushLog(room, `${room.players[0].name}님이 ${target.name}(으)로 교체했다!`, "sys");
    }
  }
  if (a1?.kind === "switch") {
    const target = room.players[1].team5[a1.index];
    if (target && !target.fainted) {
      room.players[1].activeIndex = a1.index;
      pushLog(room, `${room.players[1].name}님이 ${target.name}(으)로 교체했다!`, "sys");
    }
  }

  if (a0?.kind === "move") order.push({ pIdx: 0, oIdx: 1, move: a0.move });
  if (a1?.kind === "move") order.push({ pIdx: 1, oIdx: 0, move: a1.move });

  order.sort((x, y) => {
    const mx = MOVES[x.move.id] || {};
    const my = MOVES[y.move.id] || {};
    const prioDiff = (my.priority || 0) - (mx.priority || 0);
    if (prioDiff !== 0) return prioDiff;
    const speX = effectiveSpe(room.players[x.pIdx].team5[room.players[x.pIdx].activeIndex]);
    const speY = effectiveSpe(room.players[y.pIdx].team5[room.players[y.pIdx].activeIndex]);
    if (speY !== speX) return speY - speX;
    return Math.random() - 0.5;
  });

  for (const item of order) {
    const atkMon = room.players[item.pIdx].team5[room.players[item.pIdx].activeIndex];
    const defMon = room.players[item.oIdx].team5[room.players[item.oIdx].activeIndex];
    if (!atkMon || atkMon.fainted || !defMon || defMon.fainted) continue;
    executeSingleMove(room, item.pIdx, item.oIdx, item.move);
    broadcastRoom(room);
  }

  endTurnEffects(room);
  checkRoundOutcome(room);
  broadcastRoom(room);
}

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  let currentCode = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === "CREATE_ROOM") {
      let code = makeRoomCode();
      while (rooms.has(code)) code = makeRoomCode();

      const room = {
        code,
        phase: "lobby",
        roundNum: 0,
        level: 15,
        logs: [],
        lastAction: null,
        players: [
          {
            ws,
            name: (msg.name || "플레이어1").slice(0, 12),
            ready: false,
            wins: 0,
            pool6: [],
            team5: [],
            draftSubmitted: false,
            activeIndex: 0,
            pendingAction: null,
            forcedSwitch: false
          }
        ]
      };
      rooms.set(code, room);
      currentCode = code;
      pushLog(room, `방 [${code}] 생성 완료! 상대를 기다리는 중...`, "sys");
      broadcastRoom(room);
      return;
    }

    if (msg.type === "JOIN_ROOM") {
      const code = (msg.code || "").trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        safeSend(ws, { type: "ERROR", message: "존재하지 않는 방 코드입니다." });
        return;
      }
      if (room.players.length >= 2) {
        safeSend(ws, { type: "ERROR", message: "이미 2명이 입장한 방입니다." });
        return;
      }

      room.players.push({
        ws,
        name: (msg.name || "플레이어2").slice(0, 12),
        ready: false,
        wins: 0,
        pool6: [],
        team5: [],
        draftSubmitted: false,
        activeIndex: 0,
        pendingAction: null,
        forcedSwitch: false
      });
      currentCode = code;
      pushLog(room, `${room.players[1].name}님이 입장했습니다! 둘 다 준비 완료를 눌러주세요.`, "sys");
      broadcastRoom(room);
      return;
    }

    const room = currentCode ? rooms.get(currentCode) : null;
    if (!room) return;
    const pIdx = room.players.findIndex(p => p.ws === ws);
    if (pIdx === -1) return;
    const me = room.players[pIdx];

    if (msg.type === "TOGGLE_READY") {
      me.ready = !me.ready;
      broadcastRoom(room);

      if (room.players.length === 2 && room.players.every(p => p.ready)) {
        if (room.phase === "lobby") {
          startRound(room);
          broadcastRoom(room);
        } else if (room.phase === "round_end") {
          startRound(room);
          broadcastRoom(room);
        } else if (room.phase === "match_over") {
          room.players.forEach(p => { p.wins = 0; });
          room.roundNum = 0;
          startRound(room);
          broadcastRoom(room);
        }
      }
      return;
    }

    if (msg.type === "SUBMIT_DRAFT" && room.phase === "draft") {
      const indices = Array.isArray(msg.indices) ? msg.indices : [];
      const unique = [...new Set(indices)].filter(i => Number.isInteger(i) && i >= 0 && i < me.pool6.length);
      if (unique.length !== 5) {
        safeSend(ws, { type: "ERROR", message: "랜덤 6마리 중 정확히 5마리를 선택해야 합니다." });
        return;
      }
      me.team5 = unique.map(i => me.pool6[i]);
      me.activeIndex = 0;
      me.draftSubmitted = true;
      pushLog(room, `${me.name}님이 5마리 엔트리 픽을 완료했습니다.`, "sys");

      if (room.players.length === 2 && room.players.every(p => p.draftSubmitted)) {
        room.phase = "battle";
        pushLog(room, `제${room.roundNum}판 전투 개시! ${room.players[0].team5[0].name} vs ${room.players[1].team5[0].name}!`, "sys");
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === "CHOOSE_MOVE" && room.phase === "battle" && !me.forcedSwitch) {
      const activeMon = me.team5[me.activeIndex];
      const chosen = activeMon?.moves?.[msg.moveIndex];
      if (!chosen) return;
      me.pendingAction = { kind: "move", move: chosen };
      broadcastRoom(room);

      if (room.players.length === 2 && room.players.every(p => p.pendingAction)) {
        resolveTurn(room);
      }
      return;
    }

    if (msg.type === "CHOOSE_SWITCH" && room.phase === "battle") {
      const target = me.team5[msg.index];
      if (!target || target.fainted || msg.index === me.activeIndex) return;

      if (me.forcedSwitch) {
        me.activeIndex = msg.index;
        me.forcedSwitch = false;
        pushLog(room, `${me.name}님이 ${target.name}(을)를 내보냈다!`, "sys");
        broadcastRoom(room);
      } else {
        me.pendingAction = { kind: "switch", index: msg.index };
        broadcastRoom(room);

        if (room.players.length === 2 && room.players.every(p => p.pendingAction)) {
          resolveTurn(room);
        }
      }
    }
  });

  ws.on("close", () => {
    if (!currentCode) return;
    const room = rooms.get(currentCode);
    if (!room) return;
    const idx = room.players.findIndex(p => p.ws === ws);
    if (idx !== -1) {
      const leftName = room.players[idx].name;
      room.players.splice(idx, 1);
      if (room.players.length === 0) {
        rooms.delete(currentCode);
      } else {
        room.phase = "lobby";
        room.players[0].ready = false;
        room.players[0].wins = 0;
        room.roundNum = 0;
        pushLog(room, `${leftName}님이 연결을 종료해 로비로 돌아갑니다.`, "warn");
        broadcastRoom(room);
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`1~2세대 포켓몬 1:1 턴제 대전 서버 실행 중: http://localhost:${PORT}`);
});
