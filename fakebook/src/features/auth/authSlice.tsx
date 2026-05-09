import type { PayloadAction } from '@reduxjs/toolkit'
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch, buildAuthHeaders, readErrorMessage } from '../../lib/api'

interface User {
  id: string
  email?: string
  username?: string
  firstName?: string
  lastName?: string
  gender?: string
  birth?: string
  profilePictureUrl?: string
  isAdmin?: boolean
}

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  error: string | null
}

const initialState: AuthState = {
  user: null,
  token: null,
  loading: false,
  error: null,
}

export const login = createAsyncThunk(
  "auth/login",
  async (
    data: { email: string; password: string },
    thunkAPI
  ) => {
    try {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email.trim(),
          password: data.password,
        }),
      })

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Login failed"))
      }

      return await res.json()
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message)
    }
  }
)

export const register = createAsyncThunk(
  'auth/register',
  async (
    data: {
      firstName: string
      lastName: string
      email: string
      gender: string
      username: string
      birth: string
      password: string
      profilePicture?: File | null
    },
    thunkAPI
  ) => {
    try {
      const formData = new FormData()
      formData.append('firstName', data.firstName)
      formData.append('lastName', data.lastName)
      formData.append('email', data.email)
      formData.append('gender', data.gender)
      formData.append('username', data.username)
      formData.append('birth', data.birth)
      formData.append('password', data.password)
      if (data.profilePicture) {
        formData.append('file', data.profilePicture)
      }

      const res = await apiFetch('/auth/register', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, 'Register failed'))
      }

      return await res.json()
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message)
    }
  }
)

export const loadUser = createAsyncThunk(
  'auth/loadUser',
  async (_, thunkAPI) => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('No token')
      }

      const res = await apiFetch('/auth/profile', {
        headers: buildAuthHeaders({}, token),
      })

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, 'Failed to load user'))
      }

      const userData = await res.json()
      return userData
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message)
    }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null
      state.token = null
      localStorage.removeItem("token")
      localStorage.removeItem("username")
      localStorage.removeItem("email")
      localStorage.removeItem("firstName")
      localStorage.removeItem("lastName")
      localStorage.removeItem("gender")
      localStorage.removeItem("birth")
      localStorage.removeItem("isAdmin")
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.token = action.payload.token
        state.user = {
          id: '',
          username: action.payload.username || '',
          profilePictureUrl: action.payload.profilePictureUrl || '',
          isAdmin: action.payload.isAdmin ?? false,
        }
        localStorage.setItem('token', action.payload.token)
        localStorage.setItem('username', action.payload.username || '')
        localStorage.setItem('isAdmin', String(action.payload.isAdmin ?? false))
      })
      .addCase(login.rejected, (state, action: PayloadAction<any>) => {
        state.loading = false
        state.error = action.payload
      })

      // REGISTER
      .addCase(register.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false
        state.user = {
          id: action.payload.id || '',
          email: action.payload.email || '',
          username: action.payload.username || '',
          firstName: action.payload.firstName || '',
          lastName: action.payload.lastName || '',
          gender: action.payload.gender || '',
          birth: action.payload.birth || '',
          profilePictureUrl: action.payload.profilePictureUrl || '',
          isAdmin: action.payload.isAdmin ?? false,
        }
        state.token = null
        state.error = null
        localStorage.setItem('username', action.payload.username || '')
        localStorage.setItem('email', action.payload.email || '')
        localStorage.setItem('firstName', action.payload.firstName || '')
        localStorage.setItem('lastName', action.payload.lastName || '')
        localStorage.setItem('gender', action.payload.gender || '')
        localStorage.setItem('birth', action.payload.birth || '')
        localStorage.setItem('isAdmin', String(action.payload.isAdmin ?? false))
      })
      .addCase(register.rejected, (state, action: PayloadAction<any>) => {
        state.loading = false
        state.error = action.payload
      })

      // LOAD USER
      .addCase(loadUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loadUser.fulfilled, (state, action) => {
        state.loading = false
        state.user = {
          id: action.payload.id || '',
          username: action.payload.username || '',
          email: action.payload.email || '',
          firstName: action.payload.firstName || '',
          lastName: action.payload.lastName || '',
          gender: action.payload.gender || '',
          birth: action.payload.birth || '',
          profilePictureUrl: action.payload.profilePictureUrl || '',
          isAdmin: action.payload.isAdmin ?? false,
        }
        state.error = null
      })
      .addCase(loadUser.rejected, (state, action: PayloadAction<any>) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { logout, updateUser } = authSlice.actions
export default authSlice.reducer
