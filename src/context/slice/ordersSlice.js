// src/context/slice/ordersSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ORDERS_KEY = 'RN_ECOM_ORDERS';

export const fetchOrdersAsync = createAsyncThunk('orders/fetch', async () => {
  const raw = await AsyncStorage.getItem(ORDERS_KEY);
  return raw ? JSON.parse(raw) : [];
});

export const placeOrderAsync = createAsyncThunk('orders/place', async (order, thunkAPI) => {
  const raw = await AsyncStorage.getItem(ORDERS_KEY);
  const existing = raw ? JSON.parse(raw) : [];
  existing.unshift(order);
  await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(existing));
  return existing;
});

const ordersSlice = createSlice({
  name: 'orders',
  initialState: {
    list: [],
    loading: false,
    error: null,
  },
  reducers: {
    setOrders(state, action) {
      state.list = action.payload || [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrdersAsync.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchOrdersAsync.fulfilled, (state, action) => { state.loading = false; state.list = action.payload; })
      .addCase(fetchOrdersAsync.rejected, (state, action) => { state.loading = false; state.error = action.error?.message || 'Failed' ; })

      .addCase(placeOrderAsync.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(placeOrderAsync.fulfilled, (state, action) => { state.loading = false; state.list = action.payload; })
      .addCase(placeOrderAsync.rejected, (state, action) => { state.loading = false; state.error = action.error?.message || 'Failed' ; });
  },
});

export const { setOrders } = ordersSlice.actions;
export default ordersSlice.reducer;
