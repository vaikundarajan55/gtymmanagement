import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../lib/theme';

// Razorpay Standard Checkout inside the app.
// Phones: Razorpay's checkout.js runs in a WebView and reports back through postMessage.
// Web preview: the same script is loaded into the page.
// Callbacks: onSuccess({ razorpay_payment_id, razorpay_order_id, razorpay_signature }),
//            onFailure({ description, reason, payment_id }), onDismiss(), onError(message)

const CHECKOUT_JS = 'https://checkout.razorpay.com/v1/checkout.js';

const pageHtml = (options) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>
  html,body{margin:0;height:100%;background:#f4f7fb;font-family:-apple-system,Roboto,sans-serif}
  #msg{display:flex;height:100%;align-items:center;justify-content:center;color:#64748b;font-size:15px}
</style></head>
<body><div id="msg">Opening secure payment…</div>
<script>
  function send(d){ window.ReactNativeWebView.postMessage(JSON.stringify(d)); }
  function failLoad(){ send({ type: 'error', message: 'Could not reach Razorpay. Check your internet connection.' }); }
</script>
<script src="${CHECKOUT_JS}" onerror="failLoad()"></script>
<script>
  (function(){
    if (!window.Razorpay) return failLoad();
    var options = ${JSON.stringify(options).replace(/</g, '\\u003c')};
    var done = false;
    options.handler = function (r) { done = true; send({ type: 'success', data: r }); };
    options.modal = { ondismiss: function () { if (!done) send({ type: 'dismiss' }); }, confirm_close: true, escape: false };
    try {
      var rzp = new Razorpay(options);
      rzp.on('payment.failed', function (r) {
        done = true;
        var e = r.error || {};
        send({ type: 'failed', error: { description: e.description, reason: e.reason, payment_id: e.metadata && e.metadata.payment_id } });
      });
      rzp.open();
    } catch (err) { send({ type: 'error', message: String(err && err.message || err) }); }
  })();
</script></body></html>`;

// Android "intent://pay?...#Intent;scheme=upi;package=...;end" → "upi://pay?..."
const intentToUrl = (url) => {
  const m = /^intent:\/\/([^#]*)#Intent;(.*)end/.exec(url);
  if (!m) return null;
  const scheme = /(?:^|;)scheme=([^;]+)/.exec(m[2])?.[1];
  const fallback = /(?:^|;)S\.browser_fallback_url=([^;]+)/.exec(m[2])?.[1];
  return { url: scheme ? `${scheme}://${m[1]}` : null, fallback: fallback ? decodeURIComponent(fallback) : null };
};

// Web pages stay in the WebView; UPI and other app links open the matching app
const isWebUrl = (url) => /^(https?:|about:|data:|blob:|javascript:)/i.test(url);

export default function RazorpayCheckout({ visible, options, onSuccess, onFailure, onDismiss, onError }) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const handled = useRef(false);
  const handlers = useRef({ onSuccess, onFailure, onDismiss, onError });
  useEffect(() => { handlers.current = { onSuccess, onFailure, onDismiss, onError }; });

  useEffect(() => { if (visible) { handled.current = false; setLoading(true); } }, [visible]);

  // Report one outcome per opening
  const finish = (fn, ...args) => {
    if (handled.current) return;
    handled.current = true;
    fn?.(...args);
  };

  // ── Web preview: load checkout.js into the page ─────────────────────────
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return undefined;
    let cancelled = false;
    const load = () => new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement('script');
      s.src = CHECKOUT_JS;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
    load().then((ok) => {
      if (cancelled) return;
      const h = handlers.current;
      if (!ok) return finish(h.onError, 'Could not reach Razorpay. Check your internet connection.');
      const rzp = new window.Razorpay({
        ...options,
        handler: (r) => finish(handlers.current.onSuccess, r),
        modal: { ondismiss: () => finish(handlers.current.onDismiss), confirm_close: true },
      });
      rzp.on('payment.failed', (r) => {
        rzp.close();
        const e = r.error || {};
        finish(handlers.current.onFailure, { description: e.description, reason: e.reason, payment_id: e.metadata?.payment_id });
      });
      rzp.open();
    });
    return () => { cancelled = true; };
  }, [visible]);

  if (Platform.OS === 'web') return null;

  // ── Phones: WebView ─────────────────────────────────────────────────────
  const onMessage = (e) => {
    let msg;
    try { msg = JSON.parse(e.nativeEvent.data); } catch { return; }
    const h = handlers.current;
    if (msg.type === 'success') finish(h.onSuccess, msg.data);
    else if (msg.type === 'failed') finish(h.onFailure, msg.error || {});
    else if (msg.type === 'dismiss') finish(h.onDismiss);
    else if (msg.type === 'error') finish(h.onError, msg.message);
  };

  const openExternal = (url) => {
    let target = url;
    let fallback = null;
    if (url.startsWith('intent://')) {
      const parsed = intentToUrl(url);
      target = parsed?.url;
      fallback = parsed?.fallback;
    }
    if (!target) return false;
    Linking.openURL(target).catch(() => {
      if (fallback) Linking.openURL(fallback).catch(() => {});
      else handlers.current.onError?.('That payment app is not installed. Choose another option.', true);
    });
    return false;
  };

  const close = () => finish(handlers.current.onDismiss);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: C.border }}>
          <Ionicons name="lock-closed" size={16} color={C.emerald} />
          <Text style={{ flex: 1, fontWeight: '800', color: C.text }}>Secure payment · Razorpay</Text>
          <Pressable onPress={close} hitSlop={10} accessibilityLabel="Cancel payment"><Ionicons name="close" size={24} color={C.sub} /></Pressable>
        </View>
        {visible && (
          <WebView
            source={{ html: pageHtml(options), baseUrl: 'https://checkout.razorpay.com/' }}
            originWhitelist={['*']}
            onMessage={onMessage}
            onLoadEnd={() => setLoading(false)}
            onShouldStartLoadWithRequest={(req) => (isWebUrl(req.url) ? true : openExternal(req.url))}
            setSupportMultipleWindows={false}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            style={{ flex: 1, backgroundColor: C.bg }}
          />
        )}
        {loading && (
          <View style={{ position: 'absolute', top: insets.top + 60, left: 0, right: 0, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={C.primary} />
          </View>
        )}
        <View style={{ paddingBottom: insets.bottom }} />
      </View>
    </Modal>
  );
}
