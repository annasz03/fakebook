import { BrowserRouter, Routes, Route } from "react-router-dom";
import RegisterPage from "./components/AuthPages/RegisterPage"
import AuthGuard from "./auth/AuthGuard";
import MainFeed from "./components/MainFeed/MainFeed";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/register" element={<RegisterPage />} />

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