import { useCallback, useEffect, useState } from "react";
import { Divider } from "primereact/divider";
import PostContent from "../PostListing/PostContent";
import type { Post } from "../PostListing/types";
import { apiFetch, readErrorMessage } from "../../lib/api";

interface ProfilePostsProps {
  username: string;
}

function ProfilePosts({ username }: ProfilePostsProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback((silent = false) => {
    if (!username) {
      setError("Nincs felhasználónév.");
      setLoading(false);
      return;
    }

    if (!silent) {
      setLoading(true);
      setError(null);
    }

    apiFetch(`/posts?username=${encodeURIComponent(username)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await readErrorMessage(res, "Hiba a posztok betöltésekor"));
        return res.json();
      })
      .then((data) => {
        setPosts(data);
      })
      .catch((err) => {
        if (!silent) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!silent) {
          setLoading(false);
        }
      });
  }, [username]);

  useEffect(() => {
    loadPosts(false);
  }, [loadPosts]);

  if (loading) return <p className="fb-profile-hint">Posztok betöltése...</p>;
  if (error) return <p className="fb-profile-error">{error}</p>;

  return (
    <section className="fb-profile-card">
      <div className="fb-profile-posts-head">
        <div>
          <h3 className="fb-profile-card-title">Bejegyzések</h3>
          <p className="fb-profile-card-subtitle">A profil idővonalán megjelent tartalmak.</p>
        </div>
      </div>
      <Divider />

      {posts.length === 0 ? (
        <p className="fb-profile-hint">Még nincs poszt.</p>
      ) : (
        <div className="flex flex-column gap-3">
          {posts.map((p) => (
            <PostContent key={p.id} post={p} onShareSuccess={() => loadPosts(true)} onPostDeleted={() => loadPosts(true)} />
          ))}
        </div>
      )}
    </section>
  );
}

export default ProfilePosts;