// eslint-disable-next-line @typescript-eslint/no-require-imports
const releaseUtils = require('../../../scripts/releaseUtils') as {
  parseSemver: (v: string) => { major: number; minor: number; patch: number } | null;
  compareSemverDesc: (a: string, b: string) => number;
  bumpSemver: (v: string, type: 'major' | 'minor' | 'patch') => string;
  selectApksToPrune: (files: string[], maxKeep?: number) => string[];
};

const { parseSemver, compareSemverDesc, bumpSemver, selectApksToPrune } = releaseUtils;

describe('releaseUtils', () => {
  it('parses major.minor.fix versions from strings and filenames', () => {
    expect(parseSemver('0.1.0')).toEqual({ major: 0, minor: 1, patch: 0 });
    expect(parseSemver('portal-cliente-v1.12.3-arm64.apk')).toEqual({
      major: 1,
      minor: 12,
      patch: 3,
    });
    expect(parseSemver('invalid')).toBeNull();
  });

  it('bumps patch, minor, and major versions following SemVer', () => {
    expect(bumpSemver('0.1.0', 'patch')).toBe('0.1.1');
    expect(bumpSemver('0.1.9', 'minor')).toBe('0.2.0');
    expect(bumpSemver('0.12.4', 'major')).toBe('1.0.0');
  });

  it('sorts versions numerically descending and prunes beyond last 2', () => {
    const files = [
      'portal-cliente-v0.1.0-arm64.apk',
      'portal-cliente-v0.1.2-arm64.apk',
      'portal-cliente-v0.1.10-arm64.apk',
      'portal-cliente-v0.1.9-arm64.apk',
      'README.txt',
    ];
    const sorted = files.filter((f) => f.endsWith('.apk')).sort(compareSemverDesc);
    expect(sorted).toEqual([
      'portal-cliente-v0.1.10-arm64.apk',
      'portal-cliente-v0.1.9-arm64.apk',
      'portal-cliente-v0.1.2-arm64.apk',
      'portal-cliente-v0.1.0-arm64.apk',
    ]);

    expect(selectApksToPrune(files, 2)).toEqual([
      'portal-cliente-v0.1.2-arm64.apk',
      'portal-cliente-v0.1.0-arm64.apk',
    ]);
  });
});
