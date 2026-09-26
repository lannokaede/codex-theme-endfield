const token = location.hash.slice(1);
history.replaceState(null, '', location.pathname);
const $ = id => document.getElementById(id);
let config;
let dark = false;
async function api(route, body) {
  const response = await fetch(`/api/${route}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '操作失败');
  return result;
}
function status(message, error = false) { $('status').textContent = message; $('status').dataset.error = String(error); }
function read() {
  return { ...config, palette: $('palette').value, corner: $('corner').value, enabled: $('enabled').checked, interactions: $('interactions').checked,
    contour: { ...config.contour, enabled: $('contour').checked, animated: $('animated').checked },
    watermark: { ...config.watermark, enabled: $('watermark').checked }, loader: { ...config.loader, mode: $('loader').value },
    taskPlate: { ...config.taskPlate, complete: $('complete').checked } };
}
function preview() {
  if (!config) return;
  const next = read();
  document.documentElement.style.setProperty('--accent', next.palette === 'valley-yellow' ? '#fff500' : '#14d0d0');
  $('preview').contentWindow.postMessage({ type: 'endfield-preview', config: next, dark }, location.origin);
}
$('preview').addEventListener('load', preview);
$('settings').addEventListener('submit', event => event.preventDefault());
$('settings').addEventListener('change', () => { preview(); status('预览已更新，保存后生效。'); });
$('mode').onclick = () => { dark = !dark; $('mode').textContent = dark ? '切换浅色预览' : '切换深色预览'; preview(); };
async function save(launch) {
  $('fields').disabled = $('save').disabled = $('launch').disabled = true;
  status(launch ? '正在保存并启动，连接增强层可能需要数秒…' : '正在保存…');
  try {
    await api(launch ? 'launch' : 'save', { config: read(), skipPanel: $('skip').checked });
    status(launch ? '增强层已连接，正在关闭启动台。若窗口仍保留，可直接关闭，主题将在后台运行。' : '已保存。下次增强启动时生效；正在运行的客户端可用 Ctrl + Shift + E 调整。');
    if (launch) window.close();
  } catch (error) { status(error.message, true); }
  finally { $('fields').disabled = $('save').disabled = $('launch').disabled = false; }
}
$('save').onclick = () => save(false);
$('launch').onclick = () => save(true);
try {
  const result = await api('config'); config = result.config;
  $('palette').value = config.palette; $('corner').value = config.corner; $('loader').value = config.loader.mode;
  for (const [id, value] of Object.entries({ enabled: config.enabled, interactions: config.interactions, contour: config.contour.enabled, animated: config.contour.animated, watermark: config.watermark.enabled, complete: config.taskPlate.complete, skip: result.skipPanel })) $(id).checked = value;
  $('fields').disabled = $('save').disabled = $('launch').disabled = false;
  status('已载入现有设置。调整左侧选项，右侧实时预览。'); preview();
  setInterval(() => api('ping').catch(() => status('设置面板连接已断开，请从快捷方式重新打开。', true)), 15000);
} catch (error) { status(`读取设置失败：${error.message}`, true); }
