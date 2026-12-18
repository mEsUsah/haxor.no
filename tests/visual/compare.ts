// Compare two screenshot sets from capture.ts and report how much each page changed.
//
//   ddev exec node tests/visual/compare.ts baseline <name> [min-percent]
//
// Writes diff images to tests/visual/shots/diff-<name>/ and lists pages whose
// share of changed pixels is at least min-percent (default 0.1).
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const [a = 'baseline', b = 'current', minPercent = '0.1'] = process.argv.slice(2);
const dir = (n: string) => new URL(`./shots/${n}/`, import.meta.url).pathname;
const diffDir = dir(`diff-${b}`);
await mkdir(diffDir, { recursive: true });

for (const file of (await readdir(dir(a))).filter((f) => f.endsWith('.png')).sort()) {
    let imgB;
    try {
        imgB = PNG.sync.read(await readFile(dir(b) + file));
    } catch {
        console.log(`missing   ${file}`);
        continue;
    }
    const imgA = PNG.sync.read(await readFile(dir(a) + file));
    const width = Math.max(imgA.width, imgB.width);
    const height = Math.max(imgA.height, imgB.height);
    const pad = (img: PNG): PNG => {
        if (img.width === width && img.height === height) return img;
        const out = new PNG({ width, height });
        PNG.bitblt(img, out, 0, 0, img.width, img.height, 0, 0);
        return out;
    };
    const diff = new PNG({ width, height });
    const changed = pixelmatch(pad(imgA).data, pad(imgB).data, diff.data, width, height, { threshold: 0.1 });
    const percent = (changed / (width * height)) * 100;
    if (percent >= Number(minPercent)) {
        await writeFile(diffDir + file, PNG.sync.write(diff));
        const size = imgA.height !== imgB.height ? `  height ${imgA.height} -> ${imgB.height}` : '';
        console.log(`${percent.toFixed(2).padStart(6)}%  ${file}${size}`);
    }
}
