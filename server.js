const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const WebSocket = require("ws");

const PORT = process.env.PORT || 10000;
const PUBLIC_DIR = path.join(__dirname, "public");

// [id, name, [types], hp, atk, def, spa, spd, spe]
const GEN12_SPECIES = [
  [1, "이상해씨", ["풀", "독"], 45, 49, 49, 65, 65, 45],
  [2, "이상해풀", ["풀", "독"], 60, 62, 63, 80, 80, 60],
  [3, "이상해꽃", ["풀", "독"], 80, 82, 83, 100, 100, 80],
  [4, "파이리", ["불꽃"], 39, 52, 43, 60, 50, 65],
  [5, "리자드", ["불꽃"], 58, 64, 58, 80, 65, 80],
  [6, "리자몽", ["불꽃", "비행"], 78, 84, 78, 109, 85, 100],
  [7, "꼬부기", ["물"], 44, 48, 65, 50, 64, 43],
  [8, "어니부기", ["물"], 59, 63, 80, 65, 80, 58],
  [9, "거북왕", ["물"], 79, 83, 100, 85, 105, 78],
  [10, "캐터피", ["벌레"], 45, 30, 35, 20, 20, 45],
  [11, "단데기", ["벌레"], 50, 20, 55, 25, 25, 30],
  [12, "버터플", ["벌레", "비행"], 60, 45, 50, 90, 80, 70],
  [13, "뿔충이", ["벌레", "독"], 40, 35, 30, 20, 20, 50],
  [14, "딱충이", ["벌레", "독"], 45, 25, 50, 25, 25, 35],
  [15, "독침붕", ["벌레", "독"], 65, 90, 40, 45, 80, 75],
  [16, "구구", ["노말", "비행"], 40, 45, 40, 35, 35, 56],
  [17, "피죤", ["노말", "비행"], 63, 60, 55, 50, 50, 71],
  [18, "피죤투", ["노말", "비행"], 83, 80, 75, 70, 70, 101],
  [19, "꼬렛", ["노말"], 30, 56, 35, 25, 35, 72],
  [20, "레트라", ["노말"], 55, 81, 60, 50, 70, 97],
  [21, "깨비참", ["노말", "비행"], 40, 60, 30, 31, 31, 70],
  [22, "깨비드릴조", ["노말", "비행"], 65, 90, 65, 61, 61, 100],
  [23, "아보", ["독"], 35, 60, 44, 40, 54, 55],
  [24, "아보크", ["독"], 60, 95, 69, 65, 79, 80],
  [25, "피카츄", ["전기"], 35, 55, 40, 50, 50, 90],
  [26, "라이츄", ["전기"], 60, 90, 55, 90, 80, 110],
  [27, "모래두지", ["땅"], 50, 75, 85, 20, 30, 40],
  [28, "고지", ["땅"], 75, 100, 110, 45, 55, 65],
  [29, "니드런♀", ["독"], 55, 47, 52, 40, 40, 41],
  [30, "니드리나", ["독"], 70, 62, 67, 55, 55, 56],
  [31, "니드퀸", ["독", "땅"], 90, 92, 87, 75, 85, 76],
  [32, "니드런♂", ["독"], 46, 57, 40, 40, 40, 50],
  [33, "니드리노", ["독"], 61, 72, 57, 55, 55, 65],
  [34, "니드킹", ["독", "땅"], 81, 102, 77, 85, 75, 85],
  [35, "삐삐", ["노말"], 70, 45, 48, 60, 65, 35],
  [36, "픽시", ["노말"], 95, 70, 73, 95, 90, 60],
  [37, "식스테일", ["불꽃"], 38, 41, 40, 50, 65, 65],
  [38, "나인테일", ["불꽃"], 73, 76, 75, 81, 100, 100],
  [39, "푸린", ["노말"], 115, 45, 20, 45, 25, 20],
  [40, "푸크린", ["노말"], 140, 70, 45, 85, 50, 45],
  [41, "주뱃", ["독", "비행"], 40, 45, 35, 30, 40, 55],
  [42, "골뱃", ["독", "비행"], 75, 80, 70, 65, 75, 90],
  [43, "뚜벅초", ["풀", "독"], 45, 50, 55, 75, 65, 30],
  [44, "냄새꼬", ["풀", "독"], 60, 65, 70, 85, 75, 40],
  [45, "라플레시아", ["풀", "독"], 75, 80, 85, 110, 90, 50],
  [46, "파라스", ["벌레", "풀"], 35, 70, 55, 45, 55, 25],
  [47, "파라섹트", ["벌레", "풀"], 60, 95, 80, 60, 80, 30],
  [48, "콘팡", ["벌레", "독"], 60, 55, 50, 40, 55, 45],
  [49, "도나리", ["벌레", "독"], 70, 65, 60, 90, 75, 90],
  [50, "디그다", ["땅"], 10, 55, 25, 35, 45, 95],
  [51, "닥트리오", ["땅"], 35, 100, 50, 50, 70, 120],
  [52, "나옹", ["노말"], 40, 45, 35, 40, 40, 90],
  [53, "페르시온", ["노말"], 65, 70, 60, 65, 65, 115],
  [54, "고라파덕", ["물"], 50, 52, 48, 65, 50, 55],
  [55, "골덕", ["물"], 80, 82, 78, 95, 80, 85],
  [56, "망키", ["격투"], 40, 80, 35, 35, 45, 70],
  [57, "성원숭이", ["격투"], 65, 105, 60, 60, 70, 95],
  [58, "가디", ["불꽃"], 55, 70, 45, 70, 50, 60],
  [59, "윈디", ["불꽃"], 90, 110, 80, 100, 80, 95],
  [60, "발챙이", ["물"], 40, 50, 40, 40, 40, 90],
  [61, "슈륙챙이", ["물"], 65, 65, 65, 50, 50, 90],
  [62, "강챙이", ["물", "격투"], 90, 95, 95, 70, 90, 70],
  [63, "캐이시", ["에스퍼"], 25, 20, 15, 105, 55, 90],
  [64, "윤겔라", ["에스퍼"], 40, 35, 30, 120, 70, 105],
  [65, "후딘", ["에스퍼"], 55, 50, 45, 135, 95, 120],
  [66, "알통몬", ["격투"], 70, 80, 50, 35, 35, 35],
  [67, "근육몬", ["격투"], 80, 100, 70, 50, 60, 45],
  [68, "괴력몬", ["격투"], 90, 130, 80, 65, 85, 55],
  [69, "모다피", ["풀", "독"], 50, 75, 35, 70, 30, 40],
  [70, "우츠동", ["풀", "독"], 65, 90, 50, 85, 45, 55],
  [71, "우츠보트", ["풀", "독"], 80, 105, 65, 100, 70, 70],
  [72, "왕눈해", ["물", "독"], 40, 40, 35, 50, 100, 70],
  [73, "독파리", ["물", "독"], 80, 70, 65, 80, 120, 100],
  [74, "꼬마돌", ["바위", "땅"], 40, 80, 100, 30, 30, 20],
  [75, "데구리", ["바위", "땅"], 55, 95, 115, 45, 45, 35],
  [76, "딱구리", ["바위", "땅"], 80, 120, 130, 55, 65, 45],
  [77, "포니타", ["불꽃"], 50, 85, 55, 65, 65, 90],
  [78, "날쌩마", ["불꽃"], 65, 100, 70, 80, 80, 105],
  [79, "야돈", ["물", "에스퍼"], 90, 65, 65, 40, 40, 15],
  [80, "야도란", ["물", "에스퍼"], 95, 75, 110, 100, 80, 30],
  [81, "코일", ["전기", "강철"], 25, 35, 70, 95, 55, 45],
  [82, "레어코일", ["전기", "강철"], 50, 60, 95, 120, 70, 70],
  [83, "파오리", ["노말", "비행"], 52, 65, 55, 58, 62, 60],
  [84, "두두", ["노말", "비행"], 35, 85, 45, 35, 35, 75],
  [85, "두트리오", ["노말", "비행"], 60, 110, 70, 60, 60, 100],
  [86, "쥬쥬", ["물"], 65, 45, 55, 45, 70, 45],
  [87, "쥬레곤", ["물", "얼음"], 90, 70, 80, 70, 95, 70],
  [88, "질퍽이", ["독"], 80, 80, 50, 40, 50, 25],
  [89, "질뻐기", ["독"], 105, 105, 75, 65, 100, 50],
  [90, "셀러", ["물"], 30, 65, 100, 45, 25, 40],
  [91, "파르셀", ["물", "얼음"], 50, 95, 180, 85, 45, 70],
  [92, "고오스", ["고스트", "독"], 30, 35, 30, 100, 35, 80],
  [93, "고우스트", ["고스트", "독"], 45, 50, 45, 115, 55, 95],
  [94, "팬텀", ["고스트", "독"], 60, 65, 60, 130, 75, 110],
  [95, "롱스톤", ["바위", "땅"], 35, 45, 160, 30, 45, 70],
  [96, "슬리프", ["에스퍼"], 60, 48, 45, 43, 90, 42],
  [97, "슬리퍼", ["에스퍼"], 85, 73, 70, 73, 115, 67],
  [98, "크랩", ["물"], 30, 105, 90, 25, 25, 50],
  [99, "킹크랩", ["물"], 55, 130, 115, 50, 50, 75],
  [100, "찌리리공", ["전기"], 40, 30, 50, 55, 55, 100],
  [101, "붐볼", ["전기"], 60, 50, 70, 80, 80, 140],
  [102, "아라리", ["풀", "에스퍼"], 60, 40, 80, 60, 45, 40],
  [103, "나시", ["풀", "에스퍼"], 95, 95, 85, 125, 65, 55],
  [104, "탕구리", ["땅"], 50, 50, 95, 40, 50, 35],
  [105, "텅구리", ["땅"], 60, 80, 110, 50, 80, 45],
  [106, "시라소니", ["격투"], 50, 120, 53, 35, 110, 87],
  [107, "홍수몬", ["격투"], 50, 105, 79, 35, 110, 76],
  [108, "내루미", ["노말"], 90, 55, 75, 60, 75, 30],
  [109, "또가스", ["독"], 40, 65, 95, 60, 45, 35],
  [110, "또도가스", ["독"], 65, 90, 120, 85, 70, 60],
  [111, "뿔카노", ["땅", "바위"], 80, 85, 95, 30, 30, 25],
  [112, "코뿌리", ["땅", "바위"], 105, 130, 120, 45, 45, 40],
  [113, "럭키", ["노말"], 250, 5, 5, 35, 105, 50],
  [114, "덩쿠리", ["풀"], 65, 55, 115, 100, 40, 60],
  [115, "캥카", ["노말"], 105, 95, 80, 40, 80, 90],
  [116, "쏘드라", ["물"], 30, 40, 70, 70, 25, 60],
  [117, "시드라", ["물"], 55, 65, 95, 95, 45, 85],
  [118, "콘치", ["물"], 45, 67, 60, 35, 50, 63],
  [119, "왕콘치", ["물"], 80, 92, 65, 65, 80, 68],
  [120, "별가사리", ["물"], 30, 45, 55, 70, 55, 85],
  [121, "아쿠스타", ["물", "에스퍼"], 60, 75, 85, 100, 85, 115],
  [122, "마임맨", ["에스퍼"], 40, 45, 65, 100, 120, 90],
  [123, "스라크", ["벌레", "비행"], 70, 110, 80, 55, 80, 105],
  [124, "루주라", ["얼음", "에스퍼"], 65, 50, 35, 115, 95, 95],
  [125, "에레브", ["전기"], 65, 83, 57, 95, 85, 105],
  [126, "마그마", ["불꽃"], 65, 95, 57, 100, 85, 93],
  [127, "쁘사이저", ["벌레"], 65, 125, 100, 55, 70, 85],
  [128, "켄타로스", ["노말"], 75, 100, 95, 40, 70, 110],
  [129, "잉어킹", ["물"], 20, 10, 55, 15, 20, 80],
  [130, "갸라도스", ["물", "비행"], 95, 125, 79, 60, 100, 81],
  [131, "라프라스", ["물", "얼음"], 130, 85, 80, 85, 95, 60],
  [132, "메타몽", ["노말"], 48, 48, 48, 48, 48, 48],
  [133, "이브이", ["노말"], 55, 55, 50, 45, 65, 55],
  [134, "샤미드", ["물"], 130, 65, 60, 110, 95, 65],
  [135, "쥬피썬더", ["전기"], 65, 65, 60, 110, 95, 130],
  [136, "부스터", ["불꽃"], 65, 130, 60, 95, 110, 65],
  [137, "폴리곤", ["노말"], 65, 60, 70, 85, 75, 40],
  [138, "암나이트", ["바위", "물"], 35, 40, 100, 90, 55, 35],
  [139, "암스타", ["바위", "물"], 70, 60, 125, 115, 70, 55],
  [140, "투구", ["바위", "물"], 30, 80, 90, 55, 45, 55],
  [141, "투구푸스", ["바위", "물"], 60, 115, 105, 65, 70, 80],
  [142, "프테라", ["바위", "비행"], 80, 105, 65, 60, 75, 130],
  [143, "잠만보", ["노말"], 160, 110, 65, 65, 110, 30],
  [144, "프리져", ["얼음", "비행"], 90, 85, 100, 95, 125, 85],
  [145, "썬더", ["전기", "비행"], 90, 90, 85, 125, 90, 100],
  [146, "파이어", ["불꽃", "비행"], 90, 100, 90, 125, 85, 90],
  [147, "미뇽", ["드래곤"], 41, 64, 45, 50, 50, 50],
  [148, "신룡", ["드래곤"], 61, 84, 65, 70, 70, 70],
  [149, "망나뇽", ["드래곤", "비행"], 91, 134, 95, 100, 100, 80],
  [150, "뮤츠", ["에스퍼"], 106, 110, 90, 154, 90, 130],
  [151, "뮤", ["에스퍼"], 100, 100, 100, 100, 100, 100],
  [152, "치코리타", ["풀"], 45, 49, 65, 49, 65, 45],
  [153, "베이리프", ["풀"], 60, 62, 80, 63, 80, 60],
  [154, "메가니움", ["풀"], 80, 82, 100, 83, 100, 80],
  [155, "브케인", ["불꽃"], 39, 52, 43, 60, 50, 65],
  [156, "마그케인", ["불꽃"], 58, 64, 58, 80, 65, 80],
  [157, "블레이범", ["불꽃"], 78, 84, 78, 109, 85, 100],
  [158, "리아코", ["물"], 50, 65, 64, 44, 48, 43],
  [159, "엘리게이", ["물"], 65, 80, 80, 59, 63, 58],
  [160, "장크로다일", ["물"], 85, 105, 100, 79, 83, 78],
  [161, "꼬리선", ["노말"], 35, 46, 44, 35, 45, 46],
  [162, "다꼬리", ["노말"], 85, 76, 64, 45, 55, 90],
  [163, "부우부", ["노말", "비행"], 60, 30, 30, 36, 56, 50],
  [164, "야부엉", ["노말", "비행"], 100, 50, 50, 76, 96, 70],
  [165, "레디바", ["벌레", "비행"], 40, 20, 30, 40, 80, 55],
  [166, "레디안", ["벌레", "비행"], 55, 35, 50, 55, 110, 85],
  [167, "페이검", ["벌레", "독"], 40, 60, 40, 40, 40, 30],
  [168, "아리아도스", ["벌레", "독"], 70, 90, 70, 60, 60, 40],
  [169, "크로뱃", ["독", "비행"], 85, 90, 80, 70, 80, 130],
  [170, "초래턴", ["물", "전기"], 75, 38, 38, 56, 56, 67],
  [171, "랜턴", ["물", "전기"], 125, 58, 58, 76, 76, 67],
  [172, "피츄", ["전기"], 20, 40, 15, 35, 35, 60],
  [173, "삐", ["노말"], 50, 25, 28, 45, 55, 15],
  [174, "푸푸린", ["노말"], 90, 30, 15, 40, 20, 15],
  [175, "토게피", ["노말"], 35, 20, 65, 40, 65, 20],
  [176, "토게틱", ["노말", "비행"], 55, 40, 85, 80, 105, 40],
  [177, "네이티", ["에스퍼", "비행"], 40, 50, 45, 70, 45, 70],
  [178, "네이티오", ["에스퍼", "비행"], 65, 75, 70, 95, 70, 95],
  [179, "메리프", ["전기"], 55, 40, 40, 65, 45, 35],
  [180, "보송송", ["전기"], 70, 55, 55, 80, 60, 45],
  [181, "전룡", ["전기"], 90, 75, 75, 115, 90, 55],
  [182, "아르코", ["풀"], 75, 80, 95, 90, 100, 50],
  [183, "마릴", ["물"], 70, 20, 50, 20, 50, 40],
  [184, "마릴리", ["물"], 100, 50, 80, 60, 80, 50],
  [185, "꼬지모", ["바위"], 70, 100, 115, 30, 65, 30],
  [186, "왕구리", ["물"], 90, 75, 75, 90, 100, 70],
  [187, "통통코", ["풀", "비행"], 35, 35, 40, 35, 55, 50],
  [188, "두코", ["풀", "비행"], 55, 45, 50, 45, 65, 80],
  [189, "솜솜코", ["풀", "비행"], 75, 55, 70, 55, 85, 110],
  [190, "에이팜", ["노말"], 55, 70, 55, 40, 55, 85],
  [191, "해너츠", ["풀"], 30, 30, 30, 30, 30, 30],
  [192, "해루미", ["풀"], 75, 75, 55, 105, 85, 30],
  [193, "왕자리", ["벌레", "비행"], 65, 75, 45, 75, 45, 95],
  [194, "우파", ["물", "땅"], 55, 45, 45, 25, 25, 15],
  [195, "누오", ["물", "땅"], 95, 85, 85, 65, 65, 35],
  [196, "에브이", ["에스퍼"], 65, 65, 60, 130, 95, 110],
  [197, "블래키", ["악"], 95, 65, 110, 60, 130, 65],
  [198, "니로우", ["악", "비행"], 60, 85, 42, 85, 42, 91],
  [199, "야도킹", ["물", "에스퍼"], 95, 75, 80, 100, 110, 30],
  [200, "무우마", ["고스트"], 60, 60, 60, 85, 85, 85],
  [201, "안농", ["에스퍼"], 48, 72, 48, 72, 48, 48],
  [202, "마자용", ["에스퍼"], 190, 33, 58, 33, 58, 33],
  [203, "키링키", ["노말", "에스퍼"], 70, 80, 65, 90, 65, 85],
  [204, "피콘", ["벌레"], 50, 65, 90, 35, 35, 15],
  [205, "쏘콘", ["벌레", "강철"], 75, 90, 140, 60, 60, 40],
  [206, "노고치", ["노말"], 100, 70, 70, 65, 65, 45],
  [207, "글라이거", ["땅", "비행"], 65, 75, 105, 35, 65, 85],
  [208, "강철톤", ["강철", "땅"], 75, 85, 200, 55, 65, 30],
  [209, "블루", ["노말"], 60, 80, 50, 40, 40, 30],
  [210, "그랑블루", ["노말"], 90, 120, 75, 60, 60, 45],
  [211, "침바루", ["물", "독"], 65, 95, 75, 55, 55, 85],
  [212, "핫삼", ["벌레", "강철"], 70, 130, 100, 55, 80, 65],
  [213, "단단지", ["벌레", "바위"], 20, 10, 230, 10, 230, 5],
  [214, "헤라크로스", ["벌레", "격투"], 80, 125, 75, 40, 95, 85],
  [215, "포푸니", ["악", "얼음"], 55, 95, 55, 35, 75, 115],
  [216, "깜지곰", ["노말"], 60, 80, 50, 50, 50, 40],
  [217, "링곰", ["노말"], 90, 130, 75, 75, 75, 55],
  [218, "마그마그", ["불꽃"], 40, 40, 40, 70, 40, 20],
  [219, "마그카르고", ["불꽃", "바위"], 50, 50, 120, 80, 80, 30],
  [220, "꾸꾸리", ["얼음", "땅"], 50, 50, 40, 30, 30, 50],
  [221, "메꾸리", ["얼음", "땅"], 100, 100, 80, 60, 60, 50],
  [222, "코산호", ["물", "바위"], 55, 55, 85, 65, 85, 35],
  [223, "총어", ["물"], 35, 65, 35, 65, 35, 65],
  [224, "대포무노", ["물"], 75, 105, 75, 105, 75, 45],
  [225, "딜리버드", ["얼음", "비행"], 45, 55, 45, 65, 45, 75],
  [226, "만타인", ["물", "비행"], 65, 40, 70, 80, 140, 70],
  [227, "무장조", ["강철", "비행"], 65, 80, 140, 40, 70, 70],
  [228, "델빌", ["악", "불꽃"], 45, 60, 30, 80, 50, 65],
  [229, "헬가", ["악", "불꽃"], 75, 90, 50, 110, 80, 95],
  [230, "킹드라", ["물", "드래곤"], 75, 95, 95, 95, 95, 85],
  [231, "코코리", ["땅"], 90, 60, 60, 40, 40, 40],
  [232, "코리갑", ["땅"], 90, 120, 120, 60, 60, 50],
  [233, "폴리곤2", ["노말"], 85, 80, 90, 105, 95, 60],
  [234, "노라키", ["노말"], 73, 95, 62, 85, 65, 85],
  [235, "루브도", ["노말"], 55, 20, 35, 20, 45, 75],
  [236, "배루키", ["격투"], 35, 35, 35, 35, 35, 35],
  [237, "카포에라", ["격투"], 50, 95, 95, 35, 110, 70],
  [238, "뽀뽀라", ["얼음", "에스퍼"], 45, 30, 15, 85, 65, 65],
  [239, "에레키드", ["전기"], 45, 63, 37, 65, 55, 95],
  [240, "마그비", ["불꽃"], 45, 75, 37, 70, 55, 83],
  [241, "밀탱크", ["노말"], 95, 80, 105, 40, 70, 100],
  [242, "해피너스", ["노말"], 255, 10, 10, 75, 135, 55],
  [243, "라이코", ["전기"], 90, 85, 75, 115, 100, 115],
  [244, "앤테이", ["불꽃"], 115, 115, 85, 90, 75, 100],
  [245, "스이쿤", ["물"], 100, 75, 115, 90, 115, 85],
  [246, "애버라스", ["바위", "땅"], 50, 64, 50, 45, 50, 41],
  [247, "데기라스", ["바위", "땅"], 70, 84, 70, 65, 70, 51],
  [248, "마기라스", ["바위", "악"], 100, 134, 110, 95, 100, 61],
  [249, "루기아", ["에스퍼", "비행"], 106, 90, 130, 90, 154, 110],
  [250, "칠색조", ["불꽃", "비행"], 106, 130, 90, 110, 154, 90],
  [251, "세레비", ["풀", "에스퍼"], 100, 100, 100, 100, 100, 100]
];

const SPECIES_BY_ID = new Map(GEN12_SPECIES.map(s => [s[0], s]));

const EVOLUTION_RULES = [
  [1, 2, 16], [2, 3, 32],
  [4, 5, 16], [5, 6, 36],
  [7, 8, 16], [8, 9, 36],
  [10, 11, 7], [11, 12, 10],
  [13, 14, 7], [14, 15, 10],
  [16, 17, 18], [17, 18, 36],
  [19, 20, 20],
  [21, 22, 20],
  [23, 24, 22],
  [172, 25, 15], [25, 26, 32],
  [27, 28, 22],
  [29, 30, 16], [30, 31, 34],
  [32, 33, 16], [33, 34, 34],
  [173, 35, 15], [35, 36, 32],
  [37, 38, 30],
  [174, 39, 15], [39, 40, 32],
  [41, 42, 22], [42, 169, 36],
  [43, 44, 21], [44, 45, 34],
  [46, 47, 24],
  [48, 49, 31],
  [50, 51, 26],
  [52, 53, 28],
  [54, 55, 33],
  [56, 57, 28],
  [58, 59, 32],
  [60, 61, 25], [61, 62, 36],
  [63, 64, 16], [64, 65, 36],
  [66, 67, 28], [67, 68, 38],
  [69, 70, 21], [70, 71, 34],
  [72, 73, 30],
  [74, 75, 25], [75, 76, 38],
  [77, 78, 40],
  [79, 80, 37],
  [81, 82, 30],
  [84, 85, 31],
  [86, 87, 34],
  [88, 89, 38],
  [90, 91, 32],
  [92, 93, 25], [93, 94, 38],
  [95, 208, 36],
  [96, 97, 26],
  [98, 99, 28],
  [100, 101, 30],
  [102, 103, 32],
  [104, 105, 28],
  [236, 106, 20],
  [109, 110, 35],
  [111, 112, 42],
  [113, 242, 35],
  [116, 117, 32], [117, 230, 42],
  [118, 119, 33],
  [120, 121, 32],
  [123, 212, 36],
  [238, 124, 30],
  [239, 125, 30],
  [240, 126, 30],
  [129, 130, 20],
  [138, 139, 40],
  [140, 141, 40],
  [147, 148, 30], [148, 149, 55],
  [152, 153, 16], [153, 154, 32],
  [155, 156, 14], [156, 157, 36],
  [158, 159, 18], [159, 160, 30],
  [161, 162, 15],
  [163, 164, 20],
  [165, 166, 18],
  [167, 168, 22],
  [170, 171, 27],
  [175, 176, 22],
  [177, 178, 25],
  [179, 180, 15], [180, 181, 30],
  [183, 184, 18],
  [187, 188, 18], [188, 189, 27],
  [191, 192, 28],
  [194, 195, 20],
  [204, 205, 31],
  [209, 210, 23],
  [216, 217, 30],
  [218, 219, 38],
  [220, 221, 33],
  [223, 224, 25],
  [228, 229, 24],
  [231, 232, 25],
  [137, 233, 32],
  [246, 247, 30], [247, 248, 55]
];

const EVO_MAP = new Map(EVOLUTION_RULES.map(([from, to, lv]) => [from, { to, lv }]));
const BASE_FORM_IDS = new Set(GEN12_SPECIES.map(s => s[0]));
for (const [, to] of EVOLUTION_RULES) {
  BASE_FORM_IDS.delete(to);
}
[134, 135, 136, 196, 197, 107, 237, 182, 186, 199].forEach(id => BASE_FORM_IDS.delete(id));

function resolveEvolvedSpec(baseId, level) {
  let curId = baseId;
  if (curId === 133 && level >= 24) {
    const eevees = [134, 135, 136, 196, 197];
    curId = eevees[Math.floor(Math.random() * eevees.length)];
    return SPECIES_BY_ID.get(curId);
  }
  if (curId === 236 && level >= 20) {
    const tyrogues = [106, 107, 237];
    curId = tyrogues[Math.floor(Math.random() * tyrogues.length)];
    return SPECIES_BY_ID.get(curId);
  }
  if (curId === 44 && level >= 34 && Math.random() < 0.5) {
    return SPECIES_BY_ID.get(182);
  }
  if (curId === 61 && level >= 36 && Math.random() < 0.5) {
    return SPECIES_BY_ID.get(186);
  }
  if (curId === 79 && level >= 37 && Math.random() < 0.5) {
    return SPECIES_BY_ID.get(199);
  }

  let guard = 0;
  while (EVO_MAP.has(curId) && guard < 4) {
    const rule = EVO_MAP.get(curId);
    if (level >= rule.lv) {
      curId = rule.to;
      guard++;
    } else {
      break;
    }
  }
  return SPECIES_BY_ID.get(curId) || SPECIES_BY_ID.get(baseId);
}

const MOVES = {
  몸통박치기: { name: "몸통박치기", type: "노말", cat: "물리", role: "atk", power: 40, acc: 100, priority: false },
  할퀴기: { name: "할퀴기", type: "노말", cat: "물리", role: "atk", power: 40, acc: 100, priority: false },
  전광석화: { name: "전광석화", type: "노말", cat: "물리", role: "atk", power: 40, acc: 100, priority: true },
  고속스핀: { name: "고속스핀", type: "노말", cat: "물리", role: "atk", power: 50, acc: 100, priority: false },
  분노의앞니: { name: "분노의앞니", type: "노말", cat: "물리", role: "atk", power: 60, acc: 90, priority: false },
  베어가르기: { name: "베어가르기", type: "노말", cat: "물리", role: "atk", power: 70, acc: 100, priority: false },
  누르기: { name: "누르기", type: "노말", cat: "물리", role: "atk", power: 85, acc: 100, priority: false, statusChance: 0.25, status: "par" },
  돌진: { name: "돌진", type: "노말", cat: "물리", role: "atk", power: 90, acc: 85, priority: false },
  이판사판태클: { name: "이판사판태클", type: "노말", cat: "물리", role: "atk", power: 110, acc: 95, priority: false },
  파괴광선: { name: "파괴광선", type: "노말", cat: "특수", role: "atk", power: 120, acc: 90, priority: false },
  트라이어택: { name: "트라이어택", type: "노말", cat: "특수", role: "atk", power: 80, acc: 100, priority: false, statusChance: 0.2, status: "par" },
  칼춤: { name: "칼춤", type: "노말", cat: "변화", role: "buff", power: 0, acc: 100, priority: false, buffAtk: 2 },
  울음소리: { name: "울음소리", type: "노말", cat: "변화", role: "buff", power: 0, acc: 100, priority: false, buffSpa: 1 },
  기충전: { name: "기충전", type: "노말", cat: "변화", role: "buff", power: 0, acc: 100, priority: false, buffAtk: 1, buffSpa: 1 },
  HP회복: { name: "HP회복", type: "노말", cat: "변화", role: "buff", power: 0, acc: 100, priority: false, selfHeal: 0.45 },

  불꽃세례: { name: "불꽃세례", type: "불꽃", cat: "특수", role: "atk", power: 45, acc: 100, priority: false, statusChance: 0.15, status: "brn" },
  불꽃엄니: { name: "불꽃엄니", type: "불꽃", cat: "물리", role: "atk", power: 65, acc: 95, priority: false, statusChance: 0.15, status: "brn" },
  화염자동차: { name: "화염자동차", type: "불꽃", cat: "물리", role: "atk", power: 65, acc: 100, priority: false, statusChance: 0.15, status: "brn" },
  화염방사: { name: "화염방사", type: "불꽃", cat: "특수", role: "atk", power: 90, acc: 100, priority: false, statusChance: 0.2, status: "brn" },
  대문자: { name: "대문자", type: "불꽃", cat: "특수", role: "atk", power: 115, acc: 85, priority: false, statusChance: 0.25, status: "brn" },
  플레어드라이브: { name: "플레어드라이브", type: "불꽃", cat: "물리", role: "atk", power: 120, acc: 100, priority: false, statusChance: 0.2, status: "brn" },
  도깨비불: { name: "도깨비불", type: "불꽃", cat: "변화", role: "status", power: 0, acc: 90, priority: false, statusChance: 1.0, status: "brn" },

  물대포: { name: "물대포", type: "물", cat: "특수", role: "atk", power: 45, acc: 100, priority: false },
  물의파동: { name: "물의파동", type: "물", cat: "특수", role: "atk", power: 60, acc: 100, priority: false },
  거품광선: { name: "거품광선", type: "물", cat: "특수", role: "atk", power: 65, acc: 100, priority: false },
  폭포오르기: { name: "폭포오르기", type: "물", cat: "물리", role: "atk", power: 80, acc: 100, priority: false },
  아쿠아테일: { name: "아쿠아테일", type: "물", cat: "물리", role: "atk", power: 90, acc: 90, priority: false },
  파도타기: { name: "파도타기", type: "물", cat: "특수", role: "atk", power: 90, acc: 100, priority: false },
  하이드로펌프: { name: "하이드로펌프", type: "물", cat: "특수", role: "atk", power: 110, acc: 80, priority: false },

  덩굴채찍: { name: "덩굴채찍", type: "풀", cat: "물리", role: "atk", power: 45, acc: 100, priority: false },
  잎날가르기: { name: "잎날가르기", type: "풀", cat: "물리", role: "atk", power: 60, acc: 95, priority: false },
  매지컬리프: { name: "매지컬리프", type: "풀", cat: "특수", role: "atk", power: 60, acc: 100, priority: false },
  기가드레인: { name: "기가드레인", type: "풀", cat: "특수", role: "atk", power: 75, acc: 100, priority: false, drain: 0.5 },
  솔라빔: { name: "솔라빔", type: "풀", cat: "특수", role: "atk", power: 115, acc: 90, priority: false },
  수면가루: { name: "수면가루", type: "풀", cat: "변화", role: "status", power: 0, acc: 80, priority: false, statusChance: 1.0, status: "par" },

  전기쇼크: { name: "전기쇼크", type: "전기", cat: "특수", role: "atk", power: 45, acc: 100, priority: false, statusChance: 0.15, status: "par" },
  스파크: { name: "스파크", type: "전기", cat: "물리", role: "atk", power: 65, acc: 100, priority: false, statusChance: 0.2, status: "par" },
  "10만볼트": { name: "10만볼트", type: "전기", cat: "특수", role: "atk", power: 90, acc: 100, priority: false, statusChance: 0.2, status: "par" },
  번개: { name: "번개", type: "전기", cat: "특수", role: "atk", power: 110, acc: 75, priority: false, statusChance: 0.3, status: "par" },
  전기자석파: { name: "전기자석파", type: "전기", cat: "변화", role: "status", power: 0, acc: 95, priority: false, statusChance: 1.0, status: "par" },

  얼다바람: { name: "얼다바람", type: "얼음", cat: "특수", role: "atk", power: 55, acc: 95, priority: false },
  냉동빔: { name: "냉동빔", type: "얼음", cat: "특수", role: "atk", power: 90, acc: 100, priority: false },
  눈보라: { name: "눈보라", type: "얼음", cat: "특수", role: "atk", power: 110, acc: 75, priority: false },

  마하펀치: { name: "마하펀치", type: "격투", cat: "물리", role: "atk", power: 40, acc: 100, priority: true },
  깨뜨리기: { name: "깨뜨리기", type: "격투", cat: "물리", role: "atk", power: 75, acc: 100, priority: false },
  크로스촙: { name: "크로스촙", type: "격투", cat: "물리", role: "atk", power: 100, acc: 85, priority: false },

  용해액: { name: "용해액", type: "독", cat: "특수", role: "atk", power: 50, acc: 100, priority: false, statusChance: 0.2, status: "psn" },
  독찌르기: { name: "독찌르기", type: "독", cat: "물리", role: "atk", power: 80, acc: 100, priority: false, statusChance: 0.3, status: "psn" },
  오물폭탄: { name: "오물폭탄", type: "독", cat: "특수", role: "atk", power: 90, acc: 100, priority: false, statusChance: 0.3, status: "psn" },
  맹독: { name: "맹독", type: "독", cat: "변화", role: "status", power: 0, acc: 90, priority: false, statusChance: 1.0, status: "psn" },

  진흙뿌리기: { name: "진흙뿌리기", type: "땅", cat: "특수", role: "atk", power: 45, acc: 100, priority: false },
  구멍파기: { name: "구멍파기", type: "땅", cat: "물리", role: "atk", power: 80, acc: 100, priority: false },
  지진: { name: "지진", type: "땅", cat: "물리", role: "atk", power: 100, acc: 100, priority: false },
  대지의힘: { name: "대지의힘", type: "땅", cat: "특수", role: "atk", power: 90, acc: 100, priority: false },

  날개치기: { name: "날개치기", type: "비행", cat: "물리", role: "atk", power: 60, acc: 100, priority: false },
  제비반환: { name: "제비반환", type: "비행", cat: "물리", role: "atk", power: 65, acc: 100, priority: false },
  에어슬래시: { name: "에어슬래시", type: "비행", cat: "특수", role: "atk", power: 75, acc: 95, priority: false },
  회전부리: { name: "회전부리", type: "비행", cat: "물리", role: "atk", power: 85, acc: 100, priority: false },

  염동력: { name: "염동력", type: "에스퍼", cat: "특수", role: "atk", power: 50, acc: 100, priority: false },
  사념의박치기: { name: "사념의박치기", type: "에스퍼", cat: "물리", role: "atk", power: 80, acc: 90, priority: false },
  사이코키네시스: { name: "사이코키네시스", type: "에스퍼", cat: "특수", role: "atk", power: 90, acc: 100, priority: false },
  명상: { name: "명상", type: "에스퍼", cat: "변화", role: "buff", power: 0, acc: 100, priority: false, buffSpa: 1 },

  연속자르기: { name: "연속자르기", type: "벌레", cat: "물리", role: "atk", power: 55, acc: 95, priority: false },
  시그널빔: { name: "시그널빔", type: "벌레", cat: "특수", role: "atk", power: 75, acc: 100, priority: false },
  흡혈: { name: "흡혈", type: "벌레", cat: "물리", role: "atk", power: 75, acc: 100, priority: false, drain: 0.5 },
  메가혼: { name: "메가혼", type: "벌레", cat: "물리", role: "atk", power: 110, acc: 85, priority: false },

  돌떨구기: { name: "돌떨구기", type: "바위", cat: "물리", role: "atk", power: 50, acc: 95, priority: false },
  원시의힘: { name: "원시의힘", type: "바위", cat: "특수", role: "atk", power: 65, acc: 100, priority: false },
  스톤샤워: { name: "스톤샤워", type: "바위", cat: "물리", role: "atk", power: 75, acc: 90, priority: false },
  스톤에지: { name: "스톤에지", type: "바위", cat: "물리", role: "atk", power: 100, acc: 80, priority: false },

  핥기: { name: "핥기", type: "고스트", cat: "물리", role: "atk", power: 40, acc: 100, priority: false, statusChance: 0.25, status: "par" },
  섀도펀치: { name: "섀도펀치", type: "고스트", cat: "물리", role: "atk", power: 65, acc: 100, priority: false },
  섀도볼: { name: "섀도볼", type: "고스트", cat: "특수", role: "atk", power: 80, acc: 100, priority: false },

  용의숨결: { name: "용의숨결", type: "드래곤", cat: "특수", role: "atk", power: 65, acc: 100, priority: false, statusChance: 0.2, status: "par" },
  드래곤클로: { name: "드래곤클로", type: "드래곤", cat: "물리", role: "atk", power: 80, acc: 100, priority: false },
  역린: { name: "역린", type: "드래곤", cat: "물리", role: "atk", power: 110, acc: 95, priority: false },

  물기: { name: "물기", type: "악", cat: "물리", role: "atk", power: 60, acc: 100, priority: false },
  깨물어부수기: { name: "깨물어부수기", type: "악", cat: "물리", role: "atk", power: 80, acc: 100, priority: false },
  악의파동: { name: "악의파동", type: "악", cat: "특수", role: "atk", power: 85, acc: 100, priority: false },

  메탈크로우: { name: "메탈크로우", type: "강철", cat: "물리", role: "atk", power: 55, acc: 95, priority: false },
  아이언테일: { name: "아이언테일", type: "강철", cat: "물리", role: "atk", power: 95, acc: 80, priority: false },
  러스터캐논: { name: "러스터캐논", type: "강철", cat: "특수", role: "atk", power: 85, acc: 100, priority: false }
};

const SAME_TYPE_TM_MOVES = {
  노말: ["누르기", "돌진", "이판사판태클", "파괴광선", "트라이어택", "칼춤"],
  불꽃: ["화염방사", "대문자", "플레어드라이브"],
  물: ["파도타기", "냉동빔", "하이드로펌프"],
  풀: ["기가드레인", "솔라빔"],
  전기: ["10만볼트", "번개"],
  얼음: ["냉동빔", "눈보라"],
  격투: ["깨뜨리기", "크로스촙"],
  독: ["오물폭탄", "독찌르기"],
  땅: ["구멍파기", "지진", "대지의힘"],
  비행: ["제비반환", "에어슬래시", "회전부리"],
  에스퍼: ["사이코키네시스", "사념의박치기"],
  벌레: ["시그널빔", "흡혈", "메가혼"],
  바위: ["스톤샤워", "스톤에지"],
  고스트: ["섀도볼", "섀도펀치"],
  드래곤: ["용의숨결", "드래곤클로", "역린"],
  악: ["깨물어부수기", "악의파동"],
  강철: ["아이언테일", "러스터캐논"]
};

const LEARNSET_BY_SPECIES = {
  1: [[1, "몸통박치기"], [1, "울음소리"], [7, "덩굴채찍"], [13, "잎날가르기"], [15, "수면가루"], [27, "기가드레인"], [34, "이판사판태클"], [46, "솔라빔"]],
  2: [[1, "몸통박치기"], [1, "울음소리"], [7, "덩굴채찍"], [13, "잎날가르기"], [22, "수면가루"], [30, "기가드레인"], [38, "이판사판태클"], [54, "솔라빔"]],
  3: [[1, "몸통박치기"], [1, "울음소리"], [7, "덩굴채찍"], [13, "잎날가르기"], [22, "수면가루"], [30, "기가드레인"], [43, "이판사판태클"], [65, "솔라빔"]],
  4: [[1, "할퀴기"], [1, "울음소리"], [4, "불꽃세례"], [12, "용의숨결"], [17, "불꽃엄니"], [20, "베어가르기"], [24, "화염방사"], [36, "대문자"], [40, "플레어드라이브"]],
  5: [[1, "할퀴기"], [1, "울음소리"], [4, "불꽃세례"], [12, "용의숨결"], [19, "불꽃엄니"], [24, "베어가르기"], [30, "화염방사"], [42, "대문자"], [48, "플레어드라이브"]],
  6: [[1, "할퀴기"], [1, "울음소리"], [4, "불꽃세례"], [12, "용의숨결"], [19, "불꽃엄니"], [24, "베어가르기"], [30, "화염방사"], [34, "날개치기"], [36, "에어슬래시"], [46, "대문자"], [54, "플레어드라이브"]],
  7: [[1, "몸통박치기"], [3, "물대포"], [9, "고속스핀"], [12, "물기"], [15, "물의파동"], [24, "아쿠아테일"], [33, "하이드로펌프"], [36, "이판사판태클"]],
  8: [[1, "몸통박치기"], [3, "물대포"], [9, "고속스핀"], [12, "물기"], [15, "물의파동"], [27, "아쿠아테일"], [37, "하이드로펌프"], [42, "이판사판태클"]],
  9: [[1, "몸통박치기"], [3, "물대포"], [9, "고속스핀"], [12, "물기"], [15, "물의파동"], [27, "아쿠아테일"], [42, "하이드로펌프"], [48, "이판사판태클"]],
  19: [[1, "몸통박치기"], [1, "울음소리"], [7, "기충전"], [10, "물기"], [16, "분노의앞니"], [24, "베어가르기"], [34, "이판사판태클"]],
  20: [[1, "몸통박치기"], [1, "울음소리"], [7, "기충전"], [10, "물기"], [16, "분노의앞니"], [27, "베어가르기"], [39, "이판사판태클"]],
  25: [[1, "전기쇼크"], [1, "울음소리"], [6, "전기자석파"], [10, "전광석화"], [18, "스파크"], [26, "10만볼트"], [42, "번개"]],
  26: [[1, "전기쇼크"], [6, "전기자석파"], [10, "전광석화"], [18, "스파크"], [26, "10만볼트"], [42, "번개"]],
  58: [[1, "물기"], [1, "울음소리"], [6, "불꽃세례"], [12, "전광석화"], [18, "불꽃엄니"], [24, "깨물어부수기"], [34, "화염방사"], [42, "플레어드라이브"]],
  59: [[1, "물기"], [1, "울음소리"], [6, "불꽃세례"], [12, "전광석화"], [18, "불꽃엄니"], [24, "깨물어부수기"], [34, "화염방사"], [42, "플레어드라이브"]],
  77: [[1, "몸통박치기"], [1, "울음소리"], [4, "불꽃세례"], [15, "전광석화"], [20, "화염자동차"], [30, "화염방사"], [40, "플레어드라이브"]],
  78: [[1, "몸통박치기"], [1, "울음소리"], [4, "불꽃세례"], [15, "전광석화"], [20, "화염자동차"], [30, "화염방사"], [40, "플레어드라이브"]],
  130: [[1, "물기"], [20, "아쿠아테일"], [23, "깨물어부수기"], [29, "용의숨결"], [35, "폭포오르기"], [44, "하이드로펌프"]],
  131: [[1, "물대포"], [7, "얼다바람"], [14, "몸통박치기"], [22, "물의파동"], [31, "냉동빔"], [37, "파도타기"], [46, "눈보라"]],
  133: [[1, "몸통박치기"], [1, "울음소리"], [8, "전광석화"], [16, "물기"], [23, "돌진"], [30, "이판사판태클"]],
  134: [[1, "물대포"], [8, "전광석화"], [16, "물기"], [23, "거품광선"], [30, "파도타기"], [42, "하이드로펌프"]],
  135: [[1, "전기쇼크"], [8, "전광석화"], [16, "전기자석파"], [23, "스파크"], [30, "10만볼트"], [36, "번개"]],
  136: [[1, "불꽃세례"], [8, "전광석화"], [16, "불꽃엄니"], [23, "화염자동차"], [30, "화염방사"], [36, "플레어드라이브"]],
  143: [[1, "몸통박치기"], [12, "핥기"], [17, "물기"], [25, "누르기"], [33, "기충전"], [41, "이판사판태클"], [49, "HP회복"]],
  147: [[1, "몸통박치기"], [11, "용의숨결"], [21, "물기"], [31, "드래곤클로"], [41, "역린"]],
  148: [[1, "몸통박치기"], [11, "용의숨결"], [21, "물기"], [33, "드래곤클로"], [45, "역린"]],
  149: [[1, "몸통박치기"], [11, "용의숨결"], [21, "물기"], [33, "드래곤클로"], [47, "역린"], [55, "날개치기"]],
  248: [[1, "물기"], [10, "돌떨구기"], [19, "깨물어부수기"], [28, "스톤샤워"], [37, "스톤에지"]]
};

const TYPE_LEVEL_MOVES = {
  노말: [[1, "몸통박치기"], [1, "울음소리"], [7, "기충전"], [8, "전광석화"], [15, "누르기"], [24, "베어가르기"], [32, "돌진"], [40, "이판사판태클"], [50, "파괴광선"]],
  불꽃: [[1, "불꽃세례"], [14, "불꽃엄니"], [20, "화염자동차"], [26, "도깨비불"], [30, "화염방사"], [42, "대문자"], [48, "플레어드라이브"]],
  물: [[1, "물대포"], [14, "물의파동"], [18, "거품광선"], [26, "아쿠아테일"], [34, "폭포오르기"], [42, "하이드로펌프"]],
  풀: [[1, "덩굴채찍"], [12, "잎날가르기"], [18, "매지컬리프"], [20, "수면가루"], [28, "기가드레인"], [42, "솔라빔"]],
  전기: [[1, "전기쇼크"], [8, "전기자석파"], [16, "스파크"], [26, "10만볼트"], [38, "번개"]],
  얼음: [[1, "얼다바람"], [26, "냉동빔"], [40, "눈보라"]],
  격투: [[1, "마하펀치"], [14, "깨뜨리기"], [32, "크로스촙"]],
  독: [[1, "용해액"], [20, "맹독"], [26, "독찌르기"], [32, "오물폭탄"]],
  땅: [[1, "진흙뿌리기"], [18, "구멍파기"], [28, "대지의힘"], [36, "지진"]],
  비행: [[1, "날개치기"], [16, "제비반환"], [26, "에어슬래시"], [36, "회전부리"]],
  에스퍼: [[1, "염동력"], [18, "사념의박치기"], [26, "사이코키네시스"], [32, "명상"]],
  벌레: [[1, "연속자르기"], [22, "흡혈"], [26, "시그널빔"], [34, "메가혼"]],
  바위: [[1, "돌떨구기"], [18, "원시의힘"], [26, "스톤샤워"], [38, "스톤에지"]],
  고스트: [[1, "핥기"], [16, "섀도펀치"], [24, "섀도볼"]],
  드래곤: [[1, "용의숨결"], [28, "드래곤클로"], [40, "역린"]],
  악: [[1, "물기"], [22, "깨물어부수기"], [30, "악의파동"]],
  강철: [[1, "메탈크로우"], [26, "아이언테일"], [34, "러스터캐논"]]
};

const TYPE_SUPPORT_FALLBACK = {
  노말: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  불꽃: [{ ...MOVES["도깨비불"], learnLv: 1, source: "자력" }],
  물: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  풀: [{ ...MOVES["수면가루"], learnLv: 1, source: "자력" }],
  전기: [{ ...MOVES["전기자석파"], learnLv: 1, source: "자력" }],
  얼음: [{ ...MOVES["명상"], learnLv: 1, source: "자력" }],
  격투: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  독: [{ ...MOVES["맹독"], learnLv: 1, source: "자력" }],
  땅: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  비행: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  에스퍼: [{ ...MOVES["명상"], learnLv: 1, source: "자력" }],
  벌레: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  바위: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  고스트: [{ ...MOVES["도깨비불"], learnLv: 1, source: "자력" }],
  드래곤: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }],
  악: [{ ...MOVES["도깨비불"], learnLv: 1, source: "자력" }],
  강철: [{ ...MOVES["기충전"], learnLv: 1, source: "자력" }]
};

const TYPE_CHART = {
  노말: { 바위: 0.5, 강철: 0.5, 고스트: 0 },
  불꽃: { 불꽃: 0.5, 물: 0.5, 풀: 2, 얼음: 2, 벌레: 2, 바위: 0.5, 드래곤: 0.5, 강철: 2 },
  물: { 불꽃: 2, 물: 0.5, 풀: 0.5, 땅: 2, 바위: 2, 드래곤: 0.5 },
  풀: { 불꽃: 0.5, 물: 2, 풀: 0.5, 독: 0.5, 땅: 2, 비행: 0.5, 벌레: 0.5, 바위: 2, 드래곤: 0.5, 강철: 0.5 },
  전기: { 물: 2, 풀: 0.5, 전기: 0.5, 땅: 0, 비행: 2, 드래곤: 0.5 },
  얼음: { 불꽃: 0.5, 물: 0.5, 풀: 2, 얼음: 0.5, 땅: 2, 비행: 2, 드래곤: 2, 강철: 0.5 },
  격투: { 노말: 2, 얼음: 2, 독: 0.5, 비행: 0.5, 에스퍼: 0.5, 벌레: 0.5, 바위: 2, 고스트: 0, 악: 2, 강철: 2 },
  독: { 풀: 2, 독: 0.5, 땅: 0.5, 바위: 0.5, 고스트: 0.5, 강철: 0 },
  땅: { 불꽃: 2, 풀: 0.5, 전기: 2, 독: 2, 비행: 0, 벌레: 0.5, 바위: 2, 강철: 2 },
  비행: { 풀: 2, 전기: 0.5, 격투: 2, 벌레: 2, 바위: 0.5, 강철: 0.5 },
  에스퍼: { 격투: 2, 독: 2, 에스퍼: 0.5, 악: 0, 강철: 0.5 },
  벌레: { 불꽃: 0.5, 풀: 2, 격투: 0.5, 독: 0.5, 비행: 0.5, 에스퍼: 2, 고스트: 0.5, 악: 2, 강철: 0.5 },
  바위: { 불꽃: 2, 얼음: 2, 격투: 0.5, 땅: 0.5, 비행: 2, 벌레: 2, 강철: 0.5 },
  고스트: { 노말: 0, 에스퍼: 2, 고스트: 2, 악: 0.5, 강철: 0.5 },
  드래곤: { 드래곤: 2, 강철: 0.5 },
  악: { 격투: 0.5, 에스퍼: 2, 고스트: 2, 악: 0.5, 강철: 0.5 },
  강철: { 불꽃: 0.5, 물: 0.5, 전기: 0.5, 얼음: 2, 바위: 2, 강철: 0.5 }
};

function getTypeEffectiveness(moveType, defenderTypes) {
  const row = TYPE_CHART[moveType] || {};
  let mult = 1;
  for (const dt of defenderTypes || []) {
    if (Object.prototype.hasOwnProperty.call(row, dt)) {
      mult *= row[dt];
    }
  }
  return mult;
}

function pickLevelAndSameTypeTmMoves(id, types, level) {
  const rawLevelList = LEARNSET_BY_SPECIES[id] || [
    ...(TYPE_LEVEL_MOVES[types[0]] || []),
    ...(types[1] ? (TYPE_LEVEL_MOVES[types[1]] || []) : [])
  ];

  const learnedMap = new Map();
  for (const [reqLv, moveName] of rawLevelList) {
    if (reqLv <= level && MOVES[moveName]) {
      learnedMap.set(moveName, { ...MOVES[moveName], learnLv: reqLv, source: "자력" });
    }
  }

  if (level >= 20) {
    for (const t of types) {
      for (const tmName of (SAME_TYPE_TM_MOVES[t] || [])) {
        if (MOVES[tmName] && !learnedMap.has(tmName)) {
          learnedMap.set(tmName, { ...MOVES[tmName], learnLv: 20, source: "TM" });
        }
      }
    }
  }

  const allMoves = [...learnedMap.values()];
  const attacks = allMoves
    .filter(m => m.role === "atk")
    .sort((a, b) => b.learnLv - a.learnLv || b.power - a.power);
  const supportMoves = allMoves
    .filter(m => m.role === "buff" || m.role === "status")
    .sort((a, b) => b.learnLv - a.learnLv);

  const chosen = [];
  const usedNames = new Set();

  const tryAdd = (mv) => {
    if (!mv || usedNames.has(mv.name) || chosen.length >= 4) return false;
    usedNames.add(mv.name);
    chosen.push({ ...mv });
    return true;
  };

  for (const atkMv of attacks.slice(0, 3)) {
    tryAdd(atkMv);
  }
  const sameTypeAtkFallback = [
    ...((TYPE_LEVEL_MOVES[types[0]] || []).map(([lv, n]) => MOVES[n] ? { ...MOVES[n], learnLv: lv, source: "자력" } : null).filter(Boolean)),
    { ...MOVES["몸통박치기"], learnLv: 1, source: "자력" }
  ];
  for (const fbAtk of sameTypeAtkFallback) {
    if (chosen.filter(m => m.role === "atk").length >= 3) break;
    tryAdd(fbAtk);
  }

  if (supportMoves.length > 0) {
    tryAdd(supportMoves[0]);
  } else {
    const fbSupList = TYPE_SUPPORT_FALLBACK[types[0]] || TYPE_SUPPORT_FALLBACK["노말"];
    tryAdd(fbSupList[0]);
  }

  for (const atkMv of [...attacks, ...sameTypeAtkFallback]) {
    if (chosen.length >= 4) break;
    tryAdd(atkMv);
  }

  return chosen.slice(0, 4);
}

function buildPokemonInstance(baseSpec, level) {
  const baseId = baseSpec[0];
  const spec = resolveEvolvedSpec(baseId, level);
  const [id, name, types, baseHp, baseAtk, baseDef, baseSpa, baseSpd, baseSpe] = spec;
  const maxHp = Math.floor(((2 * baseHp + 20) * level) / 100) + level + 10;
  const calcStat = (base) => Math.floor(((2 * base + 20) * level) / 100) + 5;

  const atk = calcStat(baseAtk);
  const def = calcStat(baseDef);
  const spa = calcStat(baseSpa);
  const spd = calcStat(baseSpd);
  const spe = calcStat(baseSpe);

  return {
    baseId,
    id,
    name,
    types: [...types],
    level,
    maxHp,
    hp: maxHp,
    atk,
    def,
    spa,
    spd,
    spe,
    atkStage: 0,
    spaStage: 0,
    status: null,
    fainted: false,
    moves: pickLevelAndSameTypeTmMoves(id, types, level)
  };
}

function stageMultiplier(stage) {
  if (stage >= 0) return (2 + stage) / 2;
  return 2 / (2 + Math.abs(stage));
}

function effectiveSpeed(mon) {
  const base = mon.spe * (mon.status === "par" ? 0.5 : 1);
  return Math.max(1, Math.floor(base));
}

function computeDamage(attacker, defender, move) {
  const eff = getTypeEffectiveness(move.type, defender.types);
  if (eff === 0) {
    return { damage: 0, effectiveness: 0, isCrit: false, stab: false };
  }

  const isSpecial = move.cat === "특수";
  const rawAtk = isSpecial
    ? attacker.spa * stageMultiplier(attacker.spaStage || 0)
    : attacker.atk * stageMultiplier(attacker.atkStage || 0) * (attacker.status === "brn" && !isSpecial ? 0.5 : 1);
  const rawDef = isSpecial ? defender.spd : defender.def;

  const isCrit = Math.random() < 0.08;
  const critMult = isCrit ? 1.5 : 1;
  const stab = (attacker.types || []).includes(move.type);
  const stabMult = stab ? 1.5 : 1;
  const randMult = 0.88 + Math.random() * 0.12;

  const levelFactor = (2 * attacker.level) / 5 + 2;
  const baseDmg = ((levelFactor * move.power * (rawAtk / Math.max(1, rawDef))) / 50 + 2);
  const finalDmg = Math.max(1, Math.floor(baseDmg * stabMult * eff * critMult * randMult));

  return { damage: finalDmg, effectiveness: eff, isCrit, stab };
}

function randomCode() {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

const rooms = new Map();

function createPlayer(ws, name, idx) {
  return {
    ws,
    idx,
    name: name || `트레이너${idx + 1}`,
    ready: false,
    usedBaseIds: [],
    pool6: [],
    pool20: [],
    isGame5: false,
    draftSubmitted: false,
    team5: [],
    activeIndex: 0,
    leadChosen: false,
    pendingAction: null,
    actionSubmitted: false,
    forcedSwitch: false,
    koBonusPrompt: false,
    koBonusResolved: false,
    wantsBonusSwitch: false,
    stagedSwitchIndex: null
  };
}

function addLog(room, text, cls = "") {
  room.logs.push({ text, cls });
  if (room.logs.length > 90) {
    room.logs = room.logs.slice(-90);
  }
}

function startDraftRound(room) {
  room.roundNum += 1;
  const is2v2Decider =
    room.roundNum === 5 &&
    room.scores[0] === 2 &&
    room.scores[1] === 2;

  room.level = is2v2Decider
    ? 36 + Math.floor(Math.random() * 20)
    : 15 + Math.floor(Math.random() * 41);

  room.phase = "draft";
  room.turnActions = [];
  room.lastAction = null;

  const allBaseSpecs = [...BASE_FORM_IDS].map(id => SPECIES_BY_ID.get(id)).filter(Boolean);

  room.players.forEach((p) => {
    p.ready = false;
    p.isGame5 = is2v2Decider;
    p.draftSubmitted = false;
    p.leadChosen = false;
    p.team5 = [];
    p.activeIndex = 0;
    p.pendingAction = null;
    p.actionSubmitted = false;
    p.forcedSwitch = false;
    p.koBonusPrompt = false;
    p.koBonusResolved = false;
    p.wantsBonusSwitch = false;
    p.stagedSwitchIndex = null;
    p.pool6 = [];
    p.pool20 = [];

    if (is2v2Decider) {
      const historyIds = [...p.usedBaseIds].slice(0, 20);
      if (historyIds.length < 20) {
        const usedSet = new Set(historyIds);
        const extra = allBaseSpecs.filter(s => !usedSet.has(s[0])).sort(() => Math.random() - 0.5);
        for (const s of extra) {
          if (historyIds.length >= 20) break;
          historyIds.push(s[0]);
        }
      }
      p.pool20 = historyIds
        .map(baseId => SPECIES_BY_ID.get(baseId))
        .filter(Boolean)
        .map(spec => buildPokemonInstance(spec, room.level));
    } else {
      const usedSet = new Set(p.usedBaseIds);
      const available = allBaseSpecs.filter(s => !usedSet.has(s[0]));
      const candidatePool = available.length >= 6 ? available : allBaseSpecs;
      const shuffled = [...candidatePool].sort(() => Math.random() - 0.5);
      const slice = shuffled.slice(0, 6);
      p.pool6 = slice.map(spec => buildPokemonInstance(spec, room.level));
    }
  });

  if (is2v2Decider) {
    addLog(room, `🔥 스코어 2:2 풀세트! 5경기 에이스 결정전(Lv.${room.level})입니다. 1~4경기에서 고른 20마리 중 5마리를 선택하세요!`, "win");
  } else {
    addLog(room, `제${room.roundNum}판 시작! 공통 레벨 Lv.${room.level} · 중복 없는 후보 중 5마리를 선택하세요.`, "sys");
  }
}

function enterLeadSelectPhase(room) {
  room.phase = "lead_select";
  room.players.forEach(p => {
    p.leadChosen = false;
  });
  addLog(room, `양쪽 모두 5마리 엔트리를 확정했습니다! 첫 타자로 내보낼 선발 포켓몬을 선택하세요.`, "sys");
}

function startBattlePhase(room) {
  room.phase = "battle";
  room.turnNum = 1;
  const baseSeq = Date.now();
  const p0 = room.players[0];
  const p1 = room.players[1];
  const m0 = p0.team5[p0.activeIndex];
  const m1 = p1.team5[p1.activeIndex];

  p0.pendingAction = null;
  p1.pendingAction = null;
  p0.actionSubmitted = false;
  p1.actionSubmitted = false;
  p0.forcedSwitch = false;
  p1.forcedSwitch = false;
  p0.wantsBonusSwitch = false;
  p1.wantsBonusSwitch = false;
  p0.stagedSwitchIndex = null;
  p1.stagedSwitchIndex = null;

  room.turnActions = [
    { seq: baseSeq, kind: "send_out", attackerIdx: 0, monName: m0.name },
    { seq: baseSeq + 1, kind: "send_out", attackerIdx: 1, monName: m1.name }
  ];
  room.lastAction = room.turnActions[1];

  addLog(room, `가랏! ${p0.name}은(는) ${m0.name}을(를), ${p1.name}은(는) ${m1.name}을(를) 선발로 내보냈다!`, "sys");
}

function executeSingleAction(room, actorIdx, targetIdx, action, seq) {
  const actor = room.players[actorIdx];
  const target = room.players[targetIdx];
  const atkMon = actor.team5[actor.activeIndex];
  const defMon = target.team5[target.activeIndex];

  if (!atkMon || atkMon.fainted || !defMon) return null;

  if (action.kind === "switch") {
    const nextIdx = action.index;
    const nextMon = actor.team5[nextIdx];
    if (!nextMon || nextMon.fainted || nextIdx === actor.activeIndex) return null;
    const oldName = atkMon.name;
    atkMon.atkStage = 0;
    atkMon.spaStage = 0;
    actor.activeIndex = nextIdx;
    actor.forcedSwitch = false;
    addLog(room, `${actor.name}은(는) ${oldName}을(를) 몬스터볼로 불러들이고 ${nextMon.name}을(를) 내보냈다!`, "sys");
    return {
      seq,
      kind: "switch",
      attackerIdx: actorIdx,
      oldName,
      newName: nextMon.name,
      isStatusMove: true,
      missed: false,
      ko: false
    };
  }

  if (atkMon.status === "par" && Math.random() < 0.25) {
    addLog(room, `${atkMon.name}은(는) 마비 때문에 몸이 굳어서 움직일 수 없다!`, "warn");
    return {
      seq,
      kind: "move",
      attackerIdx: actorIdx,
      moveType: action.move?.type || "노말",
      moveCat: action.move?.cat || "변화",
      isStatusMove: true,
      missed: true,
      ko: false
    };
  }

  const move = atkMon.moves[action.moveIndex];
  if (!move) return null;

  addLog(room, `${actor.name}의 ${atkMon.name}! "${move.name}" (${move.cat}) 공격!`, "sys");

  const accRoll = Math.random() * 100;
  if (accRoll > (move.acc ?? 100)) {
    addLog(room, `하지만 ${actor.name}의 ${atkMon.name}의 공격은 빗나갔다!`, "warn");
    return {
      seq,
      kind: "move",
      attackerIdx: actorIdx,
      moveType: move.type,
      moveCat: move.cat,
      isStatusMove: move.cat === "변화",
      missed: true,
      ko: false
    };
  }

  if (move.cat === "변화") {
    if (move.buffAtk) {
      atkMon.atkStage = Math.min(4, (atkMon.atkStage || 0) + move.buffAtk);
      addLog(room, `${atkMon.name}의 공격력이 올라갔다!`, "buff");
    }
    if (move.buffSpa) {
      atkMon.spaStage = Math.min(4, (atkMon.spaStage || 0) + move.buffSpa);
      addLog(room, `${atkMon.name}의 특수공격력이 올라갔다!`, "buff");
    }
    if (move.selfHeal) {
      const heal = Math.max(1, Math.floor(atkMon.maxHp * move.selfHeal));
      atkMon.hp = Math.min(atkMon.maxHp, atkMon.hp + heal);
      addLog(room, `${atkMon.name}은(는) 체력을 ${heal} 회복했다!`, "buff");
    }
    if (move.status && !defMon.status && Math.random() < (move.statusChance ?? 1)) {
      defMon.status = move.status;
      const stName = move.status === "par" ? "마비" : move.status === "brn" ? "화상" : "독";
      addLog(room, `${defMon.name}은(는) ${stName} 상태가 되었다!`, "warn");
    }
    return {
      seq,
      kind: "move",
      attackerIdx: actorIdx,
      moveType: move.type,
      moveCat: "변화",
      isStatusMove: true,
      missed: false,
      ko: false
    };
  }

  const { damage, effectiveness, isCrit } = computeDamage(atkMon, defMon, move);
  if (defMon.fainted) return null;

  if (effectiveness === 0) {
    addLog(room, `${defMon.name}에게는 효과가 없는 것 같다...`, "immune");
    return {
      seq,
      kind: "move",
      attackerIdx: actorIdx,
      moveType: move.type,
      moveCat: move.cat,
      damage: 0,
      effectiveness: 0,
      isCrit: false,
      isStatusMove: false,
      missed: false,
      ko: false
    };
  }

  defMon.hp = Math.max(0, defMon.hp - damage);
  if (isCrit) addLog(room, `급소에 맞았다!`, "crit");
  if (effectiveness >= 2) addLog(room, `효과가 굉장했다! (${effectiveness}배) -${damage} 피해`, "super");
  else if (effectiveness < 1) addLog(room, `효과가 별로인 듯하다... (${effectiveness}배) -${damage} 피해`, "resist");
  else addLog(room, `${defMon.name}에게 ${damage}의 데미지!`, "");

  if (defMon.hp > 0 && move.status && !defMon.status && Math.random() < (move.statusChance ?? 0)) {
    defMon.status = move.status;
    const stName = move.status === "par" ? "마비" : move.status === "brn" ? "화상" : "독";
    addLog(room, `${defMon.name}은(는) ${stName} 상태가 되었다!`, "warn");
  }

  if (move.drain && damage > 0 && atkMon.hp > 0) {
    const heal = Math.max(1, Math.floor(damage * move.drain));
    atkMon.hp = Math.min(atkMon.maxHp, atkMon.hp + heal);
    addLog(room, `${atkMon.name}은(는) 체력을 ${heal} 회복했다!`, "buff");
  }

  let ko = false;
  if (defMon.hp <= 0) {
    defMon.fainted = true;
    ko = true;
    addLog(room, `${target.name}의 ${defMon.name}은(는) 쓰러졌다!`, "ko");
  }

  return {
    seq,
    kind: "move",
    attackerIdx: actorIdx,
    moveType: move.type,
    moveCat: move.cat,
    damage,
    effectiveness,
    isCrit,
    isStatusMove: false,
    missed: false,
    ko
  };
}

function applyEndOfTurnStatus(room) {
  room.players.forEach(p => {
    const mon = p.team5[p.activeIndex];
    if (!mon || mon.fainted) return;
    if (mon.status === "brn" || mon.status === "psn") {
      const chip = Math.max(1, Math.floor(mon.maxHp / 8));
      mon.hp = Math.max(0, mon.hp - chip);
      const label = mon.status === "brn" ? "화상" : "독";
      addLog(room, `${mon.name}은(는) ${label} 데미지로 ${chip}의 피해를 입었다!`, "warn");
      if (mon.hp <= 0) {
        mon.fainted = true;
        addLog(room, `${p.name}의 ${mon.name}은(는) 쓰러졌다!`, "ko");
      }
    }
  });
}

function checkRoundOrMatchEnd(room) {
  const p0Alive = room.players[0].team5.some(m => !m.fainted);
  const p1Alive = room.players[1].team5.some(m => !m.fainted);

  if (!p0Alive || !p1Alive) {
    room.players.forEach(p => {
      p.ready = false;
      p.forcedSwitch = false;
      p.koBonusPrompt = false;
      p.koBonusResolved = false;
      p.wantsBonusSwitch = false;
      p.stagedSwitchIndex = null;
      p.pendingAction = null;
      p.actionSubmitted = false;
    });

    if (!p0Alive && !p1Alive) {
      addLog(room, `제${room.roundNum}판은 양쪽 포켓몬이 동시에 쓰러져 무승부 처리되었습니다! (현재 스코어 ${room.scores[0]} : ${room.scores[1]})`, "warn");
      room.phase = "round_end";
      return true;
    }

    const winnerIdx = p0Alive ? 0 : 1;
    room.scores[winnerIdx] = (room.scores[winnerIdx] || 0) + 1;
    const winnerName = room.players[winnerIdx].name;
    addLog(room, `제${room.roundNum}판 승자: ${winnerName}! (현재 스코어 ${room.scores[0]} : ${room.scores[1]})`, "win");

    if (room.scores[winnerIdx] >= 3 || room.roundNum >= 5) {
      room.phase = "match_over";
      addLog(room, `🏆 ${winnerName}님이 대전에서 최종 승리했습니다!`, "win");
    } else {
      room.phase = "round_end";
    }
    return true;
  }

  const f0 = !room.players[0].team5[room.players[0].activeIndex] || room.players[0].team5[room.players[0].activeIndex].fainted;
  const f1 = !room.players[1].team5[room.players[1].activeIndex] || room.players[1].team5[room.players[1].activeIndex].fainted;

  room.players.forEach(p => {
    p.forcedSwitch = false;
    p.koBonusPrompt = false;
    p.koBonusResolved = false;
    p.wantsBonusSwitch = false;
    p.stagedSwitchIndex = null;
    p.pendingAction = null;
    p.actionSubmitted = false;
  });

  if (f0 && f1) {
    room.players[0].forcedSwitch = true;
    room.players[1].forcedSwitch = true;
    return true;
  }

  if (f0) {
    room.players[0].forcedSwitch = true;
    const p1AliveOthers = room.players[1].team5.filter((m, i) => !m.fainted && i !== room.players[1].activeIndex).length;
    if (p1AliveOthers > 0) {
      room.players[1].koBonusPrompt = true;
    } else {
      room.players[1].koBonusResolved = true;
    }
    return true;
  }

  if (f1) {
    room.players[1].forcedSwitch = true;
    const p0AliveOthers = room.players[0].team5.filter((m, i) => !m.fainted && i !== room.players[0].activeIndex).length;
    if (p0AliveOthers > 0) {
      room.players[0].koBonusPrompt = true;
    } else {
      room.players[0].koBonusResolved = true;
    }
    return true;
  }

  return false;
}

function tryResolveSimultaneousKoSwitch(room) {
  const p0 = room.players[0];
  const p1 = room.players[1];

  const need0 = p0.forcedSwitch || p0.koBonusPrompt || (p0.koBonusResolved && p0.stagedSwitchIndex === null && p0.wantsBonusSwitch);
  const need1 = p1.forcedSwitch || p1.koBonusPrompt || (p1.koBonusResolved && p1.stagedSwitchIndex === null && p1.wantsBonusSwitch);
  if (need0 || need1) return false;

  const queue = [];
  const baseSeq = Date.now();

  [p0, p1].forEach((p, idx) => {
    if (typeof p.stagedSwitchIndex === "number") {
      const nextIdx = p.stagedSwitchIndex;
      const nextMon = p.team5[nextIdx];
      const oldMon = p.team5[p.activeIndex];
      const oldName = oldMon ? oldMon.name : "";
      if (oldMon) {
        oldMon.atkStage = 0;
        oldMon.spaStage = 0;
      }
      if (nextMon && !nextMon.fainted) {
        p.activeIndex = nextIdx;
        addLog(room, `${p.name}은(는) ${nextMon.name}을(를) 동시에 내보냈다!`, "sys");
        queue.push({
          seq: baseSeq + idx,
          kind: "switch",
          attackerIdx: idx,
          oldName,
          newName: nextMon.name,
          isStatusMove: true,
          missed: false,
          ko: false
        });
      }
    }
    p.stagedSwitchIndex = null;
    p.koBonusResolved = false;
    p.wantsBonusSwitch = false;
    p.pendingAction = null;
    p.actionSubmitted = false;
  });

  if (queue.length > 0) {
    room.turnActions = queue;
    room.lastAction = queue[queue.length - 1];
  }
  return true;
}

function resolveTurn(room) {
  const p0 = room.players[0];
  const p1 = room.players[1];
  const a0 = p0.pendingAction;
  const a1 = p1.pendingAction;

  p0.pendingAction = null;
  p1.pendingAction = null;
  p0.actionSubmitted = false;
  p1.actionSubmitted = false;

  const order = [];
  if (a0.kind === "switch" && a1.kind !== "switch") {
    order.push([0, 1, a0], [1, 0, a1]);
  } else if (a1.kind === "switch" && a0.kind !== "switch") {
    order.push([1, 0, a1], [0, 1, a0]);
  } else {
    const m0 = a0.kind === "move" ? p0.team5[p0.activeIndex]?.moves?.[a0.moveIndex] : null;
    const m1 = a1.kind === "move" ? p1.team5[p1.activeIndex]?.moves?.[a1.moveIndex] : null;
    const prio0 = (a0.kind === "switch" || m0?.priority) ? 1 : 0;
    const prio1 = (a1.kind === "switch" || m1?.priority) ? 1 : 0;

    if (prio0 !== prio1) {
      if (prio0 > prio1) order.push([0, 1, a0], [1, 0, a1]);
      else order.push([1, 0, a1], [0, 1, a0]);
    } else {
      const spe0 = effectiveSpeed(p0.team5[p0.activeIndex]);
      const spe1 = effectiveSpeed(p1.team5[p1.activeIndex]);
      if (spe0 > spe1) order.push([0, 1, a0], [1, 0, a1]);
      else if (spe1 > spe0) order.push([1, 0, a1], [0, 1, a0]);
      else if (Math.random() < 0.5) order.push([0, 1, a0], [1, 0, a1]);
      else order.push([1, 0, a1], [0, 1, a0]);
    }
  }

  const actionsQueue = [];
  const baseSeq = Date.now();

  const first = order[0];
  const fx1 = executeSingleAction(room, first[0], first[1], first[2], baseSeq);
  if (fx1) actionsQueue.push(fx1);

  const secondActor = room.players[order[1][0]];
  const secondActive = secondActor.team5[secondActor.activeIndex];
  if (secondActive && !secondActive.fainted) {
    const fx2 = executeSingleAction(room, order[1][0], order[1][1], order[1][2], baseSeq + 1);
    if (fx2) actionsQueue.push(fx2);
  }

  applyEndOfTurnStatus(room);
  room.turnNum += 1;
  room.turnActions = actionsQueue;
  room.lastAction = actionsQueue[actionsQueue.length - 1] || null;

  checkRoundOrMatchEnd(room);
}

function broadcastRoom(room) {
  room.players.forEach((p, idx) => {
    if (!p.ws || p.ws.readyState !== WebSocket.OPEN) return;
    const opp = room.players[1 - idx] || null;
    const oppActive = opp && opp.team5.length ? opp.team5[opp.activeIndex] : null;
    const oppAliveCount = opp ? opp.team5.filter(m => !m.fainted).length : 0;

    const koSwitchPending = Boolean(
      p.forcedSwitch || p.koBonusPrompt || p.wantsBonusSwitch || p.stagedSwitchIndex !== null ||
      (opp && (opp.forcedSwitch || opp.koBonusPrompt || opp.wantsBonusSwitch || opp.stagedSwitchIndex !== null))
    );

    const payload = {
      type: "ROOM_STATE",
      code: room.code,
      phase: room.phase,
      roundNum: room.roundNum,
      turnNum: room.turnNum,
      level: room.level,
      scores: room.scores,
      logs: room.logs,
      lastAction: room.lastAction,
      turnActions: room.turnActions || [],
      koSwitchPending,
      me: {
        idx,
        name: p.name,
        ready: p.ready,
        isGame5: p.isGame5,
        pool6: p.pool6,
        pool20: p.pool20,
        usedBaseIds: p.usedBaseIds,
        draftSubmitted: p.draftSubmitted,
        leadChosen: p.leadChosen,
        team5: p.team5,
        activeIndex: p.activeIndex,
        actionSubmitted: p.actionSubmitted,
        forcedSwitch: p.forcedSwitch,
        koBonusPrompt: p.koBonusPrompt,
        koBonusResolved: p.koBonusResolved,
        wantsBonusSwitch: Boolean(p.wantsBonusSwitch),
        stagedSwitchIndex: p.stagedSwitchIndex
      },
      opp: opp
        ? {
            idx: 1 - idx,
            name: opp.name,
            ready: opp.ready,
            leadChosen: opp.leadChosen,
            forcedSwitch: opp.forcedSwitch,
            koBonusPrompt: opp.koBonusPrompt,
            teamCount: opp.team5.length,
            aliveCount: oppAliveCount,
            activeMon: oppActive
          }
        : null
    };

    p.ws.send(JSON.stringify(payload));
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  let filePath = path.join(PUBLIC_DIR, urlPath === "/" ? "index.html" : urlPath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png"
  };

  res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
  ws.roomCode = null;
  ws.playerIdx = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_) {
      return;
    }

    if (msg.type === "CREATE_ROOM") {
      const code = randomCode();
      const p0 = createPlayer(ws, String(msg.name || "트레이너1").slice(0, 14), 0);
      const room = {
        code,
        phase: "lobby",
        roundNum: 0,
        turnNum: 0,
        level: null,
        scores: [0, 0],
        logs: [],
        lastAction: null,
        turnActions: [],
        players: [p0]
      };
      rooms.set(code, room);
      ws.roomCode = code;
      ws.playerIdx = 0;
      addLog(room, `${p0.name}님이 방(${code})을 생성했습니다.`, "sys");
      broadcastRoom(room);
      return;
    }

    if (msg.type === "JOIN_ROOM") {
      const code = String(msg.code || "").trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: "ERROR", message: "존재하지 않는 방 코드입니다." }));
        return;
      }
      if (room.players.length >= 2) {
        ws.send(JSON.stringify({ type: "ERROR", message: "이미 두 명이 입장한 방입니다." }));
        return;
      }
      const p1 = createPlayer(ws, String(msg.name || "트레이너2").slice(0, 14), 1);
      room.players.push(p1);
      ws.roomCode = code;
      ws.playerIdx = 1;
      addLog(room, `${p1.name}님이 방에 입장했습니다!`, "sys");
      broadcastRoom(room);
      return;
    }

    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!room) return;
    const me = room.players[ws.playerIdx];
    if (!me) return;

    if (msg.type === "TOGGLE_READY") {
      if (room.phase === "lobby" || room.phase === "round_end" || room.phase === "match_over") {
        me.ready = !me.ready;
        if (room.phase === "lobby") {
          addLog(room, `${me.name}님이 준비 상태를 ${me.ready ? "완료" : "취소"}했습니다.`, "sys");
        }
        if (room.players.length === 2 && room.players.every(p => p.ready)) {
          if (room.phase === "match_over") {
            room.scores = [0, 0];
            room.roundNum = 0;
            room.logs = [];
            room.players.forEach(p => {
              p.usedBaseIds = [];
            });
          }
          startDraftRound(room);
        }
        broadcastRoom(room);
      }
      return;
    }

    if (msg.type === "SUBMIT_DRAFT" && room.phase === "draft") {
      const sourcePool = me.isGame5 ? me.pool20 : me.pool6;
      const indices = Array.isArray(msg.indices) ? msg.indices : [];
      const uniqueIdx = [...new Set(indices)].filter(i => Number.isInteger(i) && i >= 0 && i < sourcePool.length);
      if (uniqueIdx.length !== 5) {
        ws.send(JSON.stringify({ type: "ERROR", message: "5마리를 정확히 선택해 주세요." }));
        return;
      }
      const pickedTeam = uniqueIdx.map(i => ({ ...sourcePool[i], hp: sourcePool[i].maxHp, fainted: false }));
      me.team5 = pickedTeam;
      me.draftSubmitted = true;

      if (!me.isGame5) {
        pickedTeam.forEach(mon => {
          const bId = mon.baseId || mon.id;
          if (!me.usedBaseIds.includes(bId)) {
            me.usedBaseIds.push(bId);
          }
        });
      }

      addLog(room, `${me.name}님이 5마리 엔트리 픽을 완료했습니다.`, "sys");

      if (room.players.length === 2 && room.players.every(p => p.draftSubmitted)) {
        enterLeadSelectPhase(room);
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === "CHOOSE_LEAD" && room.phase === "lead_select") {
      const leadIdx = Number(msg.index);
      if (!Number.isInteger(leadIdx) || leadIdx < 0 || leadIdx >= me.team5.length) return;
      me.activeIndex = leadIdx;
      me.leadChosen = true;
      addLog(room, `${me.name}님이 선발 포켓몬을 확정했습니다!`, "sys");

      if (room.players.length === 2 && room.players.every(p => p.leadChosen)) {
        startBattlePhase(room);
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === "KO_BONUS_DECISION" && room.phase === "battle") {
      if (!me.koBonusPrompt) return;
      const wantSwitch = Boolean(msg.wantSwitch);
      me.koBonusPrompt = false;
      me.koBonusResolved = true;
      if (wantSwitch) {
        me.wantsBonusSwitch = true;
        addLog(room, `${me.name}님도 교체할 포켓몬을 고르고 있습니다.`, "sys");
      } else {
        me.wantsBonusSwitch = false;
        me.stagedSwitchIndex = null;
        addLog(room, `${me.name}님은 현재 포켓몬을 유지합니다.`, "sys");
        tryResolveSimultaneousKoSwitch(room);
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === "CHOOSE_MOVE" && room.phase === "battle") {
      const opp = room.players[1 - ws.playerIdx];
      const koSwitchActive = Boolean(
        me.forcedSwitch || me.koBonusPrompt || me.wantsBonusSwitch || me.stagedSwitchIndex !== null ||
        (opp && (opp.forcedSwitch || opp.koBonusPrompt || opp.wantsBonusSwitch || opp.stagedSwitchIndex !== null))
      );
      if (koSwitchActive || me.actionSubmitted) return;

      const mon = me.team5[me.activeIndex];
      if (!mon || mon.fainted) return;
      const mvIdx = Number(msg.moveIndex);
      if (!Number.isInteger(mvIdx) || mvIdx < 0 || mvIdx >= mon.moves.length) return;

      me.pendingAction = { kind: "move", moveIndex: mvIdx, move: mon.moves[mvIdx] };
      me.actionSubmitted = true;

      if (room.players.length === 2 && room.players.every(p => p.actionSubmitted)) {
        resolveTurn(room);
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === "CHOOSE_SWITCH" && room.phase === "battle") {
      const targetIdx = Number(msg.index);
      const nextMon = me.team5[targetIdx];
      if (!nextMon || nextMon.fainted || targetIdx === me.activeIndex) return;

      const opp = room.players[1 - ws.playerIdx];
      const isKoSwitchFlow = Boolean(
        me.forcedSwitch || me.wantsBonusSwitch ||
        (opp && (opp.forcedSwitch || opp.koBonusPrompt || opp.wantsBonusSwitch || opp.stagedSwitchIndex !== null))
      );

      if (isKoSwitchFlow && !me.koBonusPrompt && me.stagedSwitchIndex === null) {
        me.stagedSwitchIndex = targetIdx;
        me.forcedSwitch = false;
        me.wantsBonusSwitch = false;
        me.koBonusResolved = true;
        tryResolveSimultaneousKoSwitch(room);
        broadcastRoom(room);
        return;
      }

      if (me.koBonusPrompt || opp?.forcedSwitch || opp?.koBonusPrompt || me.actionSubmitted) return;

      me.pendingAction = { kind: "switch", index: targetIdx };
      me.actionSubmitted = true;

      if (room.players.length === 2 && room.players.every(p => p.actionSubmitted)) {
        resolveTurn(room);
      }
      broadcastRoom(room);
    }
  });

  ws.on("close", () => {
    const code = ws.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;
    room.players = room.players.filter(p => p.ws !== ws);
    if (room.players.length === 0) {
      rooms.delete(code);
    } else {
      room.players.forEach((p, i) => {
        p.idx = i;
        p.ready = false;
      });
      room.phase = "lobby";
      addLog(room, "상대 플레이어가 연결을 종료해 대기실로 돌아갑니다.", "warn");
      broadcastRoom(room);
    }
  });
});

server.listen(PORT, () => {
  console.log(`1~2세대 포켓몬 1:1 턴제 대전 서버 실행 중: http://localhost:${PORT}`);
});
