import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import PostContent from "./PostContent";
import {
  fetchPosts,
  selectPosts,
  selectPostsLoading,
  selectPostsError,
} from "../../features/posts/postSlice";
import type { AppDispatch } from "../../store";

function PostListing() {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const navigate = useNavigate();
  const posts = useSelector(selectPosts);
  const loading = useSelector(selectPostsLoading);
  const error = useSelector(selectPostsError);

  const scrollToPostId =
    typeof location.state === "object" &&
    location.state !== null &&
    "scrollToPost" in location.state
      ? String((location.state as { scrollToPost: string }).scrollToPost)
      : undefined;

  useEffect(() => {
    dispatch(fetchPosts());
  }, [dispatch]);

  useEffect(() => {
    if (!scrollToPostId || posts.length === 0) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(`post-${scrollToPostId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        navigate("/feed", { replace: true, state: null });
      }
    }, 150);
    return () => window.clearTimeout(t);
  }, [scrollToPostId, posts, navigate]);

  if (loading)
    return <p className="text-center mt-3">Betöltés...</p>;

  if (error)
    return <p className="text-red-500 text-center">{error}</p>;

  return (
    <div className="flex flex-column gap-3">
      {posts.map((post) => (
        <PostContent key={post.id} post={post} onPostDeleted={() => dispatch(fetchPosts())} />
      ))}
    </div>
  );
}

export default PostListing;