import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import ProfileHeader from "./ProfileHeader";
import ProfileData from "./ProfileData";
import ProfilePosts from "./ProfilePosts";
import { apiFetch, buildAuthHeaders, readErrorMessage, resolveAssetUrl } from "../../lib/api";
import "./ProfilePage.css";

interface ProfileInfo {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  gender: string;
  birth: string;
  posts: any[];
  profilePictureUrl?: string;
  coverImageUrl?: string;
}

function ProfilePage() {
  const { username: routeUsername } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState<Partial<ProfileInfo>>({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const viewedUsername = routeUsername || localStorage.getItem("username");
    if (!viewedUsername) {
      setError("Nincs megadott felhasználó.");
      setLoading(false);
      return;
    }

    apiFetch(`/users?username=${encodeURIComponent(viewedUsername)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(await readErrorMessage(res, "Hiba a felhasználó betöltésekor"));
        }
        return res.json();
      })
      .then((data) => {
        if (!data || !data.username) {
          throw new Error("Felhasználó nem található");
        }
        setProfile({
          username: data.username,
          email: data.email || "",
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          gender: data.gender || "",
          birth: data.birth ? String(data.birth) : "",
          posts: data.posts || [],
          profilePictureUrl: data.profilePictureUrl,
          coverImageUrl: data.coverImageUrl,
        });
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [routeUsername]);

  const navigate = useNavigate();
  const currentUsername = localStorage.getItem("username") ?? "";
  const currentUserIsAdmin = localStorage.getItem("isAdmin") === "true";

  if (loading) return <p>Betöltés...</p>;
  if (error || !profile)
    return <p style={{ color: "red" }}>{error || "Profil nem elérhető"}</p>;

  const displayName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    profile.username;

  const profileFacts = [
    profile.email ? "Kapcsolat megadva" : null,
    profile.birth ? `Szuletesi datum: ${profile.birth}` : null,
    profile.gender ? `Nem: ${profile.gender}` : null,
  ].filter(Boolean) as string[];

  const handleProfilePictureUpdate = (url: string) => {
    if (profile) {
      setProfile({ ...profile, profilePictureUrl: url });
    }
  };

  const handleDeleteUser = async (usernameToDelete: string) => {
    if (!window.confirm("Biztosan törölni szeretnéd ezt a felhasználót?")) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Nincs jogosultságod a felhasználó törléséhez.");
      return;
    }

    const res = await apiFetch(`/users/${encodeURIComponent(usernameToDelete)}`, {
      method: "DELETE",
      headers: buildAuthHeaders({}, token),
    });

    if (!res.ok) {
      alert(await readErrorMessage(res, "Hiba történt a felhasználó törlésekor."));
      return;
    }

    alert("Felhasználó törölve.");
    if (usernameToDelete.toLowerCase() === currentUsername.toLowerCase()) {
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      localStorage.removeItem("isAdmin");
      navigate("/auth/login");
    } else {
      navigate("/feed");
    }
  };

  const isOwnProfile =
    (localStorage.getItem("username") || "").toLowerCase() ===
    (profile.username || "").toLowerCase();

  const handleEditStart = () => {
    if (profile) {
      setEditForm({
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        gender: profile.gender,
        birth: profile.birth,
      });
      setShowEditDialog(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!profile) return;
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Nincs hozzáférésed.");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await apiFetch(
        `/users/${encodeURIComponent(profile.username)}`,
        {
          method: "PUT",
          headers: buildAuthHeaders({
            "Content-Type": "application/json",
          }, token),
          body: JSON.stringify(editForm),
        }
      );

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Hiba a mentésnél"));
      }

      const updated = await res.json();
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              firstName: updated.firstName || prev.firstName,
              lastName: updated.lastName || prev.lastName,
              email: updated.email || prev.email,
              gender: updated.gender || prev.gender,
              birth: updated.birth ? String(updated.birth) : prev.birth,
            }
          : null
      );
      setShowEditDialog(false);
      alert("Profil frissítve!");
    } catch (err: any) {
      alert(err.message || "Hiba a mentésnél");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCoverUpload = async (event: any) => {
    const file = event?.target?.files?.[0] ?? event?.files?.[0];
    if (!file || !profile) return;

    setCoverUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await apiFetch("/users/upload-cover-photo", {
        method: "POST",
        headers: buildAuthHeaders(),
        body: formData,
      });

      if (res.ok) {
        const url = await res.text();
        setProfile({ ...profile, coverImageUrl: url });
        alert("Borítókép frissítve!");
      } else {
        alert(await readErrorMessage(res, "Hiba a feltöltés során."));
      }
    } catch (error) {
      alert("Hiba történt.");
    } finally {
      setCoverUploading(false);
    }
  };

  const handleDeleteProfile = async () => {
    if (!window.confirm("Biztosan törölni szeretnéd a profilt és összes adataidat?")) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Nincs hozzáférésed.");
      return;
    }

    if (!profile) return;

    try {
      const res = await apiFetch(
        `/users/${encodeURIComponent(profile.username)}`,
        {
          method: "DELETE",
          headers: buildAuthHeaders({}, token),
        }
      );

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Hiba a törlés során"));
      }

      alert("Profil törölve.");
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      localStorage.removeItem("isAdmin");
      navigate("/auth/login");
    } catch (err: any) {
      alert(err.message || "Hiba a törlés során");
    }
  };

  return (
    <div className="fb-profile-page">
      <div className="fb-profile-shell">
        <section className="fb-profile-hero-card">
          <div className="fb-profile-cover-stage">
            <div
              className="fb-profile-cover"
              style={{
                backgroundImage: profile?.coverImageUrl
                  ? `url(${resolveAssetUrl(profile.coverImageUrl)})`
                  : "none",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            {isOwnProfile && (
              <div className="fb-profile-cover-controls">
                <Button
                  icon="pi pi-image"
                  label={coverUploading ? "Feltöltés..." : "Borítókép feltöltése"}
                  onClick={() => coverInputRef.current?.click()}
                  disabled={coverUploading}
                />
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleCoverUpload}
                />
              </div>
            )}
          </div>

          <ProfileHeader
            displayName={displayName}
            username={profile.username}
            profilePictureUrl={profile.profilePictureUrl}
            coverImageUrl={profile.coverImageUrl}
            isOwnProfile={isOwnProfile}
            isAdmin={currentUserIsAdmin}
            onProfilePictureUpdate={handleProfilePictureUpdate}
            onDeleteUser={handleDeleteUser}
            onEditProfile={handleEditStart}
            onDeleteProfile={handleDeleteProfile}
          />

          <div className="fb-profile-hero-summary">
            <div className="fb-profile-facts">
              {profileFacts.length > 0 ? (
                profileFacts.map((fact) => (
                  <span key={fact} className="fb-profile-fact-pill">{fact}</span>
                ))
              ) : (
                <span className="fb-profile-fact-pill">Ez a profil még nem tartalmaz további nyilvános adatokat.</span>
              )}
            </div>
          </div>
        </section>

        <section className="fb-profile-nav-card">
          <div className="fb-profile-nav-tabs">
            <button type="button" className="fb-profile-nav-tab is-active">Bejegyzések</button>
            <button type="button" className="fb-profile-nav-tab">Bemutatkozás</button>
            <button type="button" className="fb-profile-nav-tab">Fotók</button>
          </div>
        </section>

        <Dialog
          header="Profil szerkesztése"
          visible={showEditDialog}
          onHide={() => setShowEditDialog(false)}
          modal
          style={{ width: "50vw" }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <label>Keresztnév</label>
              <InputText
                value={editForm.firstName || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, firstName: e.target.value })
                }
                className="w-full"
              />
            </div>
            <div>
              <label>Vezetéknév</label>
              <InputText
                value={editForm.lastName || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, lastName: e.target.value })
                }
                className="w-full"
              />
            </div>
            <div>
              <label>Email</label>
              <InputText
                value={editForm.email || ""}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="w-full"
                type="email"
              />
            </div>
            <div>
              <label>Nem</label>
              <Dropdown
                value={editForm.gender || ""}
                onChange={(e) => setEditForm({ ...editForm, gender: e.value })}
                options={[
                  { label: "Nő", value: "female" },
                  { label: "Férfi", value: "male" },
                  { label: "Egyéb", value: "other" },
                ]}
                className="w-full"
              />
            </div>
            <div>
              <label>Születésnap</label>
              <InputText
                value={editForm.birth || ""}
                onChange={(e) => setEditForm({ ...editForm, birth: e.target.value })}
                className="w-full"
                type="date"
              />
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Button
                label="Mentés"
                onClick={handleSaveEdit}
                loading={savingEdit}
              />
              <Button
                label="Mégse"
                severity="secondary"
                onClick={() => setShowEditDialog(false)}
              />
            </div>
          </div>
        </Dialog>

        <div className="fb-profile-content">
          <div className="fb-profile-left">
            <ProfileData profile={profile} />
          </div>

          <div className="fb-profile-right">
            <ProfilePosts username={profile.username} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;