import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import PostContent from "../PostListing/PostContent";
import PostInput from "../CreatePost/PostInput";
import type { Post } from "../PostListing/types";
import { apiFetch, buildAuthHeaders, readErrorMessage } from "../../lib/api";

interface Group {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  members: string[];
}

function GroupDetail() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToPostId =
    typeof location.state === "object" &&
    location.state !== null &&
    "scrollToPost" in location.state
      ? String((location.state as { scrollToPost: string }).scrollToPost)
      : undefined;
  const [group, setGroup] = useState<Group | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [text, setText] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [videoBase64, setVideoBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");

  const loadGroup = async () => {
    if (!groupId) return;
    try {
      const res = await apiFetch(`/groups/${groupId}`);
      if (!res.ok) throw new Error("Csoport nem található");
      const data = await res.json();
      setGroup(data);
    } catch (err) {
      setError("A csoport betöltése sikertelen.");
    }
  };

  const loadPosts = async () => {
    if (!groupId) return;
    try {
      const res = await apiFetch(`/posts?groupId=${encodeURIComponent(groupId)}`);
      const data = await res.json();
      setPosts(data);
    } catch (err) {
      setError("A csoportoz tartozó posztok betöltése sikertelen.");
    }
  };

  useEffect(() => {
    loadGroup();
    loadPosts();
  }, [groupId]);

  useEffect(() => {
    if (!scrollToPostId || !groupId || posts.length === 0) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(`post-${scrollToPostId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        navigate(`/groups/${groupId}`, { replace: true, state: null });
      }
    }, 150);
    return () => window.clearTimeout(t);
  }, [scrollToPostId, posts, groupId, navigate]);

  const isMember = username && group?.members?.includes(username);

  const handleJoin = async () => {
    if (!token || !groupId) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/groups/${groupId}/join`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res, "Csatlakozás sikertelen"));
      const updatedGroup = await res.json();
      setGroup(updatedGroup);
    } catch (err) {
      setError("Csatlakozás sikertelen.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if ((!text.trim() && !imageBase64 && !videoBase64) || !token || !groupId) return;
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch("/posts", {
        method: "POST",
        headers: buildAuthHeaders({
          "Content-Type": "application/json",
        }, token),
        body: JSON.stringify({ text, imageBase64, videoBase64, groupId }),
      });

      if (!res.ok) throw new Error(await readErrorMessage(res, "Poszt létrehozása sikertelen"));
      const createdPost = await res.json();
      setPosts((current) => [createdPost, ...current]);
      setText("");
      setImageBase64(null);
      setVideoBase64(null);
    } catch (err) {
      setError("Poszt létrehozása sikertelen.");
    } finally {
      setLoading(false);
    }
  };

  if (!group) {
    return <p className="text-center mt-3">Csoport betöltése...</p>;
  }

  return (
    <div className="flex justify-content-center mt-4">
      <div className="w-full md:w-30rem lg:w-30rem">
        <Card className="mb-3 shadow-2">
          <div className="flex justify-content-between align-items-center">
            <div>
              <h2 className="m-0">{group.name}</h2>
              <p className="m-0 text-500">{group.description}</p>
              <small className="text-500">Létrehozta: {group.createdBy} · {group.members.length} tag</small>
            </div>
            <div className="flex flex-column gap-2">
              <Button label="Vissza" icon="pi pi-arrow-left" onClick={() => navigate("/groups")} className="p-button-text" />
              {!isMember ? (
                <Button label="Csatlakozás" icon="pi pi-sign-in" onClick={handleJoin} loading={loading} />
              ) : (
                <Button label="Tag vagy" icon="pi pi-check" className="p-button-success" disabled />
              )}
            </div>
          </div>
        </Card>

        {isMember && (
          <Card className="mb-3 shadow-2">
            <PostInput text={text} setText={setText} imageBase64={imageBase64} setImageBase64={setImageBase64} videoBase64={videoBase64} setVideoBase64={setVideoBase64} />
            <Button label="Posztolás a csoportba" icon="pi pi-send" onClick={handleSubmit} loading={loading} className="w-full mt-3" />
            {error && <small className="text-red-500">{error}</small>}
          </Card>
        )}

        {posts.length === 0 ? (
          <Card className="shadow-2">Még nincs poszt a csoportban.</Card>
        ) : (
          posts.map((post) => <PostContent key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}

export default GroupDetail;
