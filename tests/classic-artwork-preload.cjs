/* Compatibility suite: preserve the original-pixel contract. The studio
 * integration suite runs separately, without this test-only browser setup.
 */
const { chromium } = require("playwright");
const { OAK_PREFERENCES, STUDIO_KEY_PREFIX } = require("./oak-finish.cjs");
const preferences = {
  prefix: STUDIO_KEY_PREFIX,
  value: JSON.stringify({ ...JSON.parse(OAK_PREFERENCES), art: "classic" }),
};
function preferClassic({ prefix, value }) {
  try {
    for (const surface of ["observer", "preview"])
      localStorage.setItem(prefix + surface, value);
  } catch {
    // Some tests deliberately deny browser storage. Do not mask that behavior.
  }
}
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...args) => {
  const browser = await launch(...args);
  const newContext = browser.newContext.bind(browser);
  const newPage = browser.newPage.bind(browser);
  browser.newContext = async (...options) => {
    const context = await newContext(...options);
    await context.addInitScript(preferClassic, preferences);
    return context;
  };
  browser.newPage = async (...options) => {
    const page = await newPage(...options);
    await page.addInitScript(preferClassic, preferences);
    return page;
  };
  return browser;
};
