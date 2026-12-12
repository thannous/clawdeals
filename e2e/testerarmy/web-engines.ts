import { web } from "@e2e-dev/web";

const browser = process.env.TESTERARMY_BROWSER === "webkit" ? "webkit" : "chromium";

export const desktopEngine = web({ browser, viewport: { width: 1280, height: 720 } });
export const mobileEngine = web({ browser, viewport: { width: 390, height: 844 } });
