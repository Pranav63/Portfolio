// Turn rendered PNG frames into the AVIF frames the site plays.
//     node scripts/journey/encode.mjs frames/wide public/journey/wide
import { readdirSync } from 'node:fs';
import sharp from 'sharp';

const [, , from, to] = process.argv;
const files = readdirSync(from).filter(name => name.endsWith('.png'));
const work = async () => {
  for (let name = files.pop(); name; name = files.pop()) {
    await sharp(`${from}/${name}`).avif({ quality: 48, effort: 5 }).toFile(`${to}/${name.replace(/-0(\d\d)\.png$/, '-$1.avif')}`);
  }
};
await Promise.all([work(), work(), work(), work()]);
