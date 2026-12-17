/* Omar Center PS4: portal status and read-only visual fallback. */
(function () {
  'use strict';
  var ac;
  try { ac = window.applicationCache; } catch (_) { ac = null; }
  var status = document.getElementById('offline-status');
  var reload = document.getElementById('offline-reload');
  var pending = !!ac, running = false;
  function busy() { return !!ac && (ac.status === 2 || ac.status === 3); }
  function show(message) {
    if (status.textContent !== message) status.textContent = message;
  }
  function changed(message) {
    show(message);
    var event = document.createEvent('Event'); event.initEvent('omar-cache-change', false, false); window.dispatchEvent(event);
  }
  window.OmarOffline = {
    blocked: function () { if (ac && ac.status === 4) return true;
      if (navigator.onLine === false) return !ac || ac.status !== 1;
      return pending || busy(); },
    begin: function () { running = true; reload.hidden = true; }
  };
  reload.addEventListener('click',function(){if(!running)location.reload();});
  function ready() { pending = false; changed('تم حفظ واجهة الموقع وملفات تشغيل PS4 — جاهز للأوفلاين.'); }
  function updated() {
    pending = false;
    // Reload before running: swapCache alone cannot replace modules already loaded.
    changed('تم حفظ تحديث جديد. اضغط تحميل النسخة المحفوظة الجديدة قبل التشغيل.');
    reload.hidden = running;
  }
  function failed() {
    pending = false;
    if (ac && (ac.status === 1 || ac.status === 4)) {
      if (ac.status === 4) { updated(); return; }
      changed('النسخة المحفوظة جاهزة للأوفلاين؛ تعذّر فحص تحديث جديد.');
    } else changed('لم يكتمل الحفظ للأوفلاين. أبقِ الإنترنت متصلاً وأعد فتح الموقع حتى تظهر رسالة اكتمال الحفظ.');
  }
  // Browsers without AppCache can keep a read-only contact and release page.
  function savePublicView() {
    var unsupported = 'الحفظ دون إنترنت غير متاح في هذا المتصفح.';
    var unavailable = 'تعذّر التحقق من حفظ الواجهة. لا تعتمد على عرضها دون إنترنت.';
    var saved = 'حُفظت الواجهة والمعلومات للعرض فقط دون إنترنت.';
    if (!window.isSecureContext || !navigator.serviceWorker || !window.caches) {
      show(unsupported);
      return;
    }
    var service = navigator.serviceWorker;
    var path = '/visual-sw.js';
    var origin = window.location.origin;
    var timer = window.setTimeout(function () { show(unavailable); }, 15000);
    function finish(message) {
      window.clearTimeout(timer);
      show(message);
    }
    function ours(worker) { return worker && worker.scriptURL === origin + path; }
    function observe(registration) {
      var worker = registration.installing || registration.waiting || registration.active;
      if (!ours(worker)) { finish(unsupported); return; }
      function check() {
        if (worker.state === 'redundant') {
          finish(ours(registration.active) ? 'تعذّر تحديث الواجهة. بقيت نسخة العرض السابقة.' : unavailable);
        } else if (worker.state === 'activated') {
          finish(saved);
        } else if (worker.state === 'installed' && registration.active) {
          finish('حُفظ تحديث الواجهة للعرض. أغلق صفحات الموقع وافتحه مجدداً لرؤيته.');
        }
      }
      worker.addEventListener('statechange', check);
      check();
    }
    show('جارٍ حفظ الواجهة والمعلومات للعرض دون إنترنت…');
    service.getRegistration('/').then(function (reg) {
      if (reg && !ours(reg.installing || reg.waiting || reg.active)) {
        finish(unsupported);
        return;
      }
      return service.register(path, {scope: '/'}).then(observe);
    }).catch(function () { finish(unavailable); });
  }
  if (!ac) {
    pending = false;
    if (document.readyState === 'complete') savePublicView();
    else window.addEventListener('load', savePublicView);
    return;
  }
  ac.addEventListener('checking',function(){pending=true;changed('جارٍ فحص ملفات الموقع المحفوظة…');});
  ac.addEventListener('downloading',function(){pending=true;changed('جارٍ حفظ الواجهة وملفات التشغيل؛ لا تقطع الإنترنت…');});
  // Progress is presentation only. Completion is confirmed by a final cache event.
  ac.addEventListener('progress', function (e) {
    if (!pending || ac.status !== 3 || !(e.total > 0) || !(e.loaded >= 0)) return;
    var pct = Math.min(99, Math.floor(e.loaded / e.total * 100));
    show('حفظ الموقع للأوفلاين: ' + pct + '% — انتظر الاكتمال');
  });
  ac.addEventListener('cached',ready);
  ac.addEventListener('noupdate',ready);
  ac.addEventListener('updateready',updated);
  ac.addEventListener('error',failed);
  ac.addEventListener('obsolete',failed);
  window.addEventListener('offline', function () {
    if (ac.status === 4) return; // Preserve the pending update notice.
    if (ac.status === 1) ready();
    else changed('انقطع الاتصال؛ لم يتأكد اكتمال الحفظ بعد.');
  });
  window.addEventListener('online', function () {
    if (ac.status === 4 || busy()) return;
    if (ac.status === 1) show('عاد الاتصال. النسخة المحفوظة متاحة دون إنترنت.');
    else show('عاد الاتصال. أعد فتح الصفحة للتحقق من الحفظ.');
  });
  if (ac.status === 1) ready();
  else if (ac.status === 4) updated();
})();
