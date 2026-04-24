import { create } from 'zustand';
import { Product as ProductType } from '@/types/product';
import { OrderItem, PriceAdjustment } from '@/types/order';

export interface CartItem extends OrderItem {
  name: string;
  style_no: string;
  size: string;
  color: string;
  original_price: number;
  stock_quantity: number;
}

interface CartState {
  items: CartItem[];
  discountType: 'none' | 'percentage' | 'fixed';
  discountValue: number;
  
  // Actions
  addItem: (product: ProductType, quantity?: number) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  updateItemPrice: (productId: number, newPrice: number) => void;
  setDiscount: (type: 'none' | 'percentage' | 'fixed', value: number) => void;
  clearCart: () => void;
  
  // Computed
  totalAmount: () => number;
  discountAmount: () => number;
  finalAmount: () => number;
  itemCount: () => number;
  isEmpty: () => boolean;
  getItemsForSubmission: () => Array<{ product_id: number; quantity: number; unit_price: number; subtotal: number; barcode: string }>;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  discountType: 'none',
  discountValue: 0,

  addItem: (product, quantity = 1) => {
    set((state) => {
      const existingIndex = state.items.findIndex(item => item.product_id === product.id);
      const newItem: CartItem = {
        product_id: product.id,
        product_name: product.name,
        product_barcode: product.barcode,
        barcode: product.barcode,
        style_no: product.style_no,
        size: product.size || '',
        color: product.color || '',
        name: product.name,
        quantity,
        unit_price: product.sale_price,
        original_price: product.sale_price,
        subtotal: product.sale_price * quantity,
        stock_quantity: product.stock_quantity || 0,
      };

      if (existingIndex >= 0) {
        const updatedItems = [...state.items];
        updatedItems[existingIndex].quantity += quantity;
        updatedItems[existingIndex].subtotal = updatedItems[existingIndex].unit_price * updatedItems[existingIndex].quantity;
        return { items: updatedItems };
      }

      return { items: [...state.items, newItem] };
    });
  },

  removeItem: (productId) => {
    set((state) => ({
      items: state.items.filter(item => item.product_id !== productId),
    }));
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId);
      return;
    }
    set((state) => ({
      items: state.items.map(item =>
        item.product_id === productId
          ? { ...item, quantity, subtotal: item.unit_price * quantity }
          : item
      ),
    }));
  },

  updateItemPrice: (productId, newPrice) => {
    set((state) => ({
      items: state.items.map(item =>
        item.product_id === productId
          ? { ...item, unit_price: newPrice, subtotal: newPrice * item.quantity }
          : item
      ),
    }));
  },

  setDiscount: (type, value) => {
    set({ discountType: type, discountValue: value });
  },

  clearCart: () => {
    set({ items: [], discountType: 'none', discountValue: 0 });
  },

  totalAmount: () => {
    return get().items.reduce((sum, item) => sum + item.subtotal, 0);
  },

  discountAmount: () => {
    const { discountType, discountValue, totalAmount } = get();
    if (discountType === 'percentage') {
      return totalAmount() * (discountValue / 100);
    } else if (discountType === 'fixed') {
      return Math.min(discountValue, totalAmount());
    }
    return 0;
  },

  finalAmount: () => {
    return get().totalAmount() - get().discountAmount();
  },

  itemCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  },

  isEmpty: () => {
    return get().items.length === 0;
  },

  getItemsForSubmission: () => {
    return get().items.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
      barcode: item.barcode,
    }));
  },
}));
