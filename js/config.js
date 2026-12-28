/* Public Supabase settings.
 * Publishable keys are meant to be visible in the browser.
 * Never put a secret key or service_role key in this file.
 *
 * localhost and 127.0.0.1 use the TEST project.
 * joeego1-dotcom.github.io and any other host use the PROD project.
 */
(function (root) {
  var TEST = {
    environment: "test",
    supabaseUrl: "https://rzjshxlaggbxyajlvqjr.supabase.co",
    supabasePublishableKey: "sb_publishable_1jUEKV-4JHoBWSsWwaGHxQ_GjuI6XJK"
  };
  var PROD = {
    environment: "prod",
    supabaseUrl: "https://vhslsoivucidldjlkfyz.supabase.co",
    supabasePublishableKey: "sb_publishable_JhaZPH34Y43K8fXvzxIzKQ_NXooUla5"
  };

  function isTestHost(hostname) {
    return hostname === "localhost" || hostname === "127.0.0.1";
  }

  function selectConfig(hostname) {
    var source = isTestHost(hostname) ? TEST : PROD;
    return {
      environment: source.environment,
      supabaseUrl: source.supabaseUrl,
      supabasePublishableKey: source.supabasePublishableKey
    };
  }

  function showTestBadge() {
    var badge = document.getElementById("testBadge");
    if (badge && root.USCGA_CONFIG && root.USCGA_CONFIG.environment === "test") {
      badge.hidden = false;
    }
  }

  var hostname = "";
  if (root.location && root.location.hostname) {
    hostname = root.location.hostname;
  }
  root.USCGA_CONFIG = selectConfig(hostname);
  root.USCGA_CONFIG.selectConfig = selectConfig;
  root.USCGA_CONFIG.isTestHost = isTestHost;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", showTestBadge);
    } else {
      showTestBadge();
    }
  }
})(typeof window !== "undefined" ? window : global);
