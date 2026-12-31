import {
  Button,
  Disclosure,
  DisclosureGroup,
  DisclosurePanel,
} from "react-aria-components";
import {
  faqAnswer,
  faqAnswerClip,
  faqAnswerInner,
  faqHeading,
  faqItem,
  faqList,
  faqPlusIcon,
  faqQuestion,
  faqTrigger,
} from "./service-guide.css.ts";

export interface ServiceGuideFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ServiceGuideFaqProps {
  items: ServiceGuideFaqItem[];
}

export function ServiceGuideFaq({ items }: ServiceGuideFaqProps) {
  return (
    <DisclosureGroup className={faqList}>
      {items.map((item) => (
        <Disclosure key={item.id} id={item.id} className={faqItem}>
          <h3 className={faqHeading}>
            <Button slot="trigger" className={faqTrigger}>
              <span className={faqQuestion}>{item.question}</span>
              <svg
                className={faqPlusIcon}
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M10 4.5V15.5M4.5 10H15.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </Button>
          </h3>
          <DisclosurePanel className={faqAnswer}>
            <div className={faqAnswerClip}>
              <div className={faqAnswerInner}>{item.answer}</div>
            </div>
          </DisclosurePanel>
        </Disclosure>
      ))}
    </DisclosureGroup>
  );
}
