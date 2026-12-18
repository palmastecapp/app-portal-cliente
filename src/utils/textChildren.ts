import React from 'react';

/**
 * Verifica se o conteúdo `children` é composto exclusivamente por texto (string/number),
 * incluindo arrays gerados por interpolação JSX como `Alternar para {ambiente}`.
 */
export function isTextOnlyChildren(node: React.ReactNode): boolean {
  if (typeof node === 'string' || typeof node === 'number') return true;
  if (Array.isArray(node)) {
    const items = node.filter(
      (child) => child !== null && child !== undefined && typeof child !== 'boolean'
    );
    return (
      items.length > 0 &&
      items.every((child) => isTextOnlyChildren(child))
    );
  }
  return false;
}
