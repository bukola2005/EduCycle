import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Footer, Header } from "./components/ui";
import Accessibility from "./components/Accessibility";
import Home from "./pages/Home";
import MapPage from "./pages/MapPage";
import Country from "./pages/Country";
import Planner from "./pages/Planner";
import Method from "./pages/Method";

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/country/:code" element={<Country />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/method" element={<Method />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <Accessibility />
    </>
  );
}
