const fs = require('fs');
const path = require('path');
const { bumpSemver } = require('./releaseUtils');

const bumpType = process.argv[2];
if (!['patch', 'minor', 'major'].includes(bumpType)) {
  console.error('❌ Uso: node ./scripts/bump-version.js <patch|minor|major>');
  process.exit(1);
}

const projectRoot = path.resolve(__dirname, '..');
const packageJsonPath = path.join(projectRoot, 'package.json');
const gradlePath = path.join(projectRoot, 'android', 'app', 'build.gradle');

const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const currentVersion = pkg.version || '0.1.0';
const currentCode = Number(pkg.androidVersionCode || 1);

const nextVersion = bumpSemver(currentVersion, bumpType);
const nextCode = currentCode + 1;

pkg.version = nextVersion;
pkg.androidVersionCode = nextCode;

fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
console.log(`🏷️  Versão atualizada em package.json: ${currentVersion} -> ${nextVersion} (versionCode ${currentCode} -> ${nextCode})`);

if (fs.existsSync(gradlePath)) {
  let gradleContent = fs.readFileSync(gradlePath, 'utf8');
  gradleContent = gradleContent
    .replace(/versionCode\s+\d+/, `versionCode ${nextCode}`)
    .replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
  fs.writeFileSync(gradlePath, gradleContent, 'utf8');
  console.log(`🤖 android/app/build.gradle sincronizado (${nextVersion} / versionCode ${nextCode}).`);
}
