(function (global) {
  "use strict";

  var cachedData = null;
  var loadingPromise = null;
  var registry = Object.create(null);

  function resolveDataUrl() {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i--) {
      var src = scripts[i].getAttribute("src") || "";
      if (src.indexOf("thai-address.js") !== -1) {
        return src.replace(/thai-address\.js(\?.*)?$/, "thai-address-data.json");
      }
    }
    return "../../shared/thai-address-data.json";
  }

  function loadData() {
    if (cachedData) return Promise.resolve(cachedData);
    if (loadingPromise) return loadingPromise;
    var url = resolveDataUrl();
    loadingPromise = fetch(url, { cache: "force-cache" })
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (json) {
        cachedData = json || {};
        return cachedData;
      })
      .catch(function (err) {
        console.warn("SitabutrThaiAddress load failed:", err);
        cachedData = {};
        return cachedData;
      });
    return loadingPromise;
  }

  function setOptions(sel, items, placeholder, currentVal) {
    if (!sel) return;
    var val = String(currentVal || "").trim();
    sel.innerHTML = "";
    var ph = document.createElement("option");
    ph.value = "";
    ph.textContent = placeholder;
    sel.appendChild(ph);
    var found = false;
    (items || []).forEach(function (item) {
      var opt = document.createElement("option");
      if (Array.isArray(item)) {
        opt.value = item[0];
        opt.textContent = item[0];
        if (item[1]) opt.setAttribute("data-zip", item[1]);
      } else {
        opt.value = item;
        opt.textContent = item;
      }
      if (val && opt.value === val) {
        opt.selected = true;
        found = true;
      }
      sel.appendChild(opt);
    });
    if (val && !found) {
      var legacy = document.createElement("option");
      legacy.value = val;
      legacy.textContent = val;
      legacy.selected = true;
      sel.appendChild(legacy);
    }
  }

  function resolveEl(elOrSel) {
    if (!elOrSel) return null;
    if (typeof elOrSel === "string") {
      return document.getElementById(elOrSel) || document.querySelector(elOrSel);
    }
    return elOrSel;
  }

  function bind(cfg) {
    if (!cfg) return null;
    var provEl = resolveEl(cfg.provinceEl);
    var distEl = resolveEl(cfg.districtEl);
    var subEl = resolveEl(cfg.subdistrictEl);
    var zipEl = resolveEl(cfg.zipEl);
    if (!provEl) return null;

    var state = {
      data: null,
      pending: null,
      provEl: provEl,
      distEl: distEl,
      subEl: subEl,
      zipEl: zipEl,
      setValues: function (vals) {
        vals = vals || {};
        if (!state.data) {
          state.pending = vals;
          return;
        }
        var pVal = String(vals.province || "").trim();
        var dVal = String(vals.district || "").trim();
        var sVal = String(vals.subdistrict || "").trim();
        var zVal = String(vals.zip || "").trim();

        var provinces = Object.keys(state.data).sort(function (a, b) {
          return a.localeCompare(b, "th");
        });
        setOptions(provEl, provinces, "-- เลือกจังหวัด --", pVal);

        var districts = (pVal && state.data[pVal]) ? Object.keys(state.data[pVal]).sort(function (a, b) {
          return a.localeCompare(b, "th");
        }) : [];
        if (distEl) setOptions(distEl, districts, "-- เลือกอำเภอ/เขต --", dVal);

        var tambons = (pVal && dVal && state.data[pVal] && state.data[pVal][dVal]) ? state.data[pVal][dVal] : [];
        if (subEl) setOptions(subEl, tambons, "-- เลือกตำบล/แขวง --", sVal);

        if (zipEl) {
          if (zVal) {
            zipEl.value = zVal;
          } else if (subEl && subEl.selectedOptions && subEl.selectedOptions[0]) {
            var dz = subEl.selectedOptions[0].getAttribute("data-zip") || "";
            if (dz) zipEl.value = dz;
          }
        }
      }
    };

    if (cfg.key) registry[cfg.key] = state;

    provEl.addEventListener("change", function () {
      if (!state.data) return;
      var pVal = provEl.value;
      var districts = (pVal && state.data[pVal]) ? Object.keys(state.data[pVal]).sort(function (a, b) {
        return a.localeCompare(b, "th");
      }) : [];
      if (distEl) setOptions(distEl, districts, "-- เลือกอำเภอ/เขต --", "");
      if (subEl) setOptions(subEl, [], "-- เลือกตำบล/แขวง --", "");
      if (zipEl) zipEl.value = "";
    });

    if (distEl) {
      distEl.addEventListener("change", function () {
        if (!state.data) return;
        var pVal = provEl.value;
        var dVal = distEl.value;
        var tambons = (pVal && dVal && state.data[pVal] && state.data[pVal][dVal]) ? state.data[pVal][dVal] : [];
        if (subEl) setOptions(subEl, tambons, "-- เลือกตำบล/แขวง --", "");
        if (zipEl) zipEl.value = "";
      });
    }

    if (subEl) {
      subEl.addEventListener("change", function () {
        if (!zipEl) return;
        var opt = subEl.selectedOptions && subEl.selectedOptions[0];
        var dz = opt ? (opt.getAttribute("data-zip") || "") : "";
        if (dz) zipEl.value = dz;
      });
    }

    loadData().then(function (data) {
      state.data = data;
      var initVals = state.pending || {
        province: provEl.value || "",
        district: distEl ? distEl.value || "" : "",
        subdistrict: subEl ? subEl.value || "" : "",
        zip: zipEl ? zipEl.value || "" : ""
      };
      state.pending = null;
      state.setValues(initVals);
    });

    return state;
  }

  global.SitabutrThaiAddress = {
    loadData: loadData,
    bind: bind,
    setValues: function (key, vals) {
      if (registry[key]) registry[key].setValues(vals);
    },
    get: function (key) {
      return registry[key] || null;
    }
  };
})(window);
