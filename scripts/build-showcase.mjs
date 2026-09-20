import { readFile, writeFile } from 'node:fs/promises';

// Self-contained SVG: reuse the credited repository emblem, with no external fonts/images.
const root = new URL('../', import.meta.url);
const emblem = (await readFile(new URL('assets/endfield-industries-icon.svg', root), 'utf8'))
  .replace(/^[\s\S]*?<g id="svg-def-game-logo">/, '').replace(/<\/g>\s*<\/svg>\s*$/, '');
const contours = Array.from({ length: 19 }, (_, i) => {
  const d = i * 15;
  return `<path d="M${1110-d} 130 C${1390-d} 150 ${1100-d} 360 ${1330-d} 460 S${1570-d} 640 ${1660-d} 900"/>`;
}).join('');
const ticks = Array.from({ length: 57 }, (_, i) => `<path d="M${72+i*26} 946v${i%4 ? 4 : 9}"/>`).join('');
const palettes = [
  { id: 'valley-yellow', name: 'Valley Yellow', label: '信号黄', accent: '#fff500', selected: '#929800', surface: '#d9ddce', full: 'enhanced-layer-demo.svg' },
  { id: 'wuling-cyan', name: 'Wuling Cyan', label: '武陵青', accent: '#14d0d0', selected: '#006a6a', surface: '#d3e8e5', full: 'wuling-cyan-demo.svg' },
];
for (const palette of palettes) {
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" role="img" aria-labelledby="title desc">
<title id="title">ChatGPT Endfield — ${palette.name}</title>
<desc id="desc">Editorial vector illustration of ${palette.name}, not a client screenshot. Paper-gray chat interface, topographic lines and the repository's Endfield Industries emblem.</desc>
<defs>
 <clipPath id="frame"><rect x="72" y="270" width="1456" height="636" rx="5"/></clipPath>
 <clipPath id="chat"><rect x="334" y="314" width="1194" height="592"/></clipPath>
 <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2 8L8-2M6 10L10 6" stroke="#121511" stroke-width="2"/></pattern>
 <g id="emblem">${emblem}</g>
 <g id="folder" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M0 2h6l2 3h10v11H0Z"/></g>
</defs>
<style>
 text{font-family:'Segoe UI','Microsoft YaHei',Arial,sans-serif;fill:#20251f}
 .mono{font-family:Consolas,'Microsoft YaHei',monospace;font-size:12px;letter-spacing:1.5px}
 .muted{fill:#71756b}.small{font-size:13px}.body{font-size:17px}
</style>
<rect width="1600" height="1000" fill="#e9eae3"/>
<path d="M72 55H1528" stroke="#bec1b6"/>
<rect x="72" y="55" width="52" height="5" fill="#22271f"/>
<text x="72" y="37" class="mono">ENDFIELD / INTERFACE STUDY</text>
<text x="1528" y="37" class="mono muted" text-anchor="end">WINDOWS ENHANCEMENT — 01</text>
<text x="66" y="168" font-size="106" font-weight="800" letter-spacing="-6">PAPER. INK.</text>
<rect x="724" y="85" width="475" height="98" fill="${palette.accent}"/>
<text x="739" y="168" font-size="106" font-weight="800" letter-spacing="-6">SIGNAL.</text>
<text x="76" y="217" font-size="18" letter-spacing="3">纸墨之间，保持专注。 / ${palette.name}</text>
<text x="1528" y="216" class="mono muted" text-anchor="end">CHATGPT × ENDFIELD / UNOFFICIAL</text>
<use href="#emblem" transform="translate(1384 78) scale(.23)" fill="#272c24"/>
<rect x="80" y="280" width="1456" height="636" rx="5" fill="#d2d5ca"/>
<g clip-path="url(#frame)">
 <rect x="72" y="270" width="1456" height="636" fill="#f4f4ee"/>
 <rect x="72" y="270" width="1456" height="44" fill="#e1e3da"/>
 <text x="94" y="298" font-size="14" font-weight="600">ChatGPT</text>
 <text x="800" y="298" class="small muted" text-anchor="middle">endfield-workspace</text>
 <g stroke="#62675c" fill="none"><path d="M1400 292h12M1445 287h10v10h-10ZM1490 287l10 10m0-10-10 10"/></g>
 <rect x="72" y="314" width="262" height="592" fill="#e6e8df"/>
 <path d="M334 314V906" stroke="#d0d3c7"/>
 <text x="98" y="361" font-size="21" font-weight="650">ChatGPT</text>
 <g fill="none" stroke="#464d40" stroke-width="1.6"><path d="M100 400h16m-8-8v16"/><circle cx="107" cy="441" r="6"/><path d="m112 446 5 5"/><circle cx="108" cy="484" r="8"/><path d="M108 478v6l5 3"/></g>
 <g font-size="15"><text x="130" y="405">新对话</text><text x="130" y="447">搜索</text><text x="130" y="489">定时任务</text></g>
 <text x="98" y="544" class="mono muted">PROJECTS</text>
 <rect x="86" y="560" width="234" height="40" fill="${palette.surface}"/><rect x="86" y="560" width="3" height="40" fill="${palette.selected}"/>
 <use href="#folder" x="100" y="571" color="#535b49"/>
 <text x="130" y="586" font-size="14">endfield-workspace</text>
 <text x="98" y="647" class="mono muted">RECENT</text>
 <g font-size="14" fill="#565d4f"><text x="100" y="682">整理界面的视觉规范</text><text x="100" y="722">设计，让阅读更轻松</text><text x="100" y="762">检查主题兼容性</text></g>
 <path d="M96 844h212" stroke="#cdd1c3"/>
 <circle cx="108" cy="872" r="12" fill="#d4d8c8"/><text x="132" y="877" class="small">本地工作区</text>
 <g clip-path="url(#chat)">
  <g fill="none" stroke="#98a184" stroke-width="1" opacity=".23">${contours}</g>
  <use href="#emblem" transform="translate(1180 432) scale(.59)" fill="#707b59" opacity=".11"/>
 </g>
 <text x="368" y="351" class="small muted">endfield-workspace / main</text>
 <path d="M368 371h1126" stroke="#e1e3d8"/>
 <rect x="656" y="403" width="468" height="46" rx="4" fill="#e8eadf"/>
 <text x="676" y="432" class="body">帮我整理这套界面，让内容保持清晰。</text>
 <rect x="445" y="487" width="22" height="22" fill="${palette.accent}"/><path d="m450 499 5 4 8-11" stroke="#262b1f" stroke-width="2" fill="none"/>
 <text x="480" y="504" class="small" font-weight="600">ChatGPT</text>
 <text x="445" y="550" font-size="29" font-weight="650" letter-spacing="-.5">把留白，还给思考。</text>
 <text x="445" y="587" class="body">纸灰承载内容，墨色建立秩序。</text>
 <text x="445" y="616" class="body">一点${palette.label}，让下一步自然浮现。</text>
 <path d="M445 646h666" stroke="#d9ddd0"/>
 <text x="445" y="677" class="mono muted">01 / SURFACE</text><text x="665" y="677" class="mono muted">02 / INTERACTION</text><text x="912" y="677" class="mono muted">03 / DETAIL</text>
 <text x="445" y="708" font-size="16">纸墨配色</text><text x="665" y="708" font-size="16">克制的动态反馈</text><text x="912" y="708" font-size="16">工程图形水印</text>
 <path d="m446 744 4 4 7-9" stroke="#587042" fill="none" stroke-width="1.6"/><text x="470" y="748" class="small muted">视觉规范已整理</text>
 <rect x="422" y="787" width="832" height="98" fill="#fafaf6" stroke="#c8cebc"/>
 <path d="M422 799v-12h24M1230 787h24v12" stroke="#242b1c" fill="none" stroke-width="2"/>
 <text x="442" y="819" font-size="15" fill="#929887">继续描述你想完成的工作…</text>
 <path d="M444 854h14m-7-7v14" stroke="#59634e" stroke-width="1.5"/>
 <text x="477" y="859" class="small muted">本地 · main</text><text x="1133" y="859" class="small muted" text-anchor="end">ChatGPT</text>
 <rect x="1207" y="839" width="30" height="30" fill="${palette.accent}"/><path d="M1222 861v-14m-5 5 5-5 5 5" fill="none" stroke="#22291b" stroke-width="1.6"/>
 <g stroke="#a5ad98" fill="none"><path d="M1460 820h24m-12-12v24"/><circle cx="1472" cy="820" r="5"/></g>
 <text x="1494" y="855" class="mono muted" text-anchor="end">EF / 02</text>
</g>
<rect x="72" y="270" width="1456" height="636" rx="5" fill="none" stroke="#bfc5b4"/>
<g stroke="#a8af9b">${ticks}</g>
<text x="72" y="979" class="mono muted">VECTOR STUDY / 界面示意，非客户端截图</text>
<rect x="1280" y="965" width="18" height="12" fill="${palette.accent}"/><text x="1309" y="976" class="mono">${palette.name.toUpperCase()}</text>
<rect x="1500" y="964" width="28" height="14" fill="url(#hatch)"/>
</svg>\n`;
const compact = svg.replace('width="1600" height="1000" viewBox="0 0 1600 1000"',
  'width="1456" height="636" viewBox="72 270 1456 636"');
await writeFile(new URL(`docs/assets/${palette.full}`, root), svg);
await writeFile(new URL(`docs/assets/${palette.id}-compact.svg`, root), compact);
}
console.log('Generated 4 palette showcase SVGs.');
