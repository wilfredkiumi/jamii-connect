import { describe, expect, it } from 'vitest';
import { dropConsoleBreadcrumbs, sentryOptions, stripSpanQueries } from '../sentry-options';

type Span = Parameters<typeof stripSpanQueries>[0];

describe('Sentry privacy options', () => {
  it('sends nothing without a DSN', () => {
    expect(sentryOptions.enabled).toBe(false);
  });

  it('drops console output but keeps other breadcrumbs', () => {
    expect(dropConsoleBreadcrumbs({ category: 'console', message: 'member 123' })).toBeNull();
    expect(dropConsoleBreadcrumbs({ category: 'navigation' })).toEqual({ category: 'navigation' });
  });

  it('cuts query strings from span names and attributes', () => {
    const span = stripSpanQueries({
      name: 'GET /verify-email?email=someone@example.com',
      attributes: { 'http.target': '/unsubscribe?token=abc', 'http.method': 'GET', 'http.status_code': 200 },
    } as unknown as Span);
    expect(span.name).toBe('GET /verify-email');
    expect(span.attributes).toEqual({ 'http.target': '/unsubscribe', 'http.method': 'GET', 'http.status_code': 200 });
  });
});
