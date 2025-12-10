// src/features/auth/authSlice.js




import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    isLoggedIn: null,
};

const authFlagSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setIsLoggedIn(state, action) {
            console.log('action.payload', action.payload)
            state.isLoggedIn = action.payload;
        },

    },
});

export const { setIsLoggedIn } = authFlagSlice.actions;

export default authFlagSlice.reducer;
