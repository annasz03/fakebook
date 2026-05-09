import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "primereact/card";
import { Button } from "primereact/button";
import { Avatar } from "primereact/avatar";
import { TabView, TabPanel } from "primereact/tabview";
import { apiFetch, buildAuthHeaders, readErrorMessage, resolveAssetUrl } from "../../lib/api";
import "./FriendsPage.css";

interface Friend {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  profilePictureUrl?: string;
}

function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendRequests, setFriendRequests] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadFriends();
    loadFriendRequests();
  }, []);

  const loadFriends = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Nincs hozzáférés.");
        return;
      }

      const res = await apiFetch("/users/friends", {
        headers: buildAuthHeaders({}, token),
      });

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Hiba a barátok betöltésekor"));
      }

      const data = await res.json();
      setFriends(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const loadFriendRequests = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Nincs hozzáférés.");
        return;
      }

      const res = await apiFetch("/users/friend-requests", {
        headers: buildAuthHeaders({}, token),
      });

      if (!res.ok) {
        throw new Error(await readErrorMessage(res, "Hiba a baráti kérelmek betöltésekor"));
      }

      const data = await res.json();
      setFriendRequests(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const acceptFriendRequest = async (friendUsername: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch(`/users/accept-friend/${encodeURIComponent(friendUsername)}`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        // Remove from requests and add to friends
        setFriendRequests(prev => prev.filter(f => f.username !== friendUsername));
        loadFriends(); // Reload friends list
        loadFriendRequests(); // Refresh remaining requests
        alert("Baráti kérelem elfogadva!");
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

  const declineFriendRequest = async (friendUsername: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch(`/users/decline-friend/${encodeURIComponent(friendUsername)}`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        setFriendRequests(prev => prev.filter(f => f.username !== friendUsername));
        alert("Baráti kérelem elutasítva.");
      } else {
        alert("Hiba történt.");
      }
    } catch (error) {
      alert("Hiba történt.");
    }
  };

  const removeFriend = async (friendUsername: string) => {
    if (!window.confirm("Biztosan törölni szeretnéd ezt a barátságot?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await apiFetch(`/users/friends/${encodeURIComponent(friendUsername)}`, {
        method: "DELETE",
        headers: buildAuthHeaders({}, token),
      });

      if (res.ok) {
        setFriends(prev => prev.filter(f => f.username !== friendUsername));
        alert("Barátság megszüntetve.");
      } else {
        alert("Hiba történt.");
      }
    } catch (error) {
      alert("Hiba történt.");
    }
  };

  const getDisplayName = (friend: Friend) => {
    const name = [friend.firstName, friend.lastName].filter(Boolean).join(" ");
    return name || friend.username;
  };

  if (loading) return <p>Betöltés...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="fb-friends-page">
      <div className="fb-friends-container">
        <TabView>
          <TabPanel header={`Barátok (${friends.length})`}>
            <div className="fb-friends-list">
              {friends.length === 0 ? (
                <p>Még nincsenek barátaid.</p>
              ) : (
                friends.map((friend) => (
                  <Card key={friend.id} className="fb-friend-card">
                    <div className="fb-friend-info">
                      <Avatar
                        key={friend.profilePictureUrl || 'no-image'}
                        image={resolveAssetUrl(friend.profilePictureUrl, true)}
                        label={!friend.profilePictureUrl ? friend.username?.[0]?.toUpperCase() : undefined}
                        shape="circle"
                        size="large"
                      />
                      <div>
                        <h4>{getDisplayName(friend)}</h4>
                        <p>@{friend.username}</p>
                      </div>
                    </div>
                    <div className="fb-friend-actions">
                      <Button
                        label="Profil megtekintése"
                        icon="pi pi-user"
                        onClick={() => navigate(`/profile/${encodeURIComponent(friend.username)}`)}
                      />
                      <Button
                        label="Eltávolítás"
                        icon="pi pi-times"
                        severity="danger"
                        onClick={() => removeFriend(friend.username)}
                      />
                    </div>
                  </Card>
                ))
              )}
            </div>
          </TabPanel>

          <TabPanel header={`Kérelmek (${friendRequests.length})`}>
            <div className="fb-friends-list">
              {friendRequests.length === 0 ? (
                <p>Nincsenek függőben lévő baráti kérelmek.</p>
              ) : (
                friendRequests.map((request) => (
                  <Card key={request.id} className="fb-friend-card">
                    <div className="fb-friend-info">
                      <Avatar
                        key={request.profilePictureUrl || 'no-image'}
                        image={resolveAssetUrl(request.profilePictureUrl, true)}
                        label={!request.profilePictureUrl ? request.username?.[0]?.toUpperCase() : undefined}
                        shape="circle"
                        size="large"
                      />
                      <div>
                        <h4>{getDisplayName(request)}</h4>
                        <p>@{request.username}</p>
                      </div>
                    </div>
                    <div className="fb-friend-actions">
                      <Button
                        label="Elfogadás"
                        icon="pi pi-check"
                        className="p-button-success"
                        onClick={() => acceptFriendRequest(request.username)}
                      />
                      <Button
                        label="Elutasítás"
                        icon="pi pi-times"
                        severity="danger"
                        onClick={() => declineFriendRequest(request.username)}
                      />
                    </div>
                  </Card>
                ))
              )}
            </div>
          </TabPanel>
        </TabView>
      </div>
    </div>
  );
}

export default FriendsPage;