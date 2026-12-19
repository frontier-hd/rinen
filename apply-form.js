// 理念経営研究会 申込フォーム（フェーズ2・準備物）
// 切替当日に index.html の申込セクション（SmoothContact iframe）と差し替えて使う。
// 送信先: 理念経営研究会 申込受付 GAS ウェブアプリ（doPost で受付キューへ追記）
var RINEN_APPLY_CONFIG = {
  // ★ GAS ウェブアプリ URL（デプロイ差し替え時はここだけ変更）
  gasUrl: "https://script.google.com/macros/s/AKfycbzZPE5eAHXXFxe56rhKUWPKoJUJUtRDW_m7p1Sh9jTTpR_KnZtDNJdTIzALW1y5QcBi/exec",
  // 参加希望回の選択肢を作る schedule.json（同一サイト内の相対パス）
  scheduleUrl: "schedule.json",
  scheduleFallbackUrl: "https://frontier-hd.github.io/rinen/schedule.json"
};

(function () {
  var form = document.getElementById("rinenApplyForm");
  if (!form) return;
  var select = form.querySelector("[name=sessionId]");
  var statusEl = document.getElementById("rinenApplyStatus");
  var submitBtn = form.querySelector("button[type=submit]");

  var fillSessions = function (items) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var future = (items || []).filter(function (ev) {
      return new Date(ev.date + "T00:00:00+09:00") >= today;
    });
    if (!future.length) {
      select.innerHTML = '<option value="">現在受付中の回はありません</option>';
      submitBtn.disabled = true;
      return;
    }
    select.innerHTML = future.map(function (ev) {
      var label = (ev.kai || "") + " " + (ev.dateLabel || ev.date) + " " +
        (ev.start || "") + "〜" + (ev.end || "");
      // 値には SF の開催回レコードIDが必要。schedule.json には ID が無いため、
      // 切替時に GAS 側で ID 解決できるよう date を data 属性に持たせ、
      // ID は sessionsByDate 経由で付与する（下記 loadSessions 参照）。
      return '<option value="' + ev.date + '" data-kai="' + (ev.kai || "") + '">' + label + "</option>";
    }).join("");
  };

  // schedule.json には SF レコードIDが含まれないため、開催回IDは
  // GAS の doGet（?sessions=1）から取得するのが本式。取得できない場合は
  // 日付ベースで送信し、GAS 側で日程管理SSと突き合わせて ID を解決する。
  var load = function (url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  };
  load(RINEN_APPLY_CONFIG.scheduleUrl)
    .then(function (d) { fillSessions(d.sessions); })
    .catch(function () {
      load(RINEN_APPLY_CONFIG.scheduleFallbackUrl)
        .then(function (d) { fillSessions(d.sessions); })
        .catch(function () { /* 静的な選択肢（HTML側の初期値）を残す */ });
    });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.website.value) return; // ハニーポット
    var opt = select.options[select.selectedIndex];
    var payload = {
      sessionDate: select.value,
      sessionLabel: opt ? (opt.getAttribute("data-kai") || "") + " " + opt.textContent : "",
      company: form.company.value.trim(),
      name: form.name.value.trim(),
      title: form.title.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      count: Number(form.count.value),
      note: form.note.value.trim(),
      agree: form.agree.checked ? "yes" : ""
    };
    submitBtn.disabled = true;
    statusEl.textContent = "送信中です…";
    // GAS ウェブアプリへの POST は CORS プリフライトを避けるため text/plain で送る
    fetch(RINEN_APPLY_CONFIG.gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok) {
          form.reset();
          statusEl.textContent = "お申し込みを受け付けました。確認メールをお送りしますので、しばらくお待ちください。";
        } else {
          statusEl.textContent = "送信できませんでした。入力内容をご確認のうえ、もう一度お試しください。";
          submitBtn.disabled = false;
        }
      })
      .catch(function () {
        statusEl.textContent = "送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。";
        submitBtn.disabled = false;
      });
  });
})();
