/**
 * Roblox IDs and counters are BigInt in the schema, but BigInt has no default
 * JSON serialization. Patch it once: emit a Number when it fits safely in a
 * double (every Roblox id/visit count does), otherwise a string. This lets us
 * JSON.stringify Prisma rows in API routes and Server Components freely.
 */
if (!(BigInt.prototype as unknown as { toJSON?: unknown }).toJSON) {
  Object.defineProperty(BigInt.prototype, "toJSON", {
    value: function (this: bigint) {
      return this <= BigInt(Number.MAX_SAFE_INTEGER) &&
        this >= BigInt(Number.MIN_SAFE_INTEGER)
        ? Number(this)
        : this.toString();
    },
    writable: true,
    configurable: true,
  });
}

export {};
