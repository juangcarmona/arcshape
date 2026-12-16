import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const repo = resolve('/home/juan/.codex/worktrees/arcshape-140-explorer-fixture-binding');
const outRoot = '/tmp/arcshape-140-full-producer-fixture/fcore-retry-2';
const root = await mkdtemp(join(tmpdir(), 'arcshape-140-fcore-review-'));
try {
  const architecture = join(root, 'docs/architecture');
  await mkdir(architecture, { recursive: true });
  await writeFile(join(architecture, 'README.md'), '# F-CORE\n\nSynthetic architecture fixture.\n');
  const sections = new Map();
  for (let index = 1; index <= 12; index += 1) {
    const number = String(index).padStart(2, '0');
    const directory = join(architecture, `${number}-section-${number}`);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'README.md'), `---\ntitle: Section ${number}\narc42-section: "${number}"\ndescription: Synthetic section ${number}.\n---\n\n# Section ${number}\n`);
    sections.set(number, directory);
  }
  const artifacts = join(repo, 'packages/cli/src/templates/architecture/examples/f-core/artifacts');
  for (const name of await readdir(artifacts)) {
    if (!name.endsWith('.md')) continue;
    const content = await readFile(join(artifacts, name), 'utf8');
    const number = /^arc42-section:\s*["']?(\d{2})/m.exec(content)?.[1];
    if (!number || !sections.has(number)) throw new Error(`Missing section for ${name}`);
    const folder = join(sections.get(number), 'f-core');
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, name), content);
  }
  const expected = JSON.parse(await readFile(join(artifacts, '..', 'expected-relations.json'), 'utf8'));
  const common = ['--status', 'current', '--status', 'proposed', '--status', 'superseded', '--diagram-engine', 'mermaid'];
  const commands = [
    [process.execPath, join(repo, 'packages/cli/src/bin/arcshape.mjs'), 'site', 'build', '--docs', 'docs/architecture', '--format', 'interactive', '--out', join(outRoot, 'folder'), '--site-base', '/preview/docs/', ...common],
    [process.execPath, join(repo, 'packages/cli/src/bin/arcshape.mjs'), 'site', 'build', '--docs', 'docs/architecture', '--format', 'snapshot', '--out', join(outRoot, 'snapshot.html'), ...common],
  ];
  const logs = [];
  for (const [index, command] of commands.entries()) {
    const result = spawnSync(command[0], command.slice(1), { cwd: root, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: 'true', PUPPETEER_SKIP_DOWNLOAD: 'true' }, timeout: 120000 });
    await writeFile(join(outRoot, `build-${index + 1}.stdout`), result.stdout ?? '');
    await writeFile(join(outRoot, `build-${index + 1}.stderr`), result.stderr ?? '');
    if (result.error || result.status !== 0) throw new Error(`build ${index + 1} failed: ${result.error?.message ?? result.stderr}`);
    logs.push(result.stdout);
  }
  const folder = JSON.parse(await readFile(join(outRoot, 'folder/publication.json'), 'utf8'));
  const snapshotHtml = await readFile(join(outRoot, 'snapshot.html'), 'utf8');
  const snapshotPayload = /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(snapshotHtml)?.[1];
  if (!snapshotPayload) throw new Error('snapshot publication envelope missing');
  const snapshot = JSON.parse(snapshotPayload).publication;
  const statusCounts = (publication) => Object.fromEntries(['current', 'proposed', 'superseded'].map((status) => [status, publication.nodes.filter((node) => node.status === status).length]));
  const identities = (publication) => publication.nodes.map((node) => node.id).sort();
  const authoredEdges = (publication) => publication.edges.filter((edge) => edge.authored).length;
  for (const publication of [folder, snapshot]) {
    if (publication.schema !== 'arcshape/publication-v1') throw new Error('wrong publication schema');
    if (JSON.stringify(identities(publication)) !== JSON.stringify(expected.expectedIdentities.slice().sort())) throw new Error('F-CORE qualified identities differ from independent expected manifest');
    if (JSON.stringify([...publication.statuses].sort()) !== JSON.stringify(['current', 'proposed', 'superseded'].sort())) throw new Error('review lifecycle selection is not explicit');
    if (authoredEdges(publication) !== expected.authoredEdges.length) throw new Error('authored relation count differs from independent expected manifest');
  }
  if (JSON.stringify(statusCounts(folder)) !== JSON.stringify(statusCounts(snapshot))) throw new Error('folder and snapshot lifecycle counts differ');
  const folderResources = await readdir(join(outRoot, 'folder/units'));
  const summary = {
    sourceRevision: 'ad7a0b95b9ddd41c24f5e9ce9fba6c4e492d4b7d',
    commands: commands.map((args) => args.map((item) => item.startsWith(repo) ? item.slice(repo.length + 1) : item)),
    independentExpectedRelationsSha256: createHash('sha256').update(await readFile(join(artifacts, '..', 'expected-relations.json')).then((bytes) => bytes)).digest('hex'),
    output: {
      schema: folder.schema,
      selectedStatuses: folder.statuses,
      nodeCount: folder.nodes.length,
      lifecycleCounts: statusCounts(folder),
      expectedAuthoredEdgeCount: expected.authoredEdges.length,
      folderAuthoredEdgeCount: authoredEdges(folder),
      snapshotAuthoredEdgeCount: authoredEdges(snapshot),
      folderUnitCount: folder.units.length,
      folderUnitResourceFileCount: folderResources.length,
      snapshotUnitCount: snapshot.units.length,
      folderAndSnapshotIdentitySetsEqual: JSON.stringify(identities(folder)) === JSON.stringify(identities(snapshot)),
      folderAndSnapshotLifecycleCountsEqual: JSON.stringify(statusCounts(folder)) === JSON.stringify(statusCounts(snapshot)),
      folderPublicationSha256: createHash('sha256').update(await readFile(join(outRoot, 'folder/publication.json'))).digest('hex'),
      snapshotHtmlSha256: createHash('sha256').update(snapshotHtml).digest('hex'),
      buildLogs: logs,
    },
  };
  await writeFile(join(outRoot, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
} finally {
  await rm(root, { recursive: true, force: true });
}
