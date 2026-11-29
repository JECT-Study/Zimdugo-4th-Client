import { m } from "@repo/i18n";
import { Header } from "@repo/ui/components/layout/header";
import { createFileRoute } from "@tanstack/react-router";
import { requireAuthenticatedRoute } from "#/features/auth/sign-in/model/require-authenticated-route";
import { MyFavoritesList } from "#/features/my/ui/MyFavoritesList";
import { createNoIndexNoFollowHead } from "#/features/seo/model/robots-meta";
import { useDesktopSettingsRedirect } from "#/features/settings/desktop/model/useDesktopSettingsRedirect";
import { useBackNavigation } from "#/shared/hooks/useBackNavigation";
import { childContent, childPage, header } from "./-my.css.ts";

export const Route = createFileRoute("/my/favorites")({
  head: createNoIndexNoFollowHead,
  beforeLoad: requireAuthenticatedRoute,
  component: MyFavoritesPage,
});

function MyFavoritesPage() {
  const handleBack = useBackNavigation("/settings");
  useDesktopSettingsRedirect();

  return (
    <div className={childPage}>
      <Header
        className={header}
        leading="back"
        titleType="text"
        title={m.my_menu_favorite()}
        onBack={handleBack}
      />

      <main className={childContent}>
        <MyFavoritesList />
      </main>
    </div>
  );
}
