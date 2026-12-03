import { describe, expect, it } from 'vitest';
import { SWISH_N_RIP, swishNRipQrValue } from './swish-n-rip';

describe('swishNRipQrValue', () => {
  it('builds the official Swish app payment URL', () => {
    const url = new URL(swishNRipQrValue());
    expect(url.origin + url.pathname).toBe('https://app.swish.nu/1/p/sw/');
    expect(url.searchParams.get('sw')).toBe(SWISH_N_RIP.phoneInternational);
    expect(url.searchParams.get('msg')).toBe(SWISH_N_RIP.message);
    expect(url.searchParams.get('edit')).toBe('msg');
    expect(url.searchParams.get('amt')).toBeNull();
  });
});
