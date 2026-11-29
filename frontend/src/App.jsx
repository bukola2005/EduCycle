import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Footer, Header } from "./components/ui";
import Accessibility from "./components/Accessibility";
import Home from "./pages/Home";
import MapPage from "./pages/MapPage";
import Country from "./pages/Country";
import Planner from "./pages/Planner";
import Method from "./pages/Method";
import Brief from "./pages/Brief";
import { Contact, Faq, Governments, HowWeWork, OurData, OurStory, Partners, Solutions, Stories } from "./pages/Info";

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/country/:code" element={<Country />} />
          <Route path="/country/:code/brief" element={<Brief />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/method" element={<Method />} />
          <Route path="/how-we-work" element={<HowWeWork />} />
          <Route path="/solutions" element={<Solutions />} />
          <Route path="/our-story" element={<OurStory />} />
          <Route path="/our-data" element={<OurData />} />
          <Route path="/governments" element={<Governments />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      {pathname !== "/map" && <Footer />}
      <Accessibility />
    </>
  );
}
