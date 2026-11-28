import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import Credits from "./pages/credits/Credits";
import CreditsHistory from "./pages/credits/History";
import CreditsPricing from "./pages/credits/Pricing";
import AddFighter from "./pages/fighters/AddFighter";
import EditFighter from "./pages/fighters/EditFighter";
import FighterLink from "./pages/fighters/FighterLink";
import Fighters from "./pages/fighters/Fighters";
import ClubOnboarding from "./pages/onboarding/club/ClubOnboarding";
import InterclubAddBoxer from "./pages/interclub/InterclubAddBoxer";
import InterclubBoxers from "./pages/interclub/InterclubBoxers";
import InterclubCreate from "./pages/interclub/InterclubCreate";
import InterclubList from "./pages/interclub/InterclubList";
import InterclubModify from "./pages/interclub/InterclubModify";
import InterclubProgramme from "./pages/interclub/InterclubProgramme";
import InterclubProposals from "./pages/interclub/InterclubProposals";
import ProfilePicker from "./pages/onboarding/ProfilePicker";
import { AuthProvider } from "./pages/auth/AuthContext";
import Login from "./pages/auth/Login";
import RedirectIfSignedIn from "./pages/auth/RedirectIfSignedIn";
import RequireClub from "./pages/auth/RequireClub";
import ComingSoon from "./pages/search/ComingSoon";
import Contact from "./pages/search/Contact";
import Criteria from "./pages/search/Criteria";
import Notifications from "./pages/search/Notifications";
import OpponentProfile from "./pages/search/OpponentProfile";
import Results from "./pages/search/Results";
import { SearchProvider } from "./pages/search/SearchContext";

function ClubArea() {
  return (
    <SearchProvider>
      <Outlet />
    </SearchProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/onboarding" replace />} />
        <Route element={<RedirectIfSignedIn />}>
          <Route path="/onboarding" element={<ProfilePicker />} />
          <Route path="/onboarding/club" element={<ClubOnboarding />} />
          <Route path="/login" element={<Login />} />
        </Route>
        <Route path="/combattant/:token" element={<FighterLink />} />
        <Route element={<RequireClub />}>
          <Route element={<ClubArea />}>
            <Route path="/adversaires" element={<Criteria />} />
            <Route path="/adversaires/resultats" element={<Results />} />
            <Route path="/adversaires/:id" element={<OpponentProfile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/:id" element={<Contact />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/credits/tarifs" element={<CreditsPricing />} />
            <Route path="/credits/historique" element={<CreditsHistory />} />
            <Route path="/interclubs" element={<InterclubList />} />
            <Route path="/interclubs/nouveau" element={<InterclubCreate />} />
            <Route path="/interclubs/:id/boxeurs" element={<InterclubBoxers />} />
            <Route path="/interclubs/:id/boxeurs/nouveau" element={<InterclubAddBoxer />} />
            <Route path="/interclubs/:id/boxeurs/:boxerId/adversaire" element={<InterclubModify />} />
            <Route path="/interclubs/:id/propositions" element={<InterclubProposals />} />
            <Route path="/interclubs/:id/propositions/:sparringId/modifier" element={<InterclubModify />} />
            <Route path="/interclubs/:id/programme" element={<InterclubProgramme />} />
            <Route path="/annonces" element={<ComingSoon title="Annonces" />} />
            <Route path="/profil" element={<Fighters />} />
            <Route path="/profil/combattants/:id/modifier" element={<EditFighter />} />
            <Route
              path="/profil/combattants/nouveau"
              element={<AddFighter />}
            />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
