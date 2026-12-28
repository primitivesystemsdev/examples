// Parse a whole number typed as plain ASCII digits. Surrounding whitespace is fine.
export function parseCount(raw) {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!/^[0-9]+$/.test(text))
    throw new RangeError("Enter a whole number using digits only, such as 300.");
  const count = Number(text);
  if (!Number.isSafeInteger(count))
    throw new RangeError("That number is too large. Enter 9007199254740991 or less.");
  return count;
}

// Format whole micro-USD exactly, with 2 to 6 fractional digits.
export function dollars(microUsd) {
  if (!Number.isSafeInteger(microUsd) || microUsd < 0)
    throw new RangeError("Pass a nonnegative safe whole number of micro-USD.");
  const digits = String(microUsd).padStart(7, "0");
  const whole = digits.slice(0, -6).replace(/\B(?=(\d{3})+$)/g, ",");
  const fraction = digits.slice(-6).replace(/0{1,4}$/, "");
  return `$${whole}.${fraction}`;
}
