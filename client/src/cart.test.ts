import { vi, beforeEach, afterEach, describe, expect, it } from "vitest";
import { restoreCart, saveCart, canAddProduct, synchronizeCart, type Product } from "./cart";

const product: Product = {
  _id: "product-1",
  name: "Кава",
  description: "Тестовий товар",
  price: 50,
  imageUrl: "",
  category: "Напої",
  isAvailable: true,
};

describe("synchronizeCart", () => {
  // Кошик залишається без змін, якщо дані актуальні
  it("зберігає товар з актуальною ціною", () => {
    const result = synchronizeCart([{ product, quantity: 2 }], [product]);

    expect(result.hasPriceChanges).toBe(false);
    expect(result.hasUnavailableItems).toBe(false);
    expect(result.updatedCart[0].product.price).toBe(50);
    expect(result.updatedCart[0].quantity).toBe(2);
  });

  // Оновлення ціни товару
  it("визначає зміну ціни та оновлює кошик", () => {
    const updatedProduct = { ...product, price: 60 };

    const result = synchronizeCart(
      [{ product, quantity: 1 }],
      [updatedProduct],
    );

    expect(result.hasPriceChanges).toBe(true);
    expect(result.updatedCart[0].product.price).toBe(60);
  });

  // Видалення недоступного товару
  it("видаляє товар, якого немає в актуальному меню", () => {
    const result = synchronizeCart([{ product, quantity: 1 }], []);

    expect(result.hasUnavailableItems).toBe(true);
    expect(result.updatedCart).toHaveLength(0);
  });
});

describe("canAddProduct", () => {
  const cart = Array.from({ length: 50 }, (_, index) => ({
    product: { ...product, _id: String(index) },
    quantity: 1,
  }));

  it("дозволяє додати п’ятдесяту позицію", () => {
    expect(canAddProduct(cart.slice(0, 49), "49")).toBe(true);
  });

  it("блокує нову позицію після 50, але дозволяє збільшити кількість", () => {
    expect(canAddProduct(cart, "50")).toBe(false);
    expect(canAddProduct(cart, "0")).toBe(true);
  });
});

describe("Збереження кошика", () => {
  let stored: string | null;
  beforeEach(() => {
    stored = null;
    vi.stubGlobal("localStorage", {
      getItem: () => stored,
      setItem: (_: string, value: string) => { stored = value; },
      removeItem: () => { stored = null; },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("відновлює три позиції без збереження цін", () => {
    const menu = ["a", "b", "c"].map(_id => ({ ...product, _id }));
    const cart = menu.map((product, i) => ({ product, quantity: i + 1 }));
    saveCart(cart);
    expect(JSON.parse(stored!)).toEqual(cart.map(({ product, quantity }) => ({
      id: product._id, quantity,
    })));
    expect(restoreCart(menu)).toEqual(cart);
  });

  it("бере нову ціну, пропускає видалені та недоступні товари", () => {
    stored = '[{"id":"a","quantity":2},{"id":"b","quantity":1},{"id":"c","quantity":1}]';
    const current = { ...product, _id: "a", price: 99 };
    expect(restoreCart([current, { ...product, _id: "b", isAvailable: false }]))
      .toEqual([{ product: current, quantity: 2 }]);
  });

  it("перевіряє ліміти, дублікати й некоректні значення", () => {
    const menu = Array.from({ length: 51 }, (_, i) => ({ ...product, _id: String(i) }));
    stored = JSON.stringify([null, { id: "1", quantity: -1 }, { id: "1", quantity: 1.5 },
      { id: "0", quantity: 101 }, ...menu.map(p => ({ id: p._id, quantity: 2 }))]);
    expect(restoreCart(menu)).toEqual(menu.slice(0, 50).map((product, i) =>
      ({ product, quantity: i ? 2 : 100 })));
  });

  it("очищає сховище після спорожнення кошика", () => {
    saveCart([{ product, quantity: 1 }]);
    saveCart([]);
    expect(stored).toBeNull();
  });

  it("працює без доступу до сховища та з пошкодженим JSON", () => {
    stored = "{";
    expect(restoreCart([product])).toEqual([]);
    vi.stubGlobal("localStorage", undefined);
    expect(restoreCart([product])).toEqual([]);
    expect(saveCart([{ product, quantity: 1 }])).toBe(false);
  });
});
