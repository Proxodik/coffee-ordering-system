export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  isAvailable: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CartSyncResult {
  updatedCart: CartItem[];
  hasUnavailableItems: boolean;
  hasPriceChanges: boolean;
}

// Синхронізація кошика з актуальними даними про товари
export function synchronizeCart(
  cart: CartItem[],
  actualProducts: Product[],
): CartSyncResult {
  const actualProductsMap = new Map(
    actualProducts.map((product) => [product._id, product]),
  );

  const updatedCart: CartItem[] = [];
  let hasUnavailableItems = false;
  let hasPriceChanges = false;

  for (const item of cart) {
    const actualProduct = actualProductsMap.get(item.product._id);

    if (!actualProduct) {
      hasUnavailableItems = true;
      continue;
    }

    if (actualProduct.price !== item.product.price) {
      hasPriceChanges = true;
    }

    updatedCart.push({
      ...item,
      product: actualProduct,
    });
  }

  return {
    updatedCart,
    hasUnavailableItems,
    hasPriceChanges,
  };
}

export function canAddProduct(cart: CartItem[], id: string): boolean {
  const item = cart.find(({ product }) => product._id === id);
  return item ? item.quantity < 100 : cart.length < 50;
}

const CART_KEY = "brew-bite.cart.v1";

export function restoreCart(products: Product[]): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    const menu = new Map(products.filter(p => p.isAvailable).map(p => [p._id, p]));
    const items: CartItem[] = [];
    for (const entry of saved) {
      const product = menu.get(entry?.id);
      if (!product || !Number.isInteger(entry.quantity) || entry.quantity < 1) continue;
      items.push({ product, quantity: Math.min(entry.quantity, 100) });
      menu.delete(product._id);
      if (items.length === 50) break;
    }
    return items;
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]): boolean {
  try {
    if (cart.length === 0) localStorage.removeItem(CART_KEY);
    else localStorage.setItem(CART_KEY, JSON.stringify(
      cart.map(({ product, quantity }) => ({ id: product._id, quantity })),
    ));
    return true;
  } catch {
    return false;
  }
}
