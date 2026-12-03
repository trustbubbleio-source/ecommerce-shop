import { describe, expect, it } from 'vitest';
import {
  SWISH_N_RIP,
  swishNRipProductCode,
  swishNRipQrValue,
  swishNRipSetCode,
} from './swish-n-rip';

describe('swishNRipQrValue', () => {
  it('builds the official Swish app payment URL without a locked message', () => {
    const url = new URL(swishNRipQrValue());
    expect(url.origin + url.pathname).toBe('https://app.swish.nu/1/p/sw/');
    expect(url.searchParams.get('sw')).toBe(SWISH_N_RIP.phoneInternational);
    expect(url.searchParams.get('msg')).toBeNull();
    expect(url.searchParams.get('edit')).toBe('msg');
    expect(url.searchParams.get('amt')).toBeNull();
  });

  it('includes a message when one is provided', () => {
    const url = new URL(
      swishNRipQrValue({
        phoneInternational: SWISH_N_RIP.phoneInternational,
        message: 'BP-DR1',
      }),
    );
    expect(url.searchParams.get('msg')).toBe('BP-DR1');
  });
});

describe('swishNRipProductCode', () => {
  it('builds BP-DR1 style codes from set initials', () => {
    expect(swishNRipSetCode('Destined Rivals')).toBe('DR');
    expect(
      swishNRipProductCode({ category: 'booster-pack', set: 'Destined Rivals' }),
    ).toBe('BP-DR1');
  });

  it('keeps numeric sets compact', () => {
    expect(swishNRipProductCode({ category: 'booster-pack', set: '151' })).toBe('BP-151');
  });
});
