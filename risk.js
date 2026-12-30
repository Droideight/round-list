// 依生命徵象算危險分級建議。分數表與規則照抄查房鵝書籤 riskNum（兒科 Bedside PEWS 四項、成人 NEWS2 五項，不含意識與用氧），兩邊要改就一起改
// WARD_RISK(v, age)：v 為 { HR, RR, SBP, SpO2, BT }，缺的不給；age 為歲數，不明為 null。回傳 { lv, why }
self.WARD_RISK = (function () {
  // Bedside PEWS(Parshuram 2009 表 1):各年齡層 [1 分, 2 分, 4 分] 的 [上限(>=), 下限(<=)];g/l 為嚴格不等號的例外
  var PEWS_T = {
    HR: [[[150, 110], [180, 90], [190, 80]], [[150, 100], [170, 80], [180, 70]], [[120, 90], [150, 70], [170, 60]], [[110, 70], [130, 60], [150.0001, 50]], [[100, 60], [120, 49.9999], [140, 40]]],
    SBP: [[[80, 60], [100, 50], [130, 45]], [[100, 80], [120, 70], [150, 60]], [[110, 90], [125, 75], [160, 65]], [[120, 90], [140, 80], [170, 70]], [[130, 100], [150, 85], [190, 75]]],
    RR: [[[61, 29], [81, 19], [91, 15]], [[51, 24], [71, 19], [81, 15]], [[41, 19], [61, 15], [71, 12]], [[31, 19], [41, 14], [51, 10]], [[17, 11], [23, 10], [30, 9]]]
  };
  function pewsBand(a) { return a < 0.25 ? 0 : a < 1 ? 1 : a < 4 ? 2 : a < 12 ? 3 : 4; }
  function score(v, age) {
    var core = ["HR", "RR", "SBP", "SpO2"].filter(function (k) { return v[k] != null; }).length;
    if (age == null) return { lv: "-", why: "年齡不明" };
    if (core < 3) return { lv: "-", why: "清單時間前 24 小時內的生命徵象不足 3 項" };
    var P = {}, tot = 0, lv, nm, a1 = false;
    if (age < 18) {
      nm = "PEWS"; var b = pewsBand(age);
      ["HR", "SBP", "RR"].forEach(function (k) {
        if (v[k] == null) return; var x = v[k], p = 0;
        PEWS_T[k][b].forEach(function (c, j) { if (x >= c[0] || x <= c[1]) p = [1, 2, 4][j]; });
        P[k] = p;
      });
      if (v.SpO2 != null) P.SpO2 = v.SpO2 > 94 ? 0 : v.SpO2 >= 91 ? 1 : 2;
      Object.keys(P).forEach(function (k) { tot += P[k]; });
      var n4 = Object.keys(P).filter(function (k) { return P[k] === 4; }).length, n2 = Object.keys(P).filter(function (k) { return P[k] >= 2; }).length;
      a1 = n4 >= 3;
      lv = a1 ? "A1" : (tot >= 8 || n4) ? "A2" : (tot >= 4 || n2) ? "B" : "C";
    } else {
      nm = "NEWS2";
      if (v.RR != null) P.RR = v.RR <= 8 || v.RR >= 25 ? 3 : v.RR >= 21 ? 2 : v.RR <= 11 ? 1 : 0;
      if (v.SpO2 != null) P.SpO2 = v.SpO2 <= 91 ? 3 : v.SpO2 <= 93 ? 2 : v.SpO2 <= 95 ? 1 : 0;
      if (v.SBP != null) P.SBP = v.SBP <= 90 || v.SBP >= 220 ? 3 : v.SBP <= 100 ? 2 : v.SBP <= 110 ? 1 : 0;
      if (v.HR != null) P.HR = v.HR <= 40 || v.HR >= 131 ? 3 : v.HR >= 111 ? 2 : v.HR <= 50 || v.HR >= 91 ? 1 : 0;
      if (v.BT != null) P.BT = v.BT <= 35 ? 3 : v.BT >= 39.1 ? 2 : v.BT <= 36 || v.BT >= 38.1 ? 1 : 0;
      Object.keys(P).forEach(function (k) { tot += P[k]; });
      a1 = (v.HR != null && (v.HR < 40 || v.HR > 140)) || (v.RR != null && (v.RR < 8 || v.RR > 30));
      var n3 = Object.keys(P).some(function (k) { return P[k] === 3; });
      lv = a1 ? "A1" : tot >= 7 ? "A2" : (tot >= 5 || n3) ? "B" : "C";
    }
    var hit = Object.keys(P).filter(function (k) { return P[k] > 0; }).sort(function (x, y) { return P[y] - P[x]; }).slice(0, 3)
      .map(function (k) { return k + " " + v[k]; });
    return { lv: lv, why: nm + " " + tot + " 分" + (hit.length ? "（" + hit.join("、") + "）" : "") };
  }
  return score;
})();
