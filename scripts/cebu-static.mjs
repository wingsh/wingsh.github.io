// 망고체크 세부 스팟 지도: data/spots.json -> 정적 HTML 목록 + JSON-LD(ItemList)
// JS를 실행하지 않는 크롤러도 스팟 이름·설명을 읽을 수 있게 index.html에 블록을 넣는다.
// 사용법: node scripts/cebu-static.mjs          (index.html 갱신)
//         node scripts/cebu-static.mjs --check  (갱신이 필요한지 확인만, 필요하면 exit 1)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'mangocheck/cebu-map/data/spots.json');
const htmlPath = path.join(root, 'mangocheck/cebu-map/index.html');
const CANONICAL = 'https://wingsh.github.io/mangocheck/cebu-map/';

const checkOnly = process.argv.includes('--check');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const spots = data.spots || [];
const updatedAt = data.updatedAt || '';

const esc = value =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const mapsUrl = spot =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${spot.name} ${spot.address}`)}`;

const categoryOrder = [...new Set(spots.map(s => s.category))];
const grouped = categoryOrder.map(category => ({
  category,
  spots: spots.filter(s => s.category === category),
}));

// --- 정적 목록 ---
const listHtml = grouped
  .map(
    group => `          <div class="space-y-2">
            <h3 class="text-xs font-extrabold text-amber-800">${esc(group.category)} ${group.spots.length}곳</h3>
            <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
${group.spots
  .map(
    s => `              <li id="spot-${esc(s.id)}" class="rounded-xl border border-amber-100 bg-amber-50/40 p-3">
                <p class="text-sm font-bold text-gray-900">${esc(s.name)}</p>
                <p class="text-[11px] font-semibold text-gray-600">${esc(s.category)} · ${esc(s.rating)} · ${esc(s.address)}</p>
                <p class="mt-1 text-xs text-gray-700 leading-relaxed">${esc(s.note)}</p>
                <p class="mt-1 text-[11px] text-gray-500">영업 ${esc(s.hours)} · 가격 ${esc(s.price)}</p>
                <a href="${esc(mapsUrl(s))}" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block text-[11px] font-semibold text-amber-700 underline">구글 지도에서 보기</a>
              </li>`
  )
  .join('\n')}
            </ul>
          </div>`
  )
  .join('\n');

const sectionBlock = `  <!-- cebu-static:start (scripts/cebu-static.mjs가 data/spots.json에서 생성, 직접 수정 금지) -->
  <section id="spotDirectory" aria-labelledby="spotDirectoryTitle" class="bg-white rounded-2xl border border-amber-100 shadow-sm p-4">
    <h2 id="spotDirectoryTitle" class="text-sm sm:text-base font-extrabold text-gray-900">세부 스팟 ${spots.length}곳 전체 목록</h2>
    <p class="mt-1 text-xs text-gray-500 leading-relaxed">지도에 표시되는 맛집·마트·액티비티·마사지·쇼핑몰을 이름과 주소로 정리했습니다. 지도가 느리거나 안 뜨는 환경에서도 전체 목록을 볼 수 있어요.</p>
    <details class="group mt-3">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
        <span>텍스트 목록 펼치기 (${spots.length}곳)</span>
        <span class="text-amber-700"><span class="group-open:hidden">+</span><span class="hidden group-open:inline">−</span></span>
      </summary>
      <div class="mt-3 space-y-4">
${listHtml}
      </div>
      <p class="mt-3 text-[11px] text-gray-400">목록 기준일 ${esc(updatedAt)} · 영업시간·가격은 현장 사정에 따라 달라질 수 있습니다.</p>
    </details>
  </section>
  <!-- cebu-static:end -->`;

// --- JSON-LD ---
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '망고체크', item: 'https://wingsh.github.io/mangocheck/' },
        { '@type': 'ListItem', position: 2, name: '세부 스팟 파인더', item: CANONICAL },
      ],
    },
    {
      '@type': 'ItemList',
      name: `망고체크 세부 스팟 ${spots.length}곳`,
      description: '세부 바닐라드·IT Park·아얄라센터 근처 맛집, 마트, 한인마트, 액티비티, 마사지, 쇼핑몰 목록.',
      numberOfItems: spots.length,
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      itemListElement: spots.map((s, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Place',
          name: s.name,
          description: s.note,
          url: `${CANONICAL}#spot-${s.id}`,
          sameAs: mapsUrl(s),
          address: {
            '@type': 'PostalAddress',
            streetAddress: s.address,
            addressLocality: 'Cebu City',
            addressCountry: 'PH',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: s.lat,
            longitude: s.lng,
          },
        },
      })),
    },
  ],
};

const jsonLdBlock = `  <!-- cebu-jsonld:start (scripts/cebu-static.mjs가 data/spots.json에서 생성, 직접 수정 금지) -->
  <script type="application/ld+json">
${JSON.stringify(jsonLd)}
  </script>
  <!-- cebu-jsonld:end -->`;

// --- index.html에 반영 ---
const html = fs.readFileSync(htmlPath, 'utf8');

function replaceBlock(source, startMarker, endMarker, block, anchor) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  if (start !== -1 && end !== -1 && end > start) {
    return source.slice(0, start) + block + source.slice(end + endMarker.length);
  }
  const at = source.indexOf(anchor);
  if (at === -1) throw new Error(`anchor not found: ${anchor}`);
  return source.slice(0, at) + block + '\n' + source.slice(at);
}

let next = replaceBlock(html, '  <!-- cebu-static:start', '<!-- cebu-static:end -->', sectionBlock, '  </main>');
next = replaceBlock(next, '  <!-- cebu-jsonld:start', '<!-- cebu-jsonld:end -->', jsonLdBlock, '</head>');

if (checkOnly) {
  if (next !== html) {
    console.error('index.html의 정적 목록/JSON-LD가 data/spots.json과 다릅니다. node scripts/cebu-static.mjs 를 실행하세요.');
    process.exit(1);
  }
  console.log('OK: index.html 정적 목록/JSON-LD가 data/spots.json과 일치합니다.');
} else {
  fs.writeFileSync(htmlPath, next);
  console.log(`updated ${path.relative(root, htmlPath)}: ${spots.length}곳, ${grouped.length}개 카테고리, ${Buffer.byteLength(next)} bytes`);
}
