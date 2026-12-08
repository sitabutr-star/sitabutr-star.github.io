(function () {
  'use strict';
  if (window.SitabutrAPI && typeof window.SitabutrAPI.installGasShim === 'function') {
    window.SitabutrAPI.installGasShim('welfare-shop-api');
  }
})();
