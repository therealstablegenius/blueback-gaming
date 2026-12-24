const SITE = 'https://bluebackgaming.com';
const NAVY = '#08131e', TEAL = '#65f4df', AMBER = '#ffb447', WHITE = '#f2f9fc';

export function gradeRun(elapsed, reserve, rescued) {
  if (rescued || !Number.isFinite(elapsed) || elapsed < 0 || !Number.isFinite(reserve)) return 'B';
  if (elapsed <= 45 * .85 && reserve >= 50) return 'S+';
  if (elapsed <= 45 && reserve >= 30) return 'S';
  if (elapsed <= 45 * 1.25 && reserve >= 15) return 'A';
  return 'B';
}

function timeLabel(seconds) {
  const tenths = Math.round(seconds * 10);
  const minutes = String(Math.floor(tenths / 600)).padStart(2, '0');
  return minutes + ':' + (tenths % 600 / 10).toFixed(1).padStart(4, '0');
}

// The export is entirely local. The mountains, gates and aircraft share the
// same coordinate system as the text so the card is independent of screen DPI.
function drawCourse(ctx) {
  const polygon = (fill, vertices) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const [x, y] of vertices) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  };
  const circle = (x, y, radius, start = 0, end = 2 * Math.PI) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, start, end);
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1200, 434);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 334);
  sky.addColorStop(0, '#0b2437');
  sky.addColorStop(.52, '#29536a');
  sky.addColorStop(.88, '#be8871');
  sky.addColorStop(1, '#ffca80');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1200, 434);
  ctx.fillStyle = '#ffdb91';
  ctx.shadowColor = AMBER;
  ctx.shadowBlur = 42;
  circle(1050, 218, 64);
  ctx.fill();
  ctx.shadowBlur = 0;
  for (const [x, y, width] of [[550,156,178],[940,126,147],[1125,162,114],[992,201,221],[1006,209,134]]) {
    polygon('#ffe5bd55', [[x,y],[x+width,y-5],[x+width*.78,y+1]]);
  }
  polygon('#496173', [[0,278],[497,153],[613,230],[692,204],[761,275],[848,224],[928,261],
    [988,215],[1018,227],[1136,149],[1200,190],[1200,434],[0,434]]);
  polygon('#a79a8e', [[1018,227],[1136,149],[1098,212],[1088,203],[1058,237]]);
  polygon('#29465d', [[0,323],[490,204],[656,285],[720,250],[830,310],[939,268],[991,272],
    [1111,211],[1200,248],[1200,434],[0,434]]);
  polygon('#55697a', [[991,272],[1111,211],[1072,260],[1084,257],[1026,294]]);
  polygon('#152e43', [[0,330],[506,238],[645,317],[741,296],[837,362],[986,322],[1200,237],[1200,434],[0,434]]);
  polygon('#0b1d2e', [[0,432],[540,287],[648,368],[719,362],[849,414],[1006,363],[1090,322],[1200,304],[1200,434],[0,434]]);
  const fade = ctx.createLinearGradient(335, 0, 740, 0);
  fade.addColorStop(0, NAVY);
  fade.addColorStop(1, '#08131e00');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 1200, 434);

  for (const [x, y, r] of [[934,209,24],[882,224,54],[791,241,116]]) {
    ctx.strokeStyle = '#092734';
    ctx.lineWidth = r * .085;
    circle(x, y, r);
    ctx.stroke();
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = r * .048;
    ctx.shadowBlur = 12;
    ctx.shadowColor = TEAL;
    circle(x, y, r);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = r * .093;
    for (let i = 0; i < 4; i++) {
      circle(x, y, r, i * Math.PI / 2 - .065, i * Math.PI / 2 + .065);
      ctx.stroke();
    }
  }
  // A banked delta wing and twin vapour trails aimed through the next gate.
  ctx.translate(688, 307);
  ctx.rotate(-.51);
  polygon('#adf6f648', [[-61,-9],[-63,-4],[-400,9],[-400,-4]]);
  polygon('#adf6f648', [[-61,9],[-63,4],[-400,-9],[-400,4]]);
  polygon('#d7ecf5', [[85,0],[16,-11],[-60,-76],[-72,-72],[-35,-10],[-68,-23],[-59,0]]);
  polygon('#7592aa', [[85,0],[16,11],[-60,76],[-72,72],[-35,10],[-68,23],[-59,0]]);
  polygon(WHITE, [[85,0],[-59,-5],[-47,-11],[16,-11]]);
  polygon('#21465c', [[50,0],[15,-6],[4,0],[15,6]]);
  polygon(AMBER, [[-62,-5],[-62,5],[-105,0]]);
  ctx.restore();
}

function downloadCard(run) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, 1200, 630);
  drawCourse(ctx);
  const label = (text, x, y, size, color, width, weight = 700) => {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px Arial, sans-serif';
    ctx.fillText(text, x, y, width);
  };
  ctx.fillStyle = TEAL;
  ctx.fillRect(60, 48, 44, 6);
  label('THE DON', 120, 60, 25, WHITE, 170);
  label('OPERATION RANK', 62, 126, 20, '#a2bdcc', 280);
  label(run.grade, 50, 305, 212, TEAL, 340, 900);
  label(run.role, 60, 364, 38, WHITE, 490);
  label(run.sector.toUpperCase(), 62, 402, 20, '#b4d6e0', 420);
  if (run.isBest) label('PERSONAL BEST', 930, 60, 23, AMBER, 218);
  ctx.fillStyle = '#365163';
  ctx.fillRect(0, 434, 1200, 2);
  const stats = [['SCORE', run.score], ['TIME', run.time], ['RESERVE', run.reserve], ['GATES', run.gates]];
  stats.forEach(([name, value], index) => {
    const x = 60 + index * 280;
    label(name, x, 482, 19, '#9bbacb', 218);
    label(value, x - 2, 536, 45, index ? WHITE : AMBER, 236);
  });
  ctx.fillStyle = '#254051';
  ctx.fillRect(60, 565, 1080, 1);
  label('BLUEBACKGAMING.COM', 60, 606, 20, TEAL, 400);
  if (run.rescued) label('RESCUE USED', 976, 606, 20, AMBER, 165);
  const link = document.createElement('a');
  link.download = 'the-don-rank-' + run.grade.replace('+', '-plus').toLowerCase() + '.png';
  link.href = canvas.toDataURL('image/png');
  if (!link.href.startsWith('data:image/png')) throw new Error('PNG unavailable');
  document.body.append(link);
  link.click();
  link.remove();
}

export class RankCardManager {
  constructor(onHangar) {
    this.dialog = document.getElementById('op-overlay');
    this.feedback = document.getElementById('rc-feedback');
    this.bestTimes = new Map();
    const back = event => {
      event.preventDefault();
      this.hide();
      onHangar();
    };
    this.dialog.addEventListener('cancel', back);
    document.getElementById('btn-hangar').addEventListener('click', back);
    document.getElementById('btn-share-x').addEventListener('click', () => {
      if (!this.run) return;
      const intent = new URL('https://x.com/intent/tweet');
      intent.searchParams.set('text', this.run.message);
      intent.searchParams.set('url', SITE);
      window.open(intent.href, '_blank', 'noopener,noreferrer');
    });
    document.getElementById('btn-copy-score').addEventListener('click', () => this.copy());
    document.getElementById('btn-download-card').addEventListener('click', () => {
      if (!this.run) return;
      try {
        downloadCard(this.run);
        this.feedback.textContent = 'PNG ready. Check your downloads.';
      } catch {
        this.feedback.textContent = 'This browser could not save the image. You can still copy your score.';
      }
    });
  }

  recordTime(flyWithDon, elapsed) {
    const key = 'blueback.don.formation.best.' + (flyWithDon ? 'with' : 'as');
    let best = this.bestTimes.get(key) ?? Infinity;
    let sessionOnly = false;
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved > 0 && saved < best) best = saved;
      if (elapsed < best) localStorage.setItem(key, String(elapsed));
    } catch {
      sessionOnly = true;
    }
    this.bestTimes.set(key, Math.min(elapsed, best));
    return { isBest: elapsed < best, best: this.bestTimes.get(key), sessionOnly };
  }

  show({flyWithDon, domain, elapsed, reserve, rescued, cleared, total, score}) {
    if (total !== 8 || cleared !== total || !Number.isFinite(elapsed) || elapsed <= 0) return false;
    const {isBest, best, sessionOnly} = this.recordTime(flyWithDon, elapsed);
    const run = this.run = {
      grade: gradeRun(elapsed, reserve, rescued),
      title: 'Operation complete',
      role: (flyWithDon ? 'Fly with The Don' : 'Play as The Don') + ' · ' + domain.toUpperCase(),
      sector: 'Cave Sector',
      time: timeLabel(elapsed),
      reserve: Math.floor(reserve) + '%',
      gates: cleared + ' / ' + total,
      score: Math.round(score).toLocaleString('en-US'),
      isBest, rescued
    };
    run.message = run.role + ' · ' + run.sector + ' · Rank ' + run.grade + ' · ' +
      run.score + ' points · ' + run.gates + ' gates in ' + run.time + ' · ' + run.reserve + ' reserve' +
      (rescued ? ' · Rescue used' : '');
    for (const key of ['grade', 'title', 'role', 'sector', 'time', 'reserve', 'score', 'gates']) {
      document.getElementById('rc-' + key).textContent = run[key];
    }
    const badge = document.getElementById('rc-pb-badge');
    badge.textContent = sessionOnly ? 'Session best' : 'New personal best';
    badge.hidden = !isBest;
    this.feedback.textContent = (rescued ? 'Rescue used. ' : '') +
      (sessionOnly ? 'Session best ' : 'Role best ') + timeLabel(best) + '.';
    if (!this.dialog.open) this.dialog.showModal();
    return true;
  }

  async copy() {
    const run = this.run;
    if (!run) return;
    const text = run.message + ' ' + SITE;
    try {
      await navigator.clipboard.writeText(text);
      if (this.run === run) this.feedback.textContent = 'Score copied.';
    } catch {
      if (this.run !== run) return;
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.rows = 3;
      field.style.width = '100%';
      field.setAttribute('aria-label', 'Score to copy');
      field.value = text;
      this.feedback.textContent = 'Select and copy your score below.';
      this.feedback.append(field);
      field.focus();
      field.select();
    }
  }

  hide() {
    this.run = null;
    if (this.dialog.open) this.dialog.close();
  }
}
