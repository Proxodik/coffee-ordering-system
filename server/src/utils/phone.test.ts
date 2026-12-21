import { expect, it } from "vitest";
import { normalizePhone } from "./phone";

it.each([
  ["050 123-45-67", "0501234567"],
  ["+380 50 123 45 67", "+380501234567"],
  ["abc", null],
  ["05012", null],
])("Перевірка номера %s", (value, expected) => {
  expect(normalizePhone(value)).toBe(expected);
});
