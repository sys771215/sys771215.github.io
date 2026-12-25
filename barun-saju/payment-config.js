/* ==========================================================================
   바른사주 — 결제 설정 · 포트원(PortOne) V2 래퍼
   --------------------------------------------------------------------------
   · 이 파일에는 "공개해도 되는 값"만 들어갑니다. (스토어 ID · 채널 키)
   · 비밀 키(PORTONE_API_SECRET 등)는 절대 여기 넣지 마세요.
     → Cloudflare Worker의 secret(env)에만 저장합니다. (worker/wrangler.toml 참고)

   ▶ 지금은 테스트 모드입니다 (mode: 'TEST')
     - 결제 화면이 실제로 돈을 받지 않는 연습 결제로 동작합니다.
     - 화면에 '결제 테스트 모드'라고 분명히 표시됩니다.

   ▶ 실결제로 바꾸는 순서 (자세한 것: worker/DEPLOY_GUIDE.md)
     1) 포트원 콘솔 → 스토어 ID, 채널 키(카카오페이·토스페이·카드) 복사
     2) 아래 [실결제 시 입력] 자리에 붙여넣기
     3) mode: 'PORTONE_V2' 로 변경
     4) apiBase 에 배포한 Worker 주소 입력 (예: https://barun-saju-pay.xxxx.workers.dev)
   ========================================================================== */
window.BARUN_PAY_CONFIG = {
  mode: 'TEST',                       // 'TEST' → 연습 결제 | 'PORTONE_V2' → 실제 결제

  storeId: '',                        // [실결제 시 입력] 포트원 V2 스토어 ID (예: store-xxxxxxxx-xxxx-...)
  apiBase: '',                        // [실결제 시 입력] 결제 검증 Worker 주소 (끝에 / 없이)

  channels: {
    kakao: { channelKey: '', payMethod: 'EASY_PAY', easyPayProvider: 'KAKAO_PAY' },  // [실결제 시 입력]
    toss:  { channelKey: '', payMethod: 'EASY_PAY', easyPayProvider: 'TOSS_PAY' },   // [실결제 시 입력]
    card:  { channelKey: '', payMethod: 'CARD' }                                     // [실결제 시 입력]
  },

  orderPrefix: 'barun',               // 결제번호 앞자리 → barun-p9900-xxxx (Worker가 상품명을 이 번호로 확인)
  orderNamePrefix: '바른사주',
  sdkUrl: 'https://cdn.portone.io/v2/browser-sdk.js',
  forceTest: false                    // true면 실결제 설정이어도 연습 결제로 (주소에 ?pay=test 를 붙여도 테스트)
};

(function () {
  'use strict';
  var CFG = window.BARUN_PAY_CONFIG || {};
  var SDK_URL = CFG.sdkUrl || 'https://cdn.portone.io/v2/browser-sdk.js';
  var sdkPromise = null;

  function makeErr(message, code) {
    var e = new Error(message);
    e.userMessage = message;
    e.code = code || '';
    return e;
  }

  function isLive() {
    if (CFG.forceTest) return false;
    try { if (/[?&]pay=test\b/.test(window.location.search)) return false; } catch (e) {}
    if (CFG.mode !== 'PORTONE_V2') return false;
    if (!CFG.storeId || !CFG.apiBase) return false;
    return true;
  }

  function channelFor(method) {
    var ch = (CFG.channels || {})[method];
    return ch && ch.channelKey ? ch : null;
  }

  function customerId() {
    var k = 'barun_customer_id', v = null;
    try { v = window.localStorage.getItem(k); } catch (e) {}
    if (!v) {
      v = 'cust-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      try { window.localStorage.setItem(k, v); } catch (e2) {}
    }
    return v;
  }

  function makePaymentId(planId) {
    var pre = CFG.orderPrefix || 'barun';
    return pre + '-' + planId + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function loadSdk() {
    if (window.PortOne && typeof window.PortOne.requestPayment === 'function') return Promise.resolve(window.PortOne);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = SDK_URL;
      s.async = true;
      s.onload = function () {
        if (window.PortOne && typeof window.PortOne.requestPayment === 'function') resolve(window.PortOne);
        else { sdkPromise = null; reject(makeErr('결제 모듈을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', 'SDK_NOT_READY')); }
      };
      s.onerror = function () {
        sdkPromise = null;
        reject(makeErr('결제 모듈을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', 'SDK_LOAD_FAIL'));
      };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  /* 결제 승인 확인 — Worker(/api/verify-payment)가 포트원에 결제 상태·금액을 다시 물어본 뒤 발급한 열람 토큰 */
  function verifyPayment(paymentId, planId, amount) {
    var base = String(CFG.apiBase || '').replace(/\/+$/, '');
    return fetch(base + '/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentId: paymentId, planId: planId, amount: amount })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data || !data.ok) {
          var why = (data && data.message) ? data.message : '결제 확인에 실패했습니다. 결제가 완료됐다면 고객센터로 문의해 주세요.';
          throw makeErr(why, (data && data.code) || ('HTTP_' + res.status));
        }
        return data;
      });
    }, function () {
      throw makeErr('결제 확인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'NETWORK');
    });
  }

  /* 결제 요청
     opts = { planId, planName, amount, method: 'kakao' | 'toss' | 'card' }
     → Promise<{ ok, planId, paymentId, amount, method, unlockToken?, test? }> */
  function requestPayment(opts) {
    var method = opts.method || 'card';
    if (!isLive()) {
      /* 테스트 모드 — 돈이 나가지 않는 연습 결제. 서버 확인 없이 바로 성공. */
      return Promise.resolve({
        ok: true, test: true,
        planId: opts.planId, amount: Number(opts.amount), method: method,
        paymentId: 'TEST-' + opts.planId + '-' + Date.now().toString(36),
        paidAt: new Date().toISOString()
      });
    }
    var ch = channelFor(method);
    if (!ch) return Promise.reject(makeErr('이 결제 수단은 아직 준비 중입니다. 다른 결제 수단을 골라 주세요.', 'NO_CHANNEL'));

    var paymentId = makePaymentId(opts.planId);
    var req = {
      storeId: CFG.storeId,
      channelKey: ch.channelKey,
      paymentId: paymentId,
      orderName: (CFG.orderNamePrefix || '바른사주') + ' · ' + (opts.planName || opts.planId),
      totalAmount: { currency: 'KRW', amount: Number(opts.amount) },
      payMethod: ch.payMethod,
      customer: { customerId: customerId() },
      customData: { planId: opts.planId },
      redirectUrl: window.location.origin + window.location.pathname
    };
    if (ch.payMethod === 'EASY_PAY') req.easyPay = { easyPayProvider: ch.easyPayProvider };

    /* 모바일에서 결제창을 다녀오는 경우를 대비해 주문 정보를 잠시 적어 둡니다 */
    try {
      window.sessionStorage.setItem('barun_pending_pay', JSON.stringify({
        planId: opts.planId, amount: Number(opts.amount), paymentId: paymentId, method: method, ts: Date.now()
      }));
    } catch (e) {}

    return loadSdk().then(function (PortOne) {
      return PortOne.requestPayment(req);
    }).then(function (resp) {
      if (!resp) throw makeErr('결제 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.', 'NO_RESPONSE');
      if (resp.code) {
        var userMsg = '결제가 완료되지 않았습니다.';
        if (resp.code === 'PAYMENT_CANCEL' || resp.code === 'USER_CANCEL' || /cancel/i.test(resp.code)) userMsg = '결제를 취소하셨습니다.';
        else if (resp.message) userMsg = '결제가 완료되지 않았습니다. (' + resp.message + ')';
        throw makeErr(userMsg, resp.code);
      }
      var pid = resp.paymentId || paymentId;
      return verifyPayment(pid, opts.planId, Number(opts.amount)).then(function (v) {
        v.method = method;
        v.test = false;
        try { window.sessionStorage.removeItem('barun_pending_pay'); } catch (e4) {}
        return v;
      });
    });
  }

  /* 결제창(리디렉션)을 다녀온 뒤 주소(?paymentId=…)에 남은 결과를 확인합니다.
     ui.js가 페이지 시작 때 호출 — 돌아온 결제가 없으면 null을 돌려줍니다. */
  function consumeReturn() {
    var search = '';
    try { search = window.location.search || ''; } catch (e) {}
    if (search.indexOf('paymentId=') === -1) return Promise.resolve(null);

    var params = new URLSearchParams(search);
    var pid = params.get('paymentId');
    var code = params.get('code');
    var message = params.get('message');

    var pending = null;
    try { pending = JSON.parse(window.sessionStorage.getItem('barun_pending_pay') || 'null'); } catch (e2) {}

    /* 주소에 남은 결제 관련 파라미터를 지워 새로고침 때 다시 처리되지 않게 합니다 */
    try {
      var keep = window.location.hash || '';
      window.history.replaceState(null, '', window.location.pathname + keep);
    } catch (e3) {}

    if (!pending || !pending.planId) return Promise.resolve(null);
    try { window.sessionStorage.removeItem('barun_pending_pay'); } catch (e4) {}

    if (code && code !== '0000' && code !== '0') {
      return Promise.resolve({ ok: false, planId: pending.planId, error: '결제가 완료되지 않았습니다.' + (message ? ' (' + message + ')' : '') });
    }
    return verifyPayment(pid || pending.paymentId, pending.planId, pending.amount).then(function (v) {
      v.method = pending.method;
      v.test = false;
      return v;
    }).catch(function (err) {
      return { ok: false, planId: pending.planId, error: (err && err.userMessage) ? err.userMessage : '결제 확인에 실패했습니다.' };
    });
  }

  window.BarunPay = {
    getConfig: function () { return CFG; },
    isLive: isLive,
    channelFor: channelFor,
    customerId: customerId,
    verifyPayment: verifyPayment,
    requestPayment: requestPayment,
    consumeReturn: consumeReturn
  };
})();
