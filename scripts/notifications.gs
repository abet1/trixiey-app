// Optional standalone Apps Script. The project must stay private.
function installBloomTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === "dispatchBloom") ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger("dispatchBloom").timeBased().everyMinutes(15).create();
}

function dispatchBloom() {
  const props = PropertiesService.getScriptProperties();
  const origin = props.getProperty("BLOOM_ORIGIN");
  const secret = props.getProperty("SCRIPT_DISPATCH_SECRET");
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(origin) || !/^[a-f0-9]{64}$/.test(secret))
    throw new Error("Check Bloom Script Properties.");
  const now = Date.now();
  const response = UrlFetchApp.fetch(origin + "/api/v1/internal/dispatch-script", {
    method: "post", followRedirects: false, muteHttpExceptions: true,
    headers: {
      Authorization: "Bearer " + secret,
      "X-Bloom-Time": String(now),
      "X-Bloom-Request": String(Math.floor(now / 900000))
    }
  });
  if (response.getResponseCode() !== 200) throw new Error("Bloom dispatch was not confirmed.");
}
