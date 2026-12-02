import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { EmptyIllustration, type EmptyIllustrationKind } from './EmptyIllustrations';

const ALL_KINDS: EmptyIllustrationKind[] = ['calendar', 'clients', 'generic', 'library', 'notes'];

describe('EmptyIllustration', () => {
  it.each(ALL_KINDS)('renders %s illustration with unique React keys and zero console.error warnings', (kind) => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const html = renderToStaticMarkup(<EmptyIllustration kind={kind} />);
      expect(html).toContain('<svg');
      expect(errorSpy).not.toHaveBeenCalled();

      const element = EmptyIllustration({ kind });
      const children = React.Children.toArray((element.props as { children?: React.ReactNode }).children);
      expect(children.length).toBeGreaterThan(0);
      for (const child of children) {
        expect(React.isValidElement(child)).toBe(true);
        expect((child as React.ReactElement).key).toBeTruthy();
      }
    } finally {
      errorSpy.mockRestore();
    }
  });
});
