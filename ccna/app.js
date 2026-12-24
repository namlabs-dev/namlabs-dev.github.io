{
const STAGES = [
  ['Nền tảng', 'Tuần 1–3', 'Hiểu dữ liệu đi thế nào, chia được subnet trong 30 giây, dùng được dòng lệnh Cisco.'],
  ['Switching', 'Tuần 4–6', 'Dựng mạng nhiều VLAN, có dự phòng, không vòng lặp và biết tìm lỗi.'],
  ['Định tuyến', 'Tuần 7–8', 'Nối nhiều mạng bằng static route và OSPF, đọc được bảng định tuyến.'],
  ['Dịch vụ và bảo mật', 'Tuần 9–10', 'DHCP, DNS, NAT, ACL, AAA, bảo mật tầng 2 và VPN.'],
  ['Wi-Fi, vận hành, AI', 'Tuần 11–12', 'Wi-Fi, máy ảo, giám sát, Ansible và dùng AI đúng cách.'],
];
const app = document.getElementById('app');
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const inline = s => esc(s)
  .split(/(`[^`]+`)/)
  .map(p => p[0] === '`' ? `<code>${p.slice(1, -1)}</code>` : p.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'))
  .join('');

// ---------- progress, kept in this browser only ----------
let done = [];
try { done = JSON.parse(localStorage.getItem('ccna-done')) || []; } catch {}
const save = () => { try { localStorage.setItem('ccna-done', JSON.stringify(done)); } catch {} };

// ---------- lesson text -> lessons ----------
// "# no | title | minutes | exam objective", then body, then "? question" / "= answer"
function parse(text, stage) {
  return text.split(/^(?=# \d+ \|)/m).filter(t => t.trim()).map(t => {
    const nl = t.indexOf('\n');
    const [no, title, min, topic] = t.slice(2, nl).split('|').map(s => s.trim());
    const cards = [], body = [];
    for (const line of t.slice(nl + 1).split('\n')) {
      if (line.startsWith('? ')) cards.push([line.slice(2), '']);
      else if (line.startsWith('= ') && cards.length) cards.at(-1)[1] = line.slice(2);
      else body.push(line);
    }
    return { no: +no, title, min, topic, cards, body, stage };
  });
}

// ---------- network diagrams ----------
function net(lines) {
  const N = {}, L = [];
  let cap = '';
  for (const l of lines) {
    const [kind, ...r] = l.split(' ');
    if (kind === 'node') {
      const [name, sub = ''] = r.slice(3).join(' ').split('|').map(s => s.trim());
      N[r[0]] = { x: +r[1], y: +r[2], name, sub };
    } else if (kind === 'link') {
      let label = r.slice(2).join(' ');
      const bad = label.endsWith('!');
      if (bad) label = label.slice(0, -1).trim();
      L.push([r[0], r[1], label, bad]);
    } else if (kind === 'caption') cap = r.join(' ');
  }
  const CW = 236, CH = 104, BW = 146, BH = 54, all = Object.values(N);
  const W = Math.max(...all.map(n => n.x)) * CW + BW + 8, H = Math.max(...all.map(n => n.y)) * CH + BH + 8;
  const cx = n => n.x * CW + BW / 2 + 4, cy = n => n.y * CH + BH / 2 + 4;
  const links = L.map(([a, b, , bad]) => {
    const p = N[a], q = N[b];
    return `<line x1="${cx(p)}" y1="${cy(p)}" x2="${cx(q)}" y2="${cy(q)}" stroke="${bad ? 'var(--red)' : 'currentColor'}" stroke-width="2"${bad ? ' stroke-dasharray="6 5"' : ''}/>`;
  }).join('');
  const labels = L.map(([a, b, t, bad]) => {
    const p = N[a], q = N[b], flat = p.y === q.y;
    return `<text x="${(cx(p) + cx(q)) / 2}" y="${(cy(p) + cy(q)) / 2 + (flat ? -8 : 4)}" text-anchor="middle" font-size="12.5" fill="${bad ? 'var(--red)' : 'var(--blue)'}" stroke="var(--bg)" stroke-width="5" paint-order="stroke">${esc(t)}</text>`;
  }).join('');
  const boxes = all.map(n => `<rect x="${cx(n) - BW / 2}" y="${cy(n) - BH / 2}" width="${BW}" height="${BH}" rx="4" fill="var(--tint)" stroke="currentColor"/><text x="${cx(n)}" y="${cy(n) + (n.sub ? -4 : 5)}" text-anchor="middle" font-size="14.5" font-weight="600" fill="currentColor">${esc(n.name)}</text><text x="${cx(n)}" y="${cy(n) + 15}" text-anchor="middle" font-size="12.5" fill="var(--soft)">${esc(n.sub)}</text>`).join('');
  return `<figure><div class="scroll"><svg viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:100%;min-width:${Math.round(W * .82)}px" role="img" aria-label="${esc(cap)}">${links}${boxes}${labels}</svg></div><figcaption>${esc(cap)}</figcaption></figure>`;
}

// ---------- light markdown ----------
function code(lines) {
  const html = lines.map(l => {
    const m = l.match(/^([A-Z]\w*(?:\([\w-]+\))?[#>])( .*)?$/i);
    return m ? `<i>${esc(m[1])}</i>${esc(m[2] || '')}` : esc(l);
  }).join('\n');
  return `<div class="code"><button class="copy" type="button">Sao chép</button><pre tabindex="0">${html}</pre></div>`;
}
function render(body) {
  const out = [];
  let i = 0, first = true;
  const take = re => { const a = []; while (i < body.length && re.test(body[i])) a.push(body[i++]); return a; };
  while (i < body.length) {
    const l = body[i];
    if (!l.trim()) i++;
    else if (l.startsWith('```')) {
      const kind = l.slice(3).trim(), a = [];
      i++;
      while (i < body.length && !body[i].startsWith('```')) a.push(body[i++]);
      i++;
      out.push(kind === 'net' ? net(a) : code(a));
    } else if (l.startsWith('## ')) { out.push(`<h2>${inline(l.slice(3))}</h2>`); i++; }
    else if (l === '!bits') { out.push('<div class="tool" id="bits"></div>'); i++; }
    else if (l === '!subnet') { out.push('<div class="tool" id="tool"></div>'); i++; }
    else if (l.startsWith('|')) {
      const rows = take(/^\|/).filter(r => !/^\|[-|\s]+$/.test(r)).map(r => r.slice(1, -1).split('|').map(c => inline(c.trim())));
      out.push(`<div class="scroll"><table><thead><tr>${rows[0].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (/^- /.test(l)) out.push(`<ul>${take(/^- /).map(x => `<li>${inline(x.slice(2))}</li>`).join('')}</ul>`);
    else if (/^\d+\. /.test(l)) out.push(`<ol>${take(/^\d+\. /).map(x => `<li>${inline(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`);
    else if (l.startsWith('> ')) out.push(`<blockquote>${take(/^> /).map(x => inline(x.slice(2))).join('<br>')}</blockquote>`);
    else { out.push(`<p${first ? ' class="lead"' : ''}>${inline(l)}</p>`); first = false; i++; }
  }
  return out.join('');
}

// ---------- decimal to binary, step by step ----------
function drawBits() {
  const t = document.getElementById('bits');
  if (!t) return;
  t.innerHTML = '<label for="dec">Gõ một số từ 0 đến 255<input id="dec" inputmode="numeric" autocomplete="off" value="192"></label><div id="steps" aria-live="polite"></div>';
  const input = t.querySelector('input'), out = t.querySelector('#steps');
  const show = () => {
    const v = input.value.trim();
    if (!/^\d{1,3}$/.test(v) || +v > 255) { out.innerHTML = '<p>Hãy gõ một số nguyên từ 0 đến 255.</p>'; return; }
    let left = +v, bits = '';
    const used = [];
    const rows = [128, 64, 32, 16, 8, 4, 2, 1].map(w => {
      const had = left, on = left >= w;
      if (on) { left -= w; used.push(w); }
      bits += on ? 1 : 0;
      return `<tr><td>${w}</td><td>${had}</td><td>${on ? 'Được' : 'Không'}</td><td><b>${on ? 1 : 0}</b></td><td>${on ? `${had} - ${w} = ${left}` : left}</td></tr>`;
    }).join('');
    out.innerHTML = `<div class="scroll"><table><thead><tr><th>Tờ tiền</th><th>Còn phải trả</th><th>Dùng được không?</th><th>Ghi</th><th>Sau đó còn</th></tr></thead><tbody>${rows}</tbody></table></div><p>Kết quả: <b>${+v}</b> là <code>${bits}</code>. Thử lại: ${used.length ? `${used.join(' + ')} = ${+v}` : 'không bật công tắc nào nên bằng 0'}.</p>`;
  };
  input.oninput = show;
  show();
}

// ---------- subnet practice ----------
const ip = n => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.');
function solve(addr, p) {
  const mask = (0xffffffff << (32 - p)) >>> 0, network = (addr & mask) >>> 0;
  return { network: ip(network), broadcast: ip((network | ~mask) >>> 0), hosts: String(2 ** (32 - p) - 2), mask: ip(mask) };
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const hot = window.claude?.hot;
let quiz = null;
function newQuiz() {
  // /17-/23 only after 10 correct answers, once the basics are solid
  const p = (quiz?.ok || 0) >= 10 && rnd(1, 3) === 1 ? rnd(17, 23) : rnd(25, 30);
  const [a, b] = [[10, rnd(0, 255)], [172, rnd(16, 31)], [192, 168]][rnd(0, 2)];
  quiz = { addr: ((a << 24) | (b << 16) | (rnd(0, 255) << 8) | rnd(1, 254)) >>> 0, p, v: ['', '', ''], ok: quiz?.ok || 0, n: quiz?.n || 0, shown: false };
}
function drawTool(focus) {
  const t = document.getElementById('tool');
  if (!t) return;
  if (!quiz) newQuiz();
  t.innerHTML = `<b class="q">${ip(quiz.addr)}/${quiz.p}</b><form id="sf">${['Địa chỉ mạng', 'Broadcast', 'Số máy dùng được'].map((l, i) => `<label for="s${i}">${l}<input id="s${i}" inputmode="${i < 2 ? 'decimal' : 'numeric'}" autocomplete="off" value="${esc(quiz.v[i])}"></label>`).join('')}</form><button class="btn" form="sf">Kiểm tra</button> <button class="btn alt" type="button" id="nq">Câu khác</button><p id="msg" role="status"></p><p class="meta">Đúng ${quiz.ok} trên ${quiz.n} câu trong lần học này.</p>`;
  const form = t.querySelector('form'), msg = t.querySelector('#msg');
  form.oninput = () => { quiz.v = [0, 1, 2].map(i => form[`s${i}`].value); };
  form.onsubmit = e => {
    e.preventDefault();
    const s = solve(quiz.addr, quiz.p), want = [s.network, s.broadcast, s.hosts];
    const good = want.map((w, i) => w === quiz.v[i].trim());
    if (!quiz.shown) { quiz.shown = true; quiz.n++; if (good.every(Boolean)) quiz.ok++; }
    const pos = quiz.p > 24 ? 4 : 3, oct = +s.mask.split('.')[pos - 1];
    const size = 256 - oct, val = (quiz.addr >>> (pos === 4 ? 0 : 8)) & 255, from = val - val % size;
    msg.textContent = `${good.every(Boolean) ? 'Đúng cả ba.' : 'Chưa đúng: ' + ['địa chỉ mạng', 'broadcast', 'số máy'].filter((_, i) => !good[i]).join(', ') + '.'}
${pos === 4
  ? `1. /24 là 256 căn. Từ /24 tới /${quiz.p} chia đôi ${quiz.p - 24} lần.\n2. Mỗi khu còn ${size} căn.`
  : `1. /${quiz.p} = 8 + 8 + ${quiz.p - 16}, nên đếm khu ở octet thứ ba. Mask là ${s.mask}.\n2. Bước nhảy: 256 - ${oct} = ${size}.`}
3. ${pos === 4 ? 'Nhà số' : 'Octet thứ ba là'} ${val} nằm trong khu từ ${from} đến ${from + size - 1}.
4. Địa chỉ mạng là số đầu khu: ${s.network}.
5. Broadcast là số cuối khu: ${from} + ${size} - 1 = ${from + size - 1}, được ${s.broadcast}.
6. Số máy: ${pos === 4 ? '' : `phần host có 32 - ${quiz.p} = ${32 - quiz.p} bit, tức là `}${+s.hosts + 2} địa chỉ, trừ 2 còn ${s.hosts}.`;
    t.querySelector('.meta').textContent = `Đúng ${quiz.ok} trên ${quiz.n} câu trong lần học này.`;
  };
  t.querySelector('#nq').onclick = () => { newQuiz(); drawTool(true); };
  if (focus) form.s0.focus();
}

// ---------- pages ----------
let all = [];
const isDone = n => done.includes(n);
function home() {
  const next = all.find(l => !isDone(l.no)) || all[0];
  app.innerHTML = `<header class="hero"><div class="w"><h1>Khóa học CCNA</h1>
<p>36 bài giảng cho đề 200-301 v2.0, thi từ ngày 3/2/2027. Mỗi cổng trên switch dưới đây là một bài. Học xong thì đèn sáng xanh.</p>
<a class="btn" href="#bai-${next.no}">${done.length ? 'Học tiếp' : 'Bắt đầu'} bài ${next.no}: ${esc(next.title)}</a>
<div class="panel">${STAGES.map((s, i) => `<div><span>${s[0]}</span><nav aria-label="${s[0]}">${all.filter(l => l.stage === i).map(l => `<a class="port${isDone(l.no) ? ' done' : ''}" href="#bai-${l.no}" title="${esc(l.title)}" aria-label="Bài ${l.no}: ${esc(l.title)}${isDone(l.no) ? ', đã học' : ''}">${l.no}</a>`).join('')}</nav></div>`).join('')}</div>
<p class="note">Đã học ${done.length} trên ${all.length} bài. Tiến độ lưu trên trình duyệt này.</p></div></header>
<main class="w"><h2>Mỗi bài học theo bốn bước</h2>
<ol><li>Đọc bài giảng, khoảng 30 đến 75 phút.</li><li>Tự gõ phần thực hành, đừng chỉ đọc lệnh.</li><li>Trả lời câu hỏi cuối bài trước khi mở đáp án.</li><li>Ôn thẻ Anki của các bài cũ 10 phút mỗi ngày.</li></ol>
<h2>Lộ trình 14 tuần</h2>
${STAGES.map((s, i) => `<section class="stage"><div><h2>${s[0]}</h2><p><b>${s[1]}</b></p><p>${s[2]}</p></div><ol>${all.filter(l => l.stage === i).map(l => `<li><a href="#bai-${l.no}"><b>${l.no}</b>${esc(l.title)}<span>${isDone(l.no) ? 'Đã học' : l.min + ' phút'}</span></a></li>`).join('')}</ol></section>`).join('')}
<section class="stage"><div><h2>Ôn thi</h2><p><b>Tuần 13–14</b></p><p>Biến kiến thức rời thành phản xạ.</p></div><ul>
<li><p>Tuần 13: dựng một lab tổng hợp gồm 2 switch, 2 router, 3 VLAN, EtherChannel, OSPF, DHCP relay, PAT, ACL và SSH. Làm lại từ đầu tới khi không cần xem bài.</p></li>
<li><p>Tuần 14: làm đề thi thử bấm giờ 120 phút. Ghi lại từng câu sai, mở đúng bài đó và làm lại lab.</p></li>
<li><p>Đạt đều trên 85% ở vài đề khác nhau thì đăng ký thi.</p></li></ul></section>
<p class="meta">Mục trong đề lấy từ <a href="https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf">đề cương v2.0 của Cisco</a>.</p></main>`;
}
function lesson(l) {
  const prev = all[l.no - 2], next = all[l.no];
  app.innerHTML = `<nav class="top"><div class="w"><a href="#lo-trinh">Lộ trình</a><select id="jump" aria-label="Chọn bài">${all.map(x => `<option value="${x.no}"${x === l ? ' selected' : ''}>${x.no}. ${esc(x.title)}</option>`).join('')}</select></div></nav>
<article class="w"><h1>${esc(l.title)}</h1><p class="meta">Bài ${l.no}, ${STAGES[l.stage][0]}. ${l.min} phút. ${esc(l.topic)}.</p>${render(l.body)}
<h2>Tự kiểm tra</h2><div>${l.cards.map(c => `<details><summary>${inline(c[0])}</summary><p>${inline(c[1])}</p></details>`).join('')}</div>
<div class="row"><button class="btn" id="mark" type="button"></button>${next ? `<a class="btn alt" href="#bai-${next.no}">Bài sau: ${esc(next.title)}</a>` : '<a class="btn alt" href="#lo-trinh">Về lộ trình, sang phần ôn thi</a>'}${prev ? `<a class="btn alt" href="#bai-${prev.no}">Bài trước</a>` : ''}</div></article>`;
  const mark = document.getElementById('mark');
  const label = () => { mark.textContent = isDone(l.no) ? 'Đã học, bấm để bỏ đánh dấu' : 'Đánh dấu đã học'; };
  label();
  mark.onclick = () => { done = isDone(l.no) ? done.filter(n => n !== l.no) : [...done, l.no]; save(); label(); };
  document.getElementById('jump').onchange = e => { location.hash = `bai-${e.target.value}`; };
  for (const b of app.querySelectorAll('.copy')) b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.nextElementSibling.textContent); b.textContent = 'Đã chép'; }
    catch { b.textContent = 'Không chép được, hãy bôi đen'; }
    setTimeout(() => { b.textContent = 'Sao chép'; }, 1800);
  };
  drawBits();
  drawTool();
}
function route() {
  const m = location.hash.match(/^#bai-(\d+)$/), l = m && all[m[1] - 1];
  l ? lesson(l) : home();
  scrollTo(0, 0);
}
async function start(state) {
  quiz = state?.quiz || null;
  try {
    const texts = await Promise.all(STAGES.map(async (_, i) => {
      const r = await fetch(`lessons/stage${i + 1}.txt`);
      if (!r.ok) throw Error(r.status);
      return r.text();
    }));
    all = texts.flatMap(parse);
    addEventListener('hashchange', route);
    route();
  } catch {
    app.innerHTML = '<div class="w"><p>Không tải được bài giảng. Hãy tải lại trang.</p></div>';
  }
}
hot?.snapshot?.(() => ({ quiz }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
