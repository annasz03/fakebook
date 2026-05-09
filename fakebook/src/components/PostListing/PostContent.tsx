import { useEffect, useState } from "react";
import type { Comment, Post } from "./types";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import type { AppDispatch } from "../../store";
import { prependPost } from "../../features/posts/postSlice";
import { fetchNotifications, fetchUnreadCount } from "../../features/notifications/notificationSlice";

import { Card } from "primereact/card";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Avatar } from "primereact/avatar";
import { Divider } from "primereact/divider";
import { apiFetch, buildAuthHeaders, readErrorMessage, resolveAssetUrl } from "../../lib/api";

interface PostContentProps {
  post: Post;
  /** Pl. értesítés utáni lista frissítés a profilon */
  onShareSuccess?: () => void;
  onPostDeleted?: (postId: string) => void;
  onPostUpdated?: (post: Post) => void;
  initiallySaved?: boolean;
  onSaveStateChange?: (postId: string, isSaved: boolean) => void;
}

type EditMediaKind = "image" | "video" | "none";

function PostMedia({ post, className = "mb-2" }: { post: Post; className?: string }) {
  if (post.videoBase64) {
    return (
      <video
        src={post.videoBase64}
        controls
        className={`w-full border-round ${className}`}
        style={{ maxHeight: "420px", background: "#000" }}
      />
    );
  }

  if (post.imageBase64) {
    return (
      <img
        src={post.imageBase64}
        alt="post"
        className={`w-full border-round ${className}`}
        style={{ maxHeight: "400px", objectFit: "cover" }}
      />
    );
  }

  return null;
}

function formatPostTime(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("hu-HU", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function EmbeddedPostSnippet({ nested, onUsernameClick }: { nested: Post; onUsernameClick: (u: string) => void }) {
  return (
    <div
      className="border-1 border-200 border-round-lg p-3 bg-gray-50"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="flex align-items-center gap-2 mb-2 cursor-pointer"
        onClick={() => onUsernameClick(nested.username)}
        role="presentation"
      >
        <Avatar
          image={resolveAssetUrl(nested.profilePictureUrl, true)}
          label={!nested.profilePictureUrl ? nested.username?.[0]?.toUpperCase() : undefined}
          size="normal"
          shape="circle"
          style={{
            backgroundColor: nested.profilePictureUrl ? "transparent" : "#1877f2",
          }}
        />
        <div>
          <strong>{nested.username}</strong>
          <div className="text-500 text-sm">{formatPostTime(nested.createdAt)}</div>
        </div>
      </div>
      {nested.text ? <div className="mb-2" style={{ whiteSpace: "pre-wrap" }}>{nested.text}</div> : null}
      <PostMedia post={nested} />
      <div className="text-500 text-sm">
        {nested.like ?? 0} kedvelés • {nested.comments?.length ?? 0} hozzászólás • {nested.shares ?? 0}{" "}
        megosztás
      </div>
    </div>
  );
}

function PostContent({ post, onShareSuccess, onPostDeleted, onPostUpdated, initiallySaved = false, onSaveStateChange }: PostContentProps) {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const [localPost, setLocalPost] = useState<Post>(post);
  const [commentText, setCommentText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || "");
  const [editImageBase64, setEditImageBase64] = useState<string | null>(post.imageBase64 || null);
  const [editVideoBase64, setEditVideoBase64] = useState<string | null>(post.videoBase64 || null);
  const [, setLoading] = useState(false);
  const [commentLikeLoading, setCommentLikeLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [saved, setSaved] = useState(initiallySaved);

  const token = localStorage.getItem("token");
  const currentUsername = localStorage.getItem("username") ?? "";
  const currentUserIsAdmin = localStorage.getItem("isAdmin") === "true";

  useEffect(() => {
    setLocalPost(post);
    setEditText(post.text || "");
    setEditImageBase64(post.imageBase64 || null);
    setEditVideoBase64(post.videoBase64 || null);
    setShared(false);
    setSaved(initiallySaved);
  }, [post, initiallySaved]);

  const likes = localPost.like ?? 0;
  const comments = localPost.comments ?? [];
  const shares = localPost.shares ?? 0;
  const isLiked = (localPost.likedBy ?? []).includes(currentUsername);
  const nested = localPost.sharedOriginal;
  const isReshare = Boolean(nested);
  const canModify =
    currentUsername &&
    (localPost.username?.toLowerCase() === currentUsername.toLowerCase() || currentUserIsAdmin);

  const goProfile = (username: string) => {
    navigate(`/profile/${encodeURIComponent(username)}`);
  };

  const mergePostForUi = (prev: Post, updated: Post): Post => ({
    ...prev,
    ...updated,
    profilePictureUrl: updated.profilePictureUrl ?? prev.profilePictureUrl,
    imageBase64: updated.imageBase64 ?? prev.imageBase64,
    videoBase64: updated.videoBase64 ?? prev.videoBase64,
    likedBy: updated.likedBy ?? prev.likedBy ?? [],
    comments: updated.comments ?? prev.comments ?? [],
    sharedOriginal: updated.sharedOriginal ?? prev.sharedOriginal,
  });

  const handleLike = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/posts/${localPost.id}/like`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });
      if (!res.ok) throw new Error();
      const updated: Post = await res.json();
      setLocalPost((prev) => mergePostForUi(prev, updated));
      
      // Frissítjük az értesítéseket azonnal
      dispatch(fetchNotifications());
      dispatch(fetchUnreadCount());
    } catch {
      setError("Hiba a lájkolásnál");
    } finally {
      setLoading(false);
    }
  };

  const handleCommentSubmit = async () => {
    if (!commentText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/posts/${localPost.id}/comment`, {
        method: "POST",
        headers: buildAuthHeaders({
          "Content-Type": "application/json",
        }, token),
        body: JSON.stringify({
          username: localStorage.getItem("username") ?? "",
          text: commentText,
        }),
      });
      if (!res.ok) throw new Error();
      const updated: Post = await res.json();
      setLocalPost((prev) => mergePostForUi(prev, updated));
      setCommentText("");
      
      // Frissítjük az értesítéseket azonnal
      dispatch(fetchNotifications());
      dispatch(fetchUnreadCount());
    } catch {
      setError("Hiba a kommentnél");
    } finally {
      setLoading(false);
    }
  };

  const handleCommentLike = async (commentId: string) => {
    if (!token) {
      setError("Be kell jelentkezned a komment kedveléséhez.");
      return;
    }
    setCommentLikeLoading(commentId);
    setError(null);
    try {
      const res = await apiFetch(`/posts/${localPost.id}/comment/${commentId}/like`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });
      if (!res.ok) throw new Error();
      const updated: Post = await res.json();
      setLocalPost((prev) => mergePostForUi(prev, updated));
    } catch {
      setError("Hiba a komment kedvelésénél");
    } finally {
      setCommentLikeLoading(null);
    }
  };

  const handleShare = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!token) {
        setError("Be kell jelentkezned a megosztáshoz.");
        return;
      }
      const res = await apiFetch(`/posts/${localPost.id}/share`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });
      if (!res.ok) throw new Error();
      const newReshare: Post = await res.json();
      dispatch(prependPost(newReshare));
      onShareSuccess?.();
      setLocalPost((prev) => {
        if (!prev.sharedOriginal) {
          return { ...prev, shares: (prev.shares ?? 0) + 1 };
        }
        return {
          ...prev,
          sharedOriginal: {
            ...prev.sharedOriginal,
            shares: (prev.sharedOriginal.shares ?? 0) + 1,
          },
        };
      });
      setShared(true);
      
      // Frissítjük az értesítéseket azonnal
      dispatch(fetchNotifications());
      dispatch(fetchUnreadCount());
    } catch {
      setError("Hiba a megosztásnál");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!token) {
        setError("Be kell jelentkezned a mentéshez.");
        return;
      }

      const method = saved ? "DELETE" : "POST";
      const res = await apiFetch(`/users/save-post/${localPost.id}`, {
        method: method,
        headers: buildAuthHeaders({}, token),
      });

      if (!res.ok) throw new Error();

      const nextSaved = !saved;
      setSaved(nextSaved);
      onSaveStateChange?.(localPost.id, nextSaved);
    } catch {
      setError(saved ? "Hiba az eltávolításnál" : "Hiba a mentésnél");
    } finally {
      setLoading(false);
    }
  };

  const handleEditStart = () => {
    setEditText(localPost.text || "");
    setEditImageBase64(localPost.imageBase64 || null);
    setEditVideoBase64(localPost.videoBase64 || null);
    setIsEditing(true);
    setError(null);
  };

  const handleCancelEdit = () => {
    setEditText(localPost.text || "");
    setEditImageBase64(localPost.imageBase64 || null);
    setEditVideoBase64(localPost.videoBase64 || null);
    setIsEditing(false);
    setError(null);
  };

  const handleEditMediaSelect = (event: React.ChangeEvent<HTMLInputElement>, mediaKind: Exclude<EditMediaKind, "none">) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const maxSize = mediaKind === "video" ? 20 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setError(mediaKind === "video" ? "A videó túl nagy. Maximum 20MB engedélyezett." : "A kép túl nagy. Maximum 5MB engedélyezett.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (mediaKind === "image") {
        setEditImageBase64(reader.result as string);
        setEditVideoBase64(null);
      } else {
        setEditVideoBase64(reader.result as string);
        setEditImageBase64(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveEditMedia = (mediaKind: EditMediaKind) => {
    if (mediaKind === "image") {
      setEditImageBase64("");
    }
    if (mediaKind === "video") {
      setEditVideoBase64("");
    }
    if (mediaKind === "none") {
      setEditImageBase64("");
      setEditVideoBase64("");
    }
  };

  const handleSaveEdit = async () => {
    if (!token) {
      setError("Be kell jelentkezned a szerkesztéshez.");
      return;
    }
    if (
      editText.trim() === (localPost.text || "").trim()
      && (editImageBase64 ?? "") === (localPost.imageBase64 ?? "")
      && (editVideoBase64 ?? "") === (localPost.videoBase64 ?? "")
    ) {
      setIsEditing(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/posts/${localPost.id}`, {
        method: "PUT",
        headers: buildAuthHeaders({
          "Content-Type": "application/json",
        }, token),
        body: JSON.stringify({ text: editText, imageBase64: editImageBase64 ?? "", videoBase64: editVideoBase64 ?? "" }),
      });
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Hiba a mentésnél"));
      }
      const updated: Post = await res.json();
      setLocalPost((prev) => mergePostForUi(prev, updated));
      onPostUpdated?.(updated);
      setIsEditing(false);
    } catch (err: any) {
      setError(err?.message || "Hiba a mentésnél");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!token) {
      setError("Be kell jelentkezned a törléshez.");
      return;
    }
    if (!window.confirm("Biztosan törölni szeretnéd a posztot?")) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/posts/${localPost.id}`, {
        method: "DELETE",
        headers: buildAuthHeaders({}, token),
      });
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Hiba a törlésnél"));
      }
      onPostDeleted?.(localPost.id);
      if (!onPostDeleted) {
        setLocalPost({ ...localPost, text: "[Törölve]", comments: [], like: 0, shares: 0 });
      }
    } catch (err: any) {
      setError(err?.message || "Hiba a törlésnél");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id={post.id ? `post-${post.id}` : undefined} className="post-card-anchor">
      <Card className="shadow-2 border-round-xl">
        {isReshare && (
          <div className="mb-3">
            <div className="flex align-items-center gap-2">
              <Avatar
                image={resolveAssetUrl(localPost.profilePictureUrl, true)}
                label={!localPost.profilePictureUrl ? localPost.username?.[0]?.toUpperCase() : undefined}
                size="xlarge"
                shape="circle"
                className="cursor-pointer"
                onClick={() => goProfile(localPost.username)}
                style={{
                  border: "4px solid white",
                  backgroundColor: localPost.profilePictureUrl ? "transparent" : "#1877f2",
                }}
              />
              <div>
                <div
                  className="cursor-pointer font-bold"
                  onClick={() => goProfile(localPost.username)}
                >
                  {localPost.username}
                </div>
                <div className="flex align-items-center gap-2 text-primary text-sm font-semibold mt-1">
                  <i className="pi pi-refresh text-sm" />
                  <span>Újraosztotta ezt a bejegyzést</span>
                </div>
                <div className="text-500 text-sm">{formatPostTime(localPost.createdAt)}</div>
              </div>
            </div>
          </div>
        )}

        {!isReshare && (
          <div className="flex align-items-center justify-content-between gap-2 mb-2">
            <div className="flex align-items-center gap-2">
              <Avatar
                image={resolveAssetUrl(localPost.profilePictureUrl, true)}
                label={!localPost.profilePictureUrl ? localPost.username?.[0]?.toUpperCase() : undefined}
                size="xlarge"
                shape="circle"
                className="cursor-pointer"
                onClick={() => goProfile(localPost.username)}
                style={{
                  border: "4px solid white",
                  backgroundColor: localPost.profilePictureUrl ? "transparent" : "#1877f2",
                }}
              />
              <div>
                <strong className="cursor-pointer" onClick={() => goProfile(localPost.username)}>
                  {localPost.username}
                </strong>
                {localPost.groupId && (
                  <div className="mt-1 text-blue-600 text-sm">Csoport poszt</div>
                )}
                <div className="text-500 text-sm">{formatPostTime(localPost.createdAt)}</div>
              </div>
            </div>
            {canModify && (
              <div className="flex gap-2">
                {!isEditing && (
                  <Button icon="pi pi-pencil" className="p-button-text" tooltip="Szerkesztés" onClick={handleEditStart} />
                )}
                {!isEditing && (
                  <Button icon="pi pi-trash" className="p-button-text p-button-danger" tooltip="Törlés" onClick={handleDelete} />
                )}
              </div>
            )}
          </div>
        )}

        {isEditing ? (
          <div className="mb-3">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="p-inputtextarea w-full"
              rows={5}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              <label className="p-button p-component p-button-outlined cursor-pointer">
                <span className="p-button-icon p-c pi pi-image" />
                <span className="p-button-label">Kép csere</span>
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleEditMediaSelect(e, "image")} />
              </label>
              <label className="p-button p-component p-button-outlined cursor-pointer">
                <span className="p-button-icon p-c pi pi-video" />
                <span className="p-button-label">Videó csere</span>
                <input type="file" accept="video/*" style={{ display: "none" }} onChange={(e) => handleEditMediaSelect(e, "video")} />
              </label>
              {(editImageBase64 || localPost.imageBase64) && (
                <Button label="Kép törlése" icon="pi pi-times" severity="danger" outlined onClick={() => handleRemoveEditMedia("image")} />
              )}
              {(editVideoBase64 || localPost.videoBase64) && (
                <Button label="Videó törlése" icon="pi pi-times" severity="danger" outlined onClick={() => handleRemoveEditMedia("video")} />
              )}
            </div>
            {editImageBase64 ? (
              <img
                src={editImageBase64}
                alt="edit-preview"
                className="w-full border-round mt-2"
                style={{ maxHeight: "280px", objectFit: "cover" }}
              />
            ) : null}
            {editVideoBase64 ? (
              <video
                src={editVideoBase64}
                controls
                className="w-full border-round mt-2"
                style={{ maxHeight: "320px", background: "#000" }}
              />
            ) : null}
            <div className="flex gap-2 mt-2">
              <Button label="Mentés" icon="pi pi-check" onClick={handleSaveEdit} />
              <Button label="Mégse" icon="pi pi-times" className="p-button-secondary" onClick={handleCancelEdit} />
            </div>
          </div>
        ) : (
          !isReshare && localPost.text ? (
            <div className="mb-2" style={{ whiteSpace: "pre-wrap" }}>
              {localPost.text}
            </div>
          ) : null
        )}
        {!isReshare ? <PostMedia post={localPost} /> : null}

        {nested ? (
          <div className={isReshare && localPost.text?.trim() ? "mb-2" : "mb-0"}>
            {localPost.text?.trim() ? (
              <div className="mb-2" style={{ whiteSpace: "pre-wrap" }}>
                {localPost.text}
              </div>
            ) : null}
            <EmbeddedPostSnippet nested={nested} onUsernameClick={goProfile} />
          </div>
        ) : null}

        <div className="flex justify-content-between text-500 text-sm mb-2 mt-3">
          <span>{likes} kedvelés</span>
          <span>
            {comments.length} hozzászólás • {shares} megosztás
          </span>
        </div>

        <Divider />

        <div className="flex justify-content-around mb-2">
          <Button
            icon="pi pi-thumbs-up"
            label="Like"
            className={isLiked ? "" : "p-button-text"}
            severity={isLiked ? "info" : undefined}
            onClick={handleLike}
          />
          <Button icon="pi pi-comment" label="Komment" className="p-button-text" />
          <Button
            icon="pi pi-share-alt"
            label={shared ? "Megosztva" : "Megosztás"}
            className="p-button-text"
            onClick={handleShare}
          />
          <Button
            icon={saved ? "pi pi-bookmark-fill" : "pi pi-bookmark"}
            label={saved ? "Mentve" : "Mentés"}
            className={saved ? "" : "p-button-text"}
            severity={saved ? "info" : undefined}
            onClick={handleSave}
          />
        </div>

        <Divider />

        <div className="flex flex-column gap-2 mb-2">
          {comments.map((comment: Comment) => (
            <div key={comment.id} className="flex gap-2">
              <Avatar
                image={resolveAssetUrl(comment.profilePictureUrl, true)}
                label={!comment.profilePictureUrl ? comment.username?.[0]?.toUpperCase() : undefined}
                size="normal"
                shape="circle"
                style={{
                  border: "2px solid white",
                  backgroundColor: comment.profilePictureUrl ? "transparent" : "#1877f2",
                }}
              />
              <div className="bg-gray-100 p-2 border-round">
                <div className="flex align-items-center justify-content-between gap-2">
                  <strong>{comment.username}</strong>
                  <Button
                    icon="pi pi-thumbs-up"
                    label={`${comment.like ?? 0}`}
                    className={
                      (comment.likedBy ?? []).includes(currentUsername)
                        ? "p-button-info p-button-text"
                        : "p-button-text"
                    }
                    disabled={commentLikeLoading === comment.id}
                    onClick={() => handleCommentLike(comment.id)}
                  />
                </div>
                <div>{comment.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <InputText
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Hozzászólás írása..."
            className="w-full"
          />
          <Button
            icon="pi pi-send"
            onClick={handleCommentSubmit}
            disabled={!commentText.trim()}
          />
        </div>

        {error && <small className="text-red-500">{error}</small>}
      </Card>
    </div>
  );
}

export default PostContent;
