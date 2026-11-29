import { m } from "@repo/i18n";
import { Popup } from "@repo/ui/components/popup";
import type { SettingsAccount } from "#/features/settings/model/useSettingsAccount";
import { OriginalImagePreview } from "#/shared/ui/OriginalImagePreview";

/** 설정 계정 부분의 확인 팝업과 사진 원본 보기. */
export function SettingsAccountPopups({
  account,
}: {
  account: SettingsAccount;
}) {
  const { profileImage } = account;

  return (
    <>
      {account.previewImageUrl ? (
        <OriginalImagePreview
          images={[account.previewImageUrl]}
          alt={m.my_profile_image_alt()}
          closeLabel={m.my_report_detail_close()}
          onClose={account.handleCloseImagePreview}
        />
      ) : null}

      <Popup
        isOpen={account.isLogoutPopupOpen}
        onOpenChange={account.setIsLogoutPopupOpen}
        titleText={m.my_logout_confirm_title()}
        primaryAction={{
          label: m.common_yes(),
          onPress: account.handleConfirmLogout,
        }}
        secondaryAction={{
          label: m.common_no(),
          onPress: () => account.setIsLogoutPopupOpen(false),
        }}
      />

      <Popup
        isOpen={profileImage.isErrorPopupOpen}
        onOpenChange={profileImage.setIsErrorPopupOpen}
        titleText={profileImage.errorMessage}
        primaryAction={{
          label: m.common_confirm(),
          onPress: () => profileImage.setIsErrorPopupOpen(false),
        }}
      />

      <Popup
        isOpen={account.isWithdrawPopupOpen}
        onOpenChange={account.setIsWithdrawPopupOpen}
        titleText={m.settings_withdraw_title()}
        helperText={m.settings_withdraw_desc()}
        primaryAction={{
          label: m.settings_withdraw_confirm(),
          onPress: () => {
            void account.handleConfirmWithdraw();
          },
        }}
        secondaryAction={{
          label: m.settings_withdraw_cancel(),
          onPress: () => account.setIsWithdrawPopupOpen(false),
        }}
      />
    </>
  );
}
