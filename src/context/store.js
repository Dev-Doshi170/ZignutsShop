// src/context/store.js
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

// YOUR existing slices (keep these imports as-is if they exist)
import isLoading from './slice/isLoading';
import isLoggedInSlice from './slice/isLoggedInSlice'; // single source of truth for login flag

// New/updated slices (we add these files)
import auth from './slice/authSlice';
import cart from './slice/cartSlice';
import orders from './slice/ordersSlice';

// Combine reducers — keys here define selector paths (state.cart, state.auth, state.orders, state.isLoggedInSlice, etc.)
const rootReducer = combineReducers({
  // keep existing slices (use the same key names you already use elsewhere)
  isLoading,

  // application slices to persist
  auth,      // state.auth
  cart,      // state.cart
  orders,    // state.orders

  // single boolean slice for login flag:
  isLoggedInSlice, // state.isLoggedInSlice
  // ... add other existing reducers if needed
});

// Persist config — add 'cart' here to persist cart across app restarts
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  version: 1,
  whitelist: ['auth', 'orders', 'isLoggedInSlice', 'cart'], // <-- added 'cart'
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store with redux-persist safe middleware options
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // ignore redux-persist lifecycle actions
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

// persistor for PersistGate in App.js
export const persistor = persistStore(store);
