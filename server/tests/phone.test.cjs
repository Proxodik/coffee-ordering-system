const { normalizePhone } = require("../dist/utils/phone.js");

test("Нормалізація номера з пробілами та дефісами", () => {
  const input = "+380 50 123-45-67";

  const result = normalizePhone(input);

  expect(result).toBe("+380501234567");
});

test("Відхилення номера з літерою замість цифри", () => {
  const input = "05012345x7";

  const result = normalizePhone(input);

  expect(result).toBeNull();
});
