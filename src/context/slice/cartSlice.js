// src/context/slice/cartSlice.js
import { createSlice } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [], // each: { id, title, price, image, qty }
  },
  reducers: {
    addToCart(state, action) {
      const product = action.payload;
      const idx = state.items.findIndex((i) => i.id === product.id);
      if (idx >= 0) {
        state.items[idx].qty += 1;
      } else {
        state.items.push({ ...product, qty: 1 });
      }
    },
    removeFromCart(state, action) {
      const id = action.payload;
      state.items = state.items.filter((i) => i.id !== id);
    },
    clearCart(state) {
      state.items = [];
    },
    updateQty(state, action) {
      const { id, qty } = action.payload;
      const idx = state.items.findIndex((i) => i.id === id);
      if (idx >= 0) {
        state.items[idx].qty = qty;
        if (qty <= 0) state.items.splice(idx, 1);
      }
    },
  },
});

export const { addToCart, removeFromCart, clearCart, updateQty } = cartSlice.actions;
export default cartSlice.reducer;
