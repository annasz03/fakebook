import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";

interface NavbarState {
  activeTab: "home" | "profile" | "chat" | "groups" | "notifications";
  searchQuery: string;
  menuOpen: boolean;
}

const initialState: NavbarState = {
  activeTab: "home",
  searchQuery: "",
  menuOpen: false,
};

const navbarSlice = createSlice({
  name: "navbar",
  initialState,
  reducers: {
    setActiveTab: (state, action: PayloadAction<"home" | "profile" | "chat" | "groups" | "notifications">) => {
      state.activeTab = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    toggleMenu: (state) => {
      state.menuOpen = !state.menuOpen;
    },
    closeMenu: (state) => {
      state.menuOpen = false;
    },
  },
});

export const { setActiveTab, setSearchQuery, toggleMenu, closeMenu } = navbarSlice.actions;

export const selectActiveTab = (state: RootState) => state.navbar.activeTab;
export const selectSearchQuery = (state: RootState) => state.navbar.searchQuery;
export const selectMenuOpen = (state: RootState) => state.navbar.menuOpen;

export default navbarSlice.reducer;