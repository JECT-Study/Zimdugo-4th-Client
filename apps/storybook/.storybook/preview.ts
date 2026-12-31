import type { Preview } from "@storybook/react-vite";
import "@repo/ui/styles/global.css";
import "@repo/ui/tokens/color/color.css";
import "@repo/ui/tokens/typography/typography.css";
import { DARK_FIRST_PAINT_COLORS } from "@repo/ui/tokens/color/color.css";
import { COLOR_SCHEME_ATTRIBUTE } from "@repo/ui/tokens/color/color-scheme";

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: "앱 테마",
      toolbar: {
        title: "테마",
        icon: "mirror",
        items: [
          { value: "light", title: "라이트" },
          { value: "dark", title: "다크" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { colorScheme: "light" },
  decorators: [
    (Story, { globals }) => {
      const isDark = globals.colorScheme === "dark";
      // 라이트는 앱과 같이 속성을 두지 않는다.
      if (isDark) {
        document.documentElement.setAttribute(COLOR_SCHEME_ATTRIBUTE, "dark");
      } else {
        document.documentElement.removeAttribute(COLOR_SCHEME_ATTRIBUTE);
      }
      document.body.style.backgroundColor = isDark
        ? DARK_FIRST_PAINT_COLORS.page
        : "";
      return Story();
    },
  ],
  parameters: {
    options: {
      storySort: {
        order: [
          "Overview",
          ["Design System", ["Tokens", "Components"]],
          [
            "Product",
            ["Guides", ["Navigation"], "Search", "Auth", "My", "Pages"],
          ],
        ],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
