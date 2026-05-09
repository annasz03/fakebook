import { useEffect, useState } from "react";
import { Card } from "primereact/card";
import PostContent from "../PostListing/PostContent";
import type { Post } from "../PostListing/types";
import { apiFetch, buildAuthHeaders, readErrorMessage } from "../../lib/api";

function SavedPosts() {
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSavedPosts();
  }, []);

  const loadSavedPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Nincs bejelentkezve");
        return;
      }

      const res = await apiFetch("/users/saved-posts", {
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        const data = await res.json();
        setSavedPosts(data);
      } else {
        setError(await readErrorMessage(res, "Hiba a mentett posztok betöltésekor"));
      }
    } catch (error) {
      console.error("Error loading saved posts:", error);
      setError("Hiba a mentett posztok betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const handlePostDeleted = (postId: string) => {
    setSavedPosts(prev => prev.filter(post => post.id !== postId));
  };

  const handlePostUpdated = (updatedPost: Post) => {
    setSavedPosts(prev => prev.map(post =>
      post.id === updatedPost.id ? updatedPost : post
    ));
  };

  const handleSaveStateChange = (postId: string, isSaved: boolean) => {
    if (!isSaved) {
      setSavedPosts((prev) => prev.filter((post) => post.id !== postId));
    }
  };

  return (
    <div className="saved-posts-container">
      <Card className="mb-3 shadow-2 border-round-xl">
        <div className="flex justify-content-between align-items-center">
          <h2 className="m-0">Mentett posztok</h2>
          <button
            className="fb-refresh-btn p-button p-button-text p-button-sm"
            onClick={loadSavedPosts}
            disabled={loading}
          >
            <i className="pi pi-refresh"></i>
          </button>
        </div>
      </Card>

      {loading ? (
        <Card className="shadow-2 border-round-xl">
          <p className="text-center mt-3">Betöltés...</p>
        </Card>
      ) : error ? (
        <Card className="shadow-2 border-round-xl">
          <p className="text-red-500 text-center">{error}</p>
        </Card>
      ) : savedPosts.length === 0 ? (
        <Card className="shadow-2 border-round-xl">
          <div className="text-center py-4">
            <i className="pi pi-bookmark text-4xl text-gray-400 mb-3"></i>
            <h3 className="text-gray-600 mb-2">Még nincsenek mentett posztok</h3>
            <p className="text-gray-500">A posztokon található könyvjelző ikonra kattintva mentheted el őket.</p>
          </div>
        </Card>
      ) : (
        <div className="flex flex-column gap-3">
          {savedPosts.map((post) => (
            <PostContent
              key={post.id}
              post={post}
              initiallySaved
              onPostDeleted={handlePostDeleted}
              onPostUpdated={handlePostUpdated}
              onSaveStateChange={handleSaveStateChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default SavedPosts;