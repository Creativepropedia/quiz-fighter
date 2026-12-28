/* Money Battle V7.5.2. Server-issued room membership + role-bound private channels.
   No game messages are written to the database. No insecure automatic fallback. */
const RoomAccess = (() => {
  'use strict';
  const VERSION='7.5.2', PREFIX='mb752:', ROLES=['p1','p2','teacher'];
  const ids={p1:'mb752_p1',p2:'mb752_p2',teacher:'mb752_teacher'};
  const times={p1:1,p2:2,teacher:3};
  const validCode=x=>typeof x==='string'&&/^[0-9A-F]{24}$/.test(x);
  const normalizeCode=x=>String(x??'').trim().replace(/[\s-]/g,'').toUpperCase();
  const enabled=()=>!!(ONLINE.SUPABASE_URL&&ONLINE.SUPABASE_KEY);
  let client=null, current=null, channels=[], statuses=new Map(), active=false, generation=0;
  let invite=null, lastError=null, bad=0, copyTimer=null;
  const baseId=S.id;
  const sideForId=id=>id===ids.p1?'L':id===ids.p2?'R':null;
  const playerId=t=>t==='L'?ids.p1:ids.p2;
  const side=()=>current?.role==='p1'?'L':current?.role==='p2'?'R':null;
  const room=()=>active?current:null;
  const connected=()=>active&&ROLES.every(r=>statuses.get(r)==='SUBSCRIBED');
  const err=(kind)=>Object.assign(new Error(kind),{roomError:kind});
  const classify=e=>{
    const x=String(e?.message||'')+' '+String(e?.code||'');
    if(/MB_ROOM_FULL/.test(x))return 'joinFull';
    if(/MB_TEACHER_FULL/.test(x))return 'roomTeacherFull';
    if(/MB_ROLE_LOCKED/.test(x))return 'roomRoleLocked';
    if(/MB_INVITE_INVALID/.test(x))return 'roomInvalid';
    if(/MB_CREATE_LIMIT/.test(x))return 'roomLimit';
    if(/anonymous.*(disabled|not allowed)|anonymous_provider_disabled/i.test(x))return 'roomAuthDisabled';
    if(/captcha/i.test(x))return 'roomCaptcha';
    if(/rate.limit|too many|over_request_rate_limit|429/i.test(x))return 'roomRate';
    if(/PGRST202|could not find the function/i.test(x))return 'roomSetup';
    return 'joinFail';
  };
  function sessionStore(){
    try{const k='mb752_storage_test';sessionStorage.setItem(k,'1');sessionStorage.removeItem(k);return sessionStorage}
    catch(_){const store=new Map();return {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}}
  }
  async function auth(){
    await loadScript(ONLINE.LIB);
    if(!client)client=window.supabase.createClient(ONLINE.SUPABASE_URL,ONLINE.SUPABASE_KEY,{
      auth:{storage:sessionStore(),storageKey:'mb752-guest-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
    });
    let {data,error}=await client.auth.getSession();
    if(error)throw err(classify(error));
    let session=data?.session;
    if(!session){
      const res=await client.auth.signInAnonymously();
      if(res.error)throw err(classify(res.error));
      session=res.data?.session;
    }
    if(!session?.access_token||!session?.user?.id)throw err('joinFail');
    await client.realtime.setAuth(session.access_token);
    return client;
  }
  const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
  function checkMembership(v,watch,create){
    if(!v||v.version!==VERSION||!uuid(v.room_id)||!ROLES.includes(v.role)||!Number.isFinite(Date.parse(v.expires_at))||Date.parse(v.expires_at)<=Date.now())throw err('roomSetup');
    if(watch!== (v.role==='teacher') || create&&(v.role!=='p1'||!validCode(v.player_code)||!validCode(v.teacher_code)))throw err('roomSetup');
  }
  // Source role comes from the authenticated private topic, never from payload.
  // A shared read-only teacher identity permits several viewers without turning
  // teacher messages into player actions, or exposing real Auth UUIDs.
  function incoming(role,m){
    if(!SecurityGuard.record(m)||!ROLES.includes(role)){bad++;return null}
    if(role==='teacher'){
      if(m.t==='ask')return {t:'ask',id:ids.teacher};
      if(m.t==='hello'&&m.mv===Match.VERSION&&m.qv===QuestionEngine.VERSION){
        return {t:'hello',id:ids.teacher,name:'Teacher',ts:3,c:0,ready:false,f:false,spec:true,qv:QuestionEngine.VERSION,mv:Match.VERSION,streak:0,mid:null,ra:0,rr:false,ack:0};
      }
      // A spectator leaving must not announce that all other spectators left.
      if(m.t!=='leave')bad++;
      return null;
    }
    if(!['hello','leave','go','res','pause','resume','over','roundStart','roundReady','sync'].includes(m.t)){bad++;return null}
    if(role==='p2'&&['go','over','roundStart'].includes(m.t)||role==='p1'&&m.t==='roundReady'){bad++;return null}
    const expected=sideForId(ids[role]);
    if(['res','sync'].includes(m.t)&&m.s!==expected){bad++;return null}
    const v={...m,id:ids[role]};
    if(m.t==='hello'){v.spec=false;v.ts=times[role]}
    return v;
  }
  function rememberInvite(v){
    if(v.role!=='p1')return null;
    const key='mb752-invites:'+v.room_id;
    if(validCode(v.player_code)&&validCode(v.teacher_code)){
      const value={player:v.player_code,teacher:v.teacher_code};
      try{sessionStorage.setItem(key,JSON.stringify(value))}catch(_){}
      return value;
    }
    try{const value=JSON.parse(sessionStorage.getItem(key));if(validCode(value?.player)&&validCode(value?.teacher))return value}catch(_){}
    return null;
  }
  async function open({code,watch,create,onMsg}){
    if(active||current)throw err('joinFail');
    const g=++generation;
    try{
      const sb=await auth();
      if(g!==generation)throw err('joinFail');
      const result=await (create?sb.rpc('mb752_create_room'):sb.rpc('mb752_join_room',{code,watch}));
      if(result.error)throw err(classify(result.error));
      if(g!==generation)throw err('joinFail');
      const v=result.data;checkMembership(v,watch,create);
      current=Object.freeze({role:v.role,roomId:v.room_id,expiresAt:v.expires_at,id:ids[v.role],joinedAt:times[v.role],label:v.room_id.slice(0,6).toUpperCase()});
      invite=rememberInvite(v);
      statuses=new Map();
      const pending=ROLES.map(r=>{
        const ch=sb.channel(PREFIX+v.room_id+':'+r,{config:{private:true,broadcast:{self:false}}});
        channels.push({r,ch});
        // All subscribers receive only their own room's topics. The private
        // topic is authoritative for sender role; do not trust a payload id.
        ch.on('broadcast',{event:'m'},({payload})=>{
          if(!active||generation!==g||r===v.role)return;
          const m=incoming(r,payload);if(m)onMsg(m);
        });
        return new Promise((resolve,reject)=>{
          let settled=false;
          const timeout=setTimeout(()=>{if(!settled){settled=true;reject(err('joinFail'))}},10000);
          ch.subscribe(st=>{
            if(generation!==g){clearTimeout(timeout);if(!settled){settled=true;reject(err('joinFail'))}return}
            statuses.set(r,st);
            if(st==='SUBSCRIBED'){
              if(!settled){settled=true;clearTimeout(timeout);resolve()}
              if(connected()&&S.online)queueMicrotask(()=>{if(connected()&&S.online)sendHello()});
            }else if(!settled&&['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(st)){
              settled=true;clearTimeout(timeout);reject(err('joinFail'));
            }
          });
        });
      });
      await Promise.all(pending);
      if(g!==generation)throw err('joinFail');
      active=true;lastError=null;
      const own=channels.find(x=>x.r===v.role).ch;
      return {info:{...current},send:m=>{
        if(!connected())return;
        if(v.role==='teacher'&&!['hello','ask'].includes(m.t))return;
        // Ignore rejection/no ack; V7.5.1 heartbeat/replay covers dropped answers.
        try{Promise.resolve(own.send({type:'broadcast',event:'m',payload:m})).catch(()=>{})}catch(_){}
      },close};
    }catch(e){
      const kind=e.roomError||classify(e);
      if(g===generation){lastError=kind;close()}
      throw err(kind||'joinFail');
    }
  }
  function close(){
    generation++;active=false;current=null;invite=null;statuses.clear();
    const old=channels;channels=[];
    for(const {ch} of old)try{Promise.resolve(client?.removeChannel(ch)).catch(()=>{})}catch(_){}
    hideInvite();
    for(const id of ['#mb752PlayerCode','#mb752TeacherCode']){const el=$(id);if(el)el.value=''}
  }
  // Track only status, never codes, JWTs, user identifiers or raw payloads.
  const audit=()=>({version:VERSION,roomAuthenticated:connected(),privateChannels:connected()?3:0,role:active?current.role:null,transport:active?'supabase-private':enabled()?'not-connected':'local-test',roleRejected:bad,lastError});
  function showInvite(){
    if(!invite||!active||current.role!=='p1')return;
    const d=$('#mb752InviteDialog');
    $('#mb752PlayerCode').value=invite.player;$('#mb752TeacherCode').value=invite.teacher;
    $('#mb752CopyStatus').textContent='';
    if(!d.open)try{d.showModal()}catch(_){d.setAttribute('open','')}
  }
  function hideInvite(){
    const d=$('#mb752InviteDialog');if(d?.open)try{d.close()}catch(_){d.removeAttribute('open')}
  }
  async function copyInvite(role){
    if(!invite||current?.role!=='p1')return;
    const inp=$(role==='player'?'#mb752PlayerCode':'#mb752TeacherCode');
    let ok=false;
    try{await navigator.clipboard.writeText(inp.value);ok=true}catch(_){
      try{inp.focus();inp.select();ok=document.execCommand('copy')}catch(_){}
    }
    const n=$('#mb752CopyStatus');n.textContent=ok?T[S.lang].roomCopied:T[S.lang].roomCopyManual;
    if(copyTimer)clearTimeout(copyTimer);copyTimer=setTimeout(()=>{if(n)n.textContent=''},2500)
  }
  function refreshUI(){
    const online=enabled(), join=S.screen==='join', spec=S.spectator, busy=S.joinMsg==='joinConnecting';
    const create=$('#mb752CreateBtn'), btn=$('#mb752InviteBtn');
    if(create){create.hidden=!online||spec;create.disabled=busy}
    if(btn){const show=!!(S.screen==='select'&&active&&current.role==='p1'&&invite);btn.hidden=!show;$('#scr-select').classList.toggle('mb752-host',show)}
    if(join&&online){
      $('[for="roomIn"]').textContent=spec?T[S.lang].roomTeacherLabel:T[S.lang].roomPlayerLabel;
      $('#roomIn').placeholder=T[S.lang].roomCodePh;
      $('#joinHint').textContent=spec?T[S.lang].roomWatchHint:T[S.lang].roomSecureHint;
    }
  }
  return Object.freeze({VERSION,enabled,room,side,sideForId,playerId,connected,open,close,audit,validCode,normalizeCode,showInvite,hideInvite,copyInvite,refreshUI,baseId});
})();
