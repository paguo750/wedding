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

  /* ---------- 写真の色替え（色見比べ内） ----------
     写真はブラウザの中だけで処理し、サーバーへ送信しない。保存もしない。
     タップした色に近い部分だけ色相を置き換え、明度（明るさ・影）は元のまま残す。 */
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (mx === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [h, s, l];
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (s === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    function f(t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  /* data: RGBA配列（破壊的に書き換える）。base/target: [r,g,b]。thr: 色相の許容範囲（度） */
  function recolorPixels(data, base, target, thr) {
    var b = rgbToHsl(base[0], base[1], base[2]);
    var t = rgbToHsl(target[0], target[1], target[2]);
    var achromaticBase = b[1] < 0.12;
    for (var i = 0; i < data.length; i += 4) {
      var hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      var alpha = 0;
      if (achromaticBase) {
        /* 白・グレー系をタップした場合：彩度の低い部分を、明度が近い範囲で対象にする */
        var lRange = 0.12 + thr / 100 * 0.55;
        if (hsl[1] < 0.2) alpha = Math.max(0, 1 - Math.abs(hsl[2] - b[2]) / lRange);
      } else {
        if (hsl[1] >= 0.07) {
          var dh = Math.abs(hsl[0] - b[0]); dh = Math.min(dh, 360 - dh);
          if (dh <= thr) alpha = 1 - dh / thr;
          /* 彩度が基準色と大きく違う部分は弱める（影・ハイライトの自然さを残す） */
          alpha *= 1 - Math.min(0.6, Math.abs(hsl[1] - b[1]) * 0.8);
        }
      }
      if (alpha <= 0) continue;
      var arc = ((t[0] - hsl[0] + 540) % 360) - 180;
      var nh = hsl[0] + arc * alpha;
      var ns;
      if (achromaticBase) ns = hsl[1] + (t[1] * 0.85 - hsl[1]) * alpha;
      else ns = hsl[1] + (t[1] - hsl[1]) * alpha * 0.7;
      var rgb = hslToRgb(nh, Math.max(0, Math.min(1, ns)), hsl[2]); /* 明度は保持 */
      data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2];
    }
    return data;
  }
  window.WeddingPhoto = { rgbToHsl: rgbToHsl, hslToRgb: hslToRgb, recolorPixels: recolorPixels };

  var photoRoot = document.getElementById('photo-color-app');
  if (photoRoot) {
    var PALETTE2 = ['#ffffff','#f7f1e6','#f3e2d8','#e8c8c0','#d98a9e','#a9716a','#7d4a44','#8a3324',
      '#f2d492','#c9a227','#a8b89a','#5f7161','#33523f','#9db8c9','#4a6b8a','#22384f',
      '#b8a9c9','#5b4a7a','#3a3a3a','#111111'];
    var targetHex = '#d98a9e', thrVal = 32, baseRgb = null, origData = null;
    photoRoot.innerHTML =
      '<p>会場で撮った写真など、<strong>ご自分の写真</strong>を読み込んで、テーブルクロスや装花の色を変えたイメージを試せます。' +
      '写真はこのブラウザの中だけで処理され、<strong>サーバーへ送られることはありません</strong>。保存もされません（ページを閉じると消えます）。' +
      '会場公式の写真など、他者の写真の転載・改変には使わないでください。</p>' +
      '<p class="muted">使い方：①写真を選ぶ　②変えたい色を選ぶ　③写真の中で色を変えたい場所をタップする。明るさや影は元のまま残ります。</p>' +
      '<p><label class="btn" for="pc-file">写真を選ぶ</label>' +
      '<input id="pc-file" type="file" accept="image/*" style="position:absolute;left:-9999px"></p>' +
      '<div class="color-part"><strong>変えたい色</strong><div class="swatches" id="pc-swatches">' +
      PALETTE2.map(function (hex) {
        return '<button type="button" class="swatch' + (hex === targetHex ? ' sel' : '') +
          '" style="background:' + hex + '" data-target="' + hex + '" aria-label="変えたい色 ' + hex + '"></button>';
      }).join('') +
      '<input type="color" id="pc-custom" value="' + targetHex + '" aria-label="変えたい色を自由に選ぶ"></div></div>' +
      '<label class="fld"><span>色の許容範囲（広いほど似た色まで変わります）</span>' +
      '<input id="pc-thr" type="range" min="8" max="80" value="' + thrVal + '"></label>' +
      '<p id="pc-msg" class="summary" role="status">まだ写真が読み込まれていません。</p>' +
      '<canvas id="pc-canvas" class="photo-canvas" aria-label="色替えする写真。色を変えたい場所をタップしてください"></canvas>' +
      '<p style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" id="pc-reset" class="btn sub">元に戻す</button>' +
      '<button type="button" id="pc-save" class="btn">変更後の画像を保存</button></p>' +
      '<p class="muted">保存がうまくいかない場合は、画像を長押しして「写真に追加」等で保存してください。大きな写真は長辺1600px程度に縮小して処理します。</p>';
    var canvas = document.getElementById('pc-canvas');
    var ctx = canvas.getContext('2d');
    var msg = document.getElementById('pc-msg');
    function applyRecolor() {
      if (!origData) return;
      var img = new ImageData(new Uint8ClampedArray(origData.data), origData.width, origData.height);
      if (baseRgb) recolorPixels(img.data, baseRgb, hexToRgb(targetHex), thrVal);
      ctx.putImageData(img, 0, 0);
    }
    function setTarget(hex) {
      targetHex = hex;
      photoRoot.querySelectorAll('[data-target]').forEach(function (b) {
        b.classList.toggle('sel', b.getAttribute('data-target') === hex);
      });
      document.getElementById('pc-custom').value = hex;
      applyRecolor();
    }
    photoRoot.querySelectorAll('[data-target]').forEach(function (b) {
      b.addEventListener('click', function () { setTarget(b.getAttribute('data-target')); });
    });
    document.getElementById('pc-custom').addEventListener('input', function (ev) { setTarget(ev.target.value); });
    document.getElementById('pc-thr').addEventListener('input', function (ev) {
      thrVal = Number(ev.target.value); applyRecolor();
    });
    document.getElementById('pc-file').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      msg.textContent = '写真を読み込んでいます…';
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        origData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        baseRgb = null;
        URL.revokeObjectURL(url);
        msg.textContent = '読み込みました。色を変えたい場所をタップしてください。';
      };
      img.onerror = function () { msg.textContent = '写真を読み込めませんでした。別の画像でお試しください。'; };
      img.src = url;
    });
    canvas.addEventListener('click', function (ev) {
      if (!origData) { msg.textContent = '先に写真を選んでください。'; return; }
      var rect = canvas.getBoundingClientRect();
      var x = Math.floor((ev.clientX - rect.left) * canvas.width / rect.width);
      var y = Math.floor((ev.clientY - rect.top) * canvas.height / rect.height);
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
      /* タップ位置の周囲5x5の平均色を基準にする（ノイズ対策） */
      var r = 0, g = 0, b = 0, n = 0;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        var px = Math.min(canvas.width - 1, Math.max(0, x + dx));
        var py = Math.min(canvas.height - 1, Math.max(0, y + dy));
        var i = (py * canvas.width + px) * 4;
        r += origData.data[i]; g += origData.data[i + 1]; b += origData.data[i + 2]; n++;
      }
      baseRgb = [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
      applyRecolor();
      msg.textContent = 'タップした色に近い部分を、選んだ色に変えました。許容範囲スライダーで調整できます。';
    });
    document.getElementById('pc-reset').addEventListener('click', function () {
      baseRgb = null; applyRecolor();
      msg.textContent = origData ? '元の写真に戻しました。' : 'まだ写真が読み込まれていません。';
    });
    document.getElementById('pc-save').addEventListener('click', function () {
      if (!origData) { msg.textContent = '先に写真を選んでください。'; return; }
      canvas.toBlob(function (blob) {
        if (!blob) { msg.textContent = '画像を作れませんでした。長押し保存をお試しください。'; return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'paguo-wedding-color.jpg';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/jpeg', 0.92);
    });
  }
})();
