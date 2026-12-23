/* ============================================================
   3D 단지 배치도 — 연제 갤러리자이 / 힐스테이트 오송레이크센트럴 2단지
   Three.js r128 (UMD) + OrbitControls
   - 드래그 회전 / 휠·핀치 확대축소 / 초기화 / 조감·정면·상단 시점
   - CDN 로드 실패·WebGL 미지원 시 2D SVG 배치도 폴백
   ※ 공개 단지배치도·동호수배치도 기준 참고용 모형
   ============================================================ */
(function () {
  "use strict";

  var DEG = Math.PI / 180;
  var CDN_SETS = [
    ["https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js",
     "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"],
    ["https://unpkg.com/three@0.128.0/build/three.min.js",
     "https://unpkg.com/three@0.128.0/examples/js/controls/OrbitControls.js"]
  ];
  /* 이 스크립트와 같은 폴더의 vendor/ 를 먼저 사용 (same-origin) */
  var SCRIPT_BASE = (function () {
    var cs = document.currentScript;
    if (!cs) {
      var ss = document.getElementsByTagName("script");
      for (var i = ss.length - 1; i >= 0; i--) {
        if (/siteplan3d\.js(\?|$)/.test(ss[i].src || "")) { cs = ss[i]; break; }
      }
    }
    if (!cs || !cs.src) return "";
    return cs.src.replace(/siteplan3d\.js(\?.*)?$/, "");
  })();

  /* ---------------- small helpers ---------------- */
  function rand(a, b, c) {
    var v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return v - Math.floor(v);
  }
  function treeRow(x1, z1, x2, z2, n, s) {
    var a = [], i, t;
    for (i = 0; i < n; i++) {
      t = n === 1 ? 0.5 : i / (n - 1);
      a.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, s || 1]);
    }
    return a;
  }
  /* X/Y자형 타워: 코어 + 날개(각도°, 길이, 폭, 중심에서의 거리) */
  function wingBoxes(cx, cz, core, wings) {
    var out = [{ x: cx, z: cz, w: core, d: core, rot: 0 }];
    for (var i = 0; i < wings.length; i++) {
      var a = wings[i][0] * DEG;
      out.push({
        x: cx + Math.cos(a) * wings[i][3],
        z: cz + Math.sin(a) * wings[i][3],
        w: wings[i][1], d: wings[i][2], rot: wings[i][0]
      });
    }
    return out;
  }
  function norm3(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function addScaled(a, dir, k) { return [a[0] + dir[0] * k, a[1] + dir[1] * k, a[2] + dir[2] * k]; }

  function baseColors() {
    return {
      slabTop: 0x2A463C, slabSide: 0x142522,
      lawnA: 0x35594A, lawnB: 0x406B58,
      path: 0xD9CEB5, plaza: 0xC9BEA7, darkPlaza: 0x243344,
      water: 0x2F7A8A, waterRim: 0xD5C9AE,
      sand: 0xCBA873,
      road: 0x182231, roadLine: 0xCDBB8E, sidewalk: 0x5B584C,
      track: 0xA4734F,
      glass: 0x16283F, crown: 0xC7A66A,
      podium: 0xD3C6AE, podiumTop: 0xA6977A,
      trunk: 0x4A3D32, leafA: 0x3F7359, leafB: 0x528A6A,
      context: 0x14202F, fog: 0x0B1626,
      ring: 0xF0D6A4
    };
  }

  /* ---------------- site data ---------------- */
  function buildSites() {
    var sites = {};

    /* ============ 연제 갤러리자이 ============ */
    var yC = baseColors();
    yC.sand = 0xC7A16A;
    sites.yeonje = {
      key: "yeonje",
      title: "연제 갤러리자이",
      floorH: 3.2,
      colors: yC,
      birdDir: [-0.34, 0.6, 1],
      frontDir: [0, 0.2, 1],
      /* 북: -z, 동: +x (단위 m) — 단지 경계 */
      site: [[0, 0], [162, 0], [170, 9], [172, 29], [168, 42], [151, 53], [126, 66], [100, 66], [97, 56], [0, 56]],
      buildings: [
        {
          id: "101", name: "101동", tag: "43F", floors: 43, labelAt: [143, 24], crown: "tall",
          boxes: wingBoxes(140, 24, 12.5, [[-52, 17.5, 7.0, 11.2], [-125, 16.5, 7.0, 10.8], [164, 17.0, 7.2, 11.0], [36, 17.0, 7.0, 11.0], [94, 16.5, 7.0, 10.8]]),
          info: {
            sub: "43층 · 190세대 · 5개 호실/층",
            rows: [
              ["층수", "지상 43층 (단지 최고층)"],
              ["주택형", "84A · 84D"],
              ["호실 구성", "1호 84D · 2·3·4호 84A · 5호 84D"],
              ["특징", "CLUB CLOUD(43F) · 근린생활시설(1~3F) 인접"]
            ]
          }
        },
        {
          id: "102", name: "102동", tag: "42F", floors: 42, labelAt: [93, 23.5],
          boxes: wingBoxes(93, 23.5, 11.5, [[-45, 15.5, 6.6, 10.2], [-135, 15.5, 6.6, 10.2], [45, 15.5, 6.6, 10.2], [135, 15.5, 6.6, 10.2]]),
          info: {
            sub: "42층 · 154세대 · 4개 호실/층",
            rows: [
              ["층수", "지상 42층"],
              ["주택형", "84B · 84D"],
              ["호실 구성", "1호 84D · 2·3호 84B · 4호 84D"],
              ["특징", "단지 중앙부 · 관리사무소·갤러리테라스 인접"]
            ]
          }
        },
        {
          id: "103", name: "103동", tag: "42F", floors: 42, labelAt: [41, 23],
          boxes: wingBoxes(46, 23, 11.5, [[-45, 15.5, 6.6, 10.2], [-135, 15.5, 6.6, 10.2], [45, 15.5, 6.6, 10.2], [135, 15.5, 6.6, 10.2]]),
          info: {
            sub: "42층 · 155세대 · 4개 호실/층",
            rows: [
              ["층수", "지상 42층"],
              ["주택형", "84B · 84C · 84D"],
              ["호실 구성", "1호 84D · 2호 84B · 3호 84C · 4호 84D"],
              ["특징", "자이픈그라운드(어린이놀이터) · 어린이집·공동육아시설 인접"]
            ]
          }
        }
      ],
      /* 8각 저층 기단 (주거동 하부) */
      podiums: [
        { x: 46, z: 23, r: 18.6, h: 6.4 },
        { x: 93, z: 23.5, r: 18.2, h: 6.4 },
        { x: 140, z: 24, r: 20.4, h: 6.4 }
      ],
      ground: {
        lawns: [
          { x: 24, z: 18, w: 28, d: 20, c: "A" },
          { x: 69.5, z: 33, w: 20, d: 16, c: "B" },
          { x: 116.5, z: 33, w: 20, d: 16, c: "A" },
          { x: 76, z: 44.5, w: 50, d: 10, c: "B" },
          { x: 130, z: 54.5, w: 36, d: 21, c: "A" },
          { x: 159, z: 20, w: 14, d: 26, c: "B" }
        ],
        paths: [
          { x: 82, z: 1.8, w: 158, d: 2.6 },
          { x: 69.5, z: 22, w: 2.8, d: 38 },
          { x: 116.5, z: 22, w: 2.8, d: 38 },
          { x: 76, z: 49.5, w: 64, d: 2.2 },
          { x: 130, z: 47.4, w: 3.0, d: 5.6 },
          { x: 130, z: 62.0, w: 3.0, d: 4.6 },
          { x: 96, z: 31, w: 9, d: 2.2 }
        ],
        playgrounds: [{ x: 26, z: 10.5, w: 19, d: 8.5 }],
        water: { x: 130, z: 54, rx: 10.5, rz: 7.5 },
        annex: [
          { x: 11.5, z: 29, w: 7, d: 14, h: 6.4 },
          { x: 99.5, z: 31, w: 6, d: 5, h: 4.2 },
          { x: 67, z: 37.5, w: 14, d: 6, h: 7.6 },
          { x: 137, z: 5.4, w: 34, d: 6.6, h: 10.2 }
        ],
        roads: [
          { x: 80, z: -8.5, w: 300, d: 11 },
          { x: 189, z: 35, w: 28, d: 170 }
        ],
        roadLines: [
          { x: 80, z: -8.5, w: 300, d: 0.34 },
          { x: 189, z: 35, w: 0.34, d: 170 }
        ],
        sidewalks: [
          { x: 82, z: -1.7, w: 162, d: 3.2 },
          { x: 174.2, z: 28, w: 2.6, d: 58 }
        ],
        roundabout: { x: -11, z: -8.5, r: 10.5 },
        driveways: [{ x: 68, z: 7.5, w: 6.2, d: 15 }],
        entrances: [
          { x: 12, z: 0, kind: "walk" },
          { x: 68, z: 0, kind: "car" },
          { x: 130, z: 0, kind: "walk" },
          { x: 171.2, z: 40, kind: "walk", v: true }
        ],
        context: [
          { x: -28, z: 22, w: 26, d: 48, h: 16 },
          { x: 35, z: 77, w: 46, d: 22, h: 13 },
          { x: 96, z: 76, w: 30, d: 20, h: 9 },
          { x: 20, z: -30, w: 42, d: 22, h: 12 },
          { x: 92, z: -33, w: 46, d: 24, h: 16 },
          { x: 146, z: -31, w: 30, d: 22, h: 10 },
          { x: 213, z: 28, w: 28, d: 54, h: 18 }
        ]
      },
      trees: [].concat(
        treeRow(26, 2.6, 62, 2.6, 4, 0.9),
        treeRow(76, 2.6, 120, 2.6, 5, 0.95),
        treeRow(122, 11.6, 150, 11.6, 3, 0.8),
        treeRow(4.5, 10, 4.5, 46, 4, 0.9),
        treeRow(161.5, 12, 161.5, 34, 3, 0.85),
        treeRow(8, 52.2, 86, 52.2, 6, 0.9),
        [[53, 34, 0.95], [59, 42, 0.8], [86, 33, 0.95], [106, 33, 0.9], [112, 42, 0.85],
         [40, 44, 0.85], [24, 45, 0.9], [20, 20, 0.85], [33, 17, 0.8], [71, 16, 0.8],
         [115, 16, 0.8], [118, 47, 0.9], [140, 49.5, 0.85], [146, 58, 0.95], [121, 61, 0.9], [135, 63.5, 0.85]]
      ),
      places: [
        { x: 137, z: 5.4, y: 11.5, t: "근린생활시설" },
        { x: 26, z: 10.5, y: 2.2, t: "자이픈그라운드" },
        { x: 130, z: 54, y: 1.8, t: "알리시안가든" }
      ]
    };

    /* ============ 힐스테이트 오송레이크센트럴 2단지 ============ */
    var oC = baseColors();
    oC.sand = 0xCBA875;
    oC.podium = 0xD3C6AE;
    sites.osong = {
      key: "osong",
      title: "힐스테이트 오송레이크센트럴 2단지",
      floorH: 3.2,
      colors: oC,
      birdDir: [-0.28, 0.95, 1],
      frontDir: [0, 0.22, -1],
      site: [[3, 0], [126, 0], [126, -9], [175, -9], [175, 133], [3, 133]],
      buildings: [
        {
          id: "201", name: "201동", tag: "28F", floors: 28, labelAt: [128.5, 39],
          boxes: [{ x: 128.5, z: 39, w: 12.5, d: 41, rot: 0 }],
          info: {
            sub: "28층 · 4개 호실/층 · 59A·59A-1",
            rows: [
              ["층수", "지상 28층"],
              ["타입", "59A · 59A-1"],
              ["호실/층", "4개 호실"],
              ["특징", "관리사무소(1F) · 동측 공개공지·어린이놀이터1 인접"]
            ]
          }
        },
        {
          id: "202", name: "202동", tag: "28F", floors: 28, labelAt: [120, 106.5],
          boxes: [{ x: 120.1, z: 106.5, w: 58.5, d: 11.6, rot: 0 }],
          info: {
            sub: "28층 · 6개 호실/층 · 49A·49A-1",
            rows: [
              ["층수", "지상 28층"],
              ["타입", "49A · 49A-1"],
              ["호실/층", "6개 호실"],
              ["특징", "키즈존(2F) · 커뮤니티시설(지하1층) · 어린이놀이터1 인접"]
            ]
          }
        },
        {
          id: "203", name: "203동", tag: "28F", floors: 28, labelAt: [72, 82],
          boxes: [{ x: 70.2, z: 81, w: 38.4, d: 10.4, rot: 0 }, { x: 85.5, z: 69, w: 8.6, d: 12.6, rot: 0 }],
          info: {
            sub: "28층 · 5개 호실/층 · 49㎡ 계열",
            rows: [
              ["층수", "지상 28층"],
              ["타입", "49A · 49A-1 · 49A-2 · 49B"],
              ["호실/층", "5개 호실"],
              ["특징", "실버존(2F) · 행복마당·어린이놀이터1 인접"]
            ]
          }
        },
        {
          id: "204", name: "204동", tag: "28F", floors: 28, labelAt: [28, 118],
          boxes: [{ x: 25.5, z: 118, w: 49, d: 11.0, rot: 0 }, { x: 41.7, z: 106, w: 16.5, d: 12.4, rot: 0 }],
          info: {
            sub: "28층 · 5개 호실/층 · 59㎡ 계열",
            rows: [
              ["층수", "지상 28층"],
              ["타입", "59A · 59A-1 · 59A-3 · 59B"],
              ["호실/층", "5개 호실"],
              ["특징", "어린이놀이터2 · 행복마당 인접"]
            ]
          }
        },
        {
          id: "205", name: "205동", tag: "28F", floors: 28, labelAt: [34, 42],
          boxes: [{ x: 41.2, z: 37, w: 11.6, d: 38.5, rot: 0 }, { x: 24.5, z: 50.5, w: 46, d: 11.2, rot: 0 }],
          info: {
            sub: "28층 · 7개 호실/층 · 59㎡ 계열",
            rows: [
              ["층수", "지상 28층"],
              ["타입", "59A · 59A-1 · 59A-2 · 59B"],
              ["호실/층", "7개 호실"],
              ["특징", "근린생활시설(1~3F) · 할매마당 인접 · 서측 비상차량 출입구"]
            ]
          }
        }
      ],
      podiums: [],
      ground: {
        lawns: [
          { x: 55, z: 36, w: 13, d: 42, c: "B" },
          { x: 20, z: 70, w: 34, d: 22, c: "A" },
          { x: 70, z: 98, w: 32, d: 26, c: "B" },
          { x: 48, z: 93.5, w: 30, d: 12, c: "A" },
          { x: 166, z: 80, w: 16, d: 88, c: "A" },
          { x: 150, z: 96, w: 20, d: 22, c: "B" }
        ],
        plazas: [
          { x: 155.5, z: 12.5, w: 37, d: 41 },
          { x: 88, z: 40, w: 50, d: 46, dark: true },
          { x: 126, z: 127.8, w: 56, d: 8 }
        ],
        paths: [
          { x: 89, z: 12.5, w: 7, d: 23 },
          { x: 58, z: 64, w: 72, d: 3 },
          { x: 88, z: 97, w: 96, d: 2.8 },
          { x: 124, z: 71.6, w: 26, d: 2.4 },
          { x: 112, z: 36, w: 2.4, d: 34 },
          { x: 151, z: 41, w: 4, d: 46, track: true },
          { x: 139, z: 16.8, w: 26, d: 3.2, track: true },
          { x: 139, z: 65.2, w: 26, d: 3.2, track: true }
        ],
        playgrounds: [
          { x: 124, z: 79, w: 23, d: 11.5 },
          { x: 20, z: 70, w: 23, d: 11.5 }
        ],
        water: { x: 70, z: 98, rx: 11, rz: 8 },
        annex: [
          { x: 31.3, z: 6.7, w: 47.5, d: 11.2, h: 10.2 },
          { x: 82, z: 23, w: 9, d: 8, h: 6.4 },
          { x: 112, z: 30, w: 10, d: 8, h: 4.2 }
        ],
        roads: [
          { x: 85, z: -15, w: 320, d: 12 },
          { x: 89, z: 141, w: 320, d: 14 }
        ],
        roadLines: [
          { x: 85, z: -15, w: 320, d: 0.34 },
          { x: 89, z: 141, w: 320, d: 0.34 }
        ],
        sidewalks: [
          { x: 64.5, z: -1.5, w: 123, d: 3.0 },
          { x: 89, z: 134.7, w: 172, d: 3.2 }
        ],
        roundabout: { x: 89, z: -11.5, r: 12 },
        driveways: [
          { x: 88.7, z: 10.5, w: 8.5, d: 21 },
          { x: 3.8, z: 6, w: 4.4, d: 12 }
        ],
        entrances: [
          { x: 88.7, z: 1.4, kind: "car" },
          { x: 4.2, z: 0.6, kind: "car-emg" }
        ],
        context: [
          { x: 45, z: -40, w: 62, d: 16, h: 10 },
          { x: 128, z: -42, w: 48, d: 16, h: 14 },
          { x: 213, z: 40, w: 28, d: 70, h: 12 },
          { x: 40, z: 168, w: 60, d: 20, h: 12 },
          { x: 120, z: 170, w: 54, d: 18, h: 16 },
          { x: -22, z: 55, w: 24, d: 70, h: 12 },
          { x: 207, z: 112, w: 30, d: 36, h: 10 }
        ]
      },
      trees: [].concat(
        treeRow(141, -3, 169, -3, 4, 0.95), treeRow(141, 6, 169, 6, 4, 0.95),
        treeRow(141, 15, 169, 15, 4, 0.9), treeRow(141, 24, 169, 24, 4, 0.95),
        treeRow(8, 16, 8, 118, 8, 0.9),
        treeRow(8, 128.8, 170, 128.8, 12, 0.85),
        treeRow(166, 44, 166, 118, 7, 0.9),
        [[50, 18, 0.9], [58, 22, 0.85], [48, 44, 0.9], [60, 48, 0.85],
         [6, 62, 0.85], [34, 64, 0.85], [42, 92, 0.9], [10, 86, 0.9], [16, 104, 0.85],
         [110, 70, 0.85], [137, 71, 0.85], [139, 88, 0.85], [111, 88, 0.85],
         [58, 92, 0.85], [30, 96, 0.85], [66, 100, 0.85],
         [95, 101, 0.85], [150, 101, 0.85], [97, 122, 0.85], [152, 122, 0.85],
         [60, 92, 0.85], [80, 92, 0.85], [62, 105, 0.85], [79, 106, 0.85],
         [160, 60, 0.85], [160, 80, 0.85], [160, 100, 0.85]]
      ),
      places: [
        { x: 31, z: 6.7, y: 11.5, t: "근린생활시설" },
        { x: 156, z: 12, y: 1.8, t: "공개공지" },
        { x: 124, z: 79, y: 2.2, t: "어린이놀이터" },
        { x: 70, z: 98, y: 1.8, t: "행복마당" },
        { x: 55, z: 36, y: 1.6, t: "할매마당" }
      ]
    };

    /* ---- bounds & lookups ---- */
    Object.keys(sites).forEach(function (k) {
      var s = sites[k], xs = [], zs = [], i, b, mf = 0;
      for (i = 0; i < s.site.length; i++) { xs.push(s.site[i][0]); zs.push(s.site[i][1]); }
      s.minX = Math.min.apply(null, xs); s.maxX = Math.max.apply(null, xs);
      s.minZ = Math.min.apply(null, zs); s.maxZ = Math.max.apply(null, zs);
      s.W = s.maxX - s.minX; s.D = s.maxZ - s.minZ;
      s.cx = (s.minX + s.maxX) / 2; s.cz = (s.minZ + s.maxZ) / 2;
      s.byId = {};
      for (i = 0; i < s.buildings.length; i++) {
        b = s.buildings[i];
        s.byId[b.id] = b;
        if (b.floors > mf) mf = b.floors;
      }
      s.hTop = mf * s.floorH;
    });
    return sites;
  }
  var SITES = buildSites();

  /* ---------------- 2D SVG fallback ---------------- */
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function showFallback(section, site, message) {
    var stage = section.querySelector(".sp3__stage");
    var loading = section.querySelector(".sp3__loading");
    var fb = section.querySelector(".sp3__fallback");
    if (loading) loading.hidden = true;
    if (!fb) return;
    var pad = 7, vb = [site.minX - pad, site.minZ - pad, site.W + pad * 2, site.D + pad * 2];
    var g = site.ground, out = [];
    out.push('<svg viewBox="' + vb.join(" ") + '" role="img" aria-label="' + esc(site.title) + ' 2D 단지 배치도" preserveAspectRatio="xMidYMid meet">');
    out.push('<polygon points="' + site.site.map(function (p) { return p[0] + "," + p[1]; }).join(" ") + '" fill="#1E332F" stroke="#C7A66A" stroke-width="0.8"/>');
    (g.lawns || []).forEach(function (l) { out.push('<rect x="' + (l.x - l.w / 2) + '" y="' + (l.z - l.d / 2) + '" width="' + l.w + '" height="' + l.d + '" rx="1.2" fill="' + (l.c === "B" ? "#345845" : "#2B4A3B") + '"/>'); });
    (g.plazas || []).forEach(function (p) { out.push('<rect x="' + (p.x - p.w / 2) + '" y="' + (p.z - p.d / 2) + '" width="' + p.w + '" height="' + p.d + '" rx="1.2" fill="' + (p.dark ? "#22303F" : "#B9AD95") + '"/>'); });
    (g.paths || []).forEach(function (p) { out.push('<rect x="' + (p.x - p.w / 2) + '" y="' + (p.z - p.d / 2) + '" width="' + p.w + '" height="' + p.d + '" fill="' + (p.track ? "#9A6A4B" : "#CFC3A8") + '" opacity="0.9"/>'); });
    (g.playgrounds || []).forEach(function (p) { out.push('<rect x="' + (p.x - p.w / 2) + '" y="' + (p.z - p.d / 2) + '" width="' + p.w + '" height="' + p.d + '" rx="1.5" fill="#C7A16A"/>'); });
    if (g.water) out.push('<ellipse cx="' + g.water.x + '" cy="' + g.water.z + '" rx="' + g.water.rx + '" ry="' + g.water.rz + '" fill="#2B6D7C" stroke="#D2C6AC" stroke-width="0.5"/>');
    (g.annex || []).forEach(function (a) { out.push('<rect x="' + (a.x - a.w / 2) + '" y="' + (a.z - a.d / 2) + '" width="' + a.w + '" height="' + a.d + '" rx="0.6" fill="#CFC2AA"/>'); });
    site.buildings.forEach(function (b) {
      b.boxes.forEach(function (bx) {
        out.push('<rect x="' + (-bx.w / 2) + '" y="' + (-bx.d / 2) + '" width="' + bx.w + '" height="' + bx.d + '" rx="0.7" transform="translate(' + bx.x + ',' + bx.z + ') rotate(' + bx.rot + ')" fill="#1B2E49" stroke="#D9BA83" stroke-width="0.45"/>');
      });
    });
    (g.entrances || []).forEach(function (e) { out.push('<circle cx="' + e.x + '" cy="' + e.z + '" r="1.7" fill="#F4E7CB" stroke="#B58E52" stroke-width="0.5"/>'); });
    site.buildings.forEach(function (b) {
      out.push('<text x="' + b.labelAt[0] + '" y="' + (b.labelAt[1] + 1.6) + '" text-anchor="middle" font-size="5" font-weight="800" fill="#F7F2E8" stroke="#0A1524" stroke-width="1.7" paint-order="stroke" font-family="Pretendard,sans-serif">' + esc(b.name) + '</text>');
    });
    out.push("</svg>");
    fb.innerHTML = '<p>' + esc(message || "이 기기에서는 3D 보기를 표시할 수 없어 2D 배치도로 대신 안내합니다.") + '</p>' + out.join("");
    fb.hidden = false;
    section.classList.add("is-fallback");
    var hintF = section.querySelector(".sp3__hint");
    if (hintF) { hintF.hidden = false; hintF.textContent = "현재 기기·환경에서는 2D 배치도로 안내합니다."; }
    var chipsF = section.querySelector(".sp3__chips");
    if (chipsF) chipsF.hidden = true;
    var resetF = section.querySelector(".sp3__reset");
    if (resetF) resetF.hidden = true;
    var views = section.querySelectorAll(".sp3__views button");
    for (var i = 0; i < views.length; i++) { views[i].disabled = true; views[i].classList.remove("is-on"); }
  }

  /* ---------------- 3D scene ---------------- */
  function initScene(section, site) {
    var stage = section.querySelector(".sp3__stage");
    var labelsEl = section.querySelector(".sp3__labels");
    var loading = section.querySelector(".sp3__loading");
    var THREE = window.THREE;

    /* WebGL guard */
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (e0) {
      showFallback(section, site);
      return;
    }
    if (!renderer.getContext()) { showFallback(section, site); return; }

    var w = stage.clientWidth || 340, h = stage.clientHeight || 340;
    var C = site.colors;

    /* 소프트웨어 렌더러(SwiftShader 등)면 그림자·고해상도 도트를 끄고 가볍게 */
    var LOW = false;
    try {
      var gctx = renderer.getContext();
      var dbgExt = gctx.getExtension("WEBGL_debug_renderer_info");
      var rname = dbgExt ? String(gctx.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL) || "") : "";
      LOW = /swiftshader|llvmpipe|software|basic render/i.test(rname);
    } catch (eLow) { LOW = false; }

    renderer.setPixelRatio(LOW ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = !LOW;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);
    var canvas = renderer.domElement;
    canvas.setAttribute("aria-label", site.title + " 3D 단지 배치도. 드래그로 회전하고 두 손가락이나 휠로 확대·축소할 수 있습니다.");
    canvas.setAttribute("tabindex", "-1");
    stage.insertBefore(canvas, stage.firstChild);
    canvas.addEventListener("webglcontextlost", function (ev) {
      ev.preventDefault();
      showFallback(section, site, "3D 그래픽을 표시할 수 없어 2D 배치도로 대신 안내합니다.");
    });

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(C.fog, 420, 1250);

    var camera = new THREE.PerspectiveCamera(38, w / h, 1, 3000);

    /* ---------- materials ---------- */
    function std(color, rough, metal, extra) {
      var p = { color: color, roughness: rough === undefined ? 0.92 : rough, metalness: metal || 0 };
      if (extra) for (var k in extra) p[k] = extra[k];
      return new THREE.MeshStandardMaterial(p);
    }
    var M = {
      lawnA: std(C.lawnA, 1, 0),
      lawnB: std(C.lawnB, 1, 0),
      path: std(C.path, 0.95, 0),
      plaza: std(C.plaza, 0.95, 0),
      darkPlaza: std(C.darkPlaza, 0.95, 0),
      water: std(C.water, 0.25, 0.35, { emissive: 0x0d2a33, emissiveIntensity: 0.5 }),
      rim: std(C.waterRim, 0.95, 0),
      sand: std(C.sand, 1, 0),
      road: std(C.road, 1, 0),
      roadLine: std(C.roadLine, 0.8, 0, { emissive: 0x6c5e3d, emissiveIntensity: 0.35 }),
      sidewalk: std(C.sidewalk, 1, 0),
      track: std(C.track, 0.95, 0),
      slabTop: std(C.slabTop, 1, 0),
      slabSide: std(C.slabSide, 1, 0),
      crown: std(C.crown, 0.42, 0.25, { emissive: 0x5c441f, emissiveIntensity: 0.5 }),
      roof: std(0x1B2D43, 0.85, 0.08),
      podium: std(C.podium, 0.9, 0.04, { emissive: 0x2b2418, emissiveIntensity: 0.18 }),
      podiumTop: std(C.podiumTop, 0.95, 0),
      trunk: std(C.trunk, 1, 0),
      leafA: std(C.leafA, 0.95, 0, { flatShading: true }),
      leafB: std(C.leafB, 0.95, 0, { flatShading: true }),
      context: std(0x101A28, 1, 0),
      contextTop: std(0x172539, 1, 0),
      ring: new THREE.MeshBasicMaterial({ color: C.ring, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    };

    /* ---------- lights ---------- */
    var hemi = new THREE.HemisphereLight(0xe0eafc, 0x243240, 0.68);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d8, 0.95);
    sun.position.set(site.cx - site.W * 0.85, site.hTop * 1.55 + 40, site.cz + site.D * 1.5);
    sun.target.position.set(site.cx, 0, site.cz);
    scene.add(sun); scene.add(sun.target);
    sun.castShadow = !LOW;
    var sm = Math.max(site.W, site.D) * 0.78;
    sun.shadow.camera.left = -sm; sun.shadow.camera.right = sm;
    sun.shadow.camera.top = sm; sun.shadow.camera.bottom = -sm;
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 900;
    sun.shadow.mapSize.width = LOW ? 512 : 1024;
    sun.shadow.mapSize.height = sun.shadow.mapSize.width;
    sun.shadow.bias = -0.0006;
    if ("normalBias" in sun.shadow) sun.shadow.normalBias = 0.03;
    var fill = new THREE.DirectionalLight(0x93b4dd, 0.26);
    fill.position.set(site.cx + site.W, site.hTop * 0.8, site.cz - site.D * 1.4);
    scene.add(fill);

    /* ---------- flat helpers ---------- */
    function flat(x, z, fw, fd, mat, y, receive) {
      var geo = new THREE.PlaneGeometry(fw, fd);
      var m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      if (receive !== false) m.receiveShadow = true;
      scene.add(m);
      return m;
    }
    function box(x, z, bw, bh, bd, mat, yBase, rotDeg, cast, receive) {
      var geo = new THREE.BoxGeometry(bw, bh, bd);
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, (yBase || 0) + bh / 2, z);
      if (rotDeg) m.rotation.y = -rotDeg * DEG;
      if (cast) m.castShadow = true;
      if (receive !== false) m.receiveShadow = true;
      scene.add(m);
      return m;
    }

    /* ---------- far ground ---------- */
    var far = new THREE.Mesh(new THREE.CircleGeometry(1000, 40), std(0x0b1522, 1, 0));
    far.rotation.x = -Math.PI / 2;
    far.position.set(site.cx, -0.5, site.cz);
    scene.add(far);

    /* ---------- road surroundings ---------- */
    var g = site.ground;
    (g.roads || []).forEach(function (r) { flat(r.x, r.z, r.w, r.d, M.road, -0.42, false); });
    (g.roadLines || []).forEach(function (r) { flat(r.x, r.z, r.w, r.d, M.roadLine, -0.40, false); });
    (g.sidewalks || []).forEach(function (r) { flat(r.x, r.z, r.w, r.d, M.sidewalk, -0.36, false); });
    if (g.roundabout) {
      var rb = g.roundabout;
      var disc = new THREE.Mesh(new THREE.CircleGeometry(rb.r, 40), M.road);
      disc.rotation.x = -Math.PI / 2; disc.position.set(rb.x, -0.41, rb.z); scene.add(disc);
      var isl = new THREE.Mesh(new THREE.CircleGeometry(rb.r * 0.46, 32), M.lawnA);
      isl.rotation.x = -Math.PI / 2; isl.position.set(rb.x, -0.39, rb.z); scene.add(isl);
      var rr = new THREE.Mesh(new THREE.RingGeometry(rb.r * 0.46 + 0.35, rb.r * 0.46 + 0.75, 40), M.rim);
      rr.rotation.x = -Math.PI / 2; rr.position.set(rb.x, -0.38, rb.z); scene.add(rr);
    }
    (g.context || []).forEach(function (c) {
      var m = box(c.x, c.z, c.w, c.h, c.d, M.context, 0, 0, false, false);
      var top = box(c.x, c.z, c.w + 0.4, 0.6, c.d + 0.4, M.contextTop, c.h, 0, false, false);
      m.receiveShadow = false;
      top.receiveShadow = false;
    });

    /* ---------- site slab ---------- */
    (function () {
      var pts = site.site, shape = new THREE.Shape(), area = 0, i;
      var sp = pts.map(function (p) { return [p[0], -p[1]]; });
      for (i = 0; i < sp.length; i++) {
        var a = sp[i], b = sp[(i + 1) % sp.length];
        area += a[0] * b[1] - b[0] * a[1];
      }
      if (area < 0) sp.reverse();
      for (i = 0; i < sp.length; i++) { if (i === 0) shape.moveTo(sp[i][0], sp[i][1]); else shape.lineTo(sp[i][0], sp[i][1]); }
      var geo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false, steps: 1 });
      geo.rotateX(-Math.PI / 2);
      var slab = new THREE.Mesh(geo, [M.slabTop, M.slabSide]);
      slab.position.y = -1.2;
      slab.receiveShadow = true;
      scene.add(slab);
      var linePts = pts.map(function (p) { return new THREE.Vector3(p[0], 0.16, p[1]); });
      var lg = new THREE.BufferGeometry().setFromPoints(linePts);
      var line = new THREE.LineLoop(lg, new THREE.LineBasicMaterial({ color: 0xC7A66A, transparent: true, opacity: 0.8 }));
      scene.add(line);
    })();

    /* ---------- ground features ---------- */
    (g.lawns || []).forEach(function (l) { flat(l.x, l.z, l.w, l.d, l.c === "B" ? M.lawnB : M.lawnA, 0.045); });
    (g.plazas || []).forEach(function (p) { flat(p.x, p.z, p.w, p.d, p.dark ? M.darkPlaza : M.plaza, 0.05); });
    (g.paths || []).forEach(function (p) { flat(p.x, p.z, p.w, p.d, p.track ? M.track : M.path, p.track ? 0.062 : 0.075); });
    (g.playgrounds || []).forEach(function (p) { flat(p.x, p.z, p.w, p.d, M.sand, 0.09); });
    if (g.water) {
      var wt = g.water;
      var rim = new THREE.Mesh(new THREE.CircleGeometry(1, 44), M.rim);
      rim.geometry.rotateX(-Math.PI / 2);
      rim.scale.set(wt.rx + 0.9, 1, wt.rz + 0.9); rim.position.set(wt.x, 0.092, wt.z);
      scene.add(rim);
      var wtr = new THREE.Mesh(new THREE.CircleGeometry(1, 44), M.water);
      wtr.geometry.rotateX(-Math.PI / 2);
      wtr.scale.set(wt.rx, 1, wt.rz); wtr.position.set(wt.x, 0.105, wt.z);
      wtr.receiveShadow = true;
      scene.add(wtr);
    }
    (g.driveways || []).forEach(function (d) { flat(d.x, d.z, d.w, d.d, M.road, 0.07); });
    (g.annex || []).forEach(function (a) {
      box(a.x, a.z, a.w, a.h, a.d, M.podium, 0, 0, true, true);
      box(a.x, a.z, a.w + 0.5, 0.45, a.d + 0.5, M.crown, a.h, 0, false, false);
    });
    if (site.podiums && site.podiums.length) {
      site.podiums.forEach(function (p) {
        var pg = new THREE.CylinderGeometry(p.r, p.r, p.h, 8, 1, false);
        var pm = new THREE.Mesh(pg, M.podium);
        pm.rotation.y = Math.PI / 8;
        pm.position.set(p.x, p.h / 2, p.z);
        pm.castShadow = true; pm.receiveShadow = true;
        scene.add(pm);
        var trim = new THREE.Mesh(new THREE.CylinderGeometry(p.r + 0.35, p.r + 0.35, 0.4, 8, 1, false), M.crown);
        trim.rotation.y = Math.PI / 8; trim.position.set(p.x, p.h + 0.2, p.z);
        scene.add(trim);
      });
    }

    /* playground play structure (작은 조합놀이대) */
    (g.playgrounds || []).forEach(function (p, idx) {
      var px = p.x + (idx ? -2 : 2.5), pz = p.z + 0.4;
      box(px, pz, 3.4, 2.1, 3.4, M.crown, 0.1, 0, true, false);
      box(px, pz, 3.9, 0.3, 3.9, M.podium, 2.2, 0, false, false);
      box(px + 3.6, pz + 1.2, 4.2, 0.28, 1.1, M.podium, 1.15, 22, true, false);
      box(px - 2.6, pz - 1.6, 0.5, 2.6, 0.5, M.podium, 0.1, 0, true, false);
      box(px - 2.6, pz - 1.6, 1.8, 0.25, 1.8, M.track, 2.7, 0, true, false);
    });

    /* ---------- entrances ---------- */
    (g.entrances || []).forEach(function (e) {
      var car = e.kind === "car" || e.kind === "car-emg";
      var half = car ? 3.1 : 1.55;
      var postMat = std(0xD9B97E, 0.4, 0.55, { emissive: 0x5a4320, emissiveIntensity: 0.55 });
      var offs = [-half, half];
      for (var i = 0; i < 2; i++) {
        var px = e.v ? e.x : e.x + offs[i];
        var pz = e.v ? e.z + offs[i] : e.z;
        box(px, pz, 0.55, car ? 2.3 : 2.6, 0.55, postMat, 0, 0, true, false);
      }
      if (e.v) flat(e.x, e.z, 1.2, car ? 6 : 3.2, M.rim, 0.13);
      else flat(e.x, e.z, car ? 6.2 : 3.2, 1.2, M.rim, 0.13);
    });

    /* ---------- trees (instanced) ---------- */
    (function () {
      var list = site.trees || [];
      if (!list.length) return;
      var dummy = new THREE.Object3D();
      var trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1, 6);
      var leafGeo = new THREE.IcosahedronGeometry(1, 0);
      var coneGeo = new THREE.ConeGeometry(1, 2.2, 7);
      var trunks = new THREE.InstancedMesh(trunkGeo, M.trunk, list.length);
      var roundIdx = [], coneIdx = [], i;
      for (i = 0; i < list.length; i++) { if (i % 3 === 0) coneIdx.push(i); else roundIdx.push(i); }
      var rounds = new THREE.InstancedMesh(leafGeo, M.leafA, roundIdx.length);
      var cones = new THREE.InstancedMesh(coneGeo, M.leafB, coneIdx.length);
      for (i = 0; i < list.length; i++) {
        var t = list[i];
        var sc = t[2] || 1;
        var jx = (rand(i, 1, t[0]) - 0.5) * 1.6;
        var jz = (rand(i, 2, t[1]) - 0.5) * 1.6;
        var x = t[0] + jx, z = t[1] + jz;
        dummy.position.set(x, 0.9 * sc, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sc, 1.7 * sc, sc);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
      }
      for (i = 0; i < roundIdx.length; i++) {
        var ti = roundIdx[i], tu = list[ti], s2 = (tu[2] || 1) * 1.18;
        dummy.position.set(tu[0] + (rand(ti, 1, tu[0]) - 0.5) * 1.6, 2.55 * (tu[2] || 1), tu[1] + (rand(ti, 2, tu[1]) - 0.5) * 1.6);
        dummy.rotation.set(0, rand(ti, 5, 2) * 3.1, 0);
        dummy.scale.set(s2, s2 * 0.92, s2);
        dummy.updateMatrix();
        rounds.setMatrixAt(i, dummy.matrix);
      }
      for (i = 0; i < coneIdx.length; i++) {
        var ci = coneIdx[i], tc = list[ci], s3 = tc[2] || 1;
        dummy.position.set(tc[0] + (rand(ci, 1, tc[0]) - 0.5) * 1.6, 2.9 * s3, tc[1] + (rand(ci, 2, tc[1]) - 0.5) * 1.6);
        dummy.rotation.set(0, rand(ci, 6, 1) * 3.1, 0);
        dummy.scale.set(s3 * 1.05, s3 * 1.25, s3 * 1.05);
        dummy.updateMatrix();
        cones.setMatrixAt(i, dummy.matrix);
      }
      trunks.instanceMatrix.needsUpdate = true;
      rounds.instanceMatrix.needsUpdate = true;
      cones.instanceMatrix.needsUpdate = true;
      rounds.castShadow = true; cones.castShadow = true;
      scene.add(trunks); scene.add(rounds); scene.add(cones);
    })();

    /* ---------- facade textures ---------- */
    function makeFacade(floors, seed) {
      var cols = 14, fh = 8, cw = cols * 12, ch = floors * fh;
      var cv = document.createElement("canvas");
      cv.width = cw; cv.height = ch;
      var ctx = cv.getContext("2d");
      ctx.fillStyle = "#1B3150";
      ctx.fillRect(0, 0, cw, ch);
      var f, b;
      for (f = 0; f < floors; f++) {
        var y0 = ch - (f + 1) * fh;
        for (b = 0; b < cols; b++) {
          var r = rand(seed + f * 3.1, b * 1.7, floors);
          var wx = b * 12 + 1.4, ww = 9.2, wy = y0 + 1.3, wh = fh - 3.7;
          if (r < 0.17) {
            ctx.globalAlpha = 0.55 + 0.45 * rand(seed + 9, f, b);
            ctx.fillStyle = r < 0.045 ? "#F6DBAB" : "#E3C28B";
          } else {
            ctx.globalAlpha = 1;
            ctx.fillStyle = r < 0.52 ? "#2A476E" : "#213A5C";
          }
          ctx.fillRect(wx, wy, ww, wh);
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#0E1B2E";
          ctx.fillRect(b * 12 - 0.8, y0, 1.7, fh);
        }
        ctx.fillStyle = "#101E33";
        ctx.fillRect(0, y0 + fh - 2.1, cw, 2.1);
        /* 10층 단위 얇은 샴페인 라인 */
        if ((f + 1) % 10 === 0) {
          ctx.fillStyle = "rgba(214,184,132,.5)";
          ctx.fillRect(0, y0 + fh - 2.6, cw, 0.8);
        }
      }
      ctx.fillStyle = "rgba(228,200,150,.6)";
      ctx.fillRect(0, 0, 1.6, ch);
      ctx.fillRect(cw - 1.6, 0, 1.6, ch);
      var tex = new THREE.CanvasTexture(cv);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);
      return tex;
    }

    /* ---------- buildings ---------- */
    var pickables = [];
    var bldState = {};
    site.buildings.forEach(function (b, bi) {
      var bh = b.floors * site.floorH;
      var baseTex = makeFacade(b.floors, parseInt(b.id, 10) + bi * 7);
      var mats = [];
      var group = new THREE.Group();
      b.boxes.forEach(function (bx, idx) {
        var tex = baseTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(Math.max(1, Math.round(bx.w / 4.0)), 1);
        var mat = new THREE.MeshStandardMaterial({
          map: tex, roughness: 0.45, metalness: 0.12,
          emissiveMap: tex, emissive: 0x8a6c42, emissiveIntensity: 0.6
        });
        mats.push(mat);
        var mesh = new THREE.Mesh(new THREE.BoxGeometry(bx.w, bh, bx.d), mat);
        mesh.position.set(bx.x, bh / 2, bx.z);
        mesh.rotation.y = -bx.rot * DEG;
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.userData.b = b.id;
        group.add(mesh);
        pickables.push(mesh);
        /* crown: 샴페인 골드 파라펫 + 안쪽 어두운 옥상 */
        var tall = (b.crown === "tall" && bx.rot === 0);
        var chh = tall ? 4.2 : 1.8;
        var crown = new THREE.Mesh(new THREE.BoxGeometry(bx.w + 0.8, chh, bx.d + 0.8), M.crown);
        crown.position.set(bx.x, bh + chh / 2, bx.z);
        crown.rotation.y = -bx.rot * DEG;
        crown.castShadow = true;
        group.add(crown);
        var roof = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1.5, bx.w - 1.6), 0.3, Math.max(1.5, bx.d - 1.6)), M.roof);
        roof.position.set(bx.x, bh + chh + 0.06, bx.z);
        roof.rotation.y = -bx.rot * DEG;
        group.add(roof);
      });
      scene.add(group);
      /* selection ring */
      var rmax = 0;
      b.boxes.forEach(function (bx) {
        var cs = Math.cos(bx.rot * DEG), sn = Math.sin(bx.rot * DEG);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
          var lx = s[0] * bx.w / 2, lz = s[1] * bx.d / 2;
          var wx = bx.x + lx * cs - lz * sn;
          var wz = bx.z + lx * sn + lz * cs;
          var dd = Math.sqrt(Math.pow(wx - b.labelAt[0], 2) + Math.pow(wz - b.labelAt[1], 2));
          if (dd > rmax) rmax = dd;
        });
      });
      var rg = new THREE.RingGeometry(rmax + 1.2, rmax + 2.3, 56);
      rg.rotateX(-Math.PI / 2);
      var ring = new THREE.Mesh(rg, M.ring);
      ring.position.set(b.labelAt[0], 0.28, b.labelAt[1]);
      ring.visible = false;
      scene.add(ring);
      bldState[b.id] = { b: b, mats: mats, ring: ring };
    });

    /* ---------- ground place labels (desktop only) & building labels ---------- */
    var labels = [];
    function makeLabel(cls, text, extra) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = cls;
      el.innerHTML = text;
      if (extra) el.setAttribute("aria-label", extra);
      labelsEl.appendChild(el);
      return el;
    }
    site.buildings.forEach(function (b) {
      var el = makeLabel("sp3__label", "<b>" + esc(b.name) + "</b><span>" + esc(b.tag) + "</span>", b.name + " 정보 보기");
      el.setAttribute("data-bld", b.id);
      el.addEventListener("click", function (ev) { ev.stopPropagation(); selectBuilding(b.id); });
      labels.push({ el: el, x: b.labelAt[0], y: b.floors * site.floorH + (b.crown === "tall" ? 7.8 : 4.8), z: b.labelAt[1], isBld: true });
    });
    (site.places || []).forEach(function (p) {
      var el = document.createElement("div");
      el.className = "sp3__plabel";
      el.textContent = p.t;
      labelsEl.appendChild(el);
      labels.push({ el: el, x: p.x, y: p.y || 2, z: p.z });
    });

    /* ---------- chips & info card ---------- */
    var chipsEl = section.querySelector(".sp3__chips");
    var hintEl = section.querySelector(".sp3__hint");
    var cardEl = section.querySelector(".sp3__card");
    var chips = {};
    site.buildings.forEach(function (b) {
      var c = document.createElement("button");
      c.type = "button"; c.className = "sp3__chip"; c.textContent = b.name;
      c.setAttribute("data-sp3-bld", b.id);
      c.addEventListener("click", function () {
        if (selected === b.id) selectBuilding(null); else selectBuilding(b.id);
      });
      chipsEl.appendChild(c);
      chips[b.id] = c;
    });
    function renderCard(b) {
      cardEl.innerHTML = "";
      var hd = document.createElement("div"); hd.className = "sp3__cardhd";
      var nm = document.createElement("b"); nm.textContent = b.name; hd.appendChild(nm);
      var sb = document.createElement("span"); sb.textContent = b.info.sub; hd.appendChild(sb);
      cardEl.appendChild(hd);
      var dl = document.createElement("dl"); dl.className = "sp3__carddl";
      b.info.rows.forEach(function (r) {
        var dt = document.createElement("dt"); dt.textContent = r[0];
        var dd = document.createElement("dd"); dd.textContent = r[1];
        dl.appendChild(dt); dl.appendChild(dd);
      });
      cardEl.appendChild(dl);
      var fine = document.createElement("p"); fine.className = "sp3__hint";
      fine.style.marginTop = "7px";
      fine.textContent = "※ 동별 층수·타입·시설 위치는 공개 단지배치도·동호수배치도 기준입니다.";
      cardEl.appendChild(fine);
      cardEl.hidden = false; hintEl.hidden = true;
    }
    var selected = null;
    function selectBuilding(id) {
      if (id && !bldState[id]) id = null;
      selected = id || null;
      needsRender = true;
      site.buildings.forEach(function (b) {
        var st = bldState[b.id], on = b.id === selected;
        st.ring.visible = on;
        st.mats.forEach(function (m) {
          m.emissive.setHex(on ? 0xd6a45a : 0x8a6c42);
          m.emissiveIntensity = on ? 0.95 : 0.6;
        });
        chips[b.id].classList.toggle("is-on", on);
        chips[b.id].setAttribute("aria-pressed", on ? "true" : "false");
      });
      var lbEls = labelsEl.querySelectorAll(".sp3__label");
      for (var i = 0; i < lbEls.length; i++) lbEls[i].classList.toggle("is-on", lbEls[i].getAttribute("data-bld") === selected);
      if (selected) { renderCard(site.byId[selected]); } else { cardEl.hidden = true; hintEl.hidden = false; }
    }

    /* ---------- controls / views ---------- */
    var controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.58;
    controls.zoomSpeed = 0.82;
    controls.minPolarAngle = 0.02;
    controls.maxPolarAngle = Math.PI * 0.492;

    var W = site.W, D = site.D, cx = site.cx, cz = site.cz, hTop = site.hTop;
    var aspect = w / h;
    var poses = null, birdDist = 400;

    function fitDist(R, f) {
      var vf = camera.fov * DEG / 2;
      var hf = Math.atan(Math.tan(vf) * aspect);
      return R * f / Math.sin(Math.min(vf, hf));
    }
    function computePoses() {
      aspect = w / h;
      var rr = Math.sqrt(Math.pow(W * 0.5, 2) + Math.pow(D * 0.5, 2) + Math.pow(hTop * 0.56, 2));
      var rt = Math.sqrt(Math.pow(W * 0.5, 2) + Math.pow(D * 0.5, 2)) * 1.04;
      var bT = [cx, hTop * 0.42, cz];
      var bD = norm3(site.birdDir || [-0.34, 0.6, 1]);
      var bDist = fitDist(rr, 0.92);
      var fT = [cx, hTop * 0.46, cz];
      var fD = norm3(site.frontDir || [0, 0.2, 1]);
      var tT = [cx, 0, cz];
      var tD = norm3([0, 1, 0.055]);
      /* 상단 평면: 타워 옥상(가장 가까운 면)까지 화면 안에 들어오도록 거리 보정 */
      var td0 = fitDist(rt, 1.0);
      var td1 = hTop + fitDist(rt, 0.94);
      var topDist = Math.max(td0, td1) * 1.03;
      poses = {
        bird: { tgt: bT, pos: addScaled(bT, bD, bDist) },
        front: { tgt: fT, pos: addScaled(fT, fD, fitDist(rr, 0.98)) },
        top: { tgt: tT, pos: addScaled(tT, tD, topDist) }
      };
      birdDist = bDist;
      controls.minDistance = bDist * 0.28;
      controls.maxDistance = bDist * 1.75;
    }
    computePoses();
    scene.fog.near = birdDist * 1.15;
    scene.fog.far = birdDist * 3.2;

    camera.position.set(poses.bird.pos[0], poses.bird.pos[1], poses.bird.pos[2]);
    controls.target.set(poses.bird.tgt[0], poses.bird.tgt[1], poses.bird.tgt[2]);
    controls.update();

    var currentView = "bird";
    var viewBtns = Array.prototype.slice.call(section.querySelectorAll("[data-sp3-view]"));
    function markView(name) {
      currentView = name;
      viewBtns.forEach(function (btn) { btn.classList.toggle("is-on", btn.getAttribute("data-sp3-view") === name); });
    }
    var anim = null;
    var needsRender = true;
    function flyTo(name) {
      var p = poses[name];
      if (!p) return;
      anim = {
        t0: performance.now(), dur: 880,
        p0: camera.position.clone(), p1: new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2]),
        g0: controls.target.clone(), g1: new THREE.Vector3(p.tgt[0], p.tgt[1], p.tgt[2]),
        name: name
      };
    }
    function setView(name, instant) {
      if (!poses[name]) name = "bird";
      markView(name);
      if (instant) {
        anim = null;
        var p = poses[name];
        camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
        controls.target.set(p.tgt[0], p.tgt[1], p.tgt[2]);
        controls.update();
        needsRender = true;
      } else {
        flyTo(name);
      }
    }
    viewBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-sp3-view");
        if (name === currentView && !anim) {
          /* 같은 시점을 다시 누르면 정위치로 */
          setView(name, false);
        } else {
          setView(name, false);
        }
      });
    });
    var resetBtn = section.querySelector(".sp3__reset");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      selectBuilding(null);
      setView("bird", false);
    });

    controls.addEventListener("start", function () { anim = null; needsRender = true; });
    controls.addEventListener("change", function () { needsRender = true; });

    /* ---------- pick (tap) ---------- */
    var ray = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    var down = null;
    canvas.addEventListener("pointerdown", function (e) {
      down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
    });
    canvas.addEventListener("pointerup", function (e) {
      if (!down || e.pointerId !== down.id) { down = null; return; }
      var dx = e.clientX - down.x, dy = e.clientY - down.y, dt = Date.now() - down.t;
      down = null;
      if (Math.sqrt(dx * dx + dy * dy) > 7 || dt > 450) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ndc, camera);
      var hits = ray.intersectObjects(pickables, false);
      if (hits.length) {
        selectBuilding(hits[0].object.userData.b);
      }
    });
    canvas.addEventListener("pointercancel", function () { down = null; });

    /* ---------- frame loop ---------- */
    var compassEl = section.querySelector(".sp3__cmpp");
    var v3 = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3();
    var onScreen = false;
    if ("IntersectionObserver" in window) {
      try {
        new IntersectionObserver(function (es) {
          var v = es[0].isIntersecting;
          if (v && !onScreen) needsRender = true;
          onScreen = v;
        }, { threshold: 0.01 }).observe(stage);
      } catch (eI) { onScreen = true; }
    } else {
      onScreen = true;
    }
    function stepAnim(now) {
      if (!anim) return false;
      var t = Math.min(1, (now - anim.t0) / anim.dur);
      var k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(anim.p0, anim.p1, k);
      controls.target.lerpVectors(anim.g0, anim.g1, k);
      if (t >= 1) anim = null;
      return true;
    }
    function updateLabels() {
      var bl = [], i, lb, vis;
      for (i = 0; i < labels.length; i++) {
        lb = labels[i];
        v3.set(lb.x, lb.y, lb.z).project(camera);
        vis = v3.z > -1 && v3.z < 1 && v3.x > -1.2 && v3.x < 1.2 && v3.y > -1.3 && v3.y < 1.2;
        if (!vis) { if (!lb.hidden) { lb.el.classList.add("is-hidden"); lb.hidden = true; } continue; }
        if (lb.hidden) { lb.el.classList.remove("is-hidden"); lb.hidden = false; }
        lb.px = (v3.x * 0.5 + 0.5) * w;
        lb.py = (-v3.y * 0.5 + 0.5) * h;
        if (lb.isBld) bl.push(lb);
        else lb.el.style.transform = "translate3d(" + lb.px.toFixed(1) + "px," + lb.py.toFixed(1) + "px,0) translate(-50%,-100%)";
      }
      /* 동 번호 라벨 겹침 방지: 왼쪽부터 배치하며 겹치면 위로 살짝 올림 */
      bl.sort(function (a, b2) { return a.px - b2.px; });
      var placed = [];
      for (i = 0; i < bl.length; i++) {
        lb = bl[i];
        if (!lb.el._w) { lb.el._w = lb.el.offsetWidth || 52; lb.el._h = lb.el.offsetHeight || 20; }
        var lw = lb.el._w, lh = lb.el._h;
        var rx0 = lb.px - lw / 2, rx1 = lb.px + lw / 2, ry1 = lb.py, ry0 = lb.py - lh;
        var guard = 0, j, hit, q;
        while (guard < 4) {
          hit = false;
          for (j = 0; j < placed.length; j++) {
            q = placed[j];
            if (rx0 < q[1] + 2 && rx1 > q[0] - 2 && ry1 > q[2] + 1 && ry0 < q[3] - 1) { hit = true; break; }
          }
          if (!hit) break;
          ry1 -= lh + 3; ry0 = ry1 - lh; guard++;
        }
        placed.push([rx0, rx1, ry0, ry1]);
        lb.el.style.transform = "translate3d(" + lb.px.toFixed(1) + "px," + ry1.toFixed(1) + "px,0) translate(-50%,-100%)";
      }
    }
    function updateCompass() {
      if (!compassEl) return;
      c1.set(controls.target.x, 0, controls.target.z).project(camera);
      c2.set(controls.target.x, 0, controls.target.z - 20).project(camera);
      var sx = (c2.x - c1.x) * w * 0.5, sy = -(c2.y - c1.y) * h * 0.5;
      var ang = Math.atan2(sx, -sy) * 180 / Math.PI;
      compassEl.style.transform = "rotate(" + ang.toFixed(1) + "deg)";
    }
    function pulse(now) {
      if (!selected) return;
      var r = bldState[selected].ring;
      var s = 1 + 0.018 * Math.sin(now / 360);
      r.scale.set(s, 1, s);
      r.material.opacity = 0.72 + 0.2 * Math.sin(now / 360);
    }
    function resize() {
      var nw = stage.clientWidth, nh = stage.clientHeight;
      if (!nw || !nh) return;
      if (nw === w && nh === h) return;
      w = nw; h = nh;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      needsRender = true;
    }
    if (window.ResizeObserver) {
      try { new ResizeObserver(resize).observe(stage); } catch (eR) { window.addEventListener("resize", resize); }
    } else {
      window.addEventListener("resize", resize);
    }

    var rafId = 0;
    function loop(now) {
      rafId = requestAnimationFrame(loop);
      if (!onScreen) return;
      var moved = stepAnim(now);
      var ctl = controls.update();
      if (selected && !LOW) { pulse(now); needsRender = true; }
      if (moved || ctl || needsRender) {
        needsRender = false;
        renderer.render(scene, camera);
        updateLabels();
        updateCompass();
      }
    }
    if (loading) loading.hidden = true;
    needsRender = true;
    requestAnimationFrame(loop);
  }

  /* ---------------- loader ----------------
     vendor/(same-origin) → jsDelivr → unpkg 순서로 시도, 모두 실패하면 2D 폴백 */
  function appendScript(src) {
    var s = document.createElement("script");
    s.src = src; s.async = false;
    document.head.appendChild(s);
  }
  function waitFor(test, ms, ok, fail) {
    var t0 = Date.now();
    (function poll() {
      if (test()) return ok();
      if (Date.now() - t0 >= ms) return fail();
      setTimeout(poll, 140);
    })();
  }
  function loadThree(done, fail) {
    function okAll() { return !!(window.THREE && window.THREE.OrbitControls); }
    if (okAll()) { done(); return; }
    var three = [], orbit = [];
    if (SCRIPT_BASE) {
      three.push([SCRIPT_BASE + "vendor/three.min.js", 30000]);
      orbit.push([SCRIPT_BASE + "vendor/OrbitControls.js", 20000]);
    }
    three.push([CDN_SETS[0][0], 18000], [CDN_SETS[1][0], 18000]);
    orbit.push([CDN_SETS[0][1], 12000], [CDN_SETS[1][1], 12000]);
    function loadOrbit(i) {
      if (okAll()) { done(); return; }
      if (i >= orbit.length) { fail(); return; }
      appendScript(orbit[i][0]);
      waitFor(function () { return !!(window.THREE && window.THREE.OrbitControls); }, orbit[i][1], done,
        function () { loadOrbit(i + 1); });
    }
    function loadCore(i) {
      if (window.THREE) { loadOrbit(0); return; }
      if (i >= three.length) { fail(); return; }
      appendScript(three[i][0]);
      waitFor(function () { return !!window.THREE; }, three[i][1],
        function () { loadOrbit(0); }, function () { loadCore(i + 1); });
    }
    loadCore(0);
  }
  function startSection(section) {
    if (section.getAttribute("data-sp3-started")) return;
    section.setAttribute("data-sp3-started", "1");
    var key = section.getAttribute("data-site");
    var site = SITES[key];
    if (!site) return;
    if (/[?&]sp3=2d(&|$)/.test(location.search)) {
      showFallback(section, site, "2D 배치도로 표시 중입니다. 3D 보기는 기본 주소에서 열립니다.");
      return;
    }
    loadThree(function () {
      try { initScene(section, site); }
      catch (e) { showFallback(section, site, "3D 보기를 준비하는 중 문제가 생겨 2D 배치도로 안내합니다."); }
    }, function () {
      showFallback(section, site, "3D 그래픽을 불러오지 못해 2D 배치도로 대신 안내합니다.");
    });
  }
  function boot() {
    var secs = document.querySelectorAll(".sp3[data-site]");
    for (var i = 0; i < secs.length; i++) (function (sec) {
      if (!("IntersectionObserver" in window)) { startSection(sec); return; }
      var io = new IntersectionObserver(function (es) {
        for (var j = 0; j < es.length; j++) {
          if (es[j].isIntersecting) { io.disconnect(); startSection(sec); return; }
        }
      }, { rootMargin: "400px 0px" });
      io.observe(sec);
    })(secs[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
