import { Route, Routes } from "react-router-dom";
import { Layout, RequireAuth } from "./components/Layout";
import { HomePage } from "./pages/Home";
import { LoginPage, RegisterPage } from "./pages/Auth";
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
import { LearningPage, EnrollmentPage } from "./pages/Learning";
import { CertificatePage } from "./pages/Certificate";
import { WorkspaceLayout } from "./pages/workspace/WorkspaceLayout";
import { WorkspaceDashboard } from "./pages/workspace/Dashboard";
import { StudentsPage } from "./pages/workspace/Students";
import { StudentDetailPage } from "./pages/workspace/StudentDetail";
import { LessonsPage } from "./pages/workspace/Lessons";
import { CertificatesPage } from "./pages/workspace/Certificates";
import { ReportPage } from "./pages/workspace/Report";
import { AdminPage } from "./pages/admin/Admin";
import { Empty } from "./components/ui";
import { VerifyEmailPage } from "./pages/VerifyEmail";
import { ContactPage } from "./pages/Contact";
import { PrivacyPage, TermsPage } from "./pages/Legal";

export function App() {
  return (
    <Routes>
      <Route path="/certificates/:ref" element={<CertificatePage />} />
      <Route path="/report/:scope/:id/:month" element={<RequireAuth><ReportPage /></RequireAuth>} />
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="p/:id" element={<PostPage />} />
        <Route path="u/:username" element={<ProfilePage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="institutions" element={<InstitutionsPage />} />
        <Route path="opportunities" element={<OpportunitiesPage />} />
        <Route path="opportunities/:id" element={<OpportunityPage />} />
        <Route path="utilities" element={<UtilitiesPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="verify-email" element={<RequireAuth><VerifyEmailPage /></RequireAuth>} />
        <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
        <Route path="saved" element={<RequireAuth><SavedPage /></RequireAuth>} />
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
        <Route path="*" element={<Empty>404</Empty>} />
      </Route>
    </Routes>
  );
}
