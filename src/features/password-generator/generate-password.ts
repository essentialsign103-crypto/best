export const CHARACTER_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?",
} as const;

export type CharacterSet = keyof typeof CHARACTER_SETS;
export type CharacterSetOptions = Record<CharacterSet, boolean>;

export type PasswordGeneratorOptions = Readonly<{
  length: number;
  include: CharacterSetOptions;
}>;

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 64;

/**
 * Generates a password only in the calling browser context. Each accepted byte is
 * mapped with rejection sampling so the alphabet selection has no modulo bias.
 */
export function generateSecurePassword({ length, include }: PasswordGeneratorOptions): string {
  if (!Number.isInteger(length) || length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Choose a whole-number length from ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH}.`);
  }

  const selectedSets = (Object.keys(CHARACTER_SETS) as CharacterSet[])
    .filter((key) => include[key])
    .map((key) => CHARACTER_SETS[key]);

  if (selectedSets.length === 0) {
    throw new Error("Select at least one character type.");
  }

  if (typeof globalThis.crypto?.getRandomValues !== "function") {
    throw new Error("Secure random generation is unavailable in this browser context.");
  }

  const alphabet = selectedSets.join("");
  const acceptedByteLimit = Math.floor(256 / alphabet.length) * alphabet.length;

  // Reject the whole candidate unless each selected character group appears.
  // Rejection preserves uniformity among passwords meeting the selected options.
  while (true) {
    const randomBytes = globalThis.crypto.getRandomValues(new Uint8Array(length * 2));
    let candidate = "";

    for (const byte of randomBytes) {
      if (byte >= acceptedByteLimit) continue;
      candidate += alphabet[byte % alphabet.length];
      if (candidate.length === length) break;
    }

    randomBytes.fill(0);
    if (candidate.length !== length) continue;
    if (!selectedSets.every((set) => Array.from(candidate).some((character) => set.includes(character)))) {
      continue;
    }

    return candidate;
  }
}
