/* V7.5.4 optional Cloudflare Turnstile integration. Public site key only.
   Set only after creating a free Managed widget for the game's hostname.
   Configure its SECRET in Supabase Auth, never in this file. */
const RoomProtection=(()=>{
  'use strict';
  const SITE_KEY='0x4AAAAAAHE-yRvhK5_g1Mmb'; // Money Battle public Turnstile widget key.
  const configured=()=>SITE_KEY.trim().length>0;
  let scriptPromise=null,pending=null;
  const failure=()=>Object.assign(new Error('Verification not completed'),{roomError:'roomCaptchaFailed'});
  function load(){
    if(window.turnstile?.render)return Promise.resolve();
    if(scriptPromise)return scriptPromise;
    const p=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      tag.async=true;tag.defer=true;
      const timer=setTimeout(()=>{tag.remove();reject(failure())},15000);
      tag.onload=()=>{clearTimeout(timer);if(window.turnstile?.render)resolve();else{tag.remove();reject(failure())}};
      tag.onerror=()=>{clearTimeout(timer);tag.remove();reject(failure())};
      document.head.append(tag);
    });
    scriptPromise=p.catch(e=>{scriptPromise=null;throw e});
    return scriptPromise;
  }
  function challenge(){
    if(!configured())return Promise.reject(failure());
    if(pending)return pending.promise;
    const dialog=document.createElement('dialog');
    dialog.id='mb754Captcha';dialog.setAttribute('aria-labelledby','mb754CaptchaTitle');
    const title=document.createElement('h2');title.id='mb754CaptchaTitle';title.textContent=T[S.lang].roomCaptchaTitle;
    const note=document.createElement('p');note.textContent=T[S.lang].roomCaptchaNote;
    const mount=document.createElement('div');mount.id='mb754CaptchaWidget';
    const cancelBtn=document.createElement('button');cancelBtn.type='button';cancelBtn.textContent=T[S.lang].back;
    dialog.append(title,note,mount,cancelBtn);document.body.append(dialog);
    let widget=null,settled=false,timer,resolve,reject;
    const promise=new Promise((ok,no)=>{resolve=ok;reject=no});
    function finish(token){
      if(settled)return;settled=true;clearTimeout(timer);
      if(widget!==null)try{window.turnstile.remove(widget)}catch(_){}
      dialog.remove();pending=null;
      if(typeof token==='string'&&token.length>0)resolve(token);else reject(failure());
    }
    pending={promise,cancel:()=>finish(null)};
    cancelBtn.addEventListener('click',()=>finish(null));
    dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});
    try{dialog.showModal()}catch(_){dialog.setAttribute('open','')}
    timer=setTimeout(()=>finish(null),120000);
    load().then(()=>{
      if(settled)return;
      widget=window.turnstile.render(mount,{
        sitekey:SITE_KEY,theme:'dark',size:'compact',action:'money_battle_guest',
        callback:token=>finish(token),'error-callback':()=>finish(null),
        'expired-callback':()=>finish(null),'timeout-callback':()=>finish(null)
      });
      // Guard against a synchronous test provider callback.
      if(settled&&widget!==null)try{window.turnstile.remove(widget)}catch(_){}
    }).catch(()=>finish(null));
    return promise;
  }
  const cancel=()=>pending?.cancel();
  return Object.freeze({configured,challenge,cancel});
})();
