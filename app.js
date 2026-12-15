/* Paguo's wedding 管理機能
   保存キー: paguo-wedding-v1（形式は今後変えない。項目追加のみ可）
   データはこのブラウザの localStorage のみに保存され、サーバーへ送信されない。 */
(function () {
  'use strict';
  var KEY = 'paguo-wedding-v1';
  function blank() {
    return { v: 1, guests: [], checklist: {}, seating: [], timeline: [], hearing: {}, colors: { cloth: '#f7f1e6', napkin: '#a9716a', flower: '#d98a9e', chair: '#ffffff', ribbon: '#c9a227' } };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var d = JSON.parse(raw);
      var b = blank();
      for (var k in b) if (d[k] === undefined) d[k] = b[k];
      return d;
    } catch (e) { return blank(); }
  }
  function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  window.WeddingStore = { KEY: KEY, load: load, save: save, esc: esc, uid: uid, blank: blank };

  /* ---------- 招待者 ---------- */
  var gRoot = document.getElementById('guests-app');
  if (gRoot) {
    var data = load();
    var editId = null;
    var FIELDS = [
      ['name', '名前', 'text'], ['kana', 'ふりがな', 'text'],
      ['side', '区分（新郎側/新婦側/共通）', 'text'], ['relation', '続柄・関係', 'text'],
      ['rsvp', '出欠（出席/欠席/未定/未回答）', 'text'], ['party', '同伴人数', 'number'],
      ['gift', '引出物', 'text'], ['table', '配席テーブル', 'text'],
      ['meal', '食事の配慮', 'text'], ['note', 'メモ', 'text']
    ];
    function render() {
      var counts = { total: data.guests.length, yes: 0, no: 0, pending: 0, party: 0 };
      data.guests.forEach(function (g) {
        if (g.rsvp === '出席') counts.yes++;
        else if (g.rsvp === '欠席') counts.no++;
        else counts.pending++;
        counts.party += Number(g.party || 0);
      });
      var form = FIELDS.map(function (f) {
        var cur = editId ? (data.guests.filter(function (g) { return g.id === editId; })[0] || {}) : {};
        return '<label class="fld"><span>' + f[1] + '</span><input id="gf-' + f[0] +
          '" type="' + f[2] + '" value="' + esc(cur[f[0]] || '') + '"></label>';
      }).join('');
      var rows = data.guests.map(function (g) {
        return '<tr><td>' + esc(g.name) + '</td><td>' + esc(g.side) + '</td><td>' + esc(g.relation) +
          '</td><td>' + esc(g.rsvp || '未回答') + '</td><td>' + esc(g.party || 0) + '</td><td>' +
          esc(g.gift) + '</td><td>' + esc(g.table) + '</td><td class="ops">' +
          '<button type="button" data-edit="' + g.id + '">編集</button>' +
          '<button type="button" data-del="' + g.id + '">削除</button></td></tr>';
      }).join('');
      gRoot.innerHTML =
        '<p class="summary">登録 ' + counts.total + '名／出席 ' + counts.yes + '名／欠席 ' + counts.no +
        '名／未定・未回答 ' + counts.pending + '名／同伴 ' + counts.party + '名</p>' +
        '<form id="guest-form" class="form-grid">' + form +
        '<div class="form-actions"><button type="submit" class="btn">' + (editId ? '更新する' : '招待者を追加') +
        '</button>' + (editId ? '<button type="button" id="guest-cancel" class="btn sub">キャンセル</button>' : '') +
        '</div></form>' +
        (rows ? '<div class="table-wrap"><table><thead><tr><th>名前</th><th>区分</th><th>続柄・関係</th><th>出欠</th><th>同伴</th><th>引出物</th><th>テーブル</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
              : '<p class="muted">まだ招待者が登録されていません。上のフォームから追加してください。</p>');
      document.getElementById('guest-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var g = editId ? data.guests.filter(function (x) { return x.id === editId; })[0] : { id: uid() };
        FIELDS.forEach(function (f) { g[f[0]] = document.getElementById('gf-' + f[0]).value.trim(); });
        if (!g.name) { alert('名前を入力してください'); return; }
        if (!editId) data.guests.push(g);
        editId = null; save(data); render();
      });
      var cancel = document.getElementById('guest-cancel');
      if (cancel) cancel.addEventListener('click', function () { editId = null; render(); });
      gRoot.querySelectorAll('[data-edit]').forEach(function (b) {
        b.addEventListener('click', function () { editId = b.getAttribute('data-edit'); render(); window.scrollTo(0, 0); });
      });
      gRoot.querySelectorAll('[data-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('この招待者を削除しますか？')) return;
          data.guests = data.guests.filter(function (g) { return g.id !== b.getAttribute('data-del'); });
          save(data); render();
        });
      });
    }
    render();
  }

  /* ---------- チェックリスト ---------- */
  var cRoot = document.getElementById('checklist-app');
  if (cRoot) {
    var TASKS = [
      ['12か月〜6か月前', ['式場・会場の見学と比較', '希望日・候補日の決定', '予算の上限を決める', '招待者リストの大枠を作る']],
      ['6か月〜4か月前', ['衣装の試着・予約', '指輪の検討・注文', '前撮りの要否と予約', '司会・音響・装花の打ち合わせ開始']],
      ['4か月〜2か月前', ['招待状のデザイン・文面決定', '招待状の発送（2〜3か月前が目安）', '引出物・プチギフトの検討', 'BGM・演出の候補出し']],
      ['2か月〜1か月前', ['出欠の集計と催促', '席次表・配席の決定', '進行表（タイムテーブル）の確定', '席札・メニュー表などのペーパーアイテム準備']],
      ['1か月前〜当日', ['最終人数を会場へ連絡', '受付・余興など役割分担の確認', 'お車代・お礼の準備', '持ち物チェックと前日の早めの就寝']]
    ];
    var d2 = load();
    function renderCheck() {
      var total = 0, done = 0, html = '';
      TASKS.forEach(function (grp, gi) {
        html += '<h2>' + esc(grp[0]) + '</h2><ul class="check-list">';
        grp[1].forEach(function (t, ti) {
          var id = 't' + gi + '-' + ti; total++;
          var on = !!d2.checklist[id]; if (on) done++;
          html += '<li><label><input type="checkbox" data-task="' + id + '"' + (on ? ' checked' : '') +
            '> <span' + (on ? ' class="done"' : '') + '>' + esc(t) + '</span></label></li>';
        });
        html += '</ul>';
      });
      cRoot.innerHTML = '<p class="summary">進み具合：' + done + ' / ' + total + ' 件</p>' + html;
      cRoot.querySelectorAll('[data-task]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          d2.checklist[cb.getAttribute('data-task')] = cb.checked; save(d2); renderCheck();
        });
      });
    }
    renderCheck();
  }

  /* ---------- 配席（簡易） ---------- */
  var sRoot = document.getElementById('seating-app');
  if (sRoot) {
    var d3 = load();
    function renderSeat() {
      var rows = d3.seating.map(function (t) {
        return '<div class="card-row"><strong>' + esc(t.name) + '</strong><p>' + esc(t.members) +
          '</p><p class="muted">' + esc(t.note) + '</p><button type="button" data-sdel="' + t.id + '">削除</button></div>';
      }).join('');
      sRoot.innerHTML = '<form id="seat-form" class="form-grid">' +
        '<label class="fld"><span>テーブル名</span><input id="sf-name" type="text" placeholder="例：A卓"></label>' +
        '<label class="fld wide"><span>割り当てメンバー（改行区切り）</span><textarea id="sf-members" rows="4"></textarea></label>' +
        '<label class="fld wide"><span>メモ</span><input id="sf-note" type="text"></label>' +
        '<div class="form-actions"><button type="submit" class="btn">テーブルを追加</button></div></form>' +
        (rows || '<p class="muted">まだテーブルがありません。</p>');
      document.getElementById('seat-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var name = document.getElementById('sf-name').value.trim();
        if (!name) { alert('テーブル名を入力してください'); return; }
        d3.seating.push({ id: uid(), name: name,
          members: document.getElementById('sf-members').value,
          note: document.getElementById('sf-note').value.trim() });
        save(d3); renderSeat();
      });
      sRoot.querySelectorAll('[data-sdel]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('このテーブルを削除しますか？')) return;
          d3.seating = d3.seating.filter(function (t) { return t.id !== b.getAttribute('data-sdel'); });
          save(d3); renderSeat();
        });
      });
    }
    renderSeat();
  }

  /* ---------- 進行表（簡易） ---------- */
  var tRoot = document.getElementById('timeline-app');
  if (tRoot) {
    var d4 = load();
    function renderTime() {
      var items = d4.timeline.slice().sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
      var rows = items.map(function (r) {
        return '<tr><td>' + esc(r.time) + '</td><td>' + esc(r.title) + '</td><td>' + esc(r.note) +
          '</td><td class="ops"><button type="button" data-tdel="' + r.id + '">削除</button></td></tr>';
      }).join('');
      tRoot.innerHTML = '<form id="time-form" class="form-grid">' +
        '<label class="fld"><span>時刻</span><input id="tf-time" type="time"></label>' +
        '<label class="fld"><span>内容</span><input id="tf-title" type="text" placeholder="例：入場"></label>' +
        '<label class="fld wide"><span>メモ（担当・BGMなど）</span><input id="tf-note" type="text"></label>' +
        '<div class="form-actions"><button type="submit" class="btn">行を追加</button></div></form>' +
        (rows ? '<div class="table-wrap"><table><thead><tr><th>時刻</th><th>内容</th><th>メモ</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
              : '<p class="muted">まだ進行が登録されていません。</p>');
      document.getElementById('time-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var title = document.getElementById('tf-title').value.trim();
        if (!title) { alert('内容を入力してください'); return; }
        d4.timeline.push({ id: uid(), time: document.getElementById('tf-time').value,
          title: title, note: document.getElementById('tf-note').value.trim() });
        save(d4); renderTime();
      });
      tRoot.querySelectorAll('[data-tdel]').forEach(function (b) {
        b.addEventListener('click', function () {
          d4.timeline = d4.timeline.filter(function (r) { return r.id !== b.getAttribute('data-tdel'); });
          save(d4); renderTime();
        });
      });
    }
    renderTime();
  }

  /* ---------- ヒアリング（簡易メモ） ---------- */
  var hRoot = document.getElementById('hearing-app');
  if (hRoot) {
    var ITEMS = [
      ['theme', 'テーマ・雰囲気の希望'], ['venue', '会場への要望'],
      ['food', '料理・ドリンクの希望'], ['flower', '装花・ブーケの希望'],
      ['music', 'BGM・演出の希望'], ['photo', '写真・映像の希望'],
      ['guest-care', 'ゲストへの配慮（アレルギー・車椅子・子ども等）'],
      ['budget-note', '予算配分の考え方'], ['other', 'その他メモ']
    ];
    var d5 = load();
    hRoot.innerHTML = ITEMS.map(function (it) {
      return '<label class="fld wide"><span>' + it[1] + '</span><textarea data-hear="' + it[0] +
        '" rows="3">' + esc(d5.hearing[it[0]] || '') + '</textarea></label>';
    }).join('') + '<p class="muted">入力内容は自動でこのブラウザに保存されます。</p>';
    hRoot.querySelectorAll('[data-hear]').forEach(function (ta) {
      ta.addEventListener('input', function () {
        d5.hearing[ta.getAttribute('data-hear')] = ta.value; save(d5);
      });
    });
  }

  /* ---------- あいことば（書き出し・読み込み） ---------- */
  var aRoot = document.getElementById('aikotoba-app');
  if (aRoot) {
    aRoot.innerHTML =
      '<h2>あいことばを書き出す</h2><p>今のデータ（招待者・チェックリスト・配席・進行表・ヒアリング）を、あいことばとして書き出します。別の端末やブラウザで読み込むと引き継げます。</p>' +
      '<button type="button" id="ak-export" class="btn">あいことばを表示</button>' +
      '<textarea id="ak-out" rows="5" readonly placeholder="ここにあいことばが表示されます"></textarea>' +
      '<h2>あいことばを読み込む</h2><p class="muted">読み込むと、今このブラウザにあるデータは上書きされます。</p>' +
      '<textarea id="ak-in" rows="5" placeholder="あいことばを貼り付け"></textarea>' +
      '<button type="button" id="ak-import" class="btn">読み込む</button>' +
      '<p id="ak-msg" class="summary" role="status"></p>';
    document.getElementById('ak-export').addEventListener('click', function () {
      var json = JSON.stringify(load());
      document.getElementById('ak-out').value =
        'paguo-wedding-v1:' + btoa(unescape(encodeURIComponent(json)));
    });
    document.getElementById('ak-import').addEventListener('click', function () {
      var v = document.getElementById('ak-in').value.trim();
      var msg = document.getElementById('ak-msg');
      try {
        if (v.indexOf('paguo-wedding-v1:') !== 0) throw new Error('prefix');
        var d = JSON.parse(decodeURIComponent(escape(atob(v.slice('paguo-wedding-v1:'.length)))));
        if (!d || !Array.isArray(d.guests)) throw new Error('shape');
        if (!confirm('今のデータを上書きして読み込みますか？')) return;
        save(d); msg.textContent = '読み込みました。招待者 ' + d.guests.length + '名分のデータです。';
      } catch (e) { msg.textContent = 'あいことばを読み取れませんでした。貼り付け内容を確認してください。'; }
    });
  }

  /* ---------- 色見比べ（テーブルコーディネート） ---------- */
  var colRoot = document.getElementById('color-app');
  if (colRoot) {
    var d6 = load(); if (!d6.colors) d6.colors = blank().colors;
    var PALETTE = ['#ffffff','#f7f1e6','#f3e2d8','#e8c8c0','#d98a9e','#a9716a','#7d4a44','#8a3324',
      '#f2d492','#c9a227','#a8b89a','#5f7161','#33523f','#9db8c9','#4a6b8a','#22384f',
      '#b8a9c9','#5b4a7a','#3a3a3a','#111111'];
    var PARTS = [['cloth','テーブルクロス'],['napkin','ナプキン'],['flower','装花'],['chair','椅子カバー'],['ribbon','リボン']];
    function svg(c) {
      return '<svg viewBox="0 0 640 420" role="img" aria-label="テーブルコーディネートのプレビュー" style="width:100%;height:auto;display:block;background:#f4efe9;border-radius:12px">' +
      '<rect x="0" y="330" width="640" height="90" fill="#e3d8cc"/>' +
      [70,250,430].map(function(x){
        return '<g><rect x="'+x+'" y="215" width="110" height="130" rx="14" fill="'+c.chair+'" stroke="#cbb"/>' +
        '<rect x="'+x+'" y="300" width="110" height="20" fill="'+c.ribbon+'"/>' +
        '<circle cx="'+(x+55)+'" cy="310" r="10" fill="'+c.ribbon+'" stroke="#0003"/></g>';
      }).join('') +
      '<path d="M40 300 L600 300 L560 190 L80 190 Z" fill="'+c.cloth+'" stroke="#0002"/>' +
      '<rect x="40" y="300" width="560" height="16" fill="'+c.cloth+'" stroke="#0002"/>' +
      [150,320,490].map(function(x){
        return '<g><ellipse cx="'+x+'" cy="262" rx="52" ry="15" fill="#fff" stroke="#d8cfc4"/>' +
        '<path d="M'+(x-16)+' 262 L'+x+' 228 L'+(x+16)+' 262 Z" fill="'+c.napkin+'"/></g>';
      }).join('') +
      '<g><path d="M306 238 L334 238 L328 196 L312 196 Z" fill="#cfd8dc"/>' +
      [[296,178],[320,162],[344,178],[308,190],[332,190]].map(function(p){
        return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="17" fill="'+c.flower+'"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="6" fill="#fff8"/>';
      }).join('') +
      '<ellipse cx="282" cy="196" rx="16" ry="8" fill="#7a9a6d" transform="rotate(-30 282 196)"/>' +
      '<ellipse cx="358" cy="196" rx="16" ry="8" fill="#7a9a6d" transform="rotate(30 358 196)"/></g></svg>';
    }
    function renderColor() {
      var c = d6.colors;
      colRoot.innerHTML = svg(c) +
        '<p class="summary">クロス ' + esc(c.cloth) + '／ナプキン ' + esc(c.napkin) + '／装花 ' + esc(c.flower) +
        '／椅子カバー ' + esc(c.chair) + '／リボン ' + esc(c.ribbon) + '（自動保存されます）</p>' +
        PARTS.map(function(part){
          return '<div class="color-part"><strong>' + part[1] + '</strong><div class="swatches">' +
            PALETTE.map(function(hex){
              return '<button type="button" class="swatch' + (c[part[0]]===hex?' sel':'') +
                '" style="background:'+hex+'" data-part="'+part[0]+'" data-hex="'+hex+'" aria-label="'+part[1]+' '+hex+'"></button>';
            }).join('') +
            '<input type="color" data-custom="'+part[0]+'" value="'+esc(c[part[0]])+'" aria-label="'+part[1]+'を自由に選ぶ"></div></div>';
        }).join('');
      colRoot.querySelectorAll('[data-part]').forEach(function(b){
        b.addEventListener('click', function(){
          d6.colors[b.getAttribute('data-part')] = b.getAttribute('data-hex'); save(d6); renderColor();
        });
      });
      colRoot.querySelectorAll('[data-custom]').forEach(function(inp){
        inp.addEventListener('input', function(){
          d6.colors[inp.getAttribute('data-custom')] = inp.value; save(d6); renderColor();
        });
      });
    }
    renderColor();
  }
})();
