/** Tonight's live Rip & Ship board — display catalogue + Swish pay. */
export const SWISH_N_RIP = {
  title: 'Swish n Rip',
  path: '/swish-n-rip',
  /** Swedish mobile as shown to customers. */
  phoneDisplay: '073-688 63 30',
  /** Digits only national number. */
  phoneNational: '0736886330',
  /** International form for Swish app links (46 + number without leading 0). */
  phoneInternational: '46736886330',
  /** Prefill message in Swish; amount stays open so buyers can match the pack price. */
  message: 'Swish n Rip',
  headline: 'Live Rip & Ship — tonight on Instagram',
  blurb:
    'We rip packs live, you claim what lands, and we ship it out. Scan the Swish QR, pay the pack price, and jump into the stream.',
  howItWorks: [
    'Pick a booster pack from the board below',
    'Scan the Swish QR and pay that pack’s price',
    'Jump into the Instagram live — we rip it for you',
    'Winners get shipped from Båstad',
  ] as const,
} as const;

/** Official Swish payment URL encoded into the QR (no locked amount). */
export function swishNRipQrValue(
  config: Pick<typeof SWISH_N_RIP, 'phoneInternational' | 'message'> = SWISH_N_RIP,
): string {
  const params = new URLSearchParams({
    sw: config.phoneInternational,
    msg: config.message,
    edit: 'msg',
  });
  return `https://app.swish.nu/1/p/sw/?${params.toString()}`;
}
