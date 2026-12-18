import React from 'react';
import { Text } from 'react-native';
import { isTextOnlyChildren } from '../textChildren';

describe('isTextOnlyChildren', () => {
  it('returns true for strings, numbers, and interpolated string arrays', () => {
    expect(isTextOnlyChildren('Entrar')).toBe(true);
    expect(isTextOnlyChildren(42)).toBe(true);
    expect(isTextOnlyChildren(['Alternar para ', 'Homologação (HML)'])).toBe(true);
    expect(isTextOnlyChildren(['Desbloquear com ', 'Face ID', null, false])).toBe(true);
  });

  it('returns false for empty arrays or React elements', () => {
    expect(isTextOnlyChildren([])).toBe(false);
    expect(isTextOnlyChildren([null, undefined, false])).toBe(false);
    expect(isTextOnlyChildren(React.createElement(Text, null, 'Oi'))).toBe(false);
    expect(isTextOnlyChildren(['Oi ', React.createElement(Text, null, 'Mundo')])).toBe(false);
  });
});
