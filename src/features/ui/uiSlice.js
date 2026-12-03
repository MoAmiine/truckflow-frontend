import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    tableDensity: 'comfortable'
}

const uiSlice = createSlice({
    name: 'ui',
    initialState,
    reducers: {
        setTableDensity(state, action){
            if(action.payload === 'comfortable' || action.payload === 'compact'){
                state.tableDensity = action.payload;
            }
        }
    }
})

export const { setTableDensity } = uiSlice.actions;
export const selectTableDensity = (state) => state.ui.tableDensity;
export default uiSlice.reducer;