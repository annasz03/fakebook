import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";
import type { Post } from "../../components/PostListing/types";
import { apiFetch, buildAuthHeaders, readErrorMessage } from "../../lib/api";

interface PostState {
  posts: Post[];
  loading: boolean;
  error: string | null;
}

const initialState: PostState = {
  posts: [],
  loading: false,
  error: null,
};

// POST létrehozása
export const createPost = createAsyncThunk<
  Post,
  { text: string; username: string; token: string; imageBase64: string | null; videoBase64: string | null; groupId?: string },
  { rejectValue: string }
>("posts/createPost", async ({ text, username, token, imageBase64, videoBase64, groupId }, thunkAPI) => {
  try {
    const res = await apiFetch("/posts", {
      method: "POST",
      headers: buildAuthHeaders({
        "Content-Type": "application/json",
      }, token),
      body: JSON.stringify({ text, username, imageBase64, videoBase64, groupId }),
    });

    if (!res.ok) throw new Error(await readErrorMessage(res, "Hiba a poszt létrehozásakor"));

    const json = await res.json();
    return json;
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message);
  }
});

// POST-ok lekérése
export const fetchPosts = createAsyncThunk<Post[], void, { rejectValue: string }>(
  "posts/fetchPosts",
  async (_, thunkAPI) => {
    try {
      const res = await apiFetch("/posts");
      if (!res.ok) throw new Error(await readErrorMessage(res, "Hiba a postok lekérésekor"));
      const json = await res.json();
      return json;
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.message);
    }
  }
);

const postSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    prependPost: (state, action: PayloadAction<Post>) => {
      if (!state.posts.some((p) => p.id === action.payload.id)) {
        state.posts.unshift(action.payload);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createPost.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createPost.fulfilled, (state, action: PayloadAction<Post>) => {
        state.loading = false;
        state.posts.unshift(action.payload);
      })
      .addCase(createPost.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Ismeretlen hiba";
      })
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPosts.fulfilled, (state, action: PayloadAction<Post[]>) => {
        state.loading = false;
        state.posts = action.payload;
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Ismeretlen hiba a lekérés során";
      });
  },
});

export default postSlice.reducer;

export const { prependPost } = postSlice.actions;

export const selectPosts = (state: RootState) => state.posts.posts;
export const selectPostsLoading = (state: RootState) => state.posts.loading;
export const selectPostsError = (state: RootState) => state.posts.error;