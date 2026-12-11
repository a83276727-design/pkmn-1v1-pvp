const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const ROUND_LEVELS = [15, 25, 35, 45, 55];

const TYPE_CHART = {
  "노말":   { "바위": 0.5, "고스트": 0, "강철": 0.5 },
  "불꽃":   { "불꽃": 0.5, "물": 0.5, "풀": 2, "얼음": 2, "벌레": 2, "바위": 0.5, "드래곤": 0.5, "강철": 2 },
  "물":     { "불꽃": 2, "물": 0.5, "풀": 0.5, "땅": 2, "바위": 2, "드래곤": 0.5 },
  "풀":     { "불꽃": 0.5, "물": 2, "풀": 0.5, "독": 0.5, "땅": 2, "비행": 0.5, "벌레": 0.5, "바위": 2, "드래곤": 0.5, "강철": 0.5 },
  "전기":   { "물": 2, "풀": 0.5, "전기": 0.5, "땅": 0, "비행": 2, "드래곤": 0.5 },
  "얼음":   { "불꽃": 0.5, "물": 0.5, "풀": 2, "얼음": 0.5, "땅": 2, "비행": 2, "드래곤": 2, "강철": 0.5 },
  "격투":   { "노말": 2, "얼음": 2, "독": 0.5, "비행": 0.5, "에스퍼": 0.5, "벌레": 0.5, "바위": 2, "고스트": 0, "악": 2, "강철": 2 },
  "독":     { "풀": 2, "독": 0.5, "땅": 0.5, "바위": 0.5, "고스트": 0.5, "강철": 0 },
  "땅":     { "불꽃": 2, "풀": 0.5, "전기": 2, "독": 2, "비행": 0, "벌레": 0.5, "바위": 2, "강철": 2 },
  "비행":   { "풀": 2, "전기": 0.5, "격투": 2, "벌레": 2, "바위": 0.5, "강철": 0.5 },
  "에스퍼": { "격투": 2, "독": 2, "에스퍼": 0.5, "악": 0, "강철": 0.5 },
  "벌레":   { "불꽃": 0.5, "풀": 2, "격투": 0.5, "독": 0.5, "비행": 0.5, "에스퍼": 2, "고스트": 0.5, "악": 2, "강철": 0.5 },
  "바위":   { "불꽃": 2, "얼음": 2, "격투": 0.5, "땅": 0.5, "비행": 2, "벌레": 2, "강철": 0.5 },
  "고스트": { "노말": 0, "에스퍼": 2, "고스트": 2, "악": 0.5 },
  "드래곤": { "드래곤": 2, "강철": 0.5 },
  "악":     { "격투": 0.5, "에스퍼": 2, "고스트": 2, "악": 0.5 },
  "강철":   { "불꽃": 0.5, "물": 0.5, "전기": 0.5, "얼음": 2, "바위": 2, "강철": 0.5 }
};

const MOVES = {
  "몸통박치기": { type: "노말", cat: "phys", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "할퀴기":     { type: "노말", cat: "phys", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "막치기":     { type: "노말", cat: "phys", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "전광석화":   { type: "노말", cat: "phys", pow: 40, acc: 100, prio: 1, learnLv: 1 },
  "불꽃세례":   { type: "불꽃", cat: "spec", pow: 40, acc: 100, prio: 0, eff: { status: "BRN", chance: 10 }, learnLv: 1 },
  "물대포":     { type: "물",   cat: "spec", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "덩굴채찍":   { type: "풀",   cat: "phys", pow: 45, acc: 100, prio: 0, learnLv: 1 },
  "흡수":       { type: "풀",   cat: "spec", pow: 35, acc: 100, prio: 0, drain: 0.5, learnLv: 1 },
  "전기쇼크":   { type: "전기", cat: "spec", pow: 40, acc: 100, prio: 0, eff: { status: "PAR", chance: 10 }, learnLv: 1 },
  "눈싸라기":   { type: "얼음", cat: "spec", pow: 40, acc: 100, prio: 0, eff: { status: "FRZ", chance: 10 }, learnLv: 1 },
  "태권당수":   { type: "격투", cat: "phys", pow: 50, acc: 100, prio: 0, crit: 1, learnLv: 1 },
  "마하펀치":   { type: "격투", cat: "phys", pow: 40, acc: 100, prio: 1, learnLv: 1 },
  "독침":       { type: "독",   cat: "phys", pow: 35, acc: 100, prio: 0, eff: { status: "PSN", chance: 30 }, learnLv: 1 },
  "용해액":     { type: "독",   cat: "spec", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "진흙뿌리기": { type: "땅",   cat: "spec", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "바람일으키기":{ type: "비행", cat: "spec", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "쪼기":       { type: "비행", cat: "phys", pow: 40, acc: 100, prio: 0, learnLv: 1 },
  "염동력":     { type: "에스퍼", cat: "spec", pow: 50, acc: 100, prio: 0, learnLv: 1 },
  "연속자르기": { type: "벌레", cat: "phys", pow: 40, acc: 95,  prio: 0, learnLv: 1 },
  "바위떨구기": { type: "바위", cat: "phys", pow: 50, acc: 90,  prio: 0, learnLv: 1 },
  "핥기":       { type: "고스트", cat: "phys", pow: 35, acc: 100, prio: 0, eff: { status: "PAR", chance: 30 }, learnLv: 1 },
  "용의분노":   { type: "드래곤", cat: "spec", pow: 45, acc: 100, prio: 0, learnLv: 1 },
  "물기":       { type: "악",   cat: "phys", pow: 60, acc: 100, prio: 0, learnLv: 8 },
  "메탈크로우": { type: "강철", cat: "phys", pow: 50, acc: 95,  prio: 0, eff: { selfStat: "atk", stage: 1, chance: 15 }, learnLv: 8 },
  "돌진":       { type: "노말", cat: "phys", pow: 75, acc: 90,  prio: 0, learnLv: 16 },
  "베어가르기": { type: "노말", cat: "phys", pow: 70, acc: 100, prio: 0, crit: 1, learnLv: 20 },
  "화염자동차": { type: "불꽃", cat: "phys", pow: 65, acc: 100, prio: 0, eff: { status: "BRN", chance: 10 }, learnLv: 18 },
  "불꽃펀치":   { type: "불꽃", cat: "phys", pow: 75, acc: 100, prio: 0, eff: { status: "BRN", chance: 10 }, learnLv: 25 },
  "거품광선":   { type: "물",   cat: "spec", pow: 65, acc: 100, prio: 0, learnLv: 17 },
  "잎날가르기": { type: "풀",   cat: "phys", pow: 60, acc: 95,  prio: 0, crit: 1, learnLv: 16 },
  "메가드레인": { type: "풀",   cat: "spec", pow: 55, acc: 100, prio: 0, drain: 0.5, learnLv: 18 },
  "스파크":     { type: "전기", cat: "phys", pow: 65, acc: 100, prio: 0, eff: { status: "PAR", chance: 30 }, learnLv: 18 },
  "번개펀치":   { type: "전기", cat: "phys", pow: 75, acc: 100, prio: 0, eff: { status: "PAR", chance: 10 }, learnLv: 25 },
  "얼다바람":   { type: "얼음", cat: "spec", pow: 55, acc: 95,  prio: 0, eff: { foeStat: "spe", stage: -1, chance: 100 }, learnLv: 17 },
  "냉동펀치":   { type: "얼음", cat: "phys", pow: 75, acc: 100, prio: 0, eff: { status: "FRZ", chance: 10 }, learnLv: 25 },
  "발차기":     { type: "격투", cat: "phys", pow: 65, acc: 100, prio: 0, learnLv: 18 },
  "깨트리기":   { type: "격투", cat: "phys", pow: 75, acc: 100, prio: 0, learnLv: 26 },
  "오물공격":   { type: "독",   cat: "spec", pow: 65, acc: 100, prio: 0, eff: { status: "PSN", chance: 30 }, learnLv: 20 },
  "뼈다귀부메랑":{ type: "땅",  cat: "phys", pow: 80, acc: 90,  prio: 0, learnLv: 22 },
  "구멍파기":   { type: "땅",   cat: "phys", pow: 80, acc: 100, prio: 0, learnLv: 24 },
  "날개치기":   { type: "비행", cat: "phys", pow: 60, acc: 100, prio: 0, learnLv: 16 },
  "회전부리":   { type: "비행", cat: "phys", pow: 80, acc: 100, prio: 0, learnLv: 28 },
  "환상빔":     { type: "에스퍼", cat: "spec", pow: 65, acc: 100, prio: 0, learnLv: 18 },
  "흡혈":       { type: "벌레", cat: "phys", pow: 65, acc: 100, prio: 0, drain: 0.5, learnLv: 22 },
  "바위깨기":   { type: "바위", cat: "phys", pow: 75, acc: 90,  prio: 0, learnLv: 24 },
  "나이트헤드": { type: "고스트", cat: "spec", pow: 65, acc: 100, prio: 0, learnLv: 18 },
  "용의숨결":   { type: "드래곤", cat: "spec", pow: 65, acc: 100, prio: 0, eff: { status: "PAR", chance: 30 }, learnLv: 22 },
  "깨물어부수기":{ type: "악",  cat: "phys", pow: 80, acc: 100, prio: 0, eff: { foeStat: "def", stage: -1, chance: 20 }, learnLv: 27 },
  "강철날개":   { type: "강철", cat: "phys", pow: 70, acc: 95,  prio: 0, eff: { selfStat: "def", stage: 1, chance: 15 }, learnLv: 26 },
  "누르기":     { type: "노말", cat: "phys", pow: 85, acc: 100, prio: 0, eff: { status: "PAR", chance: 30 }, learnLv: 32 },
  "이판사판태클":{ type: "노말", cat: "phys", pow: 105, acc: 100, prio: 0, recoil: 0.25, learnLv: 42 },
  "신속":       { type: "노말", cat: "phys", pow: 80, acc: 100, prio: 2, learnLv: 44 },
  "화염방사":   { type: "불꽃", cat: "spec", pow: 90, acc: 100, prio: 0, eff: { status: "BRN", chance: 10 }, learnLv: 35 },
  "파도타기":   { type: "물",   cat: "spec", pow: 90, acc: 100, prio: 0, learnLv: 35 },
  "폭포오르기": { type: "물",   cat: "phys", pow: 80, acc: 100, prio: 0, learnLv: 34 },
  "기가드레인": { type: "풀",   cat: "spec", pow: 75, acc: 100, prio: 0, drain: 0.5, learnLv: 34 },
  "10만볼트":   { type: "전기", cat: "spec", pow: 90, acc: 100, prio: 0, eff: { status: "PAR", chance: 10 }, learnLv: 35 },
  "냉동빔":     { type: "얼음", cat: "spec", pow: 90, acc: 100, prio: 0, eff: { status: "FRZ", chance: 10 }, learnLv: 36 },
  "크로스촙":   { type: "격투", cat: "phys", pow: 100, acc: 85, prio: 0, crit: 1, learnLv: 40 },
  "파동탄":     { type: "격투", cat: "spec", pow: 85,  acc: 100, prio: 0, learnLv: 36 },
  "오물폭탄":   { type: "독",   cat: "spec", pow: 90, acc: 100, prio: 0, eff: { status: "PSN", chance: 30 }, learnLv: 36 },
  "지진":       { type: "땅",   cat: "phys", pow: 100, acc: 100, prio: 0, learnLv: 38 },
  "공중날기":   { type: "비행", cat: "phys", pow: 90, acc: 95,  prio: 0, learnLv: 35 },
  "사이코키네시스":{ type: "에스퍼", cat: "spec", pow: 90, acc: 100, prio: 0, eff: { foeStat: "spd", stage: -1, chance: 15 }, learnLv: 36 },
  "메가혼":     { type: "벌레", cat: "phys", pow: 110, acc: 85, prio: 0, learnLv: 44 },
  "스톤샤워":   { type: "바위", cat: "phys", pow: 75, acc: 90,  prio: 0, learnLv: 34 },
  "원시의힘":   { type: "바위", cat: "spec", pow: 65, acc: 100, prio: 0, eff: { allUp: 10 }, learnLv: 30 },
  "섀도볼":     { type: "고스트", cat: "spec", pow: 80, acc: 100, prio: 0, eff: { foeStat: "spd", stage: -1, chance: 20 }, learnLv: 35 },
  "역린":       { type: "드래곤", cat: "phys", pow: 110, acc: 100, prio: 0, learnLv: 45 },
  "아이언테일": { type: "강철", cat: "phys", pow: 100, acc: 80, prio: 0, eff: { foeStat: "def", stage: -1, chance: 30 }, learnLv: 38 },
  "파괴광선":   { type: "노말", cat: "spec", pow: 135, acc: 90, prio: 0, learnLv: 52 },
  "불대문자":   { type: "불꽃", cat: "spec", pow: 110, acc: 85, prio: 0, eff: { status: "BRN", chance: 15 }, learnLv: 48 },
  "성스러운불꽃":{ type: "불꽃", cat: "phys", pow: 100, acc: 95, prio: 0, eff: { status: "BRN", chance: 50 }, learnLv: 50 },
  "하이드로펌프":{ type: "물",  cat: "spec", pow: 110, acc: 80, prio: 0, learnLv: 48 },
  "에어로블라스트":{ type: "비행", cat: "spec", pow: 100, acc: 95, prio: 0, crit: 1, learnLv: 50 },
  "솔라빔":     { type: "풀",   cat: "spec", pow: 120, acc: 100, prio: 0, learnLv: 48 },
  "번개":       { type: "전기", cat: "spec", pow: 110, acc: 75, prio: 0, eff: { status: "PAR", chance: 30 }, learnLv: 48 },
  "눈보라":     { type: "얼음", cat: "spec", pow: 110, acc: 75, prio: 0, eff: { status: "FRZ", chance: 15 }, learnLv: 48 },
  "울음소리":   { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, foeStat: "atk", stage: -1, learnLv: 1 },
  "꼬리흔들기": { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, foeStat: "def", stage: -1, learnLv: 1 },
  "단단해지기": { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, selfStat: "def", stage: 1, learnLv: 1 },
  "성장":       { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, selfStat: "spa", stage: 1, learnLv: 8 },
  "칼춤":       { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, selfStat: "atk", stage: 2, learnLv: 28 },
  "HP회복":     { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, heal: 0.5, learnLv: 24 },
  "아침햇살":   { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, heal: 0.5, learnLv: 28 },
  "광합성":     { type: "풀",   cat: "stat", pow: 0, acc: 100, prio: 0, heal: 0.5, learnLv: 28 },
  "달의불빛":   { type: "노말", cat: "stat", pow: 0, acc: 100, prio: 0, heal: 0.5, learnLv: 28 },
  "전기자석파": { type: "전기", cat: "stat", pow: 0, acc: 90,  prio: 0, status: "PAR", learnLv: 14 },
  "도깨비불":   { type: "불꽃", cat: "stat", pow: 0, acc: 85,  prio: 0, status: "BRN", learnLv: 20 },
  "맹독":       { type: "독",   cat: "stat", pow: 0, acc: 90,  prio: 0, status: "PSN", learnLv: 22 },
  "수면가루":   { type: "풀",   cat: "stat", pow: 0, acc: 75,  prio: 0, status: "SLP", learnLv: 14 },
  "최면술":     { type: "에스퍼", cat: "stat", pow: 0, acc: 70, prio: 0, status: "SLP", learnLv: 14 },
  "고속이동":   { type: "에스퍼", cat: "stat", pow: 0, acc: 100, prio: 0, selfStat: "spe", stage: 2, learnLv: 22 },
  "명상":       { type: "에스퍼", cat: "stat", pow: 0, acc: 100, prio: 0, selfStat: "spa", stage: 1, selfStat2: "spd", stage2: 1, learnLv: 26 },
  "발버둥":     { type: "노말", cat: "phys", pow: 50, acc: 100, prio: 0, recoil: 0.25, learnLv: 1 }
};

const GEN12_POKEDEX = [
  [1,"이상해씨",["풀","독"],1,[45,49,49,65,65,45],["덩굴채찍","흡수","잎날가르기","메가드레인","기가드레인","솔라빔","용해액","수면가루","성장","광합성"]],
  [2,"이상해풀",["풀","독"],16,[60,62,63,80,80,60],["덩굴채찍","잎날가르기","메가드레인","기가드레인","솔라빔","용해액","수면가루","성장","광합성"]],
  [3,"이상해꽃",["풀","독"],32,[80,82,83,100,100,80],["잎날가르기","기가드레인","솔라빔","수면가루","성장","광합성"]],
  [4,"파이리",["불꽃"],1,[39,52,43,60,50,65],["할퀴기","불꽃세례","화염자동차","화염방사","불대문자","불꽃펀치","메탈크로우","물기","베어가르기","용의분노","울음소리"]],
  [5,"리자드",["불꽃"],16,[58,64,58,80,65,80],["불꽃세례","화염자동차","화염방사","불대문자","불꽃펀치","메탈크로우","베어가르기","용의분노","울음소리"]],
  [6,"리자몽",["불꽃","비행"],36,[78,84,78,109,85,100],["화염방사","불대문자","불꽃펀치","날개치기","공중날기","용의숨결","메탈크로우","베어가르기","칼춤"]],
  [7,"꼬부기",["물"],1,[44,48,65,50,64,43],["몸통박치기","물대포","거품광선","파도타기","하이드로펌프","냉동빔","물기","단단해지기","꼬리흔들기"]],
  [8,"어니부기",["물"],16,[59,63,80,65,80,58],["물대포","거품광선","파도타기","하이드로펌프","냉동빔","냉동펀치","물기","단단해지기"]],
  [9,"거북왕",["물"],36,[79,83,100,85,105,78],["파도타기","하이드로펌프","냉동빔","냉동펀치","깨물어부수기","단단해지기"]],
  [12,"버터플",["벌레","비행"],10,[60,45,50,80,80,70],["바람일으키기","염동력","환상빔","메가드레인","수면가루"]],
  [15,"독침붕",["벌레","독"],10,[65,80,40,45,80,75],["독침","연속자르기","흡혈","칼춤","고속이동"]],
  [18,"피죤투",["노말","비행"],36,[83,80,75,70,70,91],["전광석화","날개치기","공중날기","이판사판태클","파괴광선","강철날개","고속이동"]],
  [20,"레트라",["노말"],20,[55,81,60,50,70,97],["전광석화","물기","깨물어부수기","이판사판태클","파괴광선","아이언테일","10만볼트","냉동빔"]],
  [22,"깨비드릴조",["노말","비행"],20,[65,90,65,61,61,100],["쪼기","전광석화","회전부리","공중날기","이판사판태클","파괴광선","강철날개","고속이동"]],
  [24,"아보크",["독"],22,[60,85,69,65,79,80],["용해액","물기","깨물어부수기","맹독"]],
  [25,"피카츄",["전기"],1,[35,55,30,50,40,90],["전광석화","전기쇼크","스파크","10만볼트","번개","번개펀치","전기자석파","고속이동"]],
  [26,"라이츄",["전기"],22,[60,90,55,90,80,100],["전광석화","10만볼트","번개","번개펀치","전기자석파","고속이동"]],
  [28,"고지",["땅"],22,[75,100,110,45,55,65],["구멍파기","지진","베어가르기","칼춤"]],
  [31,"니드퀸",["독","땅"],32,[90,82,87,75,85,76],["지진","깨물어부수기"]],
  [34,"니드킹",["독","땅"],32,[81,92,77,85,75,85],["지진"]],
  [36,"픽시",["노말"],22,[95,70,73,85,90,60],["누르기","이판사판태클","냉동빔","10만볼트","화염방사","사이코키네시스","섀도볼","달의불빛"]],
  [38,"나인테일",["불꽃"],24,[73,76,75,81,100,100],["전광석화","화염방사","불대문자","도깨비불"]],
  [40,"푸크린",["노말"],22,[140,70,45,75,50,45],["누르기","이판사판태클","파괴광선","냉동빔","10만볼트","화염방사","섀도볼","전기자석파"]],
  [42,"골뱃",["독","비행"],22,[75,80,70,65,75,90],["물기","깨물어부수기","날개치기","공중날기"]],
  [45,"라플레시아",["풀","독"],32,[75,80,85,100,90,50],["기가드레인","솔라빔","수면가루","달의불빛"]],
  [51,"닥트리오",["땅"],26,[35,80,50,50,70,120],["구멍파기","지진","베어가르기"]],
  [53,"페르시온",["노말"],28,[65,70,60,65,65,115],["물기","깨물어부수기","베어가르기","누르기","10만볼트","섀도볼","아이언테일","파괴광선"]],
  [55,"골덕",["물"],33,[80,82,78,95,80,85],["파도타기","하이드로펌프","냉동빔","냉동펀치"]],
  [57,"성원숭",["격투"],28,[65,105,60,60,70,95],["태권당수","발차기","크로스촙"]],
  [59,"윈디",["불꽃"],28,[90,110,80,100,80,95],["깨물어부수기","화염방사","불대문자","신속","고속이동"]],
  [62,"강챙이",["물","격투"],35,[90,85,95,70,90,70],["파도타기","하이드로펌프","깨트리기","크로스촙","냉동빔","냉동펀치","최면술"]],
  [65,"후딘",["에스퍼"],36,[55,50,45,135,85,120],["사이코키네시스","HP회복"]],
  [68,"괴력몬",["격투"],38,[90,130,80,65,85,55],["깨트리기","크로스촙"]],
  [71,"우츠보트",["풀","독"],32,[80,105,65,100,60,70],["잎날가르기","기가드레인","솔라빔","수면가루","칼춤"]],
  [73,"독파리",["물","독"],30,[80,70,65,80,120,100],["파도타기","하이드로펌프","냉동빔"]],
  [76,"딱구리",["바위","땅"],36,[80,110,130,55,65,45],["바위깨기","스톤샤워","지진","단단해지기"]],
  [78,"날쌩마",["불꽃"],40,[65,100,70,80,80,105],["화염방사","불대문자","고속이동","최면술"]],
  [80,"야도란",["물","에스퍼"],37,[95,75,110,100,80,30],["파도타기","하이드로펌프","사이코키네시스","냉동빔"]],
  [82,"레어코일",["전기","강철"],30,[50,60,95,120,70,70],["스파크","10만볼트","번개","전기자석파"]],
  [85,"두트리오",["노말","비행"],31,[60,110,70,60,60,100],["전광석화","회전부리","공중날기","이판사판태클","파괴광선","강철날개","고속이동"]],
  [87,"쥬레곤",["물","얼음"],34,[90,70,80,70,95,70],["파도타기","하이드로펌프","냉동빔","눈보라"]],
  [91,"파르셀",["물","얼음"],28,[50,95,180,85,45,70],["파도타기","하이드로펌프","냉동빔","눈보라","단단해지기"]],
  [94,"팬텀",["고스트","독"],38,[60,65,60,130,75,110],["섀도볼","최면술"]],
  [95,"롱스톤",["바위","땅"],1,[35,45,160,30,45,70],["몸통박치기","바위떨구기","바위깨기","스톤샤워","구멍파기","지진","단단해지기"]],
  [97,"슬리퍼",["에스퍼"],26,[85,73,70,73,115,67],["환상빔","사이코키네시스","최면술","명상"]],
  [99,"킹크랩",["물"],28,[55,130,115,50,50,75],["파도타기","하이드로펌프","메탈크로우","냉동빔","칼춤"]],
  [101,"붐볼",["전기"],30,[60,50,70,80,80,140],["스파크","10만볼트","번개","전기자석파"]],
  [103,"나시",["풀","에스퍼"],28,[95,95,85,125,65,55],["기가드레인","솔라빔","사이코키네시스","수면가루"]],
  [105,"텅구리",["땅"],28,[60,80,110,50,80,45],["뼈다귀부메랑","지진","칼춤"]],
  [106,"시라소몬",["격투"],20,[50,120,53,35,110,87],["마하펀치","발차기","깨트리기","크로스촙"]],
  [107,"홍수몬",["격투"],20,[50,105,79,35,110,76],["마하펀치","깨트리기"]],
  [110,"또도가스",["독"],35,[65,90,120,85,70,60],["도깨비불","맹독"]],
  [112,"코뿌리",["땅","바위"],42,[105,130,120,45,45,40],["스톤샤워","지진"]],
  [115,"캥카",["노말"],1,[105,95,80,40,80,90],["물기","깨물어부수기","누르기","이판사판태클","지진","스톤샤워","불꽃펀치","냉동펀치","번개펀치"]],
  [121,"아쿠스타",["물","에스퍼"],28,[60,75,85,100,85,115],["파도타기","하이드로펌프","사이코키네시스","냉동빔","HP회복"]],
  [122,"마임맨",["에스퍼"],1,[40,45,65,100,120,90],["염동력","환상빔","사이코키네시스","명상"]],
  [123,"스라크",["벌레","비행"],1,[70,110,80,55,80,105],["전광석화","연속자르기","날개치기","공중날기","베어가르기","칼춤","고속이동"]],
  [124,"루주라",["얼음","에스퍼"],1,[65,50,35,115,95,95],["눈싸라기","얼다바람","냉동빔","눈보라","염동력","사이코키네시스"]],
  [125,"에레브",["전기"],30,[65,83,57,95,85,105],["전광석화","번개펀치","10만볼트","번개","전기자석파"]],
  [126,"마그마",["불꽃"],30,[65,95,57,100,85,93],["불꽃펀치","화염방사","불대문자","도깨비불"]],
  [127,"쁘사이저",["벌레"],1,[65,125,100,55,70,85],["연속자르기","베어가르기","칼춤"]],
  [128,"켄타로스",["노말"],1,[75,100,95,40,70,110],["돌진","누르기","이판사판태클","파괴광선","지진","스톤샤워","아이언테일","10만볼트","냉동빔"]],
  [130,"갸라도스",["물","비행"],20,[95,125,79,60,100,81],["물기","깨물어부수기","폭포오르기","파도타기","하이드로펌프","냉동빔"]],
  [131,"라프라스",["물","얼음"],1,[130,85,80,85,95,60],["물대포","파도타기","하이드로펌프","얼다바람","냉동빔","눈보라"]],
  [134,"샤미드",["물"],22,[130,65,60,110,95,65],["전광석화","물대포","거품광선","파도타기","하이드로펌프","냉동빔","물기"]],
  [135,"쥬피썬더",["전기"],22,[65,65,60,110,95,130],["전광석화","전기쇼크","10만볼트","번개","물기","전기자석파","고속이동"]],
  [136,"부스터",["불꽃"],22,[65,130,60,95,110,65],["전광석화","불꽃세례","화염방사","불대문자","물기"]],
  [139,"암스타",["바위","물"],40,[70,60,125,115,70,55],["파도타기","하이드로펌프","원시의힘","냉동빔"]],
  [141,"투구푸스",["바위","물"],40,[60,115,105,65,70,80],["폭포오르기","파도타기","원시의힘","스톤샤워","베어가르기","칼춤"]],
  [142,"프테라",["바위","비행"],1,[80,105,65,60,75,130],["물기","깨물어부수기","날개치기","공중날기","원시의힘","스톤샤워","고속이동"]],
  [143,"잠만보",["노말"],1,[160,110,65,65,110,30],["누르기","이판사판태클","파괴광선","지진","스톤샤워","깨물어부수기","섀도볼","불꽃펀치"]],
  [144,"프리져",["얼음","비행"],42,[90,85,100,95,125,85],["냉동빔","눈보라","공중날기","고속이동"]],
  [145,"썬더",["전기","비행"],42,[90,90,85,125,90,100],["10만볼트","번개","회전부리","공중날기","전기자석파","고속이동"]],
  [146,"파이어",["불꽃","비행"],42,[90,100,90,125,85,90],["화염방사","불대문자","날개치기","공중날기","도깨비불","고속이동"]],
  [148,"신뇽",["드래곤"],30,[61,84,65,70,70,70],["용의숨결","역린","전기자석파","고속이동"]],
  [149,"망나뇽",["드래곤","비행"],55,[91,134,95,100,100,80],["역린","용의숨결","날개치기","공중날기","신속"]],
  [150,"뮤츠",["에스퍼"],50,[106,110,90,154,90,130],["사이코키네시스","HP회복","명상"]],
  [151,"뮤",["에스퍼"],40,[100,100,100,100,100,100],["사이코키네시스","칼춤","명상"]],
  [154,"메가니움",["풀"],32,[80,82,100,83,100,80],["잎날가르기","기가드레인","솔라빔","광합성","칼춤"]],
  [157,"블레이범",["불꽃"],36,[78,84,78,109,85,100],["화염방사","불대문자","불꽃펀치"]],
  [160,"장크로다일",["물"],30,[85,105,100,79,83,78],["깨물어부수기","파도타기","하이드로펌프","냉동빔","냉동펀치"]],
  [162,"다꼬리",["노말"],15,[85,76,64,45,55,90],["전광석화","누르기","이판사판태클","10만볼트","냉동빔","화염방사","섀도볼","아이언테일"]],
  [164,"야부엉",["노말","비행"],20,[100,50,50,76,96,70],["환상빔","사이코키네시스","날개치기","공중날기","강철날개","섀도볼","최면술"]],
  [169,"크로뱃",["독","비행"],32,[85,90,80,70,80,130],["깨물어부수기","날개치기","공중날기"]],
  [171,"랜턴",["물","전기"],27,[125,58,58,76,76,67],["파도타기","하이드로펌프","스파크","10만볼트","번개","냉동빔","전기자석파"]],
  [176,"토게틱",["노말","비행"],22,[55,40,85,80,105,40],["공중날기","아침햇살"]],
  [178,"네이티오",["에스퍼","비행"],25,[65,75,70,95,70,95],["회전부리","공중날기","사이코키네시스"]],
  [181,"전룡",["전기"],30,[90,75,75,115,90,55],["번개펀치","10만볼트","번개","전기자석파"]],
  [182,"아르코",["풀"],32,[75,80,85,90,100,50],["잎날가르기","기가드레인","솔라빔","수면가루","광합성"]],
  [184,"마릴리",["물"],18,[100,50,80,50,80,50],["거품광선","파도타기","하이드로펌프","냉동빔","냉동펀치"]],
  [185,"꼬지모",["바위"],1,[70,100,115,30,65,30],["바위떨구기","바위깨기","스톤샤워"]],
  [186,"왕구리",["물"],35,[90,75,75,90,100,70],["파도타기","하이드로펌프","냉동빔","최면술"]],
  [189,"솜솜코",["풀","비행"],27,[75,55,70,55,85,110],["기가드레인","솔라빔","공중날기","수면가루","광합성"]],
  [192,"해루미",["풀"],22,[75,75,55,105,85,30],["잎날가르기","기가드레인","솔라빔","성장","광합성"]],
  [195,"누오",["물","땅"],20,[95,85,85,65,65,35],["파도타기","하이드로펌프","구멍파기","지진","냉동빔","냉동펀치"]],
  [196,"에브이",["에스퍼"],26,[65,65,60,130,95,110],["전광석화","염동력","환상빔","사이코키네시스","물기","아침햇살"]],
  [197,"블래키",["악"],26,[95,65,110,60,130,65],["전광석화","물기","깨물어부수기","달의불빛"]],
  [198,"니로우",["악","비행"],1,[60,85,42,85,42,91],["쪼기","회전부리","공중날기","물기","깨물어부수기"]],
  [199,"야도킹",["물","에스퍼"],35,[95,75,80,100,110,30],["파도타기","하이드로펌프","사이코키네시스","냉동빔","명상"]],
  [200,"무우마",["고스트"],1,[60,60,60,85,85,85],["핥기","나이트헤드","섀도볼","전기자석파"]],
  [202,"마자용",["에스퍼"],15,[190,33,58,33,58,33],["몸통박치기","사이코키네시스"]],
  [203,"키링키",["노말","에스퍼"],1,[70,80,65,90,65,85],["물기","깨물어부수기","염동력","환상빔","사이코키네시스","고속이동"]],
  [205,"쏘콘",["벌레","강철"],31,[75,90,140,60,60,40],["연속자르기"]],
  [207,"글라이거",["땅","비행"],1,[65,75,105,35,65,85],["독침","날개치기","구멍파기","지진","베어가르기","연속자르기","전광석화"]],
  [208,"강철톤",["강철","땅"],35,[75,85,200,55,65,30],["아이언테일","지진","깨물어부수기"]],
  [210,"그랑블루",["노말"],23,[90,120,75,60,60,45],["깨물어부수기","누르기","이판사판태클"]],
  [212,"핫삼",["벌레","강철"],35,[70,130,100,55,80,65],["메탈크로우","강철날개","연속자르기","전광석화","베어가르기","칼춤","고속이동"]],
  [214,"헤라크로스",["벌레","격투"],1,[80,125,75,40,95,85],["메가혼","연속자르기","깨트리기"]],
  [215,"포푸니",["악","얼음"],1,[55,95,55,35,75,115],["할퀴기","전광석화","물기","깨물어부수기","얼다바람","냉동펀치","냉동빔","메탈크로우","베어가르기"]],
  [217,"링곰",["노말"],30,[90,130,75,75,75,55],["베어가르기","누르기","이판사판태클","파괴광선"]],
  [219,"마그카르고",["불꽃","바위"],38,[50,50,120,80,80,30],["화염방사","불대문자","바위깨기","스톤샤워","원시의힘"]],
  [221,"메꾸리",["얼음","땅"],33,[100,100,80,60,60,50],["얼다바람","냉동빔","눈보라","지진"]],
  [224,"대포무노",["물"],25,[75,105,75,105,75,45],["파도타기","하이드로펌프","냉동빔"]],
  [226,"만타인",["물","비행"],1,[65,40,70,80,140,70],["거품광선","파도타기","하이드로펌프","날개치기","냉동빔","눈보라","고속이동"]],
  [227,"무장조",["강철","비행"],1,[65,80,140,40,70,70],["쪼기","회전부리","공중날기","강철날개","바위깨기","고속이동"]],
  [229,"헬가",["악","불꽃"],24,[75,90,50,110,80,95],["화염방사","불대문자","깨물어부수기"]],
  [230,"킹드라",["물","드래곤"],42,[75,95,95,95,95,85],["파도타기","하이드로펌프","용의숨결","역린","냉동빔","눈보라","고속이동"]],
  [232,"코리갑",["땅"],25,[90,120,120,60,60,50],["지진"]],
  [233,"폴리곤2",["노말"],32,[85,80,90,105,95,60],["환상빔","사이코키네시스","10만볼트","냉동빔","파괴광선","HP회복","전기자석파"]],
  [237,"카포에라",["격투"],20,[50,95,95,35,110,70],["전광석화","마하펀치","발차기","깨트리기","구멍파기","고속이동"]],
  [241,"밀탱크",["노말"],1,[95,80,105,40,70,100],["누르기","이판사판태클","지진","스톤샤워","섀도볼","아이언테일","HP회복"]],
  [242,"해피너스",["노말"],32,[255,10,10,75,135,55],["누르기","냉동빔","10만볼트","화염방사","사이코키네시스","섀도볼","HP회복","맹독"]],
  [243,"라이코",["전기"],45,[90,85,75,115,100,115],["10만볼트","번개","깨물어부수기","전광석화","전기자석파"]],
  [244,"앤테이",["불꽃"],45,[115,115,85,90,75,100],["화염방사","불대문자","깨물어부수기","도깨비불"]],
  [245,"스이쿤",["물"],45,[100,75,115,90,115,85],["파도타기","하이드로펌프","냉동빔","눈보라","깨물어부수기"]],
  [248,"마기라스",["바위","악"],55,[100,134,110,95,100,61],["깨물어부수기","스톤샤워"]],
  [249,"루기아",["에스퍼","비행"],55,[106,90,130,90,154,110],["에어로블라스트","사이코키네시스","하이드로펌프","HP회복"]],
  [250,"칠색조",["불꽃","비행"],55,[106,130,90,110,154,90],["성스러운불꽃","불대문자","공중날기","HP회복"]],
  [251,"세레비",["에스퍼","풀"],45,[100,100,100,100,100,100],["사이코키네시스","기가드레인","솔라빔","HP회복"]]
];

function calcStat(base, lv, isHp) {
  const iv = 15;
  const evBonus = Math.floor(lv * 0.4);
  if (isHp) return Math.floor(((base * 2 + iv + evBonus) * lv) / 100) + lv + 10;
  return Math.floor(((base * 2 + iv + evBonus) * lv) / 100) + 5;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMovesForLevel(species, lv) {
  const [, , types, , bs, pool] = species;
  const eligible = pool.filter(n => MOVES[n] && MOVES[n].learnLv <= lv);
  const attacks = eligible.filter(n => MOVES[n].cat !== "stat");
  const statuses = eligible.filter(n => MOVES[n].cat === "stat");

  const scored = attacks.sort((a, b) => {
    const ma = MOVES[a], mb = MOVES[b];
    const sa = ma.pow * (types.includes(ma.type) ? 1.3 : 1.0) + ma.learnLv * 0.5;
    const sb = mb.pow * (types.includes(mb.type) ? 1.3 : 1.0) + mb.learnLv * 0.5;
    return sb - sa;
  });

  const chosen = [];
  for (const m of scored.slice(0, 3)) {
    if (!chosen.includes(m)) chosen.push(m);
  }
  if (statuses.length > 0 && chosen.length < 4) {
    chosen.push(statuses[statuses.length - 1]);
  }
  for (const m of scored) {
    if (chosen.length >= 4) break;
    if (!chosen.includes(m)) chosen.push(m);
  }
  if (chosen.length === 0) chosen.push("몸통박치기");
  return chosen.slice(0, 4);
}

function createDraftPoolForLevel(lv) {
  const eligible = GEN12_POKEDEX.filter(p => p[3] <= lv);
  const sourcePool = eligible.length >= 6 ? eligible : GEN12_POKEDEX;
  const picked = shuffle(sourcePool).slice(0, 6);

  return picked.map((sp, idx) => {
    const [id, name, types, , bs] = sp;
    const maxHp = calcStat(bs[0], lv, true);
    return {
      uid: `m_${lv}_${id}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      id,
      name,
      types: [...types],
      lv,
      maxHp,
      hp: maxHp,
      stats: {
        atk: calcStat(bs[1], lv, false),
        def: calcStat(bs[2], lv, false),
        spa: calcStat(bs[3], lv, false),
        spd: calcStat(bs[4], lv, false),
        spe: calcStat(bs[5], lv, false)
      },
      stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      status: null,
      sleepTurns: 0,
      moves: buildMovesForLevel(sp, lv),
      moveUses: {}
    };
  });
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[randInt(0, chars.length - 1)];
  return code;
}

const rooms = new Map();

function createRoom(code) {
  const levelOrder = shuffle(ROUND_LEVELS);
  const room = {
    code,
    players: [],
    phase: "lobby",
    roundNum: 0,
    maxWins: 3,
    levelOrder,
    currentLevel: null,
    wins: [0, 0],
    turn: 1,
    logs: []
  };
  rooms.set(code, room);
  return room;
}

function pushLog(room, text, cls = "") {
  room.logs.push({ text, cls });
  if (room.logs.length > 120) room.logs.shift();
}

function getStageMult(stage) {
  return stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage);
}

function getEffectiveStat(mon, statName) {
  let val = mon.stats[statName] * getStageMult(mon.stages[statName]);
  if (statName === "spe" && mon.status === "PAR") val *= 0.5;
  if (statName === "atk" && mon.status === "BRN") val *= 0.65;
  return Math.max(1, Math.floor(val));
}

function getEffectiveness(moveType, defTypes) {
  let mult = 1;
  const row = TYPE_CHART[moveType] || {};
  for (const dt of defTypes) {
    if (Object.prototype.hasOwnProperty.call(row, dt)) mult *= row[dt];
  }
  return mult;
}

function canStatusHit(moveName, target) {
  if (moveName === "전기자석파" && target.types.includes("땅")) return false;
  if (moveName === "수면가루" && target.types.includes("풀")) return false;
  const st = MOVES[moveName]?.status;
  if (!st) return false;
  if (st === "BRN" && target.types.includes("불꽃")) return false;
  if (st === "PAR" && target.types.includes("전기")) return false;
  if (st === "PSN" && (target.types.includes("독") || target.types.includes("강철"))) return false;
  if (st === "FRZ" && target.types.includes("얼음")) return false;
  return true;
}

function applyStageChange(room, mon, stat, delta, prefix) {
  const prev = mon.stages[stat];
  const next = Math.max(-6, Math.min(6, prev + delta));
  mon.stages[stat] = next;
  const label = { atk: "공격", def: "방어", spa: "특공", spd: "특방", spe: "스피드" }[stat];
  if (next === prev) {
    pushLog(room, `${prefix} ${mon.name}의 ${label}은(는) 더 이상 변하지 않는다!`);
  } else if (delta > 0) {
    pushLog(room, `${prefix} ${mon.name}의 ${label}이(가) 올랐다! (${next > 0 ? "+" + next : next})`, "super");
  } else {
    pushLog(room, `${prefix} ${mon.name}의 ${label}이(가) 떨어졌다! (${next})`, "weak");
  }
}

function tryInflictStatus(room, target, status, prefix) {
  if (target.status || target.hp <= 0) return;
  if (status === "BRN" && target.types.includes("불꽃")) return;
  if (status === "PAR" && target.types.includes("전기")) return;
  if (status === "PSN" && (target.types.includes("독") || target.types.includes("강철"))) return;
  if (status === "FRZ" && target.types.includes("얼음")) return;
  target.status = status;
  if (status === "SLP") target.sleepTurns = randInt(1, 3);
  const textMap = {
    BRN: "화상을 입었다!",
    PAR: "마비되었다!",
    PSN: "독에 걸렸다!",
    SLP: "잠들어 버렸다!",
    FRZ: "꽁꽁 얼어붙었다!"
  };
  pushLog(room, `${prefix} ${target.name}은(는) ${textMap[status]}`, "crit");
}

function executeSingleMove(room, atkPlayerIdx, moveName) {
  const defPlayerIdx = atkPlayerIdx === 0 ? 1 : 0;
  const atkP = room.players[atkPlayerIdx];
  const defP = room.players[defPlayerIdx];
  const attacker = atkP.selectedTeam[atkP.activeIdx];
  const defender = defP.selectedTeam[defP.activeIdx];
  if (!attacker || !defender || attacker.hp <= 0 || defender.hp <= 0) return;

  const pTag = `[${atkP.name}]`;
  const dTag = `[${defP.name}]`;

  if (attacker.status === "SLP") {
    if (attacker.sleepTurns > 0) {
      attacker.sleepTurns--;
      pushLog(room, `${pTag} ${attacker.name}은(는) 잠들어 움직일 수 없다...`, "weak");
      return;
    }
    attacker.status = null;
    pushLog(room, `${pTag} ${attacker.name}이(가) 잠에서 깼다!`, "super");
  }
  if (attacker.status === "FRZ") {
    if (Math.random() < 0.25) {
      attacker.status = null;
      pushLog(room, `${pTag} ${attacker.name}의 얼음이 녹았다!`, "super");
    } else {
      pushLog(room, `${pTag} ${attacker.name}은(는) 얼어붙어서 움직일 수 없다!`, "weak");
      return;
    }
  }
  if (attacker.status === "PAR" && Math.random() < 0.25) {
    pushLog(room, `${pTag} ${attacker.name}은(는) 마비 때문에 움직일 수 없다!`, "weak");
    return;
  }

  const m = MOVES[moveName] || MOVES["몸통박치기"];
  if (moveName !== "발버둥") {
    attacker.moveUses[moveName] = (attacker.moveUses[moveName] || 0) + 1;
  }
  pushLog(room, `${pTag} ${attacker.name}의 ${moveName}!`);

  if (Math.random() * 100 > m.acc) {
    pushLog(room, `그러나 ${attacker.name}의 공격은 빗나갔다!`);
    return;
  }

  if (m.cat === "stat") {
    if (m.heal) {
      const heal = Math.max(1, Math.floor(attacker.maxHp * m.heal));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      pushLog(room, `${pTag} ${attacker.name}의 체력이 ${heal} 회복되었다!`, "super");
    }
    if (m.selfStat) applyStageChange(room, attacker, m.selfStat, m.stage, pTag);
    if (m.selfStat2) applyStageChange(room, attacker, m.selfStat2, m.stage2, pTag);
    if (m.foeStat) applyStageChange(room, defender, m.foeStat, m.stage, dTag);
    if (m.status) {
      if (!canStatusHit(moveName, defender) || defender.status) {
        pushLog(room, `그러나 ${defender.name}에게는 효과가 없었다!`);
      } else {
        tryInflictStatus(room, defender, m.status, dTag);
      }
    }
    return;
  }

  const eff = moveName === "발버둥" ? 1 : getEffectiveness(m.type, defender.types);
  if (eff === 0) {
    pushLog(room, `${dTag} ${defender.name}에게는 효과가 없는 듯하다...`, "weak");
    return;
  }

  const atkStat = m.cat === "phys" ? getEffectiveStat(attacker, "atk") : getEffectiveStat(attacker, "spa");
  const defStat = m.cat === "phys" ? getEffectiveStat(defender, "def") : getEffectiveStat(defender, "spd");
  const crit = Math.random() < (m.crit ? 0.18 : 0.0625);
  const critMult = crit ? 1.5 : 1.0;
  const stab = moveName !== "발버둥" && attacker.types.includes(m.type) ? 1.5 : 1.0;
  const rand = randInt(85, 100) / 100;
  const base = (((2 * attacker.lv) / 5 + 2) * m.pow * (atkStat / defStat)) / 50 + 2;
  const dmg = Math.max(1, Math.floor(base * stab * eff * critMult * rand));

  defender.hp = Math.max(0, defender.hp - dmg);
  if (eff >= 4) pushLog(room, `효과가 굉장했다! (4배 · ${dmg} 데미지)`, "super");
  else if (eff >= 2) pushLog(room, `효과가 굉장했다! (2배 · ${dmg} 데미지)`, "super");
  else if (eff < 1) pushLog(room, `효과가 별로인 것 같다... (${eff}배 · ${dmg} 데미지)`, "weak");
  else pushLog(room, `${dTag} ${defender.name}에게 ${dmg}의 데미지!`);

  if (crit) pushLog(room, `급소에 맞았다!`, "crit");

  if (m.drain && dmg > 0 && attacker.hp > 0) {
    const heal = Math.max(1, Math.floor(dmg * m.drain));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    pushLog(room, `${pTag} ${attacker.name}은(는) 체력을 ${heal} 흡수했다!`, "super");
  }
  if (m.recoil && dmg > 0 && attacker.hp > 0) {
    const rec = Math.max(1, Math.floor(dmg * m.recoil));
    attacker.hp = Math.max(0, attacker.hp - rec);
    pushLog(room, `${pTag} ${attacker.name}은(는) 반동으로 ${rec}의 데미지를 입었다!`);
  }
  if (m.eff && Math.random() * 100 < (m.eff.chance ?? m.eff.allUp ?? 0)) {
    if (m.eff.status) tryInflictStatus(room, defender, m.eff.status, dTag);
    if (m.eff.selfStat && attacker.hp > 0) applyStageChange(room, attacker, m.eff.selfStat, m.eff.stage, pTag);
    if (m.eff.foeStat && defender.hp > 0) applyStageChange(room, defender, m.eff.foeStat, m.eff.stage, dTag);
    if (m.eff.allUp && attacker.hp > 0) ["atk", "def", "spa", "spd", "spe"].forEach(s => applyStageChange(room, attacker, s, 1, pTag));
  }
}

function applyEndTurn(room, pIdx) {
  const p = room.players[pIdx];
  const mon = p.selectedTeam[p.activeIdx];
  if (!mon || mon.hp <= 0) return;
  if (mon.status === "BRN" || mon.status === "PSN") {
    const dot = Math.max(1, Math.floor(mon.maxHp / 8));
    mon.hp = Math.max(0, mon.hp - dot);
    pushLog(room, `[${p.name}] ${mon.name}은(는) ${mon.status === "BRN" ? "화상" : "독"} 피해(${dot})를 입었다!`, "weak");
  }
}

function startNextRound(room) {
  room.roundNum += 1;
  const lv = room.levelOrder[(room.roundNum - 1) % room.levelOrder.length];
  room.currentLevel = lv;
  room.phase = "draft";
  room.turn = 1;
  room.logs = [];
  pushLog(room, `=== 제${room.roundNum}판 시작! (양쪽 동일 레벨: Lv.${lv}) ===`, "turn");

  room.players.forEach(p => {
    p.draftPool = createDraftPoolForLevel(lv);
    p.selectedTeam = null;
    p.activeIdx = 0;
    p.action = null;
    p.forcedSwitch = false;
  });
}

function checkRoundOrMatchEnd(room) {
  const p0Alive = room.players[0].selectedTeam.some(m => m.hp > 0);
  const p1Alive = room.players[1].selectedTeam.some(m => m.hp > 0);

  if (!p0Alive || !p1Alive) {
    const winnerIdx = p0Alive ? 0 : 1;
    room.wins[winnerIdx] += 1;
    const winnerName = room.players[winnerIdx].name;
    pushLog(room, `★ 제${room.roundNum}판 승리: ${winnerName}! (현재 스코어 ${room.wins[0]} : ${room.wins[1]})`, "crit");

    if (room.wins[winnerIdx] >= room.maxWins) {
      room.phase = "match_over";
      pushLog(room, `🏆 최종 3선승 달성! ${winnerName}님이 5판 3선승 대전에서 우승했습니다!`, "crit");
    } else {
      room.phase = "round_end";
    }
    return true;
  }

  let anyForced = false;
  room.players.forEach((p, idx) => {
    const cur = p.selectedTeam[p.activeIdx];
    if (cur && cur.hp <= 0) {
      pushLog(room, `[${p.name}] ${cur.name}은(는) 쓰러졌다!`, "faint");
      if (p.selectedTeam.some(m => m.hp > 0)) {
        p.forcedSwitch = true;
        anyForced = true;
      }
    }
  });
  return anyForced;
}

function resolveTurn(room) {
  pushLog(room, `--- TURN ${room.turn} ---`, "turn");
  const acts = [room.players[0].action, room.players[1].action];
  room.players[0].action = null;
  room.players[1].action = null;

  [0, 1].forEach(i => {
    const act = acts[i];
    if (act && act.type === "switch") {
      const p = room.players[i];
      const oldMon = p.selectedTeam[p.activeIdx];
      if (oldMon) oldMon.stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      p.activeIdx = act.targetIdx;
      const newMon = p.selectedTeam[p.activeIdx];
      pushLog(room, `[${p.name}] ${oldMon ? oldMon.name + " 돌아와! " : ""}가랏, ${newMon.name}(Lv.${newMon.lv})!`);
    }
  });

  const queue = [];
  [0, 1].forEach(i => {
    const act = acts[i];
    if (act && act.type === "move") {
      const p = room.players[i];
      const mon = p.selectedTeam[p.activeIdx];
      const mObj = MOVES[act.moveName] || MOVES["몸통박치기"];
      queue.push({
        pIdx: i,
        moveName: act.moveName,
        prio: mObj.prio || 0,
        spe: getEffectiveStat(mon, "spe")
      });
    }
  });

  queue.sort((a, b) => {
    if (b.prio !== a.prio) return b.prio - a.prio;
    if (b.spe !== a.spe) return b.spe - a.spe;
    return Math.random() - 0.5;
  });

  for (const item of queue) {
    const atkMon = room.players[item.pIdx].selectedTeam[room.players[item.pIdx].activeIdx];
    const defMon = room.players[item.pIdx === 0 ? 1 : 0].selectedTeam[room.players[item.pIdx === 0 ? 1 : 0].activeIdx];
    if (!atkMon || !defMon || atkMon.hp <= 0 || defMon.hp <= 0) break;
    executeSingleMove(room, item.pIdx, item.moveName);
  }

  applyEndTurn(room, 0);
  applyEndTurn(room, 1);

  const endedOrForced = checkRoundOrMatchEnd(room);
  if (!endedOrForced) {
    room.turn += 1;
  }
}

function serializeRoomForPlayer(room, playerIdx) {
  const oppIdx = playerIdx === 0 ? 1 : 0;
  const me = room.players[playerIdx] || null;
  const opp = room.players[oppIdx] || null;

  return {
    code: room.code,
    phase: room.phase,
    roundNum: room.roundNum,
    maxWins: room.maxWins,
    levelOrder: room.levelOrder,
    currentLevel: room.currentLevel,
    wins: room.wins,
    turn: room.turn,
    logs: room.logs,
    playerIdx,
    me: me ? {
      id: me.id,
      name: me.name,
      ready: me.ready,
      draftPool: me.draftPool,
      selectedTeam: me.selectedTeam,
      activeIdx: me.activeIdx,
      actionSubmitted: !!me.action,
      forcedSwitch: me.forcedSwitch
    } : null,
    opp: opp ? {
      id: opp.id,
      name: opp.name,
      ready: opp.ready,
      draftDone: Array.isArray(opp.selectedTeam),
      selectedTeam: opp.selectedTeam,
      activeIdx: opp.activeIdx,
      actionSubmitted: !!opp.action,
      forcedSwitch: opp.forcedSwitch
    } : null
  };
}

function broadcastRoom(room) {
  room.players.forEach((p, idx) => {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(JSON.stringify({
        type: "ROOM_STATE",
        state: serializeRoomForPlayer(room, idx)
      }));
    }
  });
}

const server = http.createServer((req, res) => {
  const reqPath = req.url === "/" ? "/index.html" : req.url.split("?")[0];
  const filePath = path.join(__dirname, "public", reqPath);
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(filePath);
    const mime = ext === ".html" ? "text/html; charset=utf-8" : "application/octet-stream";
    res.writeHead(200, { "Content-Type": mime });
    res.end(content);
  });
});

const wss = new WebSocket.Server({ server });
let clientSeq = 0;

wss.on("connection", (ws) => {
  const clientId = `c_${++clientSeq}`;
  let currentRoom = null;

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.type === "CREATE_ROOM") {
      let code = generateRoomCode();
      while (rooms.has(code)) code = generateRoomCode();
      const room = createRoom(code);
      room.players.push({
        id: clientId,
        ws,
        name: (msg.name || "플레이어 1").trim().slice(0, 12) || "플레이어 1",
        ready: false,
        draftPool: [],
        selectedTeam: null,
        activeIdx: 0,
        action: null,
        forcedSwitch: false
      });
      currentRoom = room;
      broadcastRoom(room);
    } else if (msg.type === "JOIN_ROOM") {
      const code = String(msg.code || "").trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: "ERROR", message: "존재하지 않는 방 코드입니다." }));
        return;
      }
      if (room.players.length >= 2) {
        ws.send(JSON.stringify({ type: "ERROR", message: "이미 2명이 입장한 방입니다." }));
        return;
      }
      room.players.push({
        id: clientId,
        ws,
        name: (msg.name || "플레이어 2").trim().slice(0, 12) || "플레이어 2",
        ready: false,
        draftPool: [],
        selectedTeam: null,
        activeIdx: 0,
        action: null,
        forcedSwitch: false
      });
      currentRoom = room;
      pushLog(room, `${room.players[1].name}님이 방에 입장했습니다.`);
      broadcastRoom(room);
    } else if (!currentRoom) {
      return;
    } else if (msg.type === "TOGGLE_READY") {
      const me = currentRoom.players.find(p => p.id === clientId);
      if (!me || currentRoom.phase !== "lobby") return;
      me.ready = !me.ready;
      broadcastRoom(currentRoom);

      if (
        currentRoom.players.length === 2 &&
        currentRoom.players[0].ready &&
        currentRoom.players[1].ready
      ) {
        startNextRound(currentRoom);
        broadcastRoom(currentRoom);
      }
    } else if (msg.type === "SUBMIT_DRAFT") {
      const me = currentRoom.players.find(p => p.id === clientId);
      if (!me || currentRoom.phase !== "draft") return;
      const indices = Array.isArray(msg.indices) ? msg.indices : [];
      const uniqueIdx = [...new Set(indices)].filter(i => Number.isInteger(i) && i >= 0 && i < me.draftPool.length);
      if (uniqueIdx.length !== 5) return;

      me.selectedTeam = uniqueIdx.map(i => JSON.parse(JSON.stringify(me.draftPool[i])));
      me.activeIdx = 0;
      me.action = null;
      me.forcedSwitch = false;

      if (currentRoom.players.length === 2 && currentRoom.players.every(p => Array.isArray(p.selectedTeam))) {
        currentRoom.phase = "battle";
        pushLog(currentRoom, `양쪽 모두 5마리 선택 완료! ${currentRoom.players[0].selectedTeam[0].name} vs ${currentRoom.players[1].selectedTeam[0].name} 배틀 시작!`, "turn");
      }
      broadcastRoom(currentRoom);
    } else if (msg.type === "SUBMIT_ACTION") {
      const pIdx = currentRoom.players.findIndex(p => p.id === clientId);
      if (pIdx === -1 || currentRoom.phase !== "battle") return;
      const me = currentRoom.players[pIdx];
      const activeMon = me.selectedTeam?.[me.activeIdx];
      if (!activeMon) return;

      if (me.forcedSwitch) {
        if (msg.action?.type === "switch") {
          const target = me.selectedTeam[msg.action.targetIdx];
          if (!target || target.hp <= 0 || msg.action.targetIdx === me.activeIdx) return;
          me.activeIdx = msg.action.targetIdx;
          me.forcedSwitch = false;
          pushLog(currentRoom, `[${me.name}] 교체 출격: ${target.name}(Lv.${target.lv})!`);
          if (!currentRoom.players.some(p => p.forcedSwitch)) {
            currentRoom.turn += 1;
          }
          broadcastRoom(currentRoom);
        }
        return;
      }

      if (activeMon.hp <= 0) return;
      if (msg.action?.type === "switch") {
        const target = me.selectedTeam[msg.action.targetIdx];
        if (!target || target.hp <= 0 || msg.action.targetIdx === me.activeIdx) return;
      } else if (msg.action?.type === "move") {
        const mName = msg.action.moveName;
        const allOut = activeMon.moves.every(n => (activeMon.moveUses[n] || 0) >= 10);
        if (mName !== "발버둥") {
          if (!activeMon.moves.includes(mName) || (activeMon.moveUses[mName] || 0) >= 10) return;
        } else if (!allOut) {
          return;
        }
      } else {
        return;
      }

      me.action = msg.action;
      if (currentRoom.players.length === 2 && currentRoom.players.every(p => !!p.action)) {
        resolveTurn(currentRoom);
      }
      broadcastRoom(currentRoom);
    } else if (msg.type === "NEXT_ROUND") {
      const me = currentRoom.players.find(p => p.id === clientId);
      if (!me || currentRoom.phase !== "round_end") return;
      me.ready = true;
      if (currentRoom.players.every(p => p.ready)) {
        currentRoom.players.forEach(p => { p.ready = false; });
        startNextRound(currentRoom);
      }
      broadcastRoom(currentRoom);
    } else if (msg.type === "REMATCH") {
      const me = currentRoom.players.find(p => p.id === clientId);
      if (!me || currentRoom.phase !== "match_over") return;
      me.ready = true;
      if (currentRoom.players.every(p => p.ready)) {
        currentRoom.wins = [0, 0];
        currentRoom.roundNum = 0;
        currentRoom.levelOrder = shuffle(ROUND_LEVELS);
        currentRoom.players.forEach(p => { p.ready = false; });
        startNextRound(currentRoom);
      }
      broadcastRoom(currentRoom);
    }
  });

  ws.on("close", () => {
    if (!currentRoom) return;
    const idx = currentRoom.players.findIndex(p => p.id === clientId);
    if (idx !== -1) {
      const leftName = currentRoom.players[idx].name;
      currentRoom.players.splice(idx, 1);
      pushLog(currentRoom, `${leftName}님의 연결이 끊겼습니다.`, "faint");
      if (currentRoom.players.length === 0) {
        rooms.delete(currentRoom.code);
      } else {
        currentRoom.phase = "lobby";
        currentRoom.players.forEach(p => { p.ready = false; p.selectedTeam = null; p.action = null; });
        broadcastRoom(currentRoom);
      }
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`1~2세대 포켓몬 1:1 턴제 대전 서버 실행 중: http://localhost:${PORT}`);
});