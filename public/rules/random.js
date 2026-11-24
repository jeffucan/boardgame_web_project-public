export function randomInt(limit) {
  const ceiling = 0x100000000 - 0x100000000 % limit;
  const sample = new Uint32Array(1);
  do { crypto.getRandomValues(sample); } while (sample[0] >= ceiling);
  return sample[0] % limit;
}
