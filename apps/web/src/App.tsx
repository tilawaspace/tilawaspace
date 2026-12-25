import { isTv, startTv, syncTvMode } from "./lib/tv";
import { ConfirmHost } from "./components/ConfirmDialog";
import { AzkarPage, DailyTasksPage } from "./pages/DailyTasks";
import { MyAdhanPage } from "./pages/MyAdhan";
import { AppGooglePage } from "./pages/AppGoogle";
import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Spinner } from "./components/ui";
import { Layout, RequireAuth } from "./components/Layout";
import { HomePage } from "./pages/Home";
import { GoogleCompletePage, LoginPage, RegisterPage } from "./pages/Auth";
import { ExplorePage } from "./pages/Explore";
import { PostPage } from "./pages/PostPage";
import { ProfilePage } from "./pages/Profile";
import { TeachersPage, InstitutionsPage } from "./pages/Directory";
import { OpportunitiesPage, OpportunityPage } from "./pages/Opportunities";
import { NotificationsPage } from "./pages/Notifications";
import { SavedPage } from "./pages/Saved";
import { SearchPage } from "./pages/Search";
import { SettingsPage } from "./pages/Settings";
import { UtilitiesPage } from "./pages/Utilities";
const AppDownloadPage = lazy(() => import("./pages/AppDownload").then((m) => ({ default: m.AppDownloadPage })));
const ZakatPage = lazy(() => import("./pages/Zakat").then((m) => ({ default: m.ZakatPage })));
const PrayerCityPage = lazy(() => import("./pages/PrayerCities").then((m) => ({ default: m.PrayerCityPage })));
const PrayerCitiesPage = lazy(() => import("./pages/PrayerCities").then((m) => ({ default: m.PrayerCitiesPage })));
const TasbihPage = lazy(() => import("./pages/Tasbih").then((m) => ({ default: m.TasbihPage })));
const SakinaPage = lazy(() => import("./pages/Sakina").then((m) => ({ default: m.SakinaPage })));
const TvAppPage = lazy(() => import("./pages/tv/TvApp").then((m) => ({ default: m.TvApp })));
const TvLinkPage = lazy(() => import("./pages/TvLink").then((m) => ({ default: m.TvLinkPage })));
const ApkPage = lazy(() => import("./pages/AppDownload").then((m) => ({ default: m.ApkPage })));
const QiblaPage = lazy(() => import("./pages/Qibla").then((m) => ({ default: m.QiblaPage })));
const CompetitionPage = lazy(() => import("./pages/Competition").then((m) => ({ default: m.CompetitionPage })));
const CompetitionFormPage = lazy(() => import("./pages/Competition").then((m) => ({ default: m.CompetitionFormPage })));
const ConnectionsPage = lazy(() => import("./pages/Connections").then((m) => ({ default: m.ConnectionsPage })));
const QuranReaderPage = lazy(() => import("./pages/QuranReader").then((m) => ({ default: m.QuranReaderPage })));
import { VerifyEmailPage } from "./pages/VerifyEmail";
import { ContactPage } from "./pages/Contact";
import { ForgotPasswordPage } from "./pages/ForgotPassword";
import { NotFoundPage } from "./pages/NotFound";

// Rarely-visited sections load on demand to keep the first page load small.
const WorkspaceLayout = lazy(() => import("./pages/workspace/WorkspaceLayout").then((m) => ({ default: m.WorkspaceLayout })));
const WorkspaceDashboard = lazy(() => import("./pages/workspace/Dashboard").then((m) => ({ default: m.WorkspaceDashboard })));
const StudentsPage = lazy(() => import("./pages/workspace/Students").then((m) => ({ default: m.StudentsPage })));
const StudentDetailPage = lazy(() => import("./pages/workspace/StudentDetail").then((m) => ({ default: m.StudentDetailPage })));
const LessonsPage = lazy(() => import("./pages/workspace/Lessons").then((m) => ({ default: m.LessonsPage })));
const CertificatesPage = lazy(() => import("./pages/workspace/Certificates").then((m) => ({ default: m.CertificatesPage })));
const ReportPage = lazy(() => import("./pages/workspace/Report").then((m) => ({ default: m.ReportPage })));
const MessagesPage = lazy(() => import("./pages/Messages").then((m) => ({ default: m.MessagesPage })));
const ReviewPage = lazy(() => import("./pages/Review").then((m) => ({ default: m.ReviewPage })));
const KidsHomePage = lazy(() => import("./pages/kids/KidsHome").then((m) => ({ default: m.KidsHomePage })));
const ChildPage = lazy(() => import("./pages/kids/ChildPage").then((m) => ({ default: m.ChildPage })));
const KidsModePage = lazy(() => import("./pages/kids/KidsMode").then((m) => ({ default: m.KidsModePage })));
const AdminPage = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.AdminPage })));
const CertificatePage = lazy(() => import("./pages/Certificate").then((m) => ({ default: m.CertificatePage })));
const LearningPage = lazy(() => import("./pages/Learning").then((m) => ({ default: m.LearningPage })));
const EnrollmentPage = lazy(() => import("./pages/Learning").then((m) => ({ default: m.EnrollmentPage })));
const TermsPage = lazy(() => import("./pages/Legal").then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import("./pages/Legal").then((m) => ({ default: m.PrivacyPage })));
const DeleteAccountPage = lazy(() => import("./pages/Legal").then((m) => ({ default: m.DeleteAccountPage })));

export function App() {
  // On a TV (LG, Samsung, a TV browser, or after opening the TV app): the remote drives every page.
  // The TV look (gold focus rings) only inside the TV version or on a real TV: leaving /tv-app on a computer drops it.
  const { pathname } = useLocation();
  useEffect(() => { if (isTv()) startTv(); syncTvMode(); }, [pathname]);
  return (
    <Suspense fallback={<RouteFallback />}>
    <ConfirmHost />
    <Routes>
      <Route path="/certificates/:ref" element={<CertificatePage />} />
      <Route path="/app-google" element={<AppGooglePage />} />
      <Route path="/report/:scope/:id/:month" element={<RequireAuth><ReportPage /></RequireAuth>} />
      <Route path="/kids/play/:childId" element={<RequireAuth><KidsModePage /></RequireAuth>} />
      {/* The TV app (LG webOS, Samsung Tizen, TV browsers) */}
      <Route path="/tv-app/*" element={<TvAppPage />} />
      <Route path="/sakina" element={<SakinaPage />} />
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="register/google" element={<GoogleCompletePage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="p/:id" element={<PostPage />} />
        <Route path="u/:username" element={<ProfilePage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="institutions" element={<InstitutionsPage />} />
        <Route path="opportunities" element={<OpportunitiesPage />} />
        <Route path="opportunities/:id" element={<OpportunityPage />} />
        <Route path="utilities" element={<UtilitiesPage />} />
        <Route path="app" element={<AppDownloadPage />} />
        <Route path="download-apk" element={<ApkPage />} />
        {/* The AI tasmee' page was removed: old links go home. */}
        <Route path="ai-tasmee" element={<Navigate to="/" replace />} />
        <Route path="qibla" element={<QiblaPage />} />
        <Route path="zakat" element={<ZakatPage />} />
        <Route path="tasks" element={<DailyTasksPage />} />
        <Route path="azkar" element={<AzkarPage />} />
        <Route path="tasbih" element={<TasbihPage />} />
        <Route path="tv" element={<RequireAuth><TvLinkPage /></RequireAuth>} />
        <Route path="prayer-times" element={<PrayerCitiesPage />} />
        <Route path="prayer-times/:country/:slug" element={<PrayerCityPage />} />
        <Route path="my-adhan" element={<RequireAuth><MyAdhanPage /></RequireAuth>} />
        <Route path="quran" element={<Navigate to="/quran/1" replace />} />
        <Route path="quran/:surah" element={<QuranReaderPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="delete-account" element={<DeleteAccountPage />} />
        <Route path="connections" element={<RequireAuth><ConnectionsPage /></RequireAuth>} />
        <Route path="competitions/new" element={<RequireAuth><CompetitionFormPage /></RequireAuth>} />
        <Route path="competitions/:id/edit" element={<RequireAuth><CompetitionFormPage /></RequireAuth>} />
        <Route path="competitions/:id" element={<CompetitionPage />} />
        <Route path="verify-email" element={<RequireAuth><VerifyEmailPage /></RequireAuth>} />
        <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
        <Route path="saved" element={<RequireAuth><SavedPage /></RequireAuth>} />
        <Route path="messages" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="messages/:id" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="review" element={<RequireAuth><ReviewPage /></RequireAuth>} />
        <Route path="kids" element={<RequireAuth><KidsHomePage /></RequireAuth>} />
        <Route path="kids/:childId" element={<RequireAuth><ChildPage /></RequireAuth>} />
        <Route path="review/:id" element={<RequireAuth><ReviewPage /></RequireAuth>} />
        <Route path="settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
        <Route path="learning" element={<RequireAuth><LearningPage /></RequireAuth>} />
        <Route path="learning/:id" element={<RequireAuth><EnrollmentPage /></RequireAuth>} />
        <Route path="admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
        <Route path="workspace" element={<RequireAuth><WorkspaceLayout /></RequireAuth>}>
          <Route index element={<WorkspaceDashboard />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="students/:id" element={<StudentDetailPage />} />
          <Route path="lessons" element={<LessonsPage />} />
          <Route path="certificates" element={<CertificatesPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  );
}

/** While a page's code loads: a skeleton shaped like that page (the download pages have their own). */
function RouteFallback() {
  const { pathname } = useLocation();
  const kind = pathname.startsWith("/tv-app") ? "tv" : /^\/(app|download-apk)\/?$/.test(pathname) ? "download" : "page";
  return <Spinner kind={kind} />;
}
