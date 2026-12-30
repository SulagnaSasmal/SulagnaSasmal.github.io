// Rebuilds the search index from the public pages. Run it after publishing a post or changing a project:
//   node scripts/build-index.mjs
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SOURCES } from './sources.mjs';
import { readSource } from './read-pages.mjs';
import { KEY_POINTS, newestPost } from './key-points.mjs';
import { fetchPosts } from './update-blog.mjs';

const { embed } = createRequire(import.meta.url)('../api/_rag/embed.js');
const passages = [], vectors = [];

// Read the sources at the same time, then keep them in their listed order.
const [posts, ...read] = await Promise.all([fetchPosts(), ...SOURCES.map(readSource)]);
for (const [s, source] of SOURCES.entries()) {
  const { pages, passages: found } = read[s];
  if (!found.length) throw new Error(`No text found for ${source.name}. The old index is unchanged.`);
  const pageUrls = new Set(found.map(p => p.url));
  for (const { page, id, ...point } of KEY_POINTS.filter(k => k.source === source.name)) {
    // A blog post that is hidden or not out yet: its key points return when it's published
    if (source.name === 'Blog' && !posts.some(p => p.url === page)) continue;
    const url = id ? `${page}#${id}` : page;
    if (!pageUrls.has(url)) throw new Error(`A key point links to a missing section: ${url}`);
    found.push({ ...point, url });
  }
  if (source.name === 'Blog') {
    if (!found.some(p => p.url.startsWith(posts[0].url))) throw new Error(`The newest post wasn't read: ${posts[0].url}`);
    found.push(newestPost(posts[0]));
  }
  for (const { title, heading, url, text } of found) {
    passages.push({ s, title, heading, url, text });
    vectors.push(...embed(`${source.name}. ${title}. ${heading}. ${text}`).map(v => Math.round(v * 127)));
  }
  console.log(`${source.name}: ${pages} pages, ${found.length} passages`);
}

const data = { built: new Date().toISOString().slice(0, 10), sources: SOURCES.map(({ name, kind }) => ({ name, kind })), passages };
await writeFile('api/_rag/passages.json', JSON.stringify(data).replaceAll('{"s":', '\n{"s":'));
await writeFile('api/_rag/passages.bin', Int8Array.from(vectors));
console.log(`Total: ${passages.length} passages`);
