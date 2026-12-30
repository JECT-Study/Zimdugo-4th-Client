import { m } from "@repo/i18n";
import { Link } from "@tanstack/react-router";
import { StatusScreen } from "./StatusScreen";
import { primaryAction } from "./StatusScreen.css.ts";

export function NotFoundComponent() {
  return (
    <StatusScreen
      code="404"
      title={m.not_found_title()}
      description={m.not_found_description()}
    >
      {/*
       * React 19 는 컴포넌트 안의 <meta> 를 <head> 로 올린다. 404 상태 코드만으로도
       * 색인되지 않지만, 상태 코드가 닿지 않는 클라이언트 이동 뒤의 화면에도 같은
       * 신호를 남긴다.
       */}
      <meta name="robots" content="noindex" />
      <Link to="/" className={primaryAction}>
        {m.status_screen_home()}
      </Link>
    </StatusScreen>
  );
}
