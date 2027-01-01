import { m } from "@repo/i18n";
import { Button } from "@repo/ui/components/button";
import { Skeleton } from "@repo/ui/components/feedback/skeleton";
import { vars } from "@repo/ui/vars";
import type {
  ClientDocumentResponse,
  DocumentType,
} from "#/shared/api/documents";
import { SKELETON_SURFACE_STYLE } from "#/shared/ui/skeleton-style";
import { toLegalDocument } from "../model/legal-documents";
import { useDocuments } from "../model/useDocuments";
import {
  documentBox,
  introText,
  noticeDetailImage,
  noticeImageContainer,
  noticeListItem,
  noticeListItemDate,
  noticeListItemTitle,
  paragraph,
  section,
  sectionTitle,
} from "./legal-document.css.ts";

/*
 * 문서 화면의 본문들. 머리(헤더)와 스크롤 틀은 부르는 쪽이 정한다.
 * 모바일은 페이지 헤더 아래 main 에, 데스크톱 설정 모달은 오른쪽 칸 안에 넣는다.
 */

// 로딩 자리표시자. 개수가 고정이고 순서가 바뀌지 않는다.
const LOADING_SECTION_KEYS = ["section-0", "section-1", "section-2"];
const NOTICE_LOADING_ROW_KEYS = ["notice-0", "notice-1", "notice-2"];

/**
 * 가운데 안내 문구 자리. main 의 위 여백(32px)과 합쳐 예전처럼 64px 아래에서 시작한다.
 */
const CENTERED_STATE_STYLE = { textAlign: "center", paddingTop: 32 } as const;

/** 로딩 자리. output 은 기본이 인라인이라 블록으로 펼친다. */
const LOADING_STATE_STYLE = { display: "block" } as const;

const formatAppliedAt = (dateStr: string): string => {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
};

function DocumentErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={CENTERED_STATE_STYLE}>
      <p className={introText}>{m.settings_document_error_title()}</p>
      <p className={paragraph} style={{ marginBottom: 16 }}>
        {m.settings_document_error_helper()}
      </p>
      {/* 즐겨찾기·제보 목록의 오류 화면(MyListErrorState)과 같은 버튼을 쓴다. */}
      <Button variant="filled" intent="primary" size="S" onPress={onRetry}>
        {m.settings_document_retry()}
      </Button>
    </div>
  );
}

function DocumentMessageState({ message }: { message: string }) {
  return (
    <div style={CENTERED_STATE_STYLE}>
      <p className={introText}>{message}</p>
    </div>
  );
}

function DocumentSections({
  sections,
}: {
  sections: ClientDocumentResponse["sections"];
}) {
  return (
    <article className={documentBox}>
      {sections.map((item) => (
        <section key={item.subtitle} className={section}>
          <h2 className={sectionTitle}>{item.subtitle}</h2>
          <p className={paragraph}>{item.content}</p>
        </section>
      ))}
    </article>
  );
}

// ─── 약관·개인정보처리방침 ───────────────────────────────────────

export function LegalDocumentBody({
  documentType,
}: {
  documentType: DocumentType;
}) {
  const { data, isLoading, isError, refetch } = useDocuments(documentType);
  const documents = data?.map(toLegalDocument) ?? [];

  if (isLoading) {
    return (
      <output
        aria-label={m.settings_document_loading_aria()}
        style={LOADING_STATE_STYLE}
      >
        <Skeleton
          width={200}
          height={16}
          borderRadius={6}
          style={SKELETON_SURFACE_STYLE}
        />
        <div className={documentBox} style={{ marginTop: 16 }}>
          {LOADING_SECTION_KEYS.map((sectionKey) => (
            <div key={sectionKey} className={section}>
              <Skeleton
                width={120}
                height={14}
                borderRadius={6}
                style={SKELETON_SURFACE_STYLE}
              />
              <Skeleton
                width="100%"
                height={12}
                borderRadius={6}
                style={SKELETON_SURFACE_STYLE}
              />
              <Skeleton
                width="80%"
                height={12}
                borderRadius={6}
                style={SKELETON_SURFACE_STYLE}
              />
            </div>
          ))}
        </div>
      </output>
    );
  }

  if (isError) {
    return <DocumentErrorState onRetry={() => void refetch()} />;
  }

  if (documentType === "NOTICE" && documents.length === 0) {
    return <DocumentMessageState message={m.settings_notice_empty()} />;
  }

  return (
    <>
      {documents.map((doc) => (
        <div key={doc.title}>
          <p className={introText}>{doc.title}</p>
          <DocumentSections sections={doc.sections} />
        </div>
      ))}
    </>
  );
}

// ─── 공지사항 목록 ──────────────────────────────────────────────

export function NoticeListBody({
  onSelect,
}: {
  onSelect: (doc: ClientDocumentResponse) => void;
}) {
  const { data, isLoading, isError, refetch } = useDocuments("NOTICE");

  if (isLoading) {
    return (
      <output
        aria-label={m.settings_document_loading_aria()}
        style={LOADING_STATE_STYLE}
      >
        {NOTICE_LOADING_ROW_KEYS.map((rowKey) => (
          <div
            key={rowKey}
            style={{
              padding: "16px 0",
              borderBottom: `1px solid ${vars.color.border.default}`,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <Skeleton
              width={200}
              height={14}
              borderRadius={6}
              style={SKELETON_SURFACE_STYLE}
            />
            <Skeleton
              width={80}
              height={11}
              borderRadius={4}
              style={SKELETON_SURFACE_STYLE}
            />
          </div>
        ))}
      </output>
    );
  }

  if (isError) {
    return <DocumentErrorState onRetry={() => void refetch()} />;
  }

  const notices = data ?? [];

  if (notices.length === 0) {
    return <DocumentMessageState message={m.settings_notice_empty()} />;
  }

  return (
    <>
      {notices.map((doc) => (
        <button
          key={doc.id}
          type="button"
          className={noticeListItem}
          onClick={() => onSelect(doc)}
        >
          <p className={noticeListItemTitle}>{doc.title}</p>
          <p className={noticeListItemDate}>{formatAppliedAt(doc.appliedAt)}</p>
        </button>
      ))}
    </>
  );
}

// ─── 공지사항 상세 ──────────────────────────────────────────────

function NoticeDetailBody({ doc }: { doc: ClientDocumentResponse }) {
  const images = (
    doc.imageUrls && doc.imageUrls.length > 0
      ? doc.imageUrls
      : doc.imageUrl
        ? [doc.imageUrl]
        : []
  ).filter(Boolean);

  return (
    <>
      {images.length > 0 && (
        <div className={noticeImageContainer}>
          {images.map((url, index) => (
            <img
              // 같은 이미지가 여러 번 올 수 있어 url 만으로는 키가 겹친다.
              // 목록이 재정렬되지 않으므로 index 를 함께 쓴다.
              // biome-ignore lint/suspicious/noArrayIndexKey: 위 사유
              key={`${url}-${index}`}
              src={url}
              alt={`${doc.title} - ${index + 1}`}
              className={noticeDetailImage}
            />
          ))}
        </div>
      )}

      <DocumentSections sections={doc.sections} />
    </>
  );
}

/**
 * 공지 번호만 알 때. 목록을 받아 와 그 번호를 찾는다(단건 API 가 없다).
 *
 * 번호가 없으면 조회하지 않는다. 지도 화면에 늘 붙어 있는 설정 모달도 이 훅을 쓰므로,
 * 공지 상세를 열지 않았을 때까지 공지 목록을 받아 오면 지도에 들어올 때마다 요청이 나간다.
 */
export function useNoticeById(noticeId: number | null) {
  const query = useDocuments("NOTICE", { enabled: noticeId != null });
  const doc =
    noticeId != null
      ? (query.data?.find((item) => item.id === noticeId) ?? null)
      : null;

  return { ...query, doc };
}

export function NoticeDetailByIdBody({
  noticeId,
}: {
  noticeId: number | null;
}) {
  const { doc, isLoading, isError, refetch } = useNoticeById(noticeId);

  if (isLoading) {
    return (
      <output
        aria-label={m.settings_document_loading_aria()}
        style={LOADING_STATE_STYLE}
      >
        <Skeleton
          width="100%"
          height={200}
          borderRadius={8}
          style={SKELETON_SURFACE_STYLE}
        />
        <div
          style={{
            marginTop: 24,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <Skeleton
            width={120}
            height={14}
            borderRadius={6}
            style={SKELETON_SURFACE_STYLE}
          />
          <Skeleton
            width="100%"
            height={12}
            borderRadius={6}
            style={SKELETON_SURFACE_STYLE}
          />
          <Skeleton
            width="80%"
            height={12}
            borderRadius={6}
            style={SKELETON_SURFACE_STYLE}
          />
        </div>
      </output>
    );
  }

  if (isError) {
    return <DocumentErrorState onRetry={() => void refetch()} />;
  }

  if (!doc) {
    return <DocumentMessageState message={m.settings_notice_not_found()} />;
  }

  return <NoticeDetailBody doc={doc} />;
}
