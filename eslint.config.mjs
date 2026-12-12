import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [
      ".claude/**",
      ".e2e/**",
      ".next/**",
      ".next.bak/**",
      ".open-next/**",
      ".open-next.bak/**",
      "dist/**",
      "coverage/**",
      "test-results/**",
      "playwright-report/**",
      "maquette.jsx",
      "sdk/**/generated/**",
      "sdk/**/dist/**",
      "sdk/python/src/clawdeals_sdk_generated/**"
    ]
  },
  ...nextCoreWebVitals,
  {
    files: ["src/{ui,pages,theme}/**/*.{ts,tsx,js,jsx}"],
    ignores: ["src/pages/api/**"],
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "ImportExpression:not([source.type='Literal']):not([source.type='TemplateLiteral'][source.expressions.length=0])",
        message: "Give the bundler a static path for each lazy import. Select between import functions for runtime choices."
      }]
    }
  },
  {
    files: ["e2e/testerarmy/**/*.e2e.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: [{ name: "@playwright/test", importNames: ["test", "default"], message: "Use the TesterArmy runner for .e2e.ts journeys." }]
      }]
    }
  }
];

export default config;
