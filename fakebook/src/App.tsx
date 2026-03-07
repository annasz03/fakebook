import { BrowserRouter, Routes, Route } from "react-router-dom";
import RegisterPage from "./components/AuthPages/RegisterPage/RegisterPage"
import AuthGuard from "./auth/AuthGuard";
import MainFeed from "./components/MainFeed/MainFeed";
import LoginPage from "./components/AuthPages/LoginPage/LoginPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<RegisterPage />} />

        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/login" element={<LoginPage />} />

        <Route
          path="/feed"
          element={
            <AuthGuard>
              <MainFeed></MainFeed>
            </AuthGuard>
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;