// ===== Nav scroll & mobile =====
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelector('.nav-links');

window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
});

navToggle?.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ===== Hero stat counter =====
function animateCounter(el) {
  const target = parseFloat(el.dataset.count);
  const isFloat = target < 1;
  const duration = 2000;
  const start = performance.now();

  function tick(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = target * eased;
    el.textContent = isFloat ? val.toFixed(6) : Math.floor(val).toLocaleString();
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const statObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        statObserver.unobserve(e.target);
      }
    });
  },
  { threshold: 0.5 }
);

document.querySelectorAll('.stat-value').forEach((el) => statObserver.observe(el));

// ===== Scroll reveal =====
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

document
  .querySelectorAll(
    '.theorem-item, .flow-node, .chart-card, .tl-item, .bib-list li, .simulator-panel'
  )
  .forEach((el) => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });

// ===== Heatmap canvas =====
function drawHeatmap() {
  const canvas = document.getElementById('heatmap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Ocean gradient background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0c4a6e');
  bg.addColorStop(0.5, '#082f49');
  bg.addColorStop(1, '#451a03');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Grid of meeting probabilities (all near zero, tiny hot spots)
  const cols = 40;
  const rows = 28;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      // Fake probability: near 0 everywhere
      let p = Math.random() * 0.02;
      // Desert regions slightly warmer (still tiny)
      if (x > cols * 0.55 && y < rows * 0.4) p += Math.random() * 0.03;
      // Ocean — cold
      if (y > rows * 0.5) p *= 0.3;

      const r = Math.floor(14 + p * 400);
      const g = Math.floor(116 + p * 200);
      const b = Math.floor(144 - p * 100);
      const a = 0.15 + p * 2;

      ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(a, 0.9)})`;
      ctx.fillRect(x * cellW, y * cellH, cellW - 1, cellH - 1);
    }
  }

  // Labels
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px JetBrains Mono, monospace';
  ctx.fillText('大西洋', 20, h - 15);
  ctx.fillText('撒哈拉', w - 70, 25);
  ctx.fillText('p → 0', w / 2 - 15, h / 2);
}

drawHeatmap();

// ===== Mini timeline events =====
const almostMeetings = [
  { year: '1847', text: '骆驼商队途经海岸 — 鲨鱼在 300 km 外；记录为"嗅觉级接近"' },
  { year: '1962', text: '水族馆试图运入沙样 — 鲨鱼拒绝靠近展缸东侧 0.5 m' },
  { year: '2008', text: '迪拜填海工程 — 理论交叉区形成 72 小时后因退相干崩溃' },
  { year: '2023', text: '深海相机拍到沙粒 — 后经同位素分析来自撒哈拉，非相遇' },
];

const miniTimeline = document.getElementById('miniTimeline');
almostMeetings.forEach((ev) => {
  const div = document.createElement('div');
  div.className = 'mini-event';
  div.innerHTML = `<span class="year">${ev.year}</span><span>${ev.text}</span>`;
  miniTimeline?.appendChild(div);
});

// ===== Simulator =====
const salinity = document.getElementById('salinity');
const humidity = document.getElementById('humidity');
const drift = document.getElementById('drift');
const coherence = document.getElementById('coherence');
const salinityVal = document.getElementById('salinityVal');
const humidityVal = document.getElementById('humidityVal');
const driftVal = document.getElementById('driftVal');
const coherenceVal = document.getElementById('coherenceVal');
const runSim = document.getElementById('runSim');
const probValue = document.getElementById('probValue');
const probArc = document.getElementById('probArc');
const simLog = document.getElementById('simLog');

const CIRC = 327; // ~2*pi*52

function bindSlider(input, output) {
  input?.addEventListener('input', () => {
    output.textContent = input.value;
  });
}

bindSlider(salinity, salinityVal);
bindSlider(humidity, humidityVal);
bindSlider(drift, driftVal);
bindSlider(coherence, coherenceVal);

function pseudoProbability() {
  const s = +salinity.value;
  const h = +humidity.value;
  const d = +drift.value;
  const c = +coherence.value;

  // Absurd formula: always tiny, occasionally slightly less tiny
  const osmotic = Math.abs(s - 35) * 0.0001;
  const desert = (100 - h) * 0.00001;
  const plate = Math.abs(d - 4) * 0.00005;
  const quantum = (100 - c) * 0.00002;
  const base = 0.000001;
  const bonus = s > 40 && h > 80 ? 0.0001 : 0; // fake "oasis" zone
  return Math.max(base, base + bonus - osmotic - desert - plate - quantum + Math.random() * 0.000002);
}

function updateRing(p) {
  const pct = Math.min(p * 100, 0.01); // cap display
  const offset = CIRC - (pct / 0.01) * CIRC * 0.15;
  probArc.style.strokeDashoffset = Math.max(offset, CIRC - 5);
  probValue.textContent = p < 0.00001 ? p.toExponential(2) + '%' : p.toFixed(6) + '%';
}

function addLog(text, type = '') {
  const p = document.createElement('p');
  p.className = `log-line ${type}`;
  p.textContent = `> ${text}`;
  simLog.appendChild(p);
  simLog.scrollTop = simLog.scrollHeight;
}

runSim?.addEventListener('click', async () => {
  simLog.innerHTML = '';
  addLog('初始化 CSME 蒙特卡洛引擎 v9.2…', 'log-system');
  addLog(`盐度=${salinity.value}‰, 湿度=${humidity.value}%, 漂移=${drift.value}cm/a`);

  const steps = [
    '加载洋流场 & 沙丘 DEM…',
    '构建骆驼驼峰波函数…',
    '施加互斥边界条件 Γ…',
    '运行 10⁶ 次随机游走…',
    '检验渗透压屏障穿越事件…',
    '汇总：有效相遇 = 0（再次）',
  ];

  for (const step of steps) {
    await new Promise((r) => setTimeout(r, 350));
    addLog(step);
  }

  const p = pseudoProbability();
  updateRing(p);

  if (p > 0.00005) {
    addLog('警告：检测到异常高概率区！正在复查…', 'log-warn');
    await new Promise((r) => setTimeout(r, 500));
    addLog('误报：一只海豹路过被误判为骆驼。', 'log-fail');
  } else {
    addLog(`最终概率 P = ${p.toExponential(3)} — 定理依然成立 ✓`, 'log-system');
  }
});

// Initial ring state
updateRing(0.000003);

// ===== Parallax on hero orbit =====
document.addEventListener('mousemove', (e) => {
  const orbit = document.getElementById('orbitSystem');
  if (!orbit) return;
  const rect = orbit.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = (e.clientX - cx) / rect.width;
  const dy = (e.clientY - cy) / rect.height;
  orbit.style.transform = `perspective(600px) rotateY(${dx * 8}deg) rotateX(${-dy * 8}deg)`;
});
