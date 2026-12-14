import { createSlice } from '@reduxjs/toolkit';
import { THEMES, loadTheme, saveTheme } from '../../components/admin/sidebarThemes';

const uiSlice = createSlice({
  name: 'ui',
  // Sidebar starts collapsed on phones/tablets so it doesn't cover the page
  initialState: {
    sidebarOpen: typeof window === 'undefined' || window.innerWidth >= 1024,
    sidebarTheme: loadTheme(), // admin menu colour: black | white | green | blue | red
    notifications: [],
  },
  reducers: {
    toggleSidebar: (s) => { s.sidebarOpen = !s.sidebarOpen; },
    setSidebarTheme: (s, a) => {
      if (!THEMES[a.payload]) return;
      s.sidebarTheme = a.payload;
      saveTheme(a.payload);
    },
    addNotification: (s, a) => {
      s.notifications.unshift({ id: Date.now(), ...a.payload });
      if (s.notifications.length > 20) s.notifications.pop();
    },
  },
});

export const { toggleSidebar, setSidebarTheme, addNotification } = uiSlice.actions;
export default uiSlice.reducer;
