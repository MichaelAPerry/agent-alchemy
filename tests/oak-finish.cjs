/* Keep legacy browser regressions on the oak room finish.
 *
 * web/js/studio.js stores preferences under
 *   agent-office:studio:v1:<observer|preview>
 * as { art, pets, season, finish }. Alchemy is now the default, so seed the
 * original oak finish only where the test has not stored its own preferences.
 */
const STUDIO_KEY_PREFIX = "agent-office:studio:v1:";
const OAK_PREFERENCES = JSON.stringify({
  art: "studio",
  pets: [0, 1],
  season: "none",
  finish: "oak",
});

async function seedOakFinish(target) {
  await target.addInitScript(
    ({ prefix, value }) => {
      try {
        for (const surface of ["observer", "preview"]) {
          const key = prefix + surface;
          if (localStorage.getItem(key) === null)
            localStorage.setItem(key, value);
        }
      } catch {
        // Tests that deny browser storage exercise that behavior themselves.
      }
    },
    { prefix: STUDIO_KEY_PREFIX, value: OAK_PREFERENCES },
  );
}

module.exports = { OAK_PREFERENCES, STUDIO_KEY_PREFIX, seedOakFinish };
