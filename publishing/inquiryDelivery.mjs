// The store and transport use the same explicit opt-in. Credentials alone
// never enable mail, including when they remain set after a configuration change.
export function inquiryEmailEnabled(env) {
  return env.ENABLE_INQUIRIES === 'true' && env.ENABLE_INQUIRY_EMAIL === 'true';
}

// This channel is separate from publication accounts. Never interpolate form
// fields in messages, addresses, or provider errors.
export function inquiryDelivery(env, request = fetch) {
  if (env.ENABLE_INQUIRIES !== 'true') return undefined;
  const { INQUIRY_EMAIL_TO: to, INQUIRY_EMAIL_FROM: from, INQUIRY_RESEND_KEY: key,
    INQUIRY_TELEGRAM_TOKEN: token, INQUIRY_TELEGRAM_CHAT_ID: chat } = env;
  const emailEnabled = inquiryEmailEnabled(env);
  const email = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
  if (!/^\d+:[\w-]+$/.test(token) || !/^[1-9]\d{0,18}$/.test(chat)) {
    throw Error('Configure a private Telegram chat before enabling intake');
  }
  if (emailEnabled && (!email.test(to) || !email.test(from) || !key?.trim())) {
    throw Error('Configure Resend before enabling inquiry email');
  }
  return async (channel, id) => {
    const mail = channel === 'email';
    if (!/^Q-[a-f0-9]{24}$/.test(id) || (channel !== 'telegram' && !(mail && emailEnabled))) throw Error('Invalid notice');
    const text = 'Новая заявка ' + id + '\nhttps://qusad-prod.com/admin/';
    const url = mail ? 'https://api.resend.com/emails' : 'https://api.telegram.org/bot' + token + '/sendMessage';
    const headers = { 'Content-Type': 'application/json' };
    if (mail) Object.assign(headers, { Authorization: 'Bearer ' + key, 'Idempotency-Key': id });
    const body = mail ? { from, to: [to], subject: 'QUSAD.prod · ' + id, text }
      : { chat_id: chat, text, protect_content: true, link_preview_options: { is_disabled: true } };
    const response = await request(url, {
      method: 'POST', redirect: 'error', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw Error('Notice rejected');
    const result = await response.json();
    if (mail ? !result.id : result.ok !== true || result.result?.chat?.type !== 'private') throw Error('Notice not confirmed');
  };
}

export function startInquiryWorker(repo, deliver, status) {
  let running, timer, stopped = false;
  async function tick() {
    try {
      const result = await repo.process(deliver);
      status.inquiries = result.failed ? 'retry' : deliver ? 'enabled' : 'disabled';
    } catch {
      status.inquiries = 'failed';
    } finally {
      if (!stopped) timer = setTimeout(run, deliver ? 30000 : 3600000).unref();
    }
  }
  function run() { running = tick(); }
  run();
  return async () => {
    stopped = true;
    clearTimeout(timer);
    await running;
  };
}
