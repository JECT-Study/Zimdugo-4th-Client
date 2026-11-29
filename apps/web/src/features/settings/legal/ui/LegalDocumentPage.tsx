import { m } from "@repo/i18n";
import { Header } from "@repo/ui/components/layout/header";
import { useNavigate, useRouter } from "@tanstack/react-router";
import type { DocumentType } from "#/shared/api/documents";
import { useBackNavigation } from "#/shared/hooks/useBackNavigation";
import type { LegalReturnSearch } from "../model/legal-return-search";
import { LegalDocumentBody } from "./DocumentBodies";
import { content, header, page } from "./legal-document.css.ts";

export const DOCUMENT_TYPE_TITLE: Record<DocumentType, () => string> = {
  NOTICE: () => m.settings_notice(),
  TERMS: () => m.settings_terms(),
  PRIVACY: () => m.settings_privacy(),
};

interface LegalDocumentPageProps {
  documentType: DocumentType;
  returnSearch?: LegalReturnSearch;
}

export function LegalDocumentPage({
  documentType,
  returnSearch,
}: LegalDocumentPageProps) {
  // 1. Hooks
  const navigate = useNavigate();
  const router = useRouter();
  const goBack = useBackNavigation("/settings");

  // 3. Event handlers
  const handleBack = () => {
    // 신고 작성 중에 열었어도 되돌아갈 기록이 있으면 그 자리를 되감는다. 지정
    // 이동으로 덮으면 약관 기록이 사라지고 신고 기록이 새로 쌓여, 오갈수록
    // 뒤로가기를 더 눌러야 한다. 기록이 없을 때만 단계를 지정해 되돌린다.
    if (returnSearch?.returnTo && !router.history.canGoBack()) {
      navigate({
        to: returnSearch.returnTo,
        ...(returnSearch.step === 2 ? { search: { step: 2 } } : {}),
        replace: true,
      });
      return;
    }

    goBack();
  };

  // 6. JSX return
  return (
    <div className={page}>
      <Header
        className={header}
        leading="back"
        titleType="text"
        title={DOCUMENT_TYPE_TITLE[documentType]()}
        onBack={handleBack}
      />

      <main className={content}>
        <LegalDocumentBody documentType={documentType} />
      </main>
    </div>
  );
}
