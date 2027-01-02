import { Outlet, Route, Routes } from "react-router-dom";
import AnalyticsConsent from "./components/molecules/AnalyticsConsent";
import InstallPrompt from "./components/molecules/InstallPrompt";
import AnnouncementClose from "./pages/announcements/AnnouncementClose";
import AnnouncementContact from "./pages/announcements/AnnouncementContact";
import AnnouncementDetail from "./pages/announcements/AnnouncementDetail";
import AnnouncementForm from "./pages/announcements/AnnouncementForm";
import AnnouncementList from "./pages/announcements/AnnouncementList";
import AnnouncementPublished from "./pages/announcements/AnnouncementPublished";
import AttendanceHome from "./pages/attendance/AttendanceHome";
import Members from "./pages/attendance/Members";
import RollCall from "./pages/attendance/RollCall";
import Statistics from "./pages/attendance/Statistics";
import EditClub from "./pages/club/EditClub";
import Credits from "./pages/credits/Credits";
import EventForm from "./pages/events/EventForm";
import EventList from "./pages/events/EventList";
import Guide from "./pages/guide/Guide";
import Home from "./pages/home/Home";
import CreditsHistory from "./pages/credits/History";
import CreditsPricing from "./pages/credits/Pricing";
import RequireCredits from "./pages/credits/RequireCredits";
import AddFighter from "./pages/fighters/AddFighter";
import EditFighter from "./pages/fighters/EditFighter";
import FighterLink from "./pages/fighters/FighterLink";
import Fighters from "./pages/fighters/Fighters";
import ClubOnboarding from "./pages/onboarding/club/ClubOnboarding";
import InterclubAddBoxer from "./pages/interclub/InterclubAddBoxer";
import InterclubBoxers from "./pages/interclub/InterclubBoxers";
import InterclubCreate from "./pages/interclub/InterclubCreate";
import InterclubEdit from "./pages/interclub/InterclubEdit";
import InterclubList from "./pages/interclub/InterclubList";
import InterclubModify from "./pages/interclub/InterclubModify";
import InterclubParticipation from "./pages/interclub/InterclubParticipation";
import InterclubProgramme from "./pages/interclub/InterclubProgramme";
import ClubNews from "./pages/news/ClubNews";
import NewsAdmin from "./pages/news/NewsAdmin";
import NewsDetail from "./pages/news/NewsDetail";
import NewsForm from "./pages/news/NewsForm";
import InterclubProposals from "./pages/interclub/InterclubProposals";
import ProfilePicker from "./pages/onboarding/ProfilePicker";
import { AuthProvider } from "./pages/auth/AuthContext";
import Login from "./pages/auth/Login";
import RedirectIfSignedIn from "./pages/auth/RedirectIfSignedIn";
import RequireClub from "./pages/auth/RequireClub";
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
      <InstallPrompt />
      <AnalyticsConsent />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/guide" element={<Guide />} />
        <Route element={<RedirectIfSignedIn />}>
          <Route path="/onboarding" element={<ProfilePicker />} />
          <Route path="/onboarding/club" element={<ClubOnboarding />} />
          <Route path="/login" element={<Login />} />
        </Route>
        <Route path="/actualites/:id" element={<NewsDetail />} />
        <Route element={<RequireClub />}>
          <Route path="/actualites" element={<ClubNews />} />
          <Route path="/actualites/nouvelle" element={<NewsForm />} />
          <Route path="/actualites/:id/modifier" element={<NewsForm />} />
          <Route path="/actualites/admin" element={<NewsAdmin />} />
          <Route path="/actualites/admin/nouvelle" element={<NewsForm team />} />
        </Route>
        <Route path="/combattant/:token" element={<FighterLink />} />
        <Route element={<RequireClub />}>
          <Route element={<ClubArea />}>
            <Route path="/adversaires" element={<Criteria />} />
            <Route path="/adversaires/resultats" element={<Results />} />
            <Route path="/adversaires/:id" element={<OpponentProfile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/:id" element={<Contact />} />
            <Route element={<RequireCredits />}>
              <Route path="/credits" element={<Credits />} />
              <Route path="/credits/tarifs" element={<CreditsPricing />} />
              <Route path="/credits/historique" element={<CreditsHistory />} />
            </Route>
            <Route path="/interclubs" element={<InterclubList />} />
            <Route path="/interclubs/nouveau" element={<InterclubCreate />} />
            <Route path="/interclubs/participations/:participantId" element={<InterclubParticipation />} />
            <Route path="/interclubs/:id/modifier" element={<InterclubEdit />} />
            <Route path="/interclubs/:id/boxeurs" element={<InterclubBoxers />} />
            <Route path="/interclubs/:id/boxeurs/nouveau" element={<InterclubAddBoxer />} />
            <Route path="/interclubs/:id/boxeurs/:boxerId/adversaire" element={<InterclubModify />} />
            <Route path="/interclubs/:id/propositions" element={<InterclubProposals />} />
            <Route path="/interclubs/:id/propositions/:sparringId/modifier" element={<InterclubModify />} />
            <Route path="/interclubs/:id/programme" element={<InterclubProgramme />} />
            <Route path="/annonces" element={<AnnouncementList />} />
            <Route path="/annonces/nouvelle" element={<AnnouncementForm />} />
            <Route path="/annonces/:id" element={<AnnouncementDetail />} />
            <Route path="/annonces/:id/publiee" element={<AnnouncementPublished />} />
            <Route path="/annonces/:id/cloturer" element={<AnnouncementClose />} />
            <Route path="/annonces/:id/reponses/:responseId/contact" element={<AnnouncementContact />} />
            <Route path="/evenements" element={<EventList />} />
            <Route path="/evenements/nouveau" element={<EventForm />} />
            <Route path="/evenements/:id/modifier" element={<EventForm />} />
            <Route path="/presences" element={<AttendanceHome />} />
            <Route path="/presences/adherents" element={<Members />} />
            <Route path="/presences/appel/:courseId" element={<RollCall />} />
            <Route path="/presences/statistiques" element={<Statistics />} />
            <Route path="/profil" element={<Fighters />} />
            <Route path="/profil/club/modifier" element={<EditClub />} />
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
