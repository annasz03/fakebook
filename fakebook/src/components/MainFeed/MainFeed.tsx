import CreatePost from "../CreatePost/CreatePost";
import { Card } from "primereact/card";
import { Avatar } from "primereact/avatar";
import { Button } from "primereact/button";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../../store";
import { apiFetch, buildAuthHeaders, resolveAssetUrl } from "../../lib/api";
import "./MainFeed.css";

interface User {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  profilePictureUrl?: string;
}

function MainFeed() {
  const username = localStorage.getItem("username") || "Felhasznalo";
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<User[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [birthdays, setBirthdays] = useState<User[]>([]);
  const [loadingBirthdays, setLoadingBirthdays] = useState(true);
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    loadContacts();
    loadBirthdays();

    // Refresh contacts and birthdays every 5 minutes
    const interval = setInterval(() => {
      loadContacts();
      loadBirthdays();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, []);

  const loadContacts = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch("/users/friends", {
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        const data = await res.json();
        // Show only a few random contacts, excluding current user
        const filteredContacts = data
          .filter((user: User) => user.username !== username)
          .slice(0, 5);
        setContacts(filteredContacts);
      }
    } catch (error) {
      console.error("Error loading contacts:", error);
    } finally {
      setLoadingContacts(false);
    }
  };

  const loadBirthdays = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch("/users/birthdays", {
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        const data = await res.json();
        setBirthdays(data);
      }
    } catch (error) {
      console.error("Error loading birthdays:", error);
    } finally {
      setLoadingBirthdays(false);
    }
  };

  const handleMenuClick = (path: string) => {
    navigate(path);
  };

  const handleSavedItems = () => {
    navigate("/saved");
  };

  const getDisplayName = (user: User) => {
    const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
    return name || user.username;
  };

  return (
    <div className="fb-main-layout">
      <aside className="fb-left-aside">
        <Card className="fb-aside-card shadow-2 border-round-xl">
          <div className="fb-aside-profile">
            <Avatar
              key={user?.profilePictureUrl || 'no-image'}
              image={resolveAssetUrl(user?.profilePictureUrl, true)}
              label={!user?.profilePictureUrl ? username[0]?.toUpperCase() : undefined}
              shape="circle"
              size="normal"
              style={{ backgroundColor: user?.profilePictureUrl ? "transparent" : "#1877f2" }}
            />
            <strong>{username}</strong>
          </div>
          <div className="fb-aside-menu">
            <button className="fb-aside-item" onClick={() => handleMenuClick("/feed")}>Hírfolyam</button>
            <button className="fb-aside-item" onClick={() => handleMenuClick("/friends")}>Ismerősök</button>
            <button className="fb-aside-item" onClick={() => handleMenuClick("/groups")}>Csoportok</button>
            <button className="fb-aside-item" onClick={handleSavedItems}>Mentett elemek</button>
          </div>
        </Card>
      </aside>

      <section className="fb-feed-column">
        <Card className="mb-3 shadow-2 border-round-xl">
          <div className="flex justify-content-between align-items-center">
            <h2 className="m-0">Hírfolyam</h2>
          </div>
        </Card>

        <CreatePost />
      </section>

      <aside className="fb-right-aside">
        <Card className="fb-aside-card shadow-2 border-round-xl">
          <div className="flex justify-content-between align-items-center mb-2">
            <h4 className="fb-aside-title m-0">Közelgő születésnapok</h4>
            <Button
              icon="pi pi-refresh"
              size="small"
              text
              onClick={loadBirthdays}
              disabled={loadingBirthdays}
            />
          </div>
          {loadingBirthdays ? (
            <p>Betöltés...</p>
          ) : birthdays.length === 0 ? (
            <p>A következő 7 napban nincs születésnap.</p>
          ) : (
            birthdays.map((birthdayUser) => (
              <div
                key={birthdayUser.id}
                className="fb-contact-item"
                style={{ cursor: "pointer" }}
                onClick={() => navigate(`/profile/${birthdayUser.username}`)}
              >
                <Avatar
                  key={birthdayUser.profilePictureUrl || 'no-image'}
                  image={resolveAssetUrl(birthdayUser.profilePictureUrl, true)}
                  label={!birthdayUser.profilePictureUrl ? birthdayUser.username?.[0]?.toUpperCase() : undefined}
                  shape="circle"
                  size="normal"
                  style={{ backgroundColor: "#e91e63" }}
                />
                <span>{getDisplayName(birthdayUser)}</span>
              </div>
            ))
          )}
        </Card>
        <Card className="fb-aside-card shadow-2 border-round-xl">
          <div className="flex justify-content-between align-items-center mb-2">
            <h4 className="fb-aside-title m-0">Névjegyek</h4>
            <Button
              icon="pi pi-refresh"
              size="small"
              text
              onClick={loadContacts}
              disabled={loadingContacts}
            />
          </div>
          {loadingContacts ? (
            <p>Betöltés...</p>
          ) : contacts.length === 0 ? (
            <p>Nincsenek elérhető felhasználók.</p>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="fb-contact-item"
                style={{ cursor: "pointer" }}
                onClick={() => navigate(`/profile/${contact.username}`)}
              >
                <Avatar
                  key={contact.profilePictureUrl || 'no-image'}
                  image={resolveAssetUrl(contact.profilePictureUrl, true)}
                  label={!contact.profilePictureUrl ? contact.username?.[0]?.toUpperCase() : undefined}
                  shape="circle"
                  size="normal"
                  style={{ backgroundColor: "#5b8def" }}
                />
                <span>{getDisplayName(contact)}</span>
              </div>
            ))
          )}
        </Card>
      </aside>
    </div>
  );
}

export default MainFeed;