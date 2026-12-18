const SEMVER_REGEX = /(\d+)\.(\d+)\.(\d+)/;

/**
 * Faz o parse de uma string SemVer (major.minor.fix).
 */
function parseSemver(version) {
  const match = String(version || '').match(SEMVER_REGEX);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

/**
 * Compara duas strings de versão/arquivo em ordem decrescente de SemVer.
 */
function compareSemverDesc(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa && !pb) return String(b).localeCompare(String(a));
  if (!pa) return 1;
  if (!pb) return -1;
  if (pb.major !== pa.major) return pb.major - pa.major;
  if (pb.minor !== pa.minor) return pb.minor - pa.minor;
  return pb.patch - pa.patch;
}

/**
 * Incrementa uma versão SemVer segundo o tipo ('major' | 'minor' | 'patch').
 */
function bumpSemver(version, type) {
  const parsed = parseSemver(version);
  if (!parsed) {
    throw new Error(`Versão SemVer inválida: "${version}"`);
  }
  if (type === 'major') {
    return `${parsed.major + 1}.0.0`;
  }
  if (type === 'minor') {
    return `${parsed.major}.${parsed.minor + 1}.0`;
  }
  if (type === 'patch') {
    return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
  }
  throw new Error(`Tipo de incremento inválido: "${type}". Use major, minor ou patch.`);
}

/**
 * Retorna os arquivos `.apk` excedentes a remover para manter apenas `maxKeep` versões mais recentes.
 */
function selectApksToPrune(filenames, maxKeep = 2) {
  const apks = filenames.filter((name) => name.endsWith('.apk'));
  const sorted = [...apks].sort(compareSemverDesc);
  return sorted.slice(Math.max(0, maxKeep));
}

module.exports = {
  parseSemver,
  compareSemverDesc,
  bumpSemver,
  selectApksToPrune,
};
