// Puts the newest blog posts on the homepage and, when there is a new one, rebuilds the chat's search index.
// The daily job in .github/workflows/update-blog.yml runs this. To run it by hand: node scripts/update-blog.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const FEED = 'https://sulagnasasmal.com/blog/index.xml';
const POST_URL = /^https:\/\/sulagnasasmal\.com\/blog\/posts\/[\w-]+\/$/;
// Travel stories go into the chat's index, but not into the list of blog posts
const TRAVEL_FEED = 'https://sulagnasasmal.com/travel/index.xml';
const STORY_URL = /^https:\/\/sulagnasasmal\.com\/travel\/[\w-]+\/$/;
const INDEX = 'api/_rag/passages.json';
const SHOWN = 4;

const ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
const decode = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (_, hex, dec, name) =>
  name ? ENTITIES[name.toLowerCase()] : String.fromCodePoint(hex ? parseInt(hex, 16) : +dec));
const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Posts in the feed, newest first. Pages such as About are left out.
export function readFeed(xml, pattern = POST_URL, least = SHOWN) {
  const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const get = tag => decode(item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1] ?? '').trim();
    return { url: get('link'), title: get('title'), description: get('description'), date: new Date(get('pubDate')) };
  }).filter(p => pattern.test(p.url));
  if (posts.length < least || posts.some(p => !p.title || isNaN(p.date))) throw new Error('The blog feed looks wrong. Nothing was changed.');
  return posts.sort((a, b) => b.date - a.date);
}

// A post that is already listed keeps its entry, so wording edited by hand stays.
export function updateList(html, posts) {
  const list = html.match(/<ul class="posts">[\s\S]*?<\/ul>/)?.[0];
  if (!list) throw new Error('The blog list is missing from index.html.');
  const eol = html.includes('\r\n') ? '\r\n' : '\n';
  const listed = list.match(/<li>.*<\/li>/g) ?? [];
  const items = posts.slice(0, SHOWN).map(({ url, title, description, date }) => {
    const kept = listed.find(li => li.includes(`href="${url}"`));
    if (kept) return kept;
    const day = date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const month = date.toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', month: 'long', year: 'numeric' });
    return `<li><a href="${url}"><time datetime="${day.slice(0, 7)}">${month}</time><span><strong>${escape(title)}</strong><span>${escape(description)}</span></span></a></li>`;
  });
  const updated = ['<ul class="posts">', ...items.map(li => '      ' + li), '    </ul>'].join(eol);
  return html.replace(list, () => updated);
}

async function fetchFeed(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The feed ${url} returned HTTP ${res.status}.`);
  return res.text();
}

export const fetchPosts = async () => readFeed(await fetchFeed(FEED));
const fetchStories = async () => readFeed(await fetchFeed(TRAVEL_FEED), STORY_URL, 1);

async function main() {
  const [posts, stories] = await Promise.all([fetchPosts(), fetchStories()]);

  const html = await readFile('index.html', 'utf8');
  const updated = updateList(html, posts);
  const readIndex = async () => JSON.parse(await readFile(INDEX, 'utf8')).passages;
  const before = await readIndex();
  const missing = passages => [...posts, ...stories].filter(p => !passages.some(x => x.url.startsWith(p.url)));
  if (updated === html && !missing(before).length) return console.log('Already up to date.');

  if (updated !== html) await writeFile('index.html', updated);
  execFileSync(process.execPath, ['scripts/build-index.mjs'], { stdio: 'inherit' });

  // Pages that fail to load are skipped, so a much smaller index means a site was down.
  const after = await readIndex();
  if (after.length < before.length * 0.97) throw new Error(`The search index shrank from ${before.length} to ${after.length} passages. Not publishing.`);
  if (missing(after).length) throw new Error(`Not in the search index: ${missing(after).map(p => p.url).join(', ')}`);
  console.log(`Updated. Newest post: ${posts[0].title}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
