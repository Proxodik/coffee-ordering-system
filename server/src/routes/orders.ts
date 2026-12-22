import { logError } from "../logger";
import { Router } from "express";
import { Product } from "../models/Product";
import { Order } from "../models/Order";
import { requireAdmin } from "../middleware/requireAdmin";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin";
import { calculateOrderTotal } from "../utils/calculateOrderTotal";
import { validateOrder, validateOrderId, validateOrderStatus } from "../middleware/validateOrder";

const router = Router();

router.post("/", validateOrder, async (req, res) => {
  try {
    const { customerName, customerPhone, pickupTime, items, expectedTotal } =
      req.body ?? {};

    // Middleware перевірив дані; тут готуємо об’єднані позиції для запиту до БД.
    const pickupDate = new Date(pickupTime);
    const quantities = new Map<string, number>();
    for (const item of items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    // Отримання актуальний товарів з бази даних
    const products = await Product.find({
      _id: { $in: [...quantities.keys()] },
      isAvailable: true,
    });

    if (products.length !== quantities.size) {
      return res.status(400).json({
        message: "Some products are unavailable or do not exist",
      });
    }

    // Формування замовлення
    const orderItems = products.map((product) => ({
      productId: product._id,
      name: product.name,
      price: product.price,
      quantity: quantities.get(product._id.toString())!,
    }));

    const totalPrice = calculateOrderTotal(orderItems);

    // Перевірка узгодженої з покупцем вартості замовлення
    if (Math.round(totalPrice * 100) !== Math.round(expectedTotal * 100)) {
      return res.status(409).json({
        message: "ORDER_PRICE_CHANGED",
      });
    }

    // Збереження замовлення
    const order = await Order.create({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      pickupTime: pickupDate,
      items: orderItems,
      totalPrice,
    });

    return res.status(201).json(order);
  } catch (error) {
    logError("Failed to create order", error);

    return res.status(500).json({
      message: "Failed to create order",
    });
  }
});

// Отримання списку замовлень для адміністратора
router.get("/", requireAdmin, async (_req, res) => {
  try {
    // Сортування замовлень від найновіших до найстаріших
    const orders = await Order.find().sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    logError("Failed to fetch orders", error);

    res.status(500).json({
      message: "Failed to fetch orders",
    });
  }
});

// Покупцю повертаємо лише статус, без імені, телефону та інших даних замовлення.
router.get("/:id/status", validateOrderId, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).select("status").lean();
    if (!order) {
      res.status(404).json({ message: "Order not found" });
      return;
    }
    res.json({ orderId: order._id, status: order.status });
  } catch (error) {
    logError("Failed to fetch order status", error);
    res.status(500).json({ message: "Failed to fetch order status" });
  }
});

// Зміна статусу замовлення адміністратором
router.patch(
  "/:id/status",
  requireTrustedOrigin,
  requireAdmin,
  validateOrderId,
  validateOrderStatus,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body ?? {};

      // Оновлення статусу замовлення в базі даних
      const order = await Order.findByIdAndUpdate(
        id,
        { status },
        {
          new: true,
          runValidators: true,
        },
      );

      // Перевірка існування замовлення
      if (!order) {
        res.status(404).json({
          message: "Order not found",
        });
        return;
      }

      // Повернення оновленого замовлення
      res.json(order);
    } catch (error) {
      logError("Failed to update order status", error);

      res.status(500).json({
        message: "Failed to update order status",
      });
    }
  },
);
export default router;
