import { Avatar } from "primereact/avatar";
import { Button } from "primereact/button";
import { FileUpload } from "primereact/fileupload";
import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { updateUser } from "../../features/auth/authSlice";
import type { AppDispatch } from "../../store";
import { apiFetch, buildAuthHeaders, readErrorMessage, resolveAssetUrl } from "../../lib/api";

interface ProfileHeaderProps {
  displayName: string;
  username: string;
  profilePictureUrl?: string;
  coverImageUrl?: string;
  isOwnProfile: boolean;
  isAdmin?: boolean;
  onProfilePictureUpdate?: (url: string) => void;
  onDeleteUser?: (username: string) => void;
  onEditProfile?: () => void;
  onDeleteProfile?: () => void;
}

interface FriendshipStatus {
  isFriend: boolean;
  hasSentRequest: boolean;
  hasReceivedRequest: boolean;
}

function ProfileHeader({
  displayName,
  username,
  profilePictureUrl,
  isOwnProfile,
  isAdmin,
  onProfilePictureUpdate,
  onDeleteUser,
  onEditProfile,
  onDeleteProfile,
}: ProfileHeaderProps) {
  const [uploading, setUploading] = useState(false);
  const [friendshipStatus, setFriendshipStatus] = useState<FriendshipStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    if (!isOwnProfile) {
      loadFriendshipStatus();
    }
  }, [username, isOwnProfile]);

  const loadFriendshipStatus = async () => {
    setLoadingStatus(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch(`/users/friendship-status/${encodeURIComponent(username)}`, {
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        const status = await res.json();
        setFriendshipStatus(status);
      }
    } catch (error) {
      console.error("Error loading friendship status:", error);
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleAddFriend = async () => {
    try {
      const res = await apiFetch(
        `/users/send-request`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sentBy: localStorage.getItem("username"),
            recievedBy: username,
          }),
        }
      );
      if (res.ok) {
        alert("Barát kérés elküldve!");
        loadFriendshipStatus(); // Refresh status
      } else {
        alert("Hiba történt.");
      }
    } catch (error) {
      alert("Hiba történt.");
    }
  };

  const handleAcceptFriendRequest = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch(`/users/accept-friend/${encodeURIComponent(username)}`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        alert("Baráti kérelem elfogadva!");
        loadFriendshipStatus();
      } else {
        const errorText = await readErrorMessage(res, "Hiba történt a baráti kérelem elfogadása közben.");
        console.error("Accept friend request failed:", errorText);
        alert("Hiba történt a baráti kérelem elfogadása közben.");
      }
    } catch (error) {
      console.error("Accept friend request error:", error);
      alert("Hiba történt.");
    }
  };

  const handleDeclineFriendRequest = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch(`/users/decline-friend/${encodeURIComponent(username)}`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        alert("Baráti kérelem elutasítva.");
        loadFriendshipStatus();
      } else {
        alert("Hiba történt a baráti kérelem elutasítása közben.");
      }
    } catch (error) {
      console.error("Decline friend request error:", error);
      alert("Hiba történt.");
    }
  };

  const handleUpload = async (event: any) => {
    const file = event.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await apiFetch("/users/upload-profile-picture", {
        method: "POST",
        headers: buildAuthHeaders(),
        body: formData,
      });

      if (res.ok) {
        const url = await res.text();
        if (onProfilePictureUpdate) {
          onProfilePictureUpdate(url);
        }
        // Update Redux store for navbar and aside
        dispatch(updateUser({ profilePictureUrl: url }));
        alert("Profilkép frissítve!");
      } else {
        alert("Hiba történt a feltöltés során.");
      }
    } catch (error) {
      alert("Hiba történt.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="fb-profile-header">
      <div className="fb-profile-header-inner">
        <div className="fb-profile-main">
          <div className="fb-profile-avatar-wrap">
            <Avatar
              key={profilePictureUrl || 'no-image'}
              image={resolveAssetUrl(profilePictureUrl, true)}
              label={!profilePictureUrl ? displayName?.[0]?.toUpperCase() : undefined}
              size="large"
              shape="circle"
              className="fb-profile-avatar"
            />
          </div>

          <div className="fb-profile-info-wrap">
            <div className="fb-profile-name-wrap">
              <h1 className="fb-profile-name">{displayName}</h1>
              <div className="fb-profile-username">@{username}</div>
              <div className="fb-profile-meta-row">
                <span className="fb-profile-meta-pill">fakebook profil</span>
                <span className="fb-profile-meta-pill fb-profile-meta-pill-muted">Nyilvános oldalnézet</span>
              </div>
            </div>
          </div>
        </div>

        <div className="fb-profile-actions-wrap">
          {isOwnProfile && (
            <>
              <Button
                label="Profil szerkesztése"
                icon="pi pi-pencil"
                severity="secondary"
                onClick={onEditProfile}
              />
              <FileUpload
                mode="basic"
                accept="image/*"
                maxFileSize={1000000}
                chooseLabel={uploading ? "Feltöltés..." : "Profilkép módosítása"}
                onSelect={handleUpload}
                disabled={uploading}
                className="fb-profile-upload"
              />
              <Button
                label="Profil törlése"
                icon="pi pi-trash"
                severity="danger"
                outlined
                onClick={onDeleteProfile}
              />
            </>
          )}

          {!isOwnProfile && (
            <>
              {loadingStatus ? (
                <Button disabled icon="pi pi-spin pi-spinner">
                  Betöltés...
                </Button>
              ) : friendshipStatus?.isFriend ? (
                <Button disabled icon="pi pi-check">
                  Barátok
                </Button>
              ) : friendshipStatus?.hasSentRequest ? (
                <Button disabled icon="pi pi-clock">
                  Kérelem elküldve
                </Button>
              ) : friendshipStatus?.hasReceivedRequest ? (
                <>
                  <Button
                    label="Elfogadás"
                    icon="pi pi-check"
                    className="p-button-success"
                    onClick={handleAcceptFriendRequest}
                  />
                  <Button
                    label="Elutasítás"
                    icon="pi pi-times"
                    severity="danger"
                    onClick={handleDeclineFriendRequest}
                  />
                </>
              ) : (
                <Button onClick={handleAddFriend} icon="pi pi-user-plus">
                  Ismerősnek jelölés
                </Button>
              )}
            </>
          )}

          {isAdmin && (
            <Button
              className="p-button-danger"
              icon="pi pi-user-minus"
              label="Felhasználó törlése"
              onClick={() => onDeleteUser?.(username)}
            />
          )}
        </div>
      </div>
    </section>
  );
}

export default ProfileHeader;