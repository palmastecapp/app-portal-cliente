const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { selectApksToPrune } = require('./releaseUtils');

const projectRoot = path.resolve(__dirname, '..');
const packageJsonPath = path.join(projectRoot, 'package.json');
const androidDir = path.join(projectRoot, 'android');
const gradlePath = path.join(androidDir, 'app', 'build.gradle');
const builtApkPath = path.join(
  androidDir,
  'app',
  'build',
  'outputs',
  'apk',
  'release',
  'app-release.apk'
);
const releasesDir = path.join(projectRoot, 'releases');
const externalRootDir = '/Volumes/Dev';
const externalBackupDir = path.join(externalRootDir, 'APP PORTAL');
const MAX_LOCAL_RELEASES = 2;

const publishOnly = process.argv.includes('--publish-only');

const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const version = pkg?.version;
const versionCode = Number(pkg?.androidVersionCode || 1);
if (!version) {
  console.error('❌ Versão não encontrada em package.json.');
  process.exit(1);
}

const apkFilename = `portal-cliente-v${version}-arm64.apk`;

if (!publishOnly) {
  if (!fs.existsSync(androidDir)) {
    console.log('⚙️  Pasta android/ não encontrada. Executando npx expo prebuild --platform android...');
    execSync('npx expo prebuild --platform android', {
      cwd: projectRoot,
      stdio: 'inherit',
    });
  } else if (fs.existsSync(gradlePath)) {
    let gradleContent = fs.readFileSync(gradlePath, 'utf8');
    gradleContent = gradleContent
      .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
      .replace(/versionName\s+"[^"]+"/, `versionName "${version}"`);
    fs.writeFileSync(gradlePath, gradleContent, 'utf8');
  }

  console.log(`🔨 Compilando APK de release v${version} (versionCode ${versionCode}, arm64-v8a)...`);
  execSync('./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a', {
    cwd: androidDir,
    stdio: 'inherit',
  });
}

if (!fs.existsSync(builtApkPath)) {
  console.error(`❌ APK compilado não encontrado em: ${builtApkPath}`);
  process.exit(1);
}

fs.mkdirSync(releasesDir, { recursive: true });
const localReleasePath = path.join(releasesDir, apkFilename);
fs.copyFileSync(builtApkPath, localReleasePath);
console.log(`✅ APK salvo em releases/: ${localReleasePath}`);

const toPrune = selectApksToPrune(fs.readdirSync(releasesDir), MAX_LOCAL_RELEASES);
for (const entry of toPrune) {
  fs.unlinkSync(path.join(releasesDir, entry));
  console.log(`🗑️  Removido APK antigo de releases/ (mantendo últimas ${MAX_LOCAL_RELEASES}): ${entry}`);
}

if (fs.existsSync(externalRootDir)) {
  fs.mkdirSync(externalBackupDir, { recursive: true });
  const externalApkPath = path.join(externalBackupDir, apkFilename);
  fs.copyFileSync(builtApkPath, externalApkPath);
  console.log(`✅ APK copiado para volume externo: ${externalApkPath}`);
} else {
  console.warn(`⚠️  Volume externo não montado (${externalRootDir}). Cópia para '${externalBackupDir}' ignorada.`);
}
