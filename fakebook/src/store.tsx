import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./features/auth/authSlice";
import postReducer from "./features/posts/postSlice";
import navbarReducer from "./features/navbar/navbarSlice";
import notificationReducer from "./features/notifications/notificationSlice";
import chatReducer from "./features/chat/chatSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    posts: postReducer,
    navbar: navbarReducer,
    notifications: notificationReducer,
    chat: chatReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
