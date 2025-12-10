// features/loadingSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isLoading: false, // Default value is false
};

const loadingSlice = createSlice({
  name: 'loading',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.isLoading = action.payload; // Update isLoading with the value from the action
    },
  },
});

export const { setLoading } = loadingSlice.actions;
export default loadingSlice.reducer;
