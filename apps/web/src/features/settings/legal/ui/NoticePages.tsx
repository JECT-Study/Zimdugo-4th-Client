import { m } from "@repo/i18n";
import { Header } from "@repo/ui/components/layout/header";
import type { ClientDocumentResponse } from "#/shared/api/documents";
import { useBackNavigation } from "#/shared/hooks/useBackNavigation";
import { NoticeDetailBody, NoticeListBody } from "./DocumentBodies";
import { content, header, page } from "./legal-document.css.ts";

// ─── 목록 페이지 ───────────────────────────────────────────────

interface NoticeListPageProps {
  onSelect: (doc: ClientDocumentResponse) => void;
}

export function NoticeListPage({ onSelect }: NoticeListPageProps) {
  const goBack = useBackNavigation("/settings");

  return (
    <div className={page}>
      <Header
        className={header}
        leading="back"
        titleType="text"
        title={m.settings_notice()}
        onBack={goBack}
      />
      <main className={content}>
        <NoticeListBody onSelect={onSelect} />
      </main>
    </div>
  );
}

// ─── 상세 페이지 ───────────────────────────────────────────────

interface NoticeDetailPageProps {
  doc: ClientDocumentResponse;
  onBack: () => void;
}

export function NoticeDetailPage({ doc, onBack }: NoticeDetailPageProps) {
  return (
    <div className={page}>
      <Header
        className={header}
        leading="back"
        titleType="text"
        title={doc.title}
        onBack={onBack}
      />

      <main className={content}>
        <NoticeDetailBody doc={doc} />
      </main>
    </div>
  );
}
