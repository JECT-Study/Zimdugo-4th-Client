import { m } from "@repo/i18n";
import {
  IconCircleboxCamera32,
  IconSocialProvider18,
} from "@repo/ui/assets/icons";
import { ProfileImage } from "#/entities/user/ui/profile-image/ProfileImage";
import type { SettingsAccount } from "#/features/settings/model/useSettingsAccount";
import {
  hiddenFileInput,
  profileImageButton,
  profileImageControl,
  profileImageEditButton,
  profileImageEditIcon,
  rowButton,
  settingRow,
  settingRowText,
} from "#/features/settings/ui/settings.css.ts";
import {
  profileEmail,
  profileProviders,
  profileRows,
  profileSummary,
  profileSummaryText,
} from "./DesktopSettingsModal.css.ts";

/** 데스크톱 설정 모달의 "내 정보". 사진·이메일과 로그인·로그아웃·회원탈퇴. */
export function DesktopSettingsProfilePane({
  account,
}: {
  account: SettingsAccount;
}) {
  const { isGuest, profileImage } = account;

  return (
    <>
      <section className={profileSummary} aria-label={m.my_profile_aria()}>
        <div className={profileImageControl}>
          <button
            ref={account.profileImageButtonRef}
            type="button"
            className={profileImageButton}
            aria-label={
              isGuest ? m.auth_required_login() : m.my_profile_image_alt()
            }
            onClick={account.handleProfileImagePress}
            disabled={!isGuest && !account.profileImageUrl}
          >
            <ProfileImage
              src={account.profileImageUrl ?? ""}
              size={72}
              placeholderTone={isGuest ? "guest" : "default"}
              alt={m.my_profile_image_alt()}
            />
          </button>
          {!isGuest ? (
            <button
              type="button"
              className={profileImageEditButton}
              style={{ right: -8, bottom: -8 }}
              aria-label={m.my_profile_image_change_aria()}
              onClick={profileImage.openFilePicker}
              disabled={profileImage.isUpdatingProfileImage}
            >
              <IconCircleboxCamera32 className={profileImageEditIcon} />
            </button>
          ) : null}
        </div>
        <input
          ref={profileImage.fileInputRef}
          className={hiddenFileInput}
          type="file"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          onChange={(event) => {
            void profileImage.handleFileChange(event);
          }}
        />

        <div className={profileSummaryText}>
          <span className={profileEmail}>{account.email}</span>
          {account.providers.length > 0 ? (
            <span className={profileProviders}>
              {account.providers.map((provider) => (
                <span key={provider} data-social-provider={provider}>
                  <IconSocialProvider18 provider={provider} />
                </span>
              ))}
            </span>
          ) : null}
        </div>
      </section>

      <section className={profileRows}>
        {isGuest ? (
          <AccountRow label={m.my_login()} onPress={account.handleLogin} />
        ) : (
          <>
            <AccountRow
              label={m.my_logout()}
              onPress={() => account.setIsLogoutPopupOpen(true)}
            />
            <AccountRow
              label={m.settings_withdraw()}
              onPress={() => account.setIsWithdrawPopupOpen(true)}
            />
          </>
        )}
      </section>
    </>
  );
}

function AccountRow({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      className={[rowButton, settingRow].join(" ")}
      onClick={onPress}
    >
      <span className={settingRowText}>{label}</span>
    </button>
  );
}
