import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import type { RootState } from '../../store'
import { apiFetch, buildAuthHeaders, readErrorMessage } from '../../lib/api'

export interface ChatMessage {
  id: string
  sender: string
  receiver: string
  content: string
  timestamp: string
  conversationId: string
}

export interface User {
  id: string
  username: string
  firstName: string
  lastName: string
  profilePictureUrl?: string
}

interface ChatState {
  messages: ChatMessage[]
  users: User[]
  selectedUser: User | null
  loading: boolean
  error: string | null
}

const initialState: ChatState = {
  messages: [],
  users: [],
  selectedUser: null,
  loading: false,
  error: null,
}

export const fetchUsers = createAsyncThunk(
  "chat/fetchUsers",
  async (_, thunkAPI) => {
    try {
      const token = localStorage.getItem('token')
      const res = await apiFetch('/messages/users', {
        headers: buildAuthHeaders({}, token),
      })
      if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to fetch users'))
      return await res.json()
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message)
    }
  }
)

export const fetchConversation = createAsyncThunk(
  "chat/fetchConversation",
  async ({ user1, user2 }: { user1: string; user2: string }, thunkAPI) => {
    try {
      const token = localStorage.getItem('token')
      const res = await apiFetch(`/messages/conversation?user1=${encodeURIComponent(user1)}&user2=${encodeURIComponent(user2)}`, {
        headers: buildAuthHeaders({}, token),
      })
      if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to fetch conversation'))
      return await res.json()
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message)
    }
  }
)

export const sendMessage = createAsyncThunk(
  "chat/sendMessage",
  async ({ receiver, content }: { receiver: string; content: string }, thunkAPI) => {
    try {
      const token = localStorage.getItem('token')
      const res = await apiFetch('/messages/send', {
        method: "POST",
        headers: buildAuthHeaders({
          "Content-Type": "application/json",
        }, token),
        body: JSON.stringify({ receiver, content }),
      })
      if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to send message'))
      return await res.json()
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message)
    }
  }
)

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setSelectedUser: (state, action) => {
      state.selectedUser = action.payload
    },
    addMessage: (state, action) => {
      const exists = state.messages.some((msg) => msg.id === action.payload.id)
      if (!exists) {
        state.messages.push(action.payload)
      }
    },
    clearMessages: (state) => {
      state.messages = []
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false
        state.users = action.payload
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(fetchConversation.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchConversation.fulfilled, (state, action) => {
        state.loading = false
        state.messages = action.payload
      })
      .addCase(fetchConversation.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(sendMessage.pending, (state) => {
        state.error = null
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.error = null
        const exists = state.messages.some((msg) => msg.id === action.payload.id)
        if (!exists) {
          state.messages.push(action.payload)
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.error = action.payload as string
      })
  },
})

export const { setSelectedUser, addMessage, clearMessages } = chatSlice.actions;
export const selectSelectedUser = (state: RootState) => state.chat.selectedUser;
export default chatSlice.reducer