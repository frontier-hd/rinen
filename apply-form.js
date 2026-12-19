// 理念経営研究会 申込フォーム（フェーズ2）
// 送信先: 理念経営研究会 申込受付 GAS ウェブアプリ（doPost で受付キューへ追記）
// 参加希望回は複数選択可（2026-12-19）: チェックした開催回を sessionDates /
// sessionLabels の配列で送り、GAS 側が開催回ごとにキューへ1行ずつ追記する。
// 特別選択肢（2026-12-19追加）: 「これ以降の会の案内を希望する」「質問・問い合わせ等」は
// specialOptions（"guide" / "inquiry"）の配列で送る。特別選択肢のみの送信も可。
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
  var listEl = document.getElementById("raf-sessionList");
  var statusEl = document.getElementById("rinenApplyStatus");
  var submitBtn = form.querySelector("button[type=submit]");
  var labelsByDate = {}; // date -> 表示ラベル（送信時の sessionLabels 用）

  var fillSessions = function (items) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var future = (items || []).filter(function (ev) {
      return new Date(ev.date + "T00:00:00+09:00") >= today;
    });
    if (!future.length) {
      // 開催回が無くても特別選択肢（案内希望・問い合わせ）は送信できるため、送信は無効化しない
      listEl.innerHTML = '<p class="raf-session-loading">現在受付中の回はありません</p>';
      return;
    }
    labelsByDate = {};
    listEl.innerHTML = future.map(function (ev) {
      var label = (ev.kai || "") + " " + (ev.dateLabel || ev.date) + " " +
        (ev.start || "") + "〜" + (ev.end || "");
      labelsByDate[ev.date] = label;
      return '<label class="raf-session-item"><input type="checkbox" name="sessionDates" value="' +
        ev.date + '"><span>' + label + "</span></label>";
    }).join("");
  };

  // schedule.json には SF レコードIDが含まれないため、開催回は日付で送信し、
  // GAS 側で日程管理SSと突き合わせて SF レコードIDを解決する。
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
        .catch(function () { /* 静的な表示（HTML側の初期値）を残す */ });
    });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.website.value) return; // ハニーポット
    var checked = Array.prototype.slice.call(
      form.querySelectorAll("input[name=sessionDates]:checked"));
    var specials = Array.prototype.slice.call(
      form.querySelectorAll("input[name=specialOptions]:checked"));
    if (!checked.length && !specials.length) {
      statusEl.textContent = "参加希望回、または「これ以降の会の案内を希望する」「質問・問い合わせ等」から1つ以上選択してください。";
      return;
    }
    var payload = {
      sessionDates: checked.map(function (c) { return c.value; }),
      sessionLabels: checked.map(function (c) { return labelsByDate[c.value] || ""; }),
      specialOptions: specials.map(function (c) { return c.value; }),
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
        } else if (res && res.error === "duplicate_window") {
          statusEl.textContent = "同じ開催回へのお申し込みが短時間に重なっています。しばらく時間をおいてからお試しください。";
          submitBtn.disabled = false;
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
