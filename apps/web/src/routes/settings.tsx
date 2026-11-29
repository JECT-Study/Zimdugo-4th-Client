import { languageTag } from "@repo/i18n";
import {
  createFileRoute,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useMapColorSchemePreference } from "#/entities/map";
import { createNoIndexNoFollowHead } from "#/features/seo/model/robots-meta";
import { useDesktopSettingsRedirect } from "#/features/settings/desktop/model/useDesktopSettingsRedirect";
import { useSettingsAccount } from "#/features/settings/model/useSettingsAccount";
import { useSettingsStyleReady } from "#/features/settings/model/useSettingsStyleReady";
import { getMapColorSchemeLabel } from "#/features/settings/ui/MapColorSchemeSettingList";
import { SettingsAccountPopups } from "#/features/settings/ui/SettingsAccountPopups";
import { SettingsPageView } from "#/features/settings/ui/SettingsPageView";
import {
  SettingsHeaderSkeleton,
  SettingsSkeleton,
  SettingsSkeletonFrame,
} from "#/features/settings/ui/SettingsRouteSkeleton";
import { useBackNavigation } from "#/shared/hooks/useBackNavigation";
import { BASE_LOCALE, stripLocalePathPrefix } from "#/shared/i18n/locales";
import {
  appLanguageLabelMap,
  normalizeLanguage,
} from "#/shared/store/language";

export const Route = createFileRoute("/settings")({
  head: createNoIndexNoFollowHead,
  component: SettingsPage,
});

export function SettingsPage() {
  // 1. Hooks
  const navigate = useNavigate();
  const { preference: mapColorSchemePreference } =
    useMapColorSchemePreference();
  const currentLanguageLabel =
    appLanguageLabelMap[normalizeLanguage(languageTag()) ?? BASE_LOCALE];
  const handleBack = useBackNavigation("/");
  const isSettingsRoot = useRouterState({
    select: (state) =>
      stripLocalePathPrefix(state.location.pathname) === "/settings",
  });
  const account = useSettingsAccount({ isProfileEnabled: isSettingsRoot });
  // 하위 화면(/settings/*)도 이 라우트 아래라 여기서 한 번에 처리한다.
  useDesktopSettingsRedirect();

  // 2. Derived values
  const { isStyleReady } = useSettingsStyleReady({ enabled: isSettingsRoot });

  // 5. Early returns
  if (!isSettingsRoot) {
    return <Outlet />;
  }

  if (!isStyleReady || !account.isProfileReady) {
    return (
      <SettingsSkeletonFrame>
        <SettingsHeaderSkeleton />
        <SettingsSkeleton showProfile isGuest={account.isGuest} />
      </SettingsSkeletonFrame>
    );
  }

  // 6. JSX return
  return (
    <>
      <SettingsPageView
        appVersion={import.meta.env.VITE_APP_VERSION || "1.0.0"}
        onBack={handleBack}
        onLanguagePress={() => navigate({ to: "/settings/language" })}
        languageValue={currentLanguageLabel}
        onThemePress={() => navigate({ to: "/settings/theme" })}
        themeValue={getMapColorSchemeLabel(mapColorSchemePreference)}
        onServiceGuidePress={() => navigate({ to: "/settings/service-guide" })}
        onNoticePress={() => navigate({ to: "/notices" })}
        onTermsPress={() => navigate({ to: "/settings/terms" })}
        onPrivacyPress={() => navigate({ to: "/settings/privacy" })}
        onWithdrawPress={
          account.isGuest
            ? undefined
            : () => account.setIsWithdrawPopupOpen(true)
        }
        profile={{
          isGuest: account.isGuest,
          email: account.email,
          providers: account.providers,
          profileImageUrl: account.profileImageUrl,
          isUpdatingProfileImage: account.profileImage.isUpdatingProfileImage,
          fileInputRef: account.profileImage.fileInputRef,
          profileImageButtonRef: account.profileImageButtonRef,
          onProfileImagePress: account.handleProfileImagePress,
          onProfileImageEditPress: account.profileImage.openFilePicker,
          onFileChange: (event) => {
            void account.profileImage.handleFileChange(event);
          },
          onFavoritesPress: () => navigate({ to: "/my/favorites" }),
          onReportsPress: () => navigate({ to: "/my/reports" }),
          onLogin: account.handleLogin,
          onLogout: () => account.setIsLogoutPopupOpen(true),
        }}
      />

      <SettingsAccountPopups account={account} />
    </>
  );
}
