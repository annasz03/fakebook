import { useEffect, useState } from "react";
import { useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  setActiveTab,
  selectActiveTab,
  setSearchQuery,
  selectSearchQuery,
} from "../../features/navbar/navbarSlice";
import {
  fetchNotifications,
  fetchUnreadCount,
  selectUnreadCount,
} from "../../features/notifications/notificationSlice";
import type { AppDispatch, RootState } from "../../store";

import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Avatar } from "primereact/avatar";
import { Badge } from "primereact/badge";
import NotificationPanel from "../Notifications/NotificationPanel";
import { apiFetch, resolveAssetUrl } from "../../lib/api";
import "./Navbar.css";

interface SearchUserItem {
  id: string;
  username: string;
  displayName: string;
  profilePictureUrl?: string;
}

interface SearchGroupItem {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
}

interface SearchPostItem {
  id: string;
  username: string;
  textPreview: string;
  profilePictureUrl?: string;
}

interface SearchResponse {
  users: SearchUserItem[];
  groups: SearchGroupItem[];
  posts: SearchPostItem[];
}

function Navbar() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const activeTab = useSelector(selectActiveTab);
  const searchQuery = useSelector(selectSearchQuery);
  const user = useSelector((state: RootState) => state.auth.user);

  const username = localStorage.getItem("username");
  const unreadCount = useSelector(selectUnreadCount);
  const [panelOpen, setPanelOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResponse>({
    users: [],
    groups: [],
    posts: [],
  });
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const firstLetter = username?.[0]?.toUpperCase();

  const goTo = (
    tab: "home" | "profile" | "chat" | "groups" | "notifications",
    path: string
  ) => {
    dispatch(setActiveTab(tab));
    navigate(path);
    setPanelOpen(false);
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    const refreshNotifications = () => {
      dispatch(fetchNotifications());
      dispatch(fetchUnreadCount());
    };

    refreshNotifications();
    const interval = window.setInterval(refreshNotifications, 15000);
    return () => window.clearInterval(interval);
  }, [dispatch]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults({ users: [], groups: [], posts: [] });
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        setSearchLoading(true);
        const res = await apiFetch(`/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as SearchResponse;
        setSearchResults({
          users: data.users ?? [],
          groups: data.groups ?? [],
          posts: data.posts ?? [],
        });
      } catch {
        if (!controller.signal.aborted) {
          setSearchResults({ users: [], groups: [], posts: [] });
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(t);
    };
  }, [searchQuery]);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!searchBoxRef.current) return;
      if (!searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const hasResults = useMemo(
    () =>
      searchResults.users.length > 0 ||
      searchResults.groups.length > 0 ||
      searchResults.posts.length > 0,
    [searchResults]
  );

  const openSearchResult = (type: "user" | "group" | "post", idOrName: string) => {
    if (type === "user") {
      goTo("profile", `/profile/${encodeURIComponent(idOrName)}`);
    } else if (type === "group") {
      goTo("groups", `/groups/${idOrName}`);
    } else {
      dispatch(setActiveTab("home"));
      navigate("/feed", { state: { scrollToPost: idOrName } });
      setPanelOpen(false);
    }
    dispatch(setSearchQuery(""));
    setSearchOpen(false);
  };

  return (
    <header className="fb-navbar">
      <div className="fb-nav-left" ref={searchBoxRef}>
        <div className="fb-logo" onClick={() => goTo("home", "/feed")}>
          f
        </div>
        <span className="p-input-icon-left fb-search-wrap">
          <i className="pi pi-search" />
          <InputText
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              dispatch(setSearchQuery(e.target.value));
              setSearchOpen(true);
            }}
            placeholder="Keresés fakebookon"
            className="fb-search-input"
          />
        </span>

        {searchOpen && (
          <div className="fb-search-panel">
            {searchLoading ? <div className="fb-search-hint">Keresés...</div> : null}

            {!searchLoading && searchQuery.trim().length < 2 ? (
              <div className="fb-search-hint">Írj be legalább 2 karaktert.</div>
            ) : null}

            {!searchLoading && searchQuery.trim().length >= 2 && !hasResults ? (
              <div className="fb-search-hint">Nincs találat.</div>
            ) : null}

            {searchResults.users.length > 0 && (
              <div className="fb-search-section">
                <h5>Profilok</h5>
                {searchResults.users.map((u) => (
                  <button
                    key={u.id}
                    className="fb-search-item"
                    onClick={() => openSearchResult("user", u.username)}
                  >
                    <Avatar
                      image={resolveAssetUrl(u.profilePictureUrl, true)}
                      label={!u.profilePictureUrl ? u.username?.[0]?.toUpperCase() : undefined}
                      shape="circle"
                      size="normal"
                    />
                    <div>
                      <div className="fb-search-title">{u.displayName}</div>
                      <small>@{u.username}</small>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {searchResults.groups.length > 0 && (
              <div className="fb-search-section">
                <h5>Csoportok</h5>
                {searchResults.groups.map((g) => (
                  <button
                    key={g.id}
                    className="fb-search-item"
                    onClick={() => openSearchResult("group", g.id)}
                  >
                    <div className="fb-search-icon-circle">
                      <i className="pi pi-users" />
                    </div>
                    <div>
                      <div className="fb-search-title">{g.name}</div>
                      <small>{g.memberCount} tag</small>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {searchResults.posts.length > 0 && (
              <div className="fb-search-section">
                <h5>Bejegyzések</h5>
                {searchResults.posts.map((p) => (
                  <button
                    key={p.id}
                    className="fb-search-item"
                    onClick={() => openSearchResult("post", p.id)}
                  >
                    <Avatar
                      image={resolveAssetUrl(p.profilePictureUrl, true)}
                      label={!p.profilePictureUrl ? p.username?.[0]?.toUpperCase() : undefined}
                      shape="circle"
                      size="normal"
                    />
                    <div>
                      <div className="fb-search-title">@{p.username}</div>
                      <small>{p.textPreview || "Megnyitás a bejegyzéshez"}</small>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <nav className="fb-nav-center">
        <Button
          icon="pi pi-home"
          className={`fb-nav-icon ${activeTab === "home" ? "active" : ""}`}
          onClick={() => goTo("home", "/feed")}
        />

        <Button
          icon="pi pi-user"
          className={`fb-nav-icon ${activeTab === "profile" ? "active" : ""}`}
          onClick={() =>
            goTo("profile", `/profile/${username}`)
          }
        />

        <Button
          icon="pi pi-comments"
          className={`fb-nav-icon ${activeTab === "chat" ? "active" : ""}`}
          onClick={() => goTo("chat", "/chat")}
        />

        <div className="fb-notif-wrap">
          <Button
            icon="pi pi-bell"
            className={`fb-nav-icon ${activeTab === "notifications" ? "active" : ""}`}
            onClick={() => {
              setPanelOpen((prev) => {
                const next = !prev;
                if (next) {
                  dispatch(fetchNotifications());
                  dispatch(fetchUnreadCount());
                }
                return next;
              });
            }}
          />
          {unreadCount > 0 && (
            <Badge value={unreadCount} severity="danger" className="notification-badge" />
          )}
          {panelOpen && <NotificationPanel onClose={() => setPanelOpen(false)} />}
        </div>
      </nav>

      <div className="fb-nav-right">
        <Avatar
          key={user?.profilePictureUrl || 'no-image'}
          image={resolveAssetUrl(user?.profilePictureUrl, true)}
          label={!user?.profilePictureUrl ? firstLetter : undefined}
          size="normal"
          shape="circle"
          style={{
            backgroundColor: user?.profilePictureUrl ? "transparent" : "#1877f2",
          }}
          onClick={() => goTo("profile", `/profile/${username}`)}
          className="cursor-pointer"
        />

        <Button
          icon="pi pi-sign-out"
          className="fb-signout-btn"
          onClick={() => {
            localStorage.clear();
            navigate("/auth/login");
          }}
        />
      </div>
    </header>
  );
}

export default Navbar;