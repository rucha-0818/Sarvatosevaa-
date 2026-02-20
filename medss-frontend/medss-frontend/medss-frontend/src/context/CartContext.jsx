// src/context/CartContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext();

const getId = (p) => p._id || p.id || p.medicineId;

/**
 * Migrate old cart items to new format
 * Ensures all items have required fields (medicineId, name, price)
 * Removes corrupted items with "Unknown" names
 */
const migrateCartItem = (item) => {
  const id = getId(item);
  
  // Get the intended name (without fallback to "Unknown")
  const originalName = item.name || item.medicineName;
  
  // Reject items with "Unknown" or missing names - these are corrupted
  if (!originalName || originalName.trim() === "" || originalName === "Unknown" || originalName.includes("Unknown")) {
    console.warn("⚠️ Cart item with unknown name detected and removed:", item);
    return null; // Corrupted item - cannot be salvaged
  }
  
  // If item is missing medicineId, try to recover or mark as invalid
  const migratedItem = {
    ...item,
    _id: item._id || id,
    medicineId: item.medicineId || id, // CRITICAL: ensure medicineId exists
    name: originalName,
    price: Number(item.price) || 0,
    qty: Number(item.qty || item.quantity || 1),
  };

  // Validate that the item has essential fields
  if (!migratedItem.medicineId || !migratedItem.name || isNaN(migratedItem.price)) {
    console.warn("⚠️ Invalid cart item detected:", item, "Marked for removal");
    return null; // Item cannot be salvaged
  }

  return migratedItem;
};

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("cart")) || [];
      
      // Migrate old cart items to new format
      const migrated = stored
        .map(migrateCartItem)
        .filter((item) => item !== null); // Remove invalid items

      // If migration changed items, update localStorage
      if (migrated.length !== stored.length) {
        const removedCount = stored.length - migrated.length;
        console.log(
          `🔄 Cart migration: ${stored.length} items → ${migrated.length} valid items (removed ${removedCount})`
        );
        console.warn(
          `⚠️ Removed ${removedCount} corrupted item(s) from cart. Items may have had missing product information.`
        );
        
        if (migrated.length > 0) {
          localStorage.setItem("cart", JSON.stringify(migrated));
        } else {
          localStorage.removeItem("cart");
        }
      }

      return migrated;
    } catch (err) {
      console.error("❌ Error loading cart:", err);
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const addItem = (product, qty = 1) => {
    // Validate product has essential fields
    const id = getId(product);
    if (!id) {
      console.error("❌ Cannot add item without ID:", product);
      return false;
    }

    if (!product.name) {
      console.error("❌ Cannot add item without name:", product);
      return false;
    }

    if (isNaN(Number(product.price))) {
      console.error("❌ Cannot add item with invalid price:", product);
      return false;
    }

    const productZone = product.zone || product.zoneName || null;
    const cartZone = localStorage.getItem("cartZone");

    if (productZone && cartZone && productZone !== cartZone) {
      console.warn(
        `⚠️ Cart zone mismatch: cart=${cartZone} product=${productZone}. Clearing cart.`
      );
      setCart([]);
      localStorage.removeItem("cart");
      localStorage.removeItem("cartZone");
      return false;
    }

    if (productZone && !cartZone) {
      localStorage.setItem("cartZone", productZone);
    }

    setCart((prev) => {
      const idx = prev.findIndex((p) => getId(p) === id);
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx].qty += qty;
        return clone;
      }
      
      // Create validated item for cart
      const validatedItem = {
        ...product,
        _id: product._id || id,
        medicineId: product.medicineId || id, // Ensure medicineId
        name: product.name,
        price: Number(product.price),
        qty: Number(qty || 1),
        zone: productZone || undefined,
      };
      
      console.log("✅ Item added to cart:", validatedItem);
      return [...prev, validatedItem];
    });

    return true;
  };

  const removeItem = (productId) => {
    setCart((prev) => prev.filter((p) => getId(p) !== productId));
  };

  const increment = (productId) => {
    setCart((prev) =>
      prev.map((p) =>
        getId(p) === productId ? { ...p, qty: p.qty + 1 } : p
      )
    );
  };

  const decrement = (productId) => {
    setCart((prev) =>
      prev.map((p) =>
        getId(p) === productId
          ? { ...p, qty: Math.max(1, p.qty - 1) }
          : p
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem("cart");
    localStorage.removeItem("cartZone");
  };

  const subtotal = cart.reduce(
    (s, i) => s + (Number(i.price) || 0) * (i.qty || 1),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addItem,
        removeItem,
        increment,
        decrement,
        clearCart,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
