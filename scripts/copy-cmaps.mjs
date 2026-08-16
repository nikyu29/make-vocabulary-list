/*
 * pdf.js 의 CMap 파일을 public/ 으로 복사한다.
 *
 * 한글·중국어·일본어 PDF 는 글자를 CID 로 넣고 CMap 으로 유니코드에 대응시킨다.
 * 이 파일이 없으면 pdf.js 가 한글을 통째로 버리고 문장부호만 남긴다.
 * 번들에 넣을 수는 없어서(169개 파일) 정적 파일로 두고 필요할 때만 받아 간다.
 */
import { cp, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(root, 'node_modules/pdfjs-dist/cmaps');
const to = resolve(root, 'public/cmaps');

await mkdir(dirname(to), { recursive: true });
await cp(from, to, { recursive: true });

console.log(`cmaps → ${to.replace(root, '.')}`);
