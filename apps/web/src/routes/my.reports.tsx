import { m } from "@repo/i18n";
import { Header } from "@repo/ui/components/layout/header";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { requireAuthenticatedRoute } from "#/features/auth/sign-in/model/require-authenticated-route";
import { MyReportDetailSheet } from "#/features/my/ui/MyReportDetailSheet";
import { MyReportsList } from "#/features/my/ui/MyReportsList";
import { createNoIndexNoFollowHead } from "#/features/seo/model/robots-meta";
import { useDesktopSettingsRedirect } from "#/features/settings/desktop/model/useDesktopSettingsRedirect";
import { useBackNavigation } from "#/shared/hooks/useBackNavigation";
import { childContent, childPage, header } from "./-my.css.ts";

export const Route = createFileRoute("/my/reports")({
  head: createNoIndexNoFollowHead,
  beforeLoad: requireAuthenticatedRoute,
  component: MyReportsPage,
});

function MyReportsPage() {
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const handleBack = useBackNavigation("/settings");
  useDesktopSettingsRedirect();

  return (
    <div className={childPage}>
      <Header
        className={header}
        leading="back"
        titleType="text"
        title={m.my_report_history_title()}
        onBack={handleBack}
      />

      <main className={childContent}>
        <MyReportsList onSelectReport={setSelectedReportId} />
      </main>

      <MyReportDetailSheet
        reportId={selectedReportId}
        onClose={() => setSelectedReportId(null)}
      />
    </div>
  );
}
