import { NavLink, Outlet, Link } from "react-router-dom";
import { useI18n } from "../../lib/i18n";
import { isTeacherish, useAuth } from "../../lib/auth";
import { Empty } from "../../components/ui";

export function WorkspaceLayout() {
  const { t } = useI18n();
  const { user } = useAuth();
  if (!isTeacherish(user)) {
    return (
      <Empty>
        {t("ws.notTeacher")} <Link to="/settings?tab=teacher">{t("settings.teacher")}</Link>
      </Empty>
    );
  }
  return (
    <div className="workspace">
      <div className="page-header">
        <h1>{t("nav.workspace")}</h1>
      </div>
      <nav className="tabs ws-tabs">
        <NavLink end to="/workspace" className="tab">{t("ws.dashboard")}</NavLink>
        <NavLink to="/workspace/students" className="tab">{t("ws.students")}</NavLink>
        <NavLink to="/workspace/lessons" className="tab">{t("ws.lessons")}</NavLink>
        <NavLink to="/workspace/certificates" className="tab">{t("ws.certificates")}</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
