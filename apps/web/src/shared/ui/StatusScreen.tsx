import { IconCaution24 } from "@repo/ui/assets/icons";
import type { ReactNode } from "react";
import * as styles from "./StatusScreen.css.ts";

interface StatusScreenProps {
  code?: string;
  title: string;
  description: string;
  role?: "alert";
  /** `primaryAction`·`secondaryAction` 클래스를 붙인 버튼이나 링크. */
  children: ReactNode;
}

/** 화면 대신 보여 주는 안내. 없는 페이지와 오류가 같은 모양을 쓴다. */
export function StatusScreen({
  code,
  title,
  description,
  role,
  children,
}: StatusScreenProps) {
  return (
    <div className={styles.root} role={role} data-status-screen="">
      <div className={styles.content}>
        <div className={styles.message}>
          <div className={styles.heading}>
            <IconCaution24 state="error" />
            {code ? <p className={styles.code}>{code}</p> : null}
          </div>
          <div className={styles.texts}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.description}>{description}</p>
          </div>
        </div>
        <div className={styles.actions}>{children}</div>
      </div>
    </div>
  );
}
