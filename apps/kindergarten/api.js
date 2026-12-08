(function () {
  'use strict';
  if (window.SitabutrAPI && typeof window.SitabutrAPI.installGasShim === 'function') {
    window.SitabutrAPI.installGasShim('kindergarten-api');
  }
})();
