(function () {
  var SUPABASE_EXAM_API = "https://gpnbwowqvbwevxcooqte.supabase.co/functions/v1/exam-api";
  var SUPABASE_PUBLISHABLE_KEY = "sb_publishable_PRnc9R-9cTfW2YE-0p1T9w_2uDlE8vc";

  function makeRunner(successCb, failureCb, userObj) {
    return new Proxy({}, {
      get: function (_target, prop) {
        if (prop === "withSuccessHandler") {
          return function (fn) { return makeRunner(fn, failureCb, userObj); };
        }
        if (prop === "withFailureHandler") {
          return function (fn) { return makeRunner(successCb, fn, userObj); };
        }
        if (prop === "withUserObject") {
          return function (obj) { return makeRunner(successCb, failureCb, obj); };
        }
        return function () {
          var args = Array.prototype.slice.call(arguments);
          fetch(SUPABASE_EXAM_API, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "apikey": SUPABASE_PUBLISHABLE_KEY
            },
            body: JSON.stringify({ action: String(prop), args: args })
          })
            .then(function (resp) {
              if (!resp.ok) {
                return resp.text().then(function (txt) {
                  throw new Error("HTTP " + resp.status + ": " + txt);
                });
              }
              return resp.json();
            })
            .then(function (data) {
              if (typeof successCb === "function") {
                successCb(data, userObj);
              }
            })
            .catch(function (err) {
              if (typeof failureCb === "function") {
                failureCb(err, userObj);
              } else if (typeof console !== "undefined" && console.error) {
                console.error("[exam-api]", prop, err);
              }
            });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  Object.defineProperty(window.google.script, "run", {
    get: function () {
      return makeRunner(null, null, undefined);
    },
    configurable: true
  });
})();
