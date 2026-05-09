import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";
import { apiFetch, buildAuthHeaders, readErrorMessage } from "../../lib/api";

export interface Notification {
  id: string;
  type: "LIKE" | "COMMENT" | "SHARE" | "FRIEND_REQUEST" | "FRIEND_REQUEST_ACCEPTED";
  sender: string;
  receiver: string;
  senderProfilePicture?: string;
  referenceId: string;
  referenceType: "POST" | "PROFILE";
  groupId?: string | null;
  read: boolean;
  createdAt: string;
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Nincs bejelentkezési token");
  }
  return buildAuthHeaders({}, token);
}

function normalizeNotification(raw: Record<string, unknown>): Notification {
  const created = raw.createdAt;
  let createdAt: string;
  if (typeof created === "string") {
    createdAt = created;
  } else if (typeof created === "number") {
    createdAt = new Date(created).toISOString();
  } else if (created && typeof created === "object" && "$date" in created) {
    createdAt = new Date(String((created as { $date: string }).$date)).toISOString();
  } else {
    createdAt = new Date().toISOString();
  }
  return {
    ...(raw as unknown as Notification),
    createdAt,
  };
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
};

export const fetchNotifications = createAsyncThunk<
  Notification[],
  void,
  { rejectValue: string }
>("notifications/fetchNotifications", async (_, thunkAPI) => {
  try {
    const res = await apiFetch("/notifications", {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, "Hiba az értesítések lekérésekor"));
    }
    const data = await res.json();
    return (Array.isArray(data) ? data : []).map((n: Record<string, unknown>) =>
      normalizeNotification(n)
    );
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message || "Hiba az értesítések lekérésekor");
  }
});

export const fetchUnreadCount = createAsyncThunk<
  number,
  void,
  { rejectValue: string }
>("notifications/fetchUnreadCount", async (_, thunkAPI) => {
  try {
    const res = await apiFetch("/notifications/unread-count", {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, "Hiba az olvasatlan számhívásakor"));
    }
    return await res.json();
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message || "Hiba az olvasatlan számhívásakor");
  }
});

export const markAsRead = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("notifications/markAsRead", async (notificationId, thunkAPI) => {
  try {
    const res = await apiFetch(`/notifications/${notificationId}/read`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, "Hiba az értesítés olvasottra állításakor"));
    }
    return notificationId;
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message || "Hiba az értesítés olvasottra állításakor");
  }
});

export const markAllAsRead = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>("notifications/markAllAsRead", async (_, thunkAPI) => {
  try {
    const res = await apiFetch("/notifications/mark-all-read", {
      method: "POST",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, "Hiba az összes értesítés olvasottra állításakor"));
    }
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message || "Hiba az összes értesítés olvasottra állításakor");
  }
});

const notificationSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload);
      if (!action.payload.read) {
        state.unreadCount++;
      }
    },
    removeNotification: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find((n) => n.id === action.payload);
      if (notification && !notification.read) {
        state.unreadCount--;
      }
      state.notifications = state.notifications.filter((n) => n.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.notifications = action.payload;
        state.unreadCount = action.payload.filter((n) => !n.read).length;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Hiba az értesítések lekérésekor";
      })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(markAsRead.fulfilled, (state, action) => {
        const notification = state.notifications.find((n) => n.id === action.payload);
        if (notification && !notification.read) {
          notification.read = true;
          state.unreadCount--;
        }
      })
      .addCase(markAllAsRead.fulfilled, (state) => {
        state.notifications.forEach((n) => (n.read = true));
        state.unreadCount = 0;
      });
  },
});

export const { addNotification, removeNotification } = notificationSlice.actions;

export const selectNotifications = (state: RootState) => state.notifications.notifications;
export const selectUnreadCount = (state: RootState) => state.notifications.unreadCount;
export const selectNotificationsLoading = (state: RootState) => state.notifications.loading;

export default notificationSlice.reducer;
