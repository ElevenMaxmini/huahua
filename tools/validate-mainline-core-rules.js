const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'huahua-level-rule-'));
const tscBin = path.join(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc');

function formatRuleFailures(validation) {
    const failures = [];
    if (!validation.rowUnique) failures.push('row');
    if (!validation.columnUnique) failures.push('column');
    if (!validation.colorRegionUnique) failures.push('region');
    if (!validation.flowersNonAdjacent) failures.push('adjacent');
    if (!validation.presetInSolution) failures.push('preset');
    return failures.join(', ');
}

try {
    execFileSync(
        process.execPath,
        [
            tscBin,
            'assets/scripts/presentation/domain/level/LevelDefinition.ts',
            '--outDir',
            tempDir,
            '--rootDir',
            'assets/scripts',
            '--module',
            'commonjs',
            '--target',
            'es2020',
            '--esModuleInterop',
            '--experimentalDecorators',
            '--useDefineForClassFields',
            'false',
            '--skipLibCheck',
            'true',
            '--pretty',
            'false',
        ],
        {
            cwd: repoRoot,
            stdio: 'inherit',
        },
    );

    const levelModule = require(path.join(tempDir, 'presentation/domain/level/LevelDefinition.js'));
    const failures = [];
    const total = levelModule.getMainLevelCount();

    for (let index = 0; index < total; index += 1) {
        const level = levelModule.getMainLevelDefinition(index);
        const validation = levelModule.validateLevelCoreRules(level);
        if (!validation.valid) {
            failures.push({
                index: index + 1,
                levelId: level.levelId,
                size: `${level.board.rows}x${level.board.cols}`,
                failures: formatRuleFailures(validation),
            });
        }
    }

    if (failures.length > 0) {
        console.error(`Mainline core rule validation failed: ${failures.length}/${total} levels invalid.`);
        for (const failure of failures) {
            console.error(
                `#${failure.index} ${failure.levelId} ${failure.size}: ${failure.failures}`,
            );
        }
        process.exitCode = 1;
    } else {
        console.log(`Mainline core rule validation passed: ${total}/${total} levels valid.`);
    }
} finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
}
