import { BrowserRouter, Routes, Route } from "react-router-dom";
import RegisterPage from "./components/AuthPages/RegisterPage/RegisterPage"
import AuthGuard from "./auth/AuthGuard";
import MainFeed from "./components/MainFeed/MainFeed";
import LoginPage from "./components/AuthPages/LoginPage/LoginPage";
import Navbar from "./components/Navbar/Navbar";
import ProfilePage from "./components/ProfilePage/ProfilePage";
import GroupsPage from "./components/Groups/GroupsPage";
import GroupDetail from "./components/Groups/GroupDetail";
import ChatPage from "./components/Chat/ChatPage";
import FriendsPage from "./components/FriendsPage/FriendsPage";
import SavedPosts from "./components/SavedPosts/SavedPosts";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <div className="page-shell">
        <main className="feed-column">
          <Routes>
            <Route path="/" element={<RegisterPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
            <Route path="/auth/login" element={<LoginPage />} />
            <Route
              path="/feed"
              element={
                <AuthGuard>
                  <Navbar />
                  <MainFeed />
                </AuthGuard>
              }
            />
            <Route
              path="/groups"
              element={
                <AuthGuard>
                  <Navbar />
                  <GroupsPage />
                </AuthGuard>
              }
            />
            <Route
              path="/groups/:groupId"
              element={
                <AuthGuard>
                  <Navbar />
                  <GroupDetail />
                </AuthGuard>
              }
            />
            <Route
              path="/friends"
              element={
                <AuthGuard>
                  <Navbar />
                  <FriendsPage />
                </AuthGuard>
              }
            />
            <Route
              path="/saved"
              element={
                <AuthGuard>
                  <Navbar />
                  <SavedPosts />
                </AuthGuard>
              }
            />
            <Route
              path="/profile/:username"
              element={
                <AuthGuard>
                  <Navbar />
                  <ProfilePage />
                </AuthGuard>
              }
            />
            <Route
              path="/chat"
              element={
                <AuthGuard>
                  <Navbar />
                  <ChatPage />
                </AuthGuard>
              }
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;