// CI installs only this project, and a reader installs only one example. So an
// example must ask for packages that are here, at the same version, and import
// only what it asks for. Otherwise CI passes and the reader's install fails.
import { existsSync, globSync, readFileSync } from 'node:fs';

type Manifest = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
const packagesOf = (folder: string): Record<string, string> => {
  const manifest: Manifest = JSON.parse(readFileSync(`${folder}/package.json`, 'utf8'));
  return { ...manifest.dependencies, ...manifest.devDependencies };
};

process.chdir(import.meta.dirname);
const installed = packagesOf('.');
const problems: string[] = [];
const skip = (path: string) => path.endsWith('node_modules');

for (const example of globSync('*/', { exclude: skip })) {
  if (!existsSync(`${example}/package.json`)) {
    problems.push(`${example}: has no package.json`);
    continue;
  }
  const asked = packagesOf(example);
  for (const [name, version] of Object.entries(asked)) {
    if (installed[name] !== version) {
      problems.push(`${example}: asks for ${name} ${version}, examples/package.json has ${installed[name] ?? 'nothing'}`);
    }
  }
  for (const file of globSync(`${example}/**/*.ts`, { exclude: skip })) {
    // The package of each import: "@temporalio/worker", not its subpaths.
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/from ['"]((?:@[^/'"]+\/)?[^./'"][^/'"]*)/g)) {
      if (!name.startsWith('node:') && !(name in asked)) problems.push(`${file}: imports ${name}, not in its package.json`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
