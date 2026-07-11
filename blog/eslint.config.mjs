import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // API は既存の Java バックエンド由来のため、型定義は段階的に整える。
      "@typescript-eslint/no-explicit-any": "off",
      // DB 由来の動的画像が多いため、通常の img を許可する。
      "@next/next/no-img-element": "off",
      // 初期表示同期のための state 更新は既存 UI で意図的に使っている。
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
