// src/context/slice/isLoggedInSlice.js
import { createSlice } from '@reduxjs/toolkit';

const isLoggedInSlice = createSlice({
  name: 'isLoggedInSlice',
  initialState: {
    isLoggedIn: false,
  },
  reducers: {
    setIsLoggedIn(state, action) {
      state.isLoggedIn = !!action.payload;
    },
    setLogOut(state) {
      state.isLoggedIn = false;
    },
  },
});

export const { setIsLoggedIn, setLogOut } = isLoggedInSlice.actions;
export default isLoggedInSlice.reducer;
