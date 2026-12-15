const endpoint = 'https://star-journey-device-registry.inwarddrive32.chatgpt.site/v1/gm/';
const key = 'star-journey.gm.session.v1';
const welcomeKey = 'star-journey.gm.welcome.v1';
const welcomeText = '守門龍・薩樂克：恭迎厄羅多釋尼歸位。';
const pendingKey = 'star-journey.gm.pending.v1';
const styles = '20261215-R3.3';

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function gateArt(filename, description, className, width, height) {
  const image = node('img', '', className);
  image.src = new URL('../assets/runtime/pic/gm-sanctum/' + filename, import.meta.url);
  image.alt = description;
  image.width = width;
  image.height = height;
  return image;
}

function readToken() {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function clearToken() {
  try { sessionStorage.removeItem(key); } catch {}
}

async function call(path, {body, token, method = 'GET', signal} = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer '+token;
  const response = await fetch(endpoint+path, {method, headers, body:body === undefined ? undefined : JSON.stringify(body),
    credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', cache:'no-store', signal:signal || AbortSignal.timeout(15000)});
  if (!response.ok) {
    const error = new Error('管理驗證未完成。');
    error.status = response.status;
    throw error;
  }
  return response;
}

function locked(root, prompt = '請從遊戲的完整管理網址登入。') {
  root.replaceChildren(node('p','星之旅途 · 驛站管理','gm-gate-kicker'),node('h1','營運登入'),node('p',prompt));
  const back = node('a','返回遊戲','gm-gate-back');
  back.href = new URL('../',import.meta.url).href;
  root.append(back);
}

// A hash-only navigation in an already running game cannot restart the head script.
// Exchange the code here; only the server-issued, single-use challenge crosses the page navigation.
export async function handoffFromGame(code) {
  clearToken();
  try {sessionStorage.removeItem(pendingKey);} catch {return;}
  const response = await call('entry',{method:'POST',body:{code}});
  code='';
  const data = await response.json();
  if (typeof data.challenge === 'string' && data.challenge) sessionStorage.setItem(pendingKey,data.challenge);
}

export async function startEntry(root, code, destination, challenge = '') {
  clearToken();
  const cancel = new AbortController();
  let verification = '';
  const leave = () => {cancel.abort(); challenge = ''; verification=''; code = ''; root.replaceChildren();};
  window.addEventListener('pagehide', leave, {once:true});
  window.addEventListener('pageshow', event => {if(event.persisted) location.replace(destination);});
  root.replaceChildren(node('p','星之旅途 · 驛站管理','gm-gate-kicker'),node('h1','營運登入'),node('p','正在驗證管理入口…'));
  try {
    if (!challenge) {
      const pending = call('entry',{method:'POST',body:{code},signal:AbortSignal.any([cancel.signal,AbortSignal.timeout(15000)])});
      code='';
      const entry = await (await pending).json();
      if (typeof entry.challenge !== 'string' || !entry.challenge) throw new Error();
      challenge=entry.challenge;
    }
  } catch {
    if (!cancel.signal.aborted) locked(root,'無法驗證管理入口，請重新開啟完整管理網址。');
    return;
  }
  const form = node('form');
  const label = node('label','管理密碼');
  const field = node('input');
  field.type = 'password';
  field.required = true;
  field.autocomplete = 'current-password';
  label.append(field);
  const submit = node('button','登入後台','primary');
  submit.type = 'submit';
  const status = node('p','','gm-gate-status');
  const dialogue = node('p','守門龍・薩樂克：認得這枚神印。您怎麼會迷路呢？是宇宙還沒搬到您指的方向。','gm-spirit');
  status.setAttribute('role','status');
  const speaker = node('div', '', 'gm-dragon-line');
  speaker.append(gateArt('saleke-face.webp','薩樂克，戴著日月角冠的金龍','gm-dragon-face',224,224),dialogue);
  form.append(label,submit,status,speaker);
  root.replaceChildren(node('p','星之旅途 · 驛站管理','gm-gate-kicker'),node('h1','營運登入'),form);
  field.focus();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || (!challenge && !verification) || !field.value) return;
    submit.disabled = true;
    const third = Boolean(verification);
    const payload = third ? {verification,code:field.value} : {challenge,password:field.value};
    field.value='';
    try {
      const pending = call(third ? 'verify' : 'session',{method:'POST',body:payload,
        signal:AbortSignal.any([cancel.signal,AbortSignal.timeout(15000)])});
      if (third) payload.code=''; else payload.password='';
      const response=await (await pending).json();
      if (cancel.signal.aborted) return;
      if (!third && typeof response.verification === 'string' && response.verification &&
          ['fixed','totp'].includes(response.method)) {
        verification=response.verification;
        challenge='';
        label.firstChild.textContent = response.method==='fixed' ? '第三道管理碼' : '驗證器動態碼';
        field.autocomplete='one-time-code';
        field.inputMode=response.method==='totp' ? 'numeric' : 'text';
        submit.textContent='驗證並登入';
        submit.disabled=false;
        status.textContent='完成驗證後，這次登入將接手管理工作階段。';
        dialogue.textContent='守門龍・薩樂克：星庫認印。雷神想先打雷、再補公文。我已把雷聲留作證詞。';
        field.focus();
        return;
      }
      if (!third || typeof response.token !== 'string' || !response.token) {
        challenge=verification='';
        locked(root,'管理驗證流程不完整，請重新開啟完整管理網址。');
        return;
      }
      challenge=verification='';
      askCreator(root,response.token,destination);
    } catch (error) {
      if (cancel.signal.aborted) return;
      if ([401,403,410,429].includes(error.status)) {
        challenge=verification='';
        locked(root,'驗證未完成，請重新開啟完整管理網址。');
      } else {
        submit.disabled=false;
        status.textContent='登入未完成，請確認連線與瀏覽器工作階段後再試一次。';
        field.focus();
      }
    }
  });
}

function askCreator(root, token, destination) {
  const prompt=node('h1','你是這個宇宙的創造者嗎？');
  prompt.id='gm-creator-question';prompt.tabIndex=-1;
  const choices=node('div','','gm-creator-choices');
  choices.setAttribute('role','group');choices.setAttribute('aria-labelledby',prompt.id);
  const accept=node('button','是，我是創造者','primary');
  const reject=node('button','不是，離開星門','secondary');
  accept.type=reject.type='button';
  choices.append(accept,reject);
  const speaker=node('p','守門龍・薩樂克 · 創世神的坐騎','gm-gate-kicker');
  const throne = gateArt('golden-throne-panorama.webp','星空皇座全景。厄羅多釋尼坐在左側，金龍薩樂克守在右側。','gm-throne-panorama',960,540);
  root.replaceChildren(speaker,throne,prompt,choices);
  prompt.focus();
  let decided=false;
  function revokeOnLeave() {
    if (!decided) fetch(endpoint+'logout',{method:'POST',headers:{Authorization:'Bearer '+token},
      credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',keepalive:true}).catch(()=>{});
  }
  window.addEventListener('pagehide',revokeOnLeave,{once:true});
  accept.addEventListener('click',async()=>{
    if (decided) return;
    decided=true;
    try {
      sessionStorage.setItem(key,token);
      sessionStorage.setItem(welcomeKey,'yes');
      root.replaceChildren(node('h1','宇宙創世神・厄羅多釋尼'),node('p',welcomeText,'gm-spirit'));
      location.replace(destination);
    } catch {
      clearToken();
      try {await call('logout',{token,method:'POST'});} catch {}
      locked(root,'無法儲存工作階段，請確認瀏覽器允許工作階段儲存後再登入。');
    }
  });
  reject.addEventListener('click',async()=>{
    if (decided) return;
    decided=true;clearToken();
    accept.disabled=reject.disabled=true;
    try {
      await call('logout',{token,method:'POST'});
      locked(root,'已離開星門，管理工作階段已結束。守門龍・薩樂克：我懂，創世主也有不想加班的日子。');
    } catch {
      locked(root,'已離開星門；伺服器暫時未能確認登出，請由管理入口重新驗證。');
    }
  });
}

function showCreatorIdentity() {
  const region=node('section',undefined,'gm-sovereign');
  region.setAttribute('aria-label','管理者身分');
  const caption=node('div');
  const rank=node('span','彩虹銀光','gm-sovereign-rank');
  caption.append(node('small','管理者 · 最高權限者'),node('h2','宇宙創世神・厄羅多釋尼'),
    rank,node('span','宇宙創造者','gm-sovereign-role'));
  try {
    if(sessionStorage.getItem(welcomeKey)==='yes') {
      sessionStorage.removeItem(welcomeKey);
      caption.append(node('p',welcomeText,'gm-spirit'));
    }
  } catch {}
  region.append(caption);
  document.querySelector('.banner').after(region);
}

function mountPasswordChange(host, token, signedOut) {
  const trigger = node('button','更改密碼','gm-logout');
  trigger.type='button';
  const dialog=node('dialog',undefined,'gm-account-dialog');
  const heading=node('h2','更改管理密碼');
  heading.id='gm-password-title';
  dialog.setAttribute('aria-labelledby',heading.id);
  const form=node('form');
  function passwordField(text, autocomplete) {
    const label=node('label',text), input=node('input');
    input.type='password'; input.required=true; input.autocomplete=autocomplete;
    label.append(input);form.append(label);return input;
  }
  const current=passwordField('目前密碼','current-password');
  const next=passwordField('新密碼（至少 6 個字元）','new-password');
  const confirm=passwordField('確認新密碼','new-password');
  const status=node('p','','gm-account-status');
  status.setAttribute('role','status');
  const actions=node('div',undefined,'gm-account-actions');
  const cancel=node('button','取消','secondary'), apply=node('button','儲存新密碼','primary');
  cancel.type='button'; apply.type='submit';
  cancel.addEventListener('click',()=>dialog.close());
  actions.append(cancel,apply);form.append(status,actions);
  dialog.append(heading,form);document.body.append(dialog);host.append(trigger);
  trigger.addEventListener('click',()=>{dialog.showModal();current.focus();});
  dialog.addEventListener('close',()=>{form.reset();status.textContent='';});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (apply.disabled) return;
    if (Array.from(next.value).length<6 || next.value!==confirm.value) {
      status.textContent=next.value!==confirm.value ? '兩次輸入的新密碼必須相同。' : '新密碼至少需要 6 個字元。';
      return;
    }
    apply.disabled=true;
    const payload={current_password:current.value,new_password:next.value};
    form.reset();
    try {
      const pending=call('password',{token,method:'POST',body:payload});
      payload.current_password=payload.new_password='';
      await pending;
      signedOut('密碼已更新。請由完整管理網址重新登入。');
    } catch {
      status.textContent='未能更改密碼，請重新確認目前密碼與連線。';
    } finally {apply.disabled=false;}
  });
}

function guardOperations(verify, signal) {
  const approved = new WeakSet(), checking = new WeakSet();
  async function guard(event) {
    const trigger=event.type==='submit' ? event.target : event.target.closest('button,a[href]');
    if (!trigger || trigger.hasAttribute('data-gm-exit') || approved.has(trigger)) return;
    event.preventDefault();event.stopImmediatePropagation();
    if (checking.has(trigger)) return;
    checking.add(trigger);
    try {
      if (!await verify() || !trigger.isConnected || signal.aborted) return;
      const form=event.type==='click' && trigger.type==='submit' ? trigger.form : null;
      approved.add(trigger);
      if (form) approved.add(form);
      try {
        if (event.type==='submit') trigger.requestSubmit(event.submitter || undefined);
        else trigger.click();
      } finally {
        approved.delete(trigger);
        if (form) approved.delete(form);
      }
    } finally {checking.delete(trigger);}
  }
  for (const kind of ['click','submit']) document.addEventListener(kind,guard,{capture:true,signal});
}

export async function mountPanel() {
  // Ignore and remove fragments supplied directly to a backend URL.
  if (location.hash) history.replaceState(null,'',location.pathname+location.search);
  const view = document.documentElement.dataset.gmView;
  if (!['dashboard','dispatch'].includes(view)) return;
  const token = readToken();
  const gate = document.querySelector('#gm-gate');
  let pending;
  try {
    pending=sessionStorage.getItem(pendingKey);
    sessionStorage.removeItem(pendingKey);
  } catch {}
  if (pending) return startEntry(gate,'',location.href,pending);
  if (!token) {locked(gate);return;}
  const cancel = new AbortController();
  let hidden=false, timer, checking;
  const peers = typeof BroadcastChannel === 'function' ? new BroadcastChannel('star-journey.gm.logout') : null;
  if (peers) peers.onmessage = () => {void verify();};
  function blank(prompt) {
    if (hidden) return;
    hidden=true;clearInterval(timer);peers?.close();cancel.abort();
    document.body.className='sj-treasury sj-gate';
    document.body.replaceChildren(gate);
    locked(gate,prompt);
  }
  function signedOut(prompt) {
    clearToken();peers?.postMessage('check');blank(prompt);
  }
  async function verify() {
    if (hidden) return false;
    if (checking) return checking;
    checking=(async()=>{
      try {
        const data=await (await call('status',{token,signal:AbortSignal.any([cancel.signal,AbortSignal.timeout(10000)])})).json();
        if (data.active!==true) throw new Error();
        return !hidden;
      } catch(error) {
        if (!hidden && [401,403].includes(error.status)) {
          clearToken();blank('已由另一個登入接手，請重新登入。');
        } else if (!hidden) {
          blank('無法確認管理工作階段，請重新載入後再試。');
        }
        return false;
      }
    })().finally(()=>{checking=null;});
    return checking;
  }
  window.addEventListener('pagehide',()=>blank(),{once:true});
  window.addEventListener('pageshow', event => {if (event.persisted) location.reload();});
  try {
    const response=await call('panel?view='+view,{token,signal:AbortSignal.any([cancel.signal,AbortSignal.timeout(15000)])});
    if (!response.headers.get('Content-Type')?.includes('text/html')) throw new Error();
    // Only the authenticated service provides the markup. Its scripts are never executed.
    const parsed=new DOMParser().parseFromString(await response.text(),'text/html');
    if (!parsed.querySelector(view==='dashboard' ? '#dispatch-form' : '#grants')) throw new Error();
    for (const element of parsed.querySelectorAll('script,base,iframe,object,embed')) element.remove();
    if (hidden) return;
    if (view==='dashboard') {
      parsed.querySelector('#mode-tag')?.remove();
      const amountHint=parsed.querySelector('#amount-hint');
      if(amountHint)amountHint.textContent='這一頁不會派石；星石額度以「GitHub 正式派發」頁面為準。';
      const select=parsed.querySelector('#single-player');
      if(select){
        const empty=parsed.createElement('option');empty.value='';empty.textContent='目前沒有玩家可選';
        select.replaceChildren(empty);select.disabled=true;
      }
      parsed.querySelector('#player-list')?.replaceChildren();
      const submit=parsed.querySelector('#dispatch-form [type=submit]');
      if(submit)submit.disabled=true;
    }
    document.body.className='sj-treasury';
    document.body.replaceChildren(...parsed.body.childNodes);
    showCreatorIdentity();
    const actions=document.querySelector('.env-tools') || document.querySelector('.mast-inner');
    mountPasswordChange(actions, token, signedOut);
    const logout = node('button','登出','gm-logout');
    logout.type='button';logout.dataset.gmExit='';
    actions.append(logout);
    logout.addEventListener('click', async () => {
      clearToken();blank();
      try {await call('logout',{token,method:'POST'});} catch {}
      const notify=typeof BroadcastChannel==='function' ? new BroadcastChannel('star-journey.gm.logout') : null;
      notify?.postMessage('check');notify?.close();
    });
    guardOperations(verify,cancel.signal);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void verify();},{signal:cancel.signal});
    window.addEventListener('focus',()=>{if(!document.hidden)void verify();},{signal:cancel.signal});
    timer=setInterval(()=>{if(!document.hidden)void verify();},8000);
    const {mountDeviceRegistry}=await import('./device-registry.js?v=20261215-device-registry1');
    if(hidden)return;
    const registryHost=document.querySelector('main.shell');
    mountDeviceRegistry({host:registryHost,signal:cancel.signal,dispatch:document.querySelector('#uids'),
      request:async path=>{
        try{return await (await call(path,{token,signal:AbortSignal.any([cancel.signal,AbortSignal.timeout(12000)])})).json();}
        catch(error){if(!hidden&&error.status===401)signedOut('管理工作階段已結束，請重新登入。');throw error;}
      }});
    if (view==='dashboard') {
      const {addMemoryArchiveLookup} = await import('./admin.js?v=20261215-GM36-empty-players1');
      if (hidden) return;
      addMemoryArchiveLookup(async (uid,offset,signal) => {
        try {
          const path = 'memory-archives?' + new URLSearchParams({public_uid:uid,offset});
          return await (await call(path,{token,signal})).json();
        } catch (error) {
          if (!hidden && error.status===401) signedOut('管理工作階段已結束，請重新登入。');
          throw error;
        }
      },cancel.signal);
    } else {
      await import('./github-grants.js?v=20261215-grant50k1');
    }
  } catch (error) {
    if (hidden) return;
    if ([401,403].includes(error.status)) clearToken();
    blank();
  }
}
