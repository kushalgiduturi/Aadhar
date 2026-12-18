/** 5272 -> 5000, for "5,000+" style figures. */
export function roundDownToThousand(n: number): number {
  return Math.floor(n / 1000) * 1000;
}
