import { ServiceGuideChecklist } from "./ServiceGuideChecklist";
import type { ServiceGuideFaqItem } from "./ServiceGuideFaq";
import { ServiceGuideFaq } from "./ServiceGuideFaq";
import { ServiceGuideNotice } from "./ServiceGuideNotice";
import type { ServiceGuideStep } from "./ServiceGuideSteps";
import { ServiceGuideSteps } from "./ServiceGuideSteps";
import {
  content,
  intro,
  introDescription,
  introTitle,
  section,
  sectionTitle,
} from "./service-guide.css.ts";

export interface ServiceGuideContentProps {
  introTitle: string;
  introDescription: string;
  steps: ServiceGuideStep[];
  checklistTitle: string;
  checklistItems: string[];
  faqTitle: string;
  faqItems: ServiceGuideFaqItem[];
  notice: string;
  /** 바깥 여백을 부르는 쪽에서 바꿀 때 (데스크톱 설정 모달) */
  className?: string;
}

export function ServiceGuideContent({
  introTitle: title,
  introDescription: description,
  steps,
  checklistTitle,
  checklistItems,
  faqTitle,
  faqItems,
  notice,
  className,
}: ServiceGuideContentProps) {
  return (
    <div className={className ? `${content} ${className}` : content}>
      <section className={section}>
        <div className={intro}>
          <h1 className={introTitle}>{title}</h1>
          <p className={introDescription}>{description}</p>
        </div>
        <ServiceGuideSteps steps={steps} />
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>{checklistTitle}</h2>
        <ServiceGuideChecklist items={checklistItems} />
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>{faqTitle}</h2>
        <ServiceGuideFaq items={faqItems} />
      </section>

      <ServiceGuideNotice>{notice}</ServiceGuideNotice>
    </div>
  );
}
