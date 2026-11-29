import { m } from "@repo/i18n";
import { Header } from "@repo/ui/components/layout/header";
import { createFileRoute, useParams } from "@tanstack/react-router";
import { parseNoticeId } from "#/features/settings/desktop/model/desktop-settings-section";
import {
  NoticeDetailByIdBody,
  useNoticeById,
} from "#/features/settings/legal/ui/DocumentBodies";
import {
  content,
  header,
  page,
} from "#/features/settings/legal/ui/legal-document.css.ts";
import { useBackNavigation } from "#/shared/hooks/useBackNavigation";

export const Route = createFileRoute("/notices/$noticeId")({
  component: NoticeDetailRoutePage,
});

function NoticeDetailRoutePage() {
  const handleBack = useBackNavigation("/notices");
  const { noticeId: rawNoticeId } = useParams({ from: "/notices/$noticeId" });
  const noticeId = parseNoticeId(rawNoticeId);
  const { doc } = useNoticeById(noticeId);

  return (
    <div className={page}>
      <Header
        className={header}
        leading="back"
        titleType="text"
        title={doc?.title ?? m.settings_notice()}
        onBack={handleBack}
      />

      <main className={content}>
        <NoticeDetailByIdBody noticeId={noticeId} />
      </main>
    </div>
  );
}
