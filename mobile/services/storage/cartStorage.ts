import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItem } from '@/types/cart';

const CART_STORAGE_KEY = 'artisan-marketplace.cart-items';

export async function saveCartItems(items: CartItem[]): Promise<void> {
  try {
    if (items.length === 0) {
      await AsyncStorage.removeItem(CART_STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Graceful fallback if storage quota or platform error occurs
  }
}

export async function loadCartItems(): Promise<CartItem[]> {
  try {
    const raw = await AsyncStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as CartItem[];
    }
    return [];
  } catch {
    await clearCartStorage();
    return [];
  }
}

export async function clearCartStorage(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Graceful fallback
  }
}
