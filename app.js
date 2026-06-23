const STORAGE_KEY = "life-wall-private-prototype-v3";

const themes = [
  { id: "emerald", name: "深绿", note: "默认主视觉", primary: "#17382f", secondary: "#2f6656", accent: "#c3d978", warm: "#df7b42" },
  { id: "mist", name: "雾蓝", note: "安静清爽", primary: "#24394a", secondary: "#6b8d9a", accent: "#c8dad8", warm: "#d58b65" },
  { id: "cream", name: "奶油白", note: "柔和明亮", primary: "#75684d", secondary: "#c7b68d", accent: "#f1dfac", warm: "#c9784d" },
  { id: "amber", name: "暖橙", note: "温暖生活感", primary: "#593624", secondary: "#b96d42", accent: "#f0c27b", warm: "#d85b35" },
  { id: "violet", name: "灰紫", note: "克制浪漫", primary: "#373146", secondary: "#7d718f", accent: "#d9c8e7", warm: "#c77a64" },
  { id: "ink", name: "墨黑", note: "更沉稳", primary: "#111917", secondary: "#44504a", accent: "#aeb9a2", warm: "#c56f3d" }
];

const defaultEntries = [
  { id: "entry-letter-1", type: "letter", title: "写给TA", body: "有些话，放在心里很久了。今天想慢慢写给你，不急着你看完，也不需要立刻回应。", date: "2026-05-16", author: "我", words: 1283 },
  { id: "entry-photo-1", type: "photo", title: "第一次一起旅行的日子", body: "那天的海风很温柔，阳光刚刚好。我们在陌生的城市，却有了熟悉的感觉。", date: "2026-05-12", author: "TA" },
  { id: "entry-plan-1", type: "plan", title: "周末一起做早餐", body: "买新鲜的食材；尝试一个新食谱", date: "2026-05-11", author: "我", done: 1, total: 2 },
  { id: "entry-message-1", type: "message", title: "关于我们的100件小事", body: "想到一起去看一场展览，一起养一盆植物，一起把普通日子过得更有记忆点。", date: "2026-05-06", author: "TA" },
  { id: "entry-message-2", type: "message", title: "今天想记录一句", body: "刚睡醒的时候突然想到你。天气有点阴，但心里不是。", date: "2026-06-22", author: "我" }
];

const defaultState = {
  activeScreen: "home",
  activeFilter: "all",
  searchTerm: "",
  themeId: "emerald",
  intensity: 0,
  angle: 135,
  entries: defaultEntries,
  weather: {
    city: "杭州",
    temperature: 22,
    condition: "小雨",
    suggestion: "出门记得带伞",
    tags: ["午后有雨", "紫外线偏强"],
    source: "demo",
    updatedAt: null,
    latitude: null,
    longitude: null
  },
  sync: {
    provider: "supabase",
    url: "",
    anonKey: "",
    spaceId: "",
    lastSyncedAt: null
  }
};

let state = loadState();

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...defaultState,
      ...stored,
      weather: { ...defaultState.weather, ...(stored.weather || {}) },
      sync: { ...defaultState.sync, ...(stored.sync || {}) },
      entries: Array.isArray(stored.entries) ? stored.entries : defaultEntries
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function themeById(id = state.themeId) {
  return themes.find((theme) => theme.id === id) || themes[0];
}

function hexToRgb(hex) {
  const value = parseInt(hex.replace("#", ""), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbToHex({ r, g, b }) {
  const toHex = (number) => Math.round(Math.max(0, Math.min(255, number))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mix(hex, amount) {
  const rgb = hexToRgb(hex);
  const target = amount >= 0 ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
  const weight = Math.abs(amount);
  return rgbToHex({
    r: rgb.r + (target.r - rgb.r) * weight,
    g: rgb.g + (target.g - rgb.g) * weight,
    b: rgb.b + (target.b - rgb.b) * weight
  });
}

function applyTheme() {
  const theme = themeById();
  const tone = Number(state.intensity || 0) / 100;
  const root = document.documentElement;
  root.style.setProperty("--primary", mix(theme.primary, tone));
  root.style.setProperty("--secondary", mix(theme.secondary, tone * .7));
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--warm", theme.warm);
  root.style.setProperty("--gradient-angle", `${state.angle || 135}deg`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mix(theme.primary, tone));
}

function escapeHtml(text = "") {
  return String(text).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function weekdayFor(dateString) {
  const day = new Date(`${dateString}T00:00:00`).getDay();
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][day];
}

function shortDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

function typeMeta(type) {
  return {
    letter: { label: "长信", icon: "▧", color: "orange" },
    message: { label: "留言", icon: "▤", color: "" },
    plan: { label: "计划", icon: "☑", color: "orange" },
    photo: { label: "照片", icon: "▣", color: "orange" }
  }[type] || { label: "记录", icon: "•", color: "" };
}

function sortedEntries() {
  return [...state.entries].sort((a, b) => b.date.localeCompare(a.date));
}

function searchedEntries(entries) {
  const term = (state.searchTerm || "").trim().toLowerCase();
  if (!term) return entries;
  return entries.filter((entry) => `${entry.title} ${entry.body} ${entry.author}`.toLowerCase().includes(term));
}

function countByType(type) {
  return state.entries.filter((entry) => entry.type === type).length;
}

function planItems(entry) {
  return entry.body.split(/[;；\n]/).map((item) => item.trim()).filter(Boolean);
}

function entryBody(entry) {
  if (entry.type !== "plan") return `<p class="entry-body">${escapeHtml(entry.body)}</p>`;
  const items = planItems(entry);
  return `
    <div class="plan-preview">
      ${items.map((item, index) => `
        <button class="plan-row ${index < (entry.done || 0) ? "done" : ""}" data-toggle-plan="${entry.id}" data-plan-index="${index}" type="button">
          <span class="check-box">${index < (entry.done || 0) ? "✓" : ""}</span>
          <span>${escapeHtml(item)}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function renderEntry(entry, options = {}) {
  const meta = typeMeta(entry.type);
  const footer = entry.type === "letter"
    ? `共 ${entry.words || Math.max(120, entry.body.length * 2)} 字`
    : entry.type === "plan"
      ? `已完成 ${entry.done || 0}/${entry.total || Math.max(1, planItems(entry).length)}`
      : `${entry.author || "我"} 添加`;
  return `
    <article class="timeline-item" data-entry-id="${entry.id}">
      <div class="timeline-date">
        <div class="date-pill"><b>${shortDate(entry.date)}</b><small>${weekdayFor(entry.date)}</small></div>
        <span class="date-dot ${meta.color}"></span>
      </div>
      <div class="entry-card">
        <div class="entry-top">
          <div class="entry-icon">${meta.icon}</div>
          <div class="entry-title"><h3>${escapeHtml(entry.title)}</h3>${options.showDate ? `<small>${entry.date}</small>` : ""}</div>
          <span class="tag ${meta.color}">${meta.label}</span>
        </div>
        ${entryBody(entry)}
        <div class="entry-footer">
          <small>${footer}</small>
          ${entry.type === "photo" ? `<div class="thumbnail" aria-hidden="true"></div>` : ""}
        </div>
        <div class="entry-actions">
          <button class="text-action" data-view-entry="${entry.id}" type="button">查看</button>
          <button class="text-action danger-text" data-delete-entry="${entry.id}" type="button">删除</button>
        </div>
      </div>
    </article>
  `;
}

function weatherIcon(condition = "") {
  if (/雨|阵雨|雷/.test(condition)) return "☔";
  if (/雪/.test(condition)) return "❄";
  if (/晴/.test(condition)) return "☀";
  if (/云|阴/.test(condition)) return "☁";
  return "☼";
}

function renderWeatherBar() {
  const weather = state.weather;
  const updated = weather.updatedAt ? `更新于 ${new Date(weather.updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}` : "可定位更新";
  return `
    <aside class="weather-bar" aria-label="今日天气">
      <button class="weather-settings" id="openWeatherSettings" type="button">设置</button>
      <div class="weather-main">
        <div class="weather-title">
          <div class="weather-icon">${weatherIcon(weather.condition)}</div>
          <div><b>今日天气</b><small>${escapeHtml(weather.city)} · ${escapeHtml(weather.condition)} · ${updated}</small></div>
        </div>
        <div class="temperature">${Math.round(weather.temperature)}°</div>
      </div>
      <div class="weather-chips">
        <span class="chip">${escapeHtml(weather.suggestion)}</span>
        ${(weather.tags || []).map((tag, index) => `<span class="chip ${index ? "warn" : ""}">${escapeHtml(tag)}</span>`).join("")}
      </div>
    </aside>
  `;
}

function renderHome() {
  const entries = searchedEntries(sortedEntries()).slice(0, 4);
  const searchNote = state.searchTerm ? `搜索：${state.searchTerm}` : "不做聊天，只留值得回看的片段";
  $("#homeScreen").innerHTML = `
    ${renderWeatherBar()}
    <section class="summary-card">
      <h2>我们的小家</h2>
      <p>把日常的点滴，留在只属于我们的时光里。</p>
      <div class="metrics-row">
        <div class="metric"><b>${countByType("message")}</b><small>条留言</small></div>
        <div class="metric"><b>${countByType("letter")}</b><small>封长信</small></div>
        <div class="metric"><b>${countByType("plan")}</b><small>个计划</small></div>
      </div>
    </section>
    <div class="section-heading"><div><h3>最近更新</h3><p>${escapeHtml(searchNote)}</p></div><span class="status-pill">我和TA</span></div>
    <div class="timeline-list">${entries.length ? entries.map((entry) => renderEntry(entry)).join("") : `<div class="empty-state">没有找到对应内容</div>`}</div>
  `;
  $("#openWeatherSettings")?.addEventListener("click", openWeatherDialog);
}

function renderFilter(active) {
  const filters = [["all", "全部"], ["letter", "长信"], ["message", "留言"], ["plan", "计划"], ["photo", "照片"]];
  return `<div class="timeline-filter">${filters.map(([id, label]) => `<button class="filter-button ${active === id ? "active" : ""}" data-filter="${id}">${label}</button>`).join("")}</div>`;
}

function renderTimeline() {
  const active = state.activeFilter || "all";
  const entries = searchedEntries(sortedEntries().filter((entry) => active === "all" || entry.type === active));
  $("#timelineScreen").innerHTML = `
    <section class="summary-card">
      <h2>本月记录</h2>
      <p>长信、留言、计划和照片都会在这里慢慢沉淀。</p>
      <div class="metrics-row">
        <div class="metric"><b>${state.entries.length}</b><small>条记录</small></div>
        <div class="metric"><b>${countByType("letter")}</b><small>封长信</small></div>
        <div class="metric"><b>${countByType("plan")}</b><small>个计划</small></div>
      </div>
    </section>
    ${renderFilter(active)}
    <div class="timeline-list">${entries.length ? entries.map((entry) => renderEntry(entry, { showDate: true })).join("") : `<div class="empty-state">这里还没有对应记录</div>`}</div>
  `;
  $$(".filter-button").forEach((button) => button.addEventListener("click", () => {
    state.activeFilter = button.dataset.filter;
    saveState();
    renderTimeline();
  }));
}

function renderThemeScreen() {
  const activeTheme = themeById();
  $("#themeScreen").innerHTML = `
    <section class="theme-card">
      <h3>主题色</h3>
      <div class="theme-grid">
        ${themes.map((theme) => `
          <button class="theme-option ${theme.id === state.themeId ? "active" : ""}" data-theme="${theme.id}">
            <div class="swatch" style="--swatch-gradient: linear-gradient(135deg, ${theme.primary}, ${theme.secondary})"></div>
            <div class="theme-row"><div><b>${theme.name}</b><small>${theme.note}</small></div><span class="theme-icon">✓</span></div>
          </button>
        `).join("")}
      </div>
    </section>
    <section class="settings-card">
      <h3>渐变微调</h3>
      <div class="slider-row"><label for="intensityRange">深浅</label><input id="intensityRange" type="range" min="-20" max="18" value="${state.intensity || 0}"></div>
      <p class="setting-copy">只允许在预设主题内微调，避免自由配色带来的廉价感。</p>
      <div class="direction-buttons">${[[135, "↘"], [90, "↓"], [45, "↙"], [180, "→"]].map(([angle, label]) => `<button class="direction-button ${Number(state.angle) === angle ? "active" : ""}" data-angle="${angle}">${label}</button>`).join("")}</div>
    </section>
    <section class="settings-card">
      <h3>首页预览</h3>
      <div class="preview-stack">
        <div class="mini-preview"><b>${activeTheme.name} · 小家</b><p>顶部渐变、按钮、标签和导航会一起变化。</p></div>
        <div class="mini-card"><b>今日天气</b><p class="muted">${escapeHtml(state.weather.city)} ${Math.round(state.weather.temperature)}° ${escapeHtml(state.weather.condition)} · ${escapeHtml(state.weather.suggestion)}</p></div>
        <div class="mini-card"><b>双人链接</b><p class="muted">复制链接给 TA，TA 打开即可导入当前小家。</p></div>
      </div>
    </section>
    <section class="settings-card">
      <div class="profile-pair"><div><h3>共享设置</h3><p class="setting-copy">静态版支持链接同步；实时双向同步需要云端数据库。</p></div><div class="avatar-pair"><span class="avatar">我</span><span class="avatar">TA</span></div></div>
    </section>
  `;
  $$(".theme-option").forEach((button) => button.addEventListener("click", () => {
    state.themeId = button.dataset.theme;
    saveState();
    renderAll();
    showToast(`已切换到${themeById().name}主题`);
  }));
  $("#intensityRange").addEventListener("input", (event) => {
    state.intensity = Number(event.target.value);
    applyTheme();
    saveState();
  });
  $$(".direction-button").forEach((button) => button.addEventListener("click", () => {
    state.angle = Number(button.dataset.angle);
    saveState();
    renderAll();
  }));
}

function setScreen(screen) {
  state.activeScreen = screen;
  saveState();
  $$(".screen").forEach((section) => section.classList.remove("active"));
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.screen === screen));
  $("#homeScreen").classList.toggle("active", screen === "home");
  $("#timelineScreen").classList.toggle("active", screen === "timeline");
  $("#themeScreen").classList.toggle("active", screen === "theme");
  const titles = { home: ["OUR HOME", "小家"], timeline: ["TIMELINE", "时间线"], theme: ["STYLE", "个性化"] };
  $("#screenEyebrow").textContent = titles[screen][0];
  $("#screenTitle").textContent = titles[screen][1];
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderAll() {
  applyTheme();
  renderHome();
  renderTimeline();
  renderThemeScreen();
  setScreen(state.activeScreen || "home");
}

function addEntry(event) {
  event.preventDefault();
  const type = $("#entryType").value;
  const title = $("#entryTitle").value.trim();
  const body = $("#entryBody").value.trim();
  if (!title || !body) return showToast("标题和内容都要写一点");
  const entry = { id: `${type}-${Date.now()}`, type, title, body, date: new Date().toISOString().slice(0, 10), author: "我" };
  if (type === "letter") entry.words = Math.max(120, body.length * 2);
  if (type === "plan") {
    const count = Math.max(1, planItems(entry).length);
    entry.total = count;
    entry.done = 0;
  }
  state.entries.unshift(entry);
  state.activeScreen = type === "letter" || type === "photo" ? "timeline" : "home";
  state.activeFilter = "all";
  saveState();
  $("#composerDialog").close();
  $("#composerForm").reset();
  renderAll();
  showToast("已添加到小家");
}

function findEntry(id) {
  return state.entries.find((entry) => entry.id === id);
}

function openEntryDetail(id) {
  const entry = findEntry(id);
  if (!entry) return;
  const meta = typeMeta(entry.type);
  $("#detailDialog").dataset.entryId = id;
  $("#detailType").textContent = meta.label.toUpperCase();
  $("#detailTitle").textContent = entry.title;
  $("#detailMeta").textContent = `${entry.date} · ${weekdayFor(entry.date)} · ${entry.author || "我"}`;
  $("#detailBody").innerHTML = entry.type === "plan"
    ? `<div class="plan-preview detail-plan">${planItems(entry).map((item, index) => `<button class="plan-row ${index < (entry.done || 0) ? "done" : ""}" data-toggle-plan="${entry.id}" data-plan-index="${index}" type="button"><span class="check-box">${index < (entry.done || 0) ? "✓" : ""}</span><span>${escapeHtml(item)}</span></button>`).join("")}</div>`
    : `<p>${escapeHtml(entry.body).replace(/\n/g, "<br>")}</p>`;
  if (!$("#detailDialog").open) $("#detailDialog").showModal();
}

function deleteEntry(id) {
  const entry = findEntry(id);
  if (!entry) return;
  if (!confirm(`确定删除“${entry.title}”吗？`)) return;
  state.entries = state.entries.filter((item) => item.id !== id);
  saveState();
  if ($("#detailDialog").open) $("#detailDialog").close();
  renderAll();
  showToast("已删除");
}

function togglePlan(entryId, index) {
  const entry = findEntry(entryId);
  if (!entry || entry.type !== "plan") return;
  const current = entry.done || 0;
  entry.done = index < current ? index : index + 1;
  entry.total = Math.max(entry.total || 0, planItems(entry).length);
  saveState();
  renderAll();
  if ($("#detailDialog").open) openEntryDetail(entryId);
}

function bytesToBase64Url(bytes) {
  let binary = "";
  bytes.forEach((byte) => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(text) {
  const normalized = text.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(text.length / 4) * 4, "=");
  return Uint8Array.from(atob(normalized), (char) => char.charCodeAt(0));
}

function createSharePayload() {
  return { v: 4, exportedAt: new Date().toISOString(), themeId: state.themeId, intensity: state.intensity, angle: state.angle, weather: state.weather, entries: state.entries, sync: state.sync };
}

function encodeSharePayload(payload) {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

function decodeSharePayload(encoded) {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(encoded)));
}

function currentBaseUrl() {
  return window.location.href.split("#")[0];
}

function generateShareLink() {
  return `${currentBaseUrl()}#sync=${encodeSharePayload(createSharePayload())}`;
}

function refreshShareLink() {
  $("#shareLink").value = generateShareLink();
}

async function copyShareLink() {
  refreshShareLink();
  const link = $("#shareLink").value;
  try {
    await navigator.clipboard.writeText(link);
    showToast("双人链接已复制");
  } catch {
    $("#shareLink").select();
    document.execCommand("copy");
    showToast("已选中链接，可以手动复制");
  }
}

function extractSyncCode(input) {
  const text = input.trim();
  if (!text) return "";
  const hashMatch = text.match(/[#&?]sync=([^&]+)/);
  return hashMatch ? decodeURIComponent(hashMatch[1]) : text;
}

function importSharePayload(raw, options = {}) {
  const code = extractSyncCode(raw);
  if (!code) return false;
  const payload = decodeSharePayload(code);
  if (!Array.isArray(payload.entries)) throw new Error("同步内容格式不正确");
  const existingIds = new Set(state.entries.map((entry) => entry.id));
  const incoming = payload.entries.map((entry) => ({ ...entry, id: entry.id || `${entry.type}-${Date.now()}-${Math.random().toString(16).slice(2)}` }));
  state.entries = [...incoming.filter((entry) => !existingIds.has(entry.id)), ...state.entries];
  if (payload.themeId) state.themeId = payload.themeId;
  if (Number.isFinite(payload.intensity)) state.intensity = payload.intensity;
  if (Number.isFinite(payload.angle)) state.angle = payload.angle;
  if (payload.weather) state.weather = { ...state.weather, ...payload.weather };
  if (payload.sync) state.sync = { ...state.sync, ...payload.sync };
  state.activeScreen = "home";
  state.activeFilter = "all";
  saveState();
  renderAll();
  if (!options.silent) showToast("已导入 TA 的小家内容");
  return true;
}

function openShareDialog() {
  refreshShareLink();
  loadSyncForm();
  $("#importPayload").value = "";
  $("#shareDialog").showModal();
}


function normalizeSupabaseUrl(url) {
  return url.trim().replace(/\/+$/, "");
}

function generateRandomSpaceId() {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return `wall-${bytesToBase64Url(bytes).toLowerCase()}`;
}

function loadSyncForm() {
  if (!$("#syncUrl")) return;
  $("#syncUrl").value = state.sync?.url || "";
  $("#syncAnonKey").value = state.sync?.anonKey || "";
  $("#syncSpaceId").value = state.sync?.spaceId || "";
}

function saveSyncSettings() {
  state.sync = {
    provider: "supabase",
    url: normalizeSupabaseUrl($("#syncUrl").value),
    anonKey: $("#syncAnonKey").value.trim(),
    spaceId: $("#syncSpaceId").value.trim(),
    lastSyncedAt: state.sync?.lastSyncedAt || null
  };
  saveState();
  refreshShareLink();
  showToast("同步设置已保存");
}

function requireSyncSettings() {
  saveSyncSettings();
  if (!state.sync.url || !state.sync.anonKey || !state.sync.spaceId) {
    throw new Error("先填写 Supabase URL、anon key 和空间码");
  }
}

function syncHeaders(extra = {}) {
  return {
    apikey: state.sync.anonKey,
    Authorization: `Bearer ${state.sync.anonKey}`,
    "Content-Type": "application/json",
    ...extra
  };
}

function cloudPayload() {
  return {
    v: 4,
    exportedAt: new Date().toISOString(),
    themeId: state.themeId,
    intensity: state.intensity,
    angle: state.angle,
    weather: state.weather,
    entries: state.entries
  };
}

async function pushCloudSync() {
  try {
    requireSyncSettings();
    showToast("正在上传到云端...");
    const response = await fetch(`${state.sync.url}/rest/v1/life_wall_spaces?on_conflict=id`, {
      method: "POST",
      headers: syncHeaders({ Prefer: "resolution=merge-duplicates,return=representation" }),
      body: JSON.stringify({ id: state.sync.spaceId, payload: cloudPayload(), updated_at: new Date().toISOString() })
    });
    if (!response.ok) throw new Error(await response.text() || "上传失败");
    state.sync.lastSyncedAt = new Date().toISOString();
    saveState();
    refreshShareLink();
    showToast("已上传到云端");
  } catch (error) {
    showToast(error.message || "上传失败");
  }
}

async function pullCloudSync() {
  try {
    requireSyncSettings();
    showToast("正在从云端刷新...");
    const url = `${state.sync.url}/rest/v1/life_wall_spaces?id=eq.${encodeURIComponent(state.sync.spaceId)}&select=payload,updated_at&limit=1`;
    const response = await fetch(url, { headers: syncHeaders() });
    if (!response.ok) throw new Error(await response.text() || "刷新失败");
    const rows = await response.json();
    if (!rows.length) throw new Error("云端还没有这个空间，先上传一次");
    const payload = rows[0].payload;
    if (!payload || !Array.isArray(payload.entries)) throw new Error("云端数据格式不正确");
    state.entries = payload.entries;
    if (payload.themeId) state.themeId = payload.themeId;
    if (Number.isFinite(payload.intensity)) state.intensity = payload.intensity;
    if (Number.isFinite(payload.angle)) state.angle = payload.angle;
    if (payload.weather) state.weather = { ...state.weather, ...payload.weather };
    state.sync.lastSyncedAt = rows[0].updated_at || new Date().toISOString();
    saveState();
    renderAll();
    loadSyncForm();
    showToast("已从云端刷新");
  } catch (error) {
    showToast(error.message || "刷新失败");
  }
}
function handleHashImport() {
  if (!window.location.hash.includes("sync=")) return;
  try {
    importSharePayload(window.location.hash, { silent: true });
    history.replaceState(null, "", currentBaseUrl());
    showToast("已从双人链接导入内容");
  } catch {
    showToast("双人链接无法导入");
  }
}

const weatherCodeMap = { 0: "晴", 1: "晴间多云", 2: "多云", 3: "阴", 45: "雾", 48: "雾", 51: "小雨", 53: "小雨", 55: "小雨", 56: "冻雨", 57: "冻雨", 61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨", 71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒", 80: "阵雨", 81: "阵雨", 82: "强阵雨", 85: "阵雪", 86: "阵雪", 95: "雷阵雨", 96: "雷阵雨", 99: "雷阵雨" };

function weatherSuggestion({ condition, rainProbability, uvIndex, maxTemp, minTemp }) {
  if (/雨|雷/.test(condition) || rainProbability >= 45) return "出门记得带伞";
  if (uvIndex >= 6) return "今天阳光很强";
  if (maxTemp >= 32) return "今天偏热，记得补水";
  if (minTemp <= 6) return "早晚偏冷，记得加衣";
  return "适合出门走走";
}

async function fetchForecast(latitude, longitude, cityLabel) {
  const params = new URLSearchParams({ latitude, longitude, current: "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m,apparent_temperature,is_day", daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max", forecast_days: "1", timezone: "auto" });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("天气接口不可用");
  const data = await response.json();
  const condition = weatherCodeMap[data.current.weather_code] || "多云";
  const rainProbability = data.daily.precipitation_probability_max?.[0] ?? 0;
  const uvIndex = data.daily.uv_index_max?.[0] ?? 0;
  const maxTemp = data.daily.temperature_2m_max?.[0] ?? data.current.temperature_2m;
  const minTemp = data.daily.temperature_2m_min?.[0] ?? data.current.temperature_2m;
  state.weather = { city: cityLabel, temperature: data.current.temperature_2m, condition, suggestion: weatherSuggestion({ condition, rainProbability, uvIndex, maxTemp, minTemp }), tags: [`降雨 ${Math.round(rainProbability)}%`, `紫外线 ${Math.round(uvIndex)}`], source: "open-meteo", updatedAt: new Date().toISOString(), latitude, longitude };
  saveState();
  renderAll();
}

async function updateWeatherByCity(cityName) {
  const name = cityName.trim();
  if (!name) return showToast("先输入城市名");
  showToast("正在更新天气...");
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=zh&format=json`);
  if (!response.ok) throw new Error("城市搜索失败");
  const data = await response.json();
  const place = data.results?.[0];
  if (!place) throw new Error("没有找到这个城市");
  await fetchForecast(String(place.latitude), String(place.longitude), place.name);
  showToast("天气已更新");
}

function updateWeatherByLocation() {
  if (!navigator.geolocation) return showToast("这个浏览器不支持定位");
  showToast("正在获取当前位置...");
  navigator.geolocation.getCurrentPosition(async (position) => {
    try {
      await fetchForecast(String(position.coords.latitude), String(position.coords.longitude), "当前位置");
      showToast("天气已按当前位置更新");
      $("#weatherDialog").close();
    } catch (error) {
      showToast(error.message || "天气更新失败");
    }
  }, () => showToast("没有获得定位权限"), { enableHighAccuracy: false, timeout: 10000, maximumAge: 1800000 });
}

function openWeatherDialog() {
  $("#weatherCityInput").value = state.weather.city === "当前位置" ? "" : state.weather.city;
  $("#weatherDialog").showModal();
}

function searchContent() {
  const value = prompt("搜索小家内容", state.searchTerm || "");
  if (value === null) return;
  state.searchTerm = value.trim();
  saveState();
  renderAll();
  showToast(state.searchTerm ? `正在搜索：${state.searchTerm}` : "已清除搜索");
}

function bindEvents() {
  $$(".nav-item").forEach((item) => item.addEventListener("click", () => setScreen(item.dataset.screen)));
  $("#openComposer").addEventListener("click", () => { $("#composerDialog").showModal(); setTimeout(() => $("#entryTitle").focus(), 50); });
  $("#cancelComposer").addEventListener("click", () => $("#composerDialog").close());
  $("#closeComposer").addEventListener("click", () => $("#composerDialog").close());
  $("#composerForm").addEventListener("submit", addEntry);

  $("#searchBtn").addEventListener("click", searchContent);
  $("#moreBtn").addEventListener("click", openShareDialog);
  $("#closeShare").addEventListener("click", () => $("#shareDialog").close());
  $("#closeShareBottom").addEventListener("click", () => $("#shareDialog").close());
  $("#refreshShareLink").addEventListener("click", () => { refreshShareLink(); showToast("链接已重新生成"); });
  $("#copyShareLink").addEventListener("click", copyShareLink);
  $("#generateSpaceId").addEventListener("click", () => { $("#syncSpaceId").value = generateRandomSpaceId(); saveSyncSettings(); });
  $("#saveSyncSettings").addEventListener("click", saveSyncSettings);
  $("#pushCloudSync").addEventListener("click", pushCloudSync);
  $("#pullCloudSync").addEventListener("click", pullCloudSync);
  $("#importShareLink").addEventListener("click", () => {
    try {
      if (importSharePayload($("#importPayload").value)) $("#shareDialog").close();
    } catch (error) {
      showToast(error.message || "导入失败");
    }
  });

  $("#closeWeather").addEventListener("click", () => $("#weatherDialog").close());
  $("#useLocationWeather").addEventListener("click", updateWeatherByLocation);
  $("#saveCityWeather").addEventListener("click", async () => {
    try {
      await updateWeatherByCity($("#weatherCityInput").value);
      $("#weatherDialog").close();
    } catch (error) {
      showToast(error.message || "天气更新失败");
    }
  });

  $("#closeDetail").addEventListener("click", () => $("#detailDialog").close());
  $("#closeDetailBottom").addEventListener("click", () => $("#detailDialog").close());
  $("#deleteEntry").addEventListener("click", () => deleteEntry($("#detailDialog").dataset.entryId));

  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view-entry]");
    if (viewButton) return openEntryDetail(viewButton.dataset.viewEntry);
    const deleteButton = event.target.closest("[data-delete-entry]");
    if (deleteButton) return deleteEntry(deleteButton.dataset.deleteEntry);
    const planButton = event.target.closest("[data-toggle-plan]");
    if (planButton) return togglePlan(planButton.dataset.togglePlan, Number(planButton.dataset.planIndex));
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

bindEvents();
handleHashImport();
renderAll();