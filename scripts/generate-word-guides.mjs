import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import ts from 'typescript';

const fontRevision = '2bc5d431b584d89e646214bf6cfa75494e76ceea';
const fontUrl = `https://raw.githubusercontent.com/google/fonts/${fontRevision}/ofl/notosansdevanagari/NotoSansDevanagari%5Bwdth%2Cwght%5D.ttf`;
const fontHash = '14ec4af41f27482216d1c2229f417ff9b1425e1babb014e57d1d40d03229853e';
const catalogUrl = new URL('../characterCatalog.ts', import.meta.url);
const artworkUrl = new URL('../characterGuideArtwork.ts', import.meta.url);

function property(node, name) {
  const entry = node.properties.find((item) => ts.isPropertyAssignment(item) && item.name.getText() === name);
  if (!entry) throw new Error(`Missing ${name} in the catalog.`);
  return entry.initializer;
}

function catalogEntries(source, groupName) {
  const catalog = ts.createSourceFile('characterCatalog.ts', source, ts.ScriptTarget.Latest, true);
  const groups = catalog.statements.filter(ts.isVariableStatement)
    .flatMap(({ declarationList }) => [...declarationList.declarations])
    .find(({ name }) => name.getText() === groupName)?.initializer;
  if (!groups || !ts.isArrayLiteralExpression(groups)) throw new Error(`Expected a ${groupName} array.`);

  const words = groups.elements.flatMap((group) => {
    const characters = property(group, 'characters');
    if (!ts.isArrayLiteralExpression(characters)) throw new Error('Expected a catalog characters array.');
    return characters.elements.map((template) => {
      const letter = property(template, 'letter');
      if (!ts.isStringLiteral(letter) || !/^[\u0900-\u097f]+$/u.test(letter.text)) {
        throw new Error('Expected a Devanāgarī character or word literal.');
      }
      return letter.text;
    });
  });
  return [...new Set(words)];
}

async function loadFont(localPath) {
  const font = localPath ? await readFile(localPath) : await fetch(fontUrl, {
    signal: AbortSignal.timeout(20_000),
  }).then(async (response) => {
    if (!response.ok) throw new Error(`Font download failed with HTTP ${response.status}.`);
    return Buffer.from(await response.arrayBuffer());
  });

  if (createHash('sha256').update(font).digest('hex') !== fontHash) {
    throw new Error('The font does not match the pinned Noto Sans Devanagari revision.');
  }
  return font;
}

function shapeWord(fontPath, text) {
  const glyphs = JSON.parse(execFileSync('hb-shape', [
    '--output-format=json', '--no-glyph-names', '--font-size=1000',
    '--font-funcs=ot', '--shapers=ot', '--script=deva', '--direction=ltr', '--language=und',
    fontPath, text,
  ], { encoding: 'utf8' }));
  return { text, glyphs };
}

function replaceGuides(source, guideName, generated) {
  const start = source.indexOf(`export const ${guideName} = {\n`);
  const endMarker = '} satisfies Readonly<Record<string, VectorGuide>>;\n';
  const end = source.indexOf(endMarker, start);
  if (start < 0 || end < 0) throw new Error(`Could not find the ${guideName} block.`);
  return source.slice(0, start) + generated + source.slice(end + endMarker.length);
}

const { values: options } = parseArgs({
  options: {
    check: { type: 'boolean' },
    font: { type: 'string' },
    matras: { type: 'boolean' },
    conjuncts: { type: 'boolean' },
  },
});
const folder = await mkdtemp(join(tmpdir(), 'alpha-word-guides-'));
try {
  if (options.matras && options.conjuncts) throw new Error('Select one guide set per run.');
  const targets = {
    words: { groupName: 'WORD_GROUPS', guideName: 'WORD_GUIDES', label: 'Word' },
    matras: { groupName: 'MATRA_GROUPS', guideName: 'MATRA_GUIDES', label: 'Mātrā' },
    conjuncts: { groupName: 'SAMYUKTAKSHARA_GROUPS', guideName: 'CONJUNCT_GUIDES', label: 'conjunct' },
  };
  const target = options.conjuncts ? 'conjuncts' : options.matras ? 'matras' : 'words';
  const { groupName, guideName, label } = targets[target];
  const entries = catalogEntries(await readFile(catalogUrl, 'utf8'), groupName);
  const fontPath = join(folder, 'NotoSansDevanagari.ttf');
  const shapedPath = join(folder, 'words.json');
  await writeFile(fontPath, await loadFont(options.font));
  await writeFile(shapedPath, JSON.stringify(entries.map((entry) => shapeWord(fontPath, entry))));

  const generated = execFileSync('swift', [
    '-module-cache-path', join(folder, 'swift-cache'),
    fileURLToPath(new URL('word-outlines.swift', import.meta.url)), fontPath, shapedPath, guideName,
  ], { encoding: 'utf8' });
  const original = await readFile(artworkUrl, 'utf8');
  const updated = replaceGuides(original, guideName, generated);
  if (original === updated) {
    console.log(`${entries.length} committed ${label} guides match the generated artwork.`);
  } else if (options.check) {
    throw new Error(`${label} guides differ. Regenerate them and review the diff.`);
  } else {
    await writeFile(artworkUrl, updated);
    console.log(`Generated ${entries.length} ${label} guides.`);
  }
} finally {
  await rm(folder, { recursive: true, force: true });
}
