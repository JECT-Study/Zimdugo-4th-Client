import { m } from "@repo/i18n";
import { Link } from "@tanstack/react-router";
import { StatusScreen } from "./StatusScreen";
import { primaryAction, secondaryAction } from "./StatusScreen.css.ts";

/**
 * 화면을 그리다 난 오류를 대신하는 안내.
 *
 * 다시 시도와 홈 이동 모두 문서를 새로 불러온다. 배포로 바뀐 스크립트를 못 받아 난
 * 오류는 지금 문서에 머무는 한 다시 그려도 풀리지 않는다.
 */
export function RouteErrorComponent() {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <StatusScreen
      role="alert"
      title={m.route_error_title()}
      description={m.route_error_description()}
    >
      <button type="button" className={primaryAction} onClick={handleRetry}>
        {m.route_error_retry()}
      </button>
      <Link to="/" reloadDocument className={secondaryAction}>
        {m.status_screen_home()}
      </Link>
    </StatusScreen>
  );
}
