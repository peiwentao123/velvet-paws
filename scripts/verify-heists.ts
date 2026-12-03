import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseAppConfig } from '@devvit/shared-types/schemas/config-file.v1.js';

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !specifier.endsWith('.ts') &&
        !specifier.endsWith('.js')
      ) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw err;
    }
  },
});

const { GRID_SIZE } = await import('../src/shared/types.ts');
const { CURATED_WINGS } = await import('../src/shared/wings.ts');
const {
  coordKey,
  generateVaultHeist,
  getDailyHeist,
  getTile,
  inBounds,
  manhattan,
  offsetDateKey,
  parseLayout,
  replayActions,
  sameCoord,
  solveHeistSeed,
} = await import('../src/shared/engine.ts');

const VALID_LAYOUT_CHARS = new Set(['.', '#', 'H', 'P', 'L']);

const errors: string[] = [];

console.log('=== VELVET PAWS — Museum Wing & Deterministic Engine Verifier ===\n');

if (CURATED_WINGS.length !== 24) {
  errors.push(`Expected 24 CURATED_WINGS, found ${CURATED_WINGS.length}`);
}

const wingIds = new Set<string>();
const wingNames = new Set<string>();
let anchovyCount = 0;
let ghostCount = 0;
let laserPlateWingCount = 0;

type TableRow = {
  readonly num: string;
  readonly wingName: string;
  readonly relicName: string;
  readonly par: number;
  readonly ghostPar: string;
  readonly anchovy: string;
  readonly laser: string;
};

const rows: TableRow[] = [];

for (let i = 0; i < CURATED_WINGS.length; i++) {
  const w = CURATED_WINGS[i]!;
  const label = `Wing #${String(i + 1).padStart(2, '0')} (${w.id})`;

  if (wingIds.has(w.id)) errors.push(`${label}: duplicate wing id "${w.id}"`);
  wingIds.add(w.id);

  if (wingNames.has(w.wingName)) errors.push(`${label}: duplicate wingName "${w.wingName}"`);
  wingNames.add(w.wingName);

  if (w.layout.length !== GRID_SIZE) {
    errors.push(`${label}: layout must have ${GRID_SIZE} rows, got ${w.layout.length}`);
  }

  let hasHideout = false;
  let hasPlate = false;
  let hasLaser = false;

  for (let r = 0; r < w.layout.length; r++) {
    const rowStr = w.layout[r]!;
    if (rowStr.length !== GRID_SIZE) {
      errors.push(`${label}: row ${r} must have length ${GRID_SIZE}, got ${rowStr.length}`);
    }
    for (let c = 0; c < rowStr.length; c++) {
      const ch = rowStr[c]!;
      if (!VALID_LAYOUT_CHARS.has(ch)) {
        errors.push(`${label}: invalid char '${ch}' at [${r},${c}]`);
      }
      if (ch === 'H') hasHideout = true;
      if (ch === 'P') hasPlate = true;
      if (ch === 'L') hasLaser = true;
    }
  }

  if (!hasHideout) {
    errors.push(`${label}: missing Velvet Curtain hideout ('H')`);
  }
  if (hasPlate !== hasLaser) {
    errors.push(`${label}: mismatch between Pressure Plate ('P'=${hasPlate}) and Laser ('L'=${hasLaser})`);
  }
  if (hasPlate && hasLaser) {
    laserPlateWingCount++;
  }

  if (w.guards.length < 2 || w.guards.length > 3) {
    errors.push(`${label}: expected 2–3 guards, found ${w.guards.length}`);
  }
  if (w.vases.length < 1 || w.vases.length > 2) {
    errors.push(`${label}: expected 1–2 vases, found ${w.vases.length}`);
  }

  const tiles = parseLayout(w.layout);
  const occupied = new Map<string, string>();

  const checkPlacement = (name: string, coord: readonly [number, number], allowDuplicate = false) => {
    if (!inBounds(coord[0], coord[1])) {
      errors.push(`${label}: ${name} [${coord[0]},${coord[1]}] out of bounds`);
      return;
    }
    const t = getTile(tiles, coord);
    if (t === 'pillar') {
      errors.push(`${label}: ${name} [${coord[0]},${coord[1]}] sits on '#' pillar`);
    }
    const k = coordKey(coord);
    if (!allowDuplicate && occupied.has(k)) {
      errors.push(`${label}: ${name} [${coord[0]},${coord[1]}] overlaps with ${occupied.get(k)}`);
    }
    occupied.set(k, name);
  };

  checkPlacement('start', w.start);
  checkPlacement('exit', w.exit);
  checkPlacement('relic', w.relic);
  checkPlacement('anchovy', w.anchovy);

  w.vases.forEach((v, vIdx) => {
    checkPlacement(`vase[${vIdx}]`, v);
  });

  w.guards.forEach((g, gIdx) => {
    checkPlacement(`guard[${gIdx}](${g.name}).start`, g.start);
    if (g.route.length === 0) {
      errors.push(`${label}: guard ${g.id} has empty route`);
      return;
    }
    if (!sameCoord(g.start, g.route[0]!)) {
      errors.push(`${label}: guard ${g.id} start [${g.start}] !== route[0] [${g.route[0]}]`);
    }
    if (g.kind === 'sentry' && g.route.length !== 1) {
      errors.push(`${label}: sentry guard ${g.id} should have 1-tile route, got ${g.route.length}`);
    }
    if (g.kind === 'patrol' && (g.route.length < 2 || g.route.length > 5)) {
      errors.push(`${label}: patrol guard ${g.id} must have 2–5 route steps, got ${g.route.length}`);
    }
    for (let s = 0; s < g.route.length; s++) {
      const pt = g.route[s]!;
      if (!inBounds(pt[0], pt[1]) || getTile(tiles, pt) === 'pillar') {
        errors.push(`${label}: guard ${g.id} route[${s}] [${pt}] is invalid or pillar`);
      }
      if (s > 0) {
        const prev = g.route[s - 1]!;
        if (manhattan(prev, pt) !== 1) {
          errors.push(
            `${label}: guard ${g.id} non-orthogonal patrol step [${prev}] -> [${pt}] (manhattan=${manhattan(prev, pt)})`
          );
        }
      }
    }
  });

  const report = solveHeistSeed(w, 22, 40_000);
  const engineReport = solveHeistSeed(w, 22, 30_000);
  if (!report.solvable) {
    errors.push(`${label}: UNSOLVABLE within 22 turns / 40,000 states`);
  } else {
    if (report.par < 7 || report.par > 16) {
      errors.push(`${label}: par=${report.par} outside [7, 16]`);
    }
    if (!engineReport.solvable || engineReport.par !== report.par) {
      errors.push(
        `${label}: engine 30k solver mismatch (30k solvable=${engineReport.solvable} par=${engineReport.par} vs 40k par=${report.par})`
      );
    }
    const replayed = replayActions({ ...w, tiles }, report.solution);
    if (replayed.status !== 'escaped') {
      errors.push(`${label}: replayActions status=${replayed.status} (expected 'escaped')`);
    }
    if (replayed.turn !== report.par) {
      errors.push(`${label}: replayActions turn=${replayed.turn} !== par=${report.par}`);
    }
  }

  if (report.anchovySolvable) anchovyCount++;
  if (report.ghostPar !== undefined) ghostCount++;

  rows.push({
    num: String(i + 1).padStart(2, '0'),
    wingName: w.wingName,
    relicName: w.relicName,
    par: report.par,
    ghostPar: report.ghostPar !== undefined ? String(report.ghostPar) : 'Trickster!',
    anchovy: report.anchovySolvable ? 'YES' : 'no',
    laser: hasPlate && hasLaser ? 'P+L' : '-',
  });
}

// Print neat summary table
console.log(
  `${'#'.padEnd(3)} | ${'Wing Name'.padEnd(29)} | ${'Relic Name'.padEnd(27)} | ${'PAR'.padStart(3)} | ${'Ghost'.padEnd(10)} | ${'Fish'.padEnd(4)} | Mech`
);
console.log('-'.repeat(94));
for (const r of rows) {
  console.log(
    `${r.num.padEnd(3)} | ${r.wingName.padEnd(29)} | ${r.relicName.padEnd(27)} | ${String(r.par).padStart(3)} | ${r.ghostPar.padEnd(10)} | ${r.anchovy.padEnd(4)} | ${r.laser}`
  );
}
console.log('-'.repeat(94));
console.log(
  `Totals: ${CURATED_WINGS.length} wings | Ghost solvable: ${ghostCount}/24 | Anchovy solvable: ${anchovyCount}/24 | Laser+Plate wings: ${laserPlateWingCount}/24\n`
);

if (anchovyCount < 18) {
  errors.push(`Expected at least 18 wings with anchovySolvable=true, got ${anchovyCount}`);
}
if (ghostCount < 14) {
  errors.push(`Expected at least 14 wings with ghostPar !== undefined, got ${ghostCount}`);
}
if (ghostCount === 24) {
  errors.push(
    `Expected some intentional Trickster/gadget-required wings (ghostPar === undefined), but all 24 had ghostPar !== undefined`
  );
}
if (laserPlateWingCount < 8 || laserPlateWingCount > 10) {
  errors.push(`Expected 8–10 wings with P+L lasers, got ${laserPlateWingCount}`);
}

// Verify all 365 days of 2026 via getDailyHeist(dateKey)
let dateCursor = '2026-01-01';
for (let d = 0; d < 365; d++) {
  const lv = getDailyHeist(dateCursor);
  if (lv.par < 7 || lv.par > 16 || lv.sampleSolution.length === 0) {
    errors.push(`Daily ${dateCursor}: invalid par=${lv.par} or empty sampleSolution`);
  } else {
    const finalState = replayActions(lv, lv.sampleSolution);
    if (finalState.status !== 'escaped' || finalState.turn !== lv.par) {
      errors.push(
        `Daily ${dateCursor}: sampleSolution failed replay (status=${finalState.status}, turn=${finalState.turn}, par=${lv.par})`
      );
    }
  }
  if (dateCursor === '2026-11-11' || dateCursor === '2026-12-02') {
    console.log(
      `Spotlight Date ${dateCursor} -> Heist No. ${String(lv.heistNumber).padStart(3, '0')}: ${lv.wingName} — "${lv.relicName}" (PAR ${lv.par}, Ghost ${lv.ghostPar ?? 'Trickster'})`
    );
  }
  dateCursor = offsetDateKey(dateCursor, 1);
}
console.log('Verified 365/365 daily heists across 2026.');

// Verify 20 Practice Vault seeds (vault-1 .. vault-20)
for (let v = 1; v <= 20; v++) {
  const seedKey = `vault-${v}`;
  const vaultLv = generateVaultHeist(seedKey, v);
  if (vaultLv.sampleSolution.length === 0) {
    errors.push(`Practice Vault ${seedKey}: empty sampleSolution`);
    continue;
  }
  const finalState = replayActions(vaultLv, vaultLv.sampleSolution);
  if (finalState.status !== 'escaped' || finalState.turn !== vaultLv.par) {
    errors.push(
      `Practice Vault ${seedKey}: failed replay (status=${finalState.status}, turn=${finalState.turn}, par=${vaultLv.par})`
    );
  }
}
console.log('Verified 20/20 Practice Vault procedural seeds (vault-1..vault-20).');

// Validate devvit.json via parseAppConfig
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const devvitJsonRaw = fs.readFileSync(path.join(repoRoot, 'devvit.json'), 'utf8');
const parsedConfig = parseAppConfig(devvitJsonRaw);
console.log(`Validated devvit.json via parseAppConfig (name="${parsedConfig.name}").\n`);

if (errors.length > 0) {
  console.error(`FAILED with ${errors.length} error(s):`);
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log('ALL VERIFICATION CHECKS PASSED!');
