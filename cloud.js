import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const endpoint = 'https://rylaamkbnewprsuvwtvf.supabase.co';
const publishable = 'sb_publishable_hzPSPKKigRmyK7tdQW0O5A_YMklsFvQ';
const api = createClient(endpoint, publishable);
let user = null;

let overseerGeneration=0;
async function overseerView(){
 const generation=++overseerGeneration;
 document.getElementById('overseerPanel')?.remove();
 if(!user)return;
 const uid=user.id;
 const {data,error}=await api.from('keeper_roles').select('role').eq('user_id',uid).maybeSingle();
 if(generation!==overseerGeneration||user?.id!==uid||error||!data)return;
 const panel=document.createElement('section');
 panel.id='overseerPanel';
 panel.style.cssText='border:1px solid #e9a34e;padding:18px;border-radius:12px;margin:16px 0;color:inherit';
 panel.innerHTML='<h2 style="color:#e9a34e">PROJECT OVERSEER</h2><p>Authorized: '+safe(data.role.replaceAll('_',' '))+'</p><button id="keeperToggle">Enter Keeper Mode</button><div id="keeperRoster" hidden></div>';
 el('cloudAuth').after(panel);
 el('keeperToggle').onclick=async()=>{
 const roster=el('keeperRoster'); roster.hidden=!roster.hidden;
 el('keeperToggle').textContent=roster.hidden?'Enter Keeper Mode':'Exit Keeper Mode';
 if(roster.hidden)return;
 roster.textContent='Loading crawler roster...';
 const {data:rows,error}=await api.from('crawlers').select('id,name,race,class_name,level,floor,hp,max_hp,stats,official_crawlers(*)').order('name');
 if(generation!==overseerGeneration)return;
 roster.replaceChildren();
 if(error){roster.textContent=error.message;return;}
 const tabs=document.createElement('div');tabs.className='keeper-tabs';tabs.setAttribute('aria-label','Keeper sections');roster.append(tabs);const workspace=document.createElement('div');workspace.className='overseer-workspace';roster.append(workspace);
 const sections={};
 for(const [key,label] of [['crawlers','Crawlers'],['arsenal','Arsenal'],['achievements','Achievements'],['jackpot','Loot boxes'],['quests','Quests'],['descent','Dungeon'],['broadcast','Broadcast'],['whisper','Whisper'],['npc','NPC contacts'],['flatline','Flatline'],['soundboard','Soundboard'],['studio','Voice Library'],['combat','Combat'],['quickdraw','Usable items'],['skills','Skills'],['catalog','Catalog browser'],['activity','Activity log']]){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.section=key;tabs.append(b);
 const section=document.createElement('div');section.className='keeper-section';section.hidden=true;workspace.append(section);sections[key]=section;
 b.onclick=()=>{for(const [k,p] of Object.entries(sections))p.hidden=k!==key;for(const t of tabs.querySelectorAll('button'))t.setAttribute('aria-pressed',String(t===b));};
 }
 tabs.querySelector('button').click();
 const search=document.createElement('input');search.placeholder='Search crawlers…';search.setAttribute('aria-label','Search crawlers');sections.crawlers.append(search);search.oninput=()=>{for(const e of sections.crawlers.querySelectorAll('.keeper-crawler'))e.hidden=!e.querySelector('summary').textContent.toLowerCase().includes(search.value.toLowerCase());};
 overseerCatalog(sections.catalog);cleanSlatePanel(sections.catalog);
 
 const heading=document.createElement('h3');heading.textContent='Registered crawlers: '+rows.length;sections.crawlers.append(heading);
 for(const c of rows){
 const o=Array.isArray(c.official_crawlers)?c.official_crawlers[0]:c.official_crawlers;
 const v=o||c;
 const card=document.createElement('form');card.className='overseer-crawler-form';card.style.cssText='border:1px solid #35505e;padding:14px;margin:12px 0;border-radius:8px';
 card.innerHTML='<h3>'+safe(c.name)+'</h3><p>'+safe(c.race)+' | '+(o?.approved?'Stats approved':'Stats pending')+'</p>';
 const fields=[['class_name','Class'],['level','Level'],['floor','Floor'],['hp','HP'],['max_hp','Max HP']];
 const stats=['Strength','Dexterity','Constitution','Intelligence','Charisma'];
 for(const [key,label] of [...fields,...stats.map(x=>[x,x])]){
 const l=document.createElement('label');l.textContent=label;
 const input=document.createElement('input');input.name=key;input.type=key==='class_name'?'text':'number';input.step=stats.includes(key)?'any':'1';input.value=(stats.includes(key)?v.stats?.[key]:v[key])??'';l.append(input);card.append(l);
 }
 const label=document.createElement('label');const check=document.createElement('input');check.type='checkbox';check.checked=!!o?.approved;label.append(check,' Approve attributes');card.append(label);
 const btn=document.createElement('button');btn.type='submit';btn.textContent='Save official state';card.append(btn);
 const status=document.createElement('p');card.append(status);
 const entry=document.createElement('details');entry.className='keeper-crawler';entry.name='keeper-crawler-roster';
 const summary=document.createElement('summary');
 summary.innerHTML='<span class="crawler-summary-name">'+safe(c.name)+'</span><span class="crawler-summary-meta">'+safe(c.race)+' · Level '+safe(v.level)+' · Floor '+safe(v.floor)+' · '+(o?.approved?'✓ Approved':'Pending approval')+'</span>';
 entry.append(summary,card);authorityInventory(entry,c);sections.crawlers.append(entry);
 entry.addEventListener('toggle',()=>{if(entry.open)for(const other of sections.crawlers.querySelectorAll('details.keeper-crawler'))if(other!==entry)other.open=false;});
 card.onsubmit=async e=>{
 e.preventDefault();if(generation!==overseerGeneration||!user)return;
 const f=new FormData(card);const payload={crawler_id:c.id,approved:check.checked,stats:{}};
 for(const [k] of fields)payload[k]=k==='class_name'?String(f.get(k)):Number(f.get(k));
 for(const k of stats)payload.stats[k]=f.get(k)===''?null:Number(f.get(k));
 if(check.checked&&stats.some(k=>payload.stats[k]===null)){status.textContent='Enter all five attributes before approval.';return;}
 if(!confirm('Save official state for '+c.name+'?'))return;
 btn.disabled=true;
 const {error}=await api.from('official_crawlers').upsert(payload,{onConflict:'crawler_id'});
 status.textContent=error?error.message:'Official state saved.';btn.disabled=false;
 if(!error)summary.querySelector('.crawler-summary-meta').textContent=c.race+' · Level '+payload.level+' · Floor '+payload.floor+' · '+(payload.approved?'✓ Approved':'Pending approval');
 };
 }
 await arsenalKeeper(sections.arsenal,rows);
 await achievementKeeper(sections.achievements,rows);
 await jackpotKeeper(sections.jackpot,rows);
 await questKeeper(sections.quests,rows);
 await descentKeeper(sections.descent,rows);
 await broadcastKeeper(sections.broadcast,rows);whisperKeeper(sections.whisper);npcKeeper(sections.npc,rows);flatlineKeeper(sections.flatline,rows);
 soundboardKeeper(sections.soundboard,rows);
 studioKeeper(sections.studio,rows); combatKeeper(sections.combat,rows);quickKeeper(sections.quickdraw,rows);skillKeeper(sections.skills,rows);
 authorityAudit(sections.activity);const log=document.createElement('button');log.textContent='View activity log';sections.activity.append(log);
 const output=document.createElement('div');sections.activity.append(output);
 log.onclick=async()=>{const {data,error}=await api.from('keeper_activity').select('changed_at,crawler_id,actor,before_state,after_state').order('id',{ascending:false}).limit(30);output.textContent=error?error.message:'';for(const entry of data||[]){const p=document.createElement('pre');p.style.whiteSpace='pre-wrap';p.textContent=entry.changed_at+' | '+(rows.find(x=>x.id===entry.crawler_id)?.name||entry.crawler_id)+' | '+entry.actor+'\n'+JSON.stringify(entry.before_state)+' → '+JSON.stringify(entry.after_state);output.append(p);}};

 };
}

const el = id => document.getElementById(id);
const message = msg => { if(el('cloudStatus')) el('cloudStatus').textContent = msg; };
const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function authView(){
  setTimeout(syncOfficial,0);
  setTimeout(overseerView,0);
  if(!el('cloudAuth')) return;
  if(user) {
    el('cloudAuth').innerHTML = '<p class="muted">Signed in: '+safe(user.email)+'</p><div class="line"><button id="uploadBtn">Upload this local character</button><button id="downloadBtn">Load my cloud character</button><button id="logoutBtn">Sign out</button></div><p class="note">Cloud saves happen only when you click Upload. Loading replaces your browser character, so export a local backup first.</p>';
    el('uploadBtn').onclick=uploadCharacter;
    el('downloadBtn').onclick=downloadCharacter;
    el('logoutBtn').onclick=()=>api.auth.signOut();
  } else {
    el('cloudAuth').innerHTML='<div class="authform"><label>Email<input id="authEmail" type="email" placeholder="crawler@example.com" autocomplete="email"></label><label>Password<input id="authPassword" type="password" autocomplete="current-password" minlength="8"></label><button id="signInBtn">Sign in</button><button id="signUpBtn">Create account</button></div><p class="note">Use a password of at least 8 characters. Supabase may send an email confirmation before sign-in works. No existing browser character is uploaded automatically.</p>';
    el('signInBtn').onclick=()=>login(false);
    el('signUpBtn').onclick=()=>login(true);
  }
}
async function login(signUp){
  const email=(el('authEmail')?.value||'').trim(), password=el('authPassword')?.value||'';
  if(!email||password.length<8){message('Enter an email and password of at least 8 characters.');return;}
  message('Contacting the cloud...');
  const {error}=signUp?await api.auth.signUp({email,password}):await api.auth.signInWithPassword({email,password});
  message(error?error.message:(signUp?'Account submitted. Confirm your email if prompted, then sign in.':'Signed in.'));
}
function asCloud(s){
  return {owner_id:user.id, name:(s.name||'Unnamed Crawler').slice(0,100), race:(s.race||'Human').slice(0,100), class_name:(s.className||'Unassigned').slice(0,100),level:Math.max(1,Number(s.level)||1),floor:Math.max(1,Number(s.floor)||1), hp:Math.max(0,Number(s.hp)||0),max_hp:Math.max(0,Number(s.maxHp)||0),stats:s.stats,notes:String(s.notes||''),inventory:s.inventory||[],abilities:s.abilities||[],achievements:s.achievements||[],roll_history:s.rolls||[],updated_at:new Date().toISOString()};
}
async function uploadCharacter(){
  if(!user)return;
  if(!confirm('Upload your current browser character to the cloud? This replaces any existing cloud character for your account.'))return;
  message('Uploading character...');
  const data=asCloud(s);
  const {error}=await api.from('crawlers').upsert(data,{onConflict:'owner_id'});
  message(error?'Upload failed: '+error.message:'Character uploaded successfully. Your browser draft is still intact.');
}
async function downloadCharacter(){
  if(!user)return;
  message('Checking cloud character...');
  const {data,error}=await api.from('crawlers').select('*,official_crawlers(*)').eq('owner_id',user.id).maybeSingle();
  if(error){message('Cloud load failed: '+error.message);return;}
  if(!data){message('No cloud character yet. Use Upload this local character first.');return;}
  if(!confirm('Replace the character in this browser with your saved cloud character? Export a local backup first if you want to keep it.'))return;
  const official=Array.isArray(data.official_crawlers)?data.official_crawlers[0]:data.official_crawlers;
  if(official)Object.assign(data,{class_name:official.class_name,level:official.level,floor:official.floor,hp:official.hp,max_hp:official.max_hp,stats:official.stats});
  s={...s,name:data.name,race:data.race,className:data.class_name,level:data.level,floor:data.floor,hp:data.hp,maxHp:data.max_hp,stats:data.stats,notes:data.notes,inventory:data.inventory,abilities:data.abilities,achievements:data.achievements,rolls:data.roll_history};
  save();render();message('Cloud character loaded into your browser.');
}
window.cloudInit=async ()=>{
  const {data,error}=await api.auth.getUser();
  user=data?.user||null;
  authView();
  if(error && !String(error.message).toLowerCase().includes('session'))message(error.message);
};
api.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;authView();});
window.cloudInit();

let syncBusy=false, lastOfficial='', syncOwner=null;
async function syncOfficial(){
 if(syncBusy)return;
 if(!user){window.officialState=null;lastOfficial='';syncOwner=null;return;}
 const uid=user.id;syncBusy=true;
 try{
 const {data,error}=await api.from('crawlers').select('id,name,race,official_crawlers(*)').eq('owner_id',uid).maybeSingle();
 if(error||user?.id!==uid)return;
 if(!data)return;
 const o=Array.isArray(data?.official_crawlers)?data.official_crawlers[0]:data?.official_crawlers;
 const fingerprint=JSON.stringify([data.name,data.race,o]);
 if(syncOwner===uid&&lastOfficial===fingerprint&&s.name===data.name&&s.race===data.race)return;
 // Avoid replacing a field while the player is typing.
 if(document.activeElement?.closest('#view')&&['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;
 syncOwner=uid;lastOfficial=fingerprint;window.officialState=o;
 Object.assign(s,{name:data.name,race:data.race});
 if(o)Object.assign(s,{className:o.class_name,level:o.level,floor:o.floor,hp:o.hp,maxHp:o.max_hp,stats:{...o.stats}});
 save();render();message('SYSTEM: Cloud character synchronized.'+(o?(o.approved?' Attributes approved.':' Attributes pending approval.') : ''));
 }finally{syncBusy=false;}
}
setInterval(syncOfficial,4000);
window.addEventListener('focus',syncOfficial);

const arsenalSlots=['Head','Chest','Hands','Legs','Feet','Neck','Main hand','Off hand','Ring 1','Ring 2'];
const arsenalRarities=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
const arsenalAttrs=['Strength','Dexterity','Constitution','Intelligence','Charisma'];
async function arsenalKeeper(roster,rows){
 const panel=document.createElement('section');roster.append(panel);
 panel.innerHTML='<h2>Dimensional Arsenal — Item creator</h2><form><label>Name<input name="name" required maxlength="120"></label><label>Description<textarea name="description"></textarea></label><label>Slot<select name="slot">'+arsenalSlots.map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Rarity<select name="rarity">'+arsenalRarities.map(x=>'<option>'+x+'</option>').join('')+'</select></label><div class="grid">'+arsenalAttrs.map(x=>'<label>'+x+' modifier<input type="number" step="any" name="'+x.toLowerCase()+'" value="0" required></label>').join('')+'</div><button>Create item</button></form><h3>Award equipment</h3><form><label>Item<select name="item"></select></label><label>Crawler<select name="crawler">'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button>Award item</button></form><p role="status"></p>';
 const [create,award]=panel.querySelectorAll('form'), status=panel.querySelector('[role=status]');
 let library=[];
 async function load(){const {data,error}=await api.from('arsenal_items').select('*').eq('archived',false).order('name');if(error){status.textContent=error.message;return;}library=data;award.elements.namedItem('item').innerHTML=data.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+' · '+safe(x.slot)+'</option>').join('');}
 create.onsubmit=async e=>{e.preventDefault();const p=Object.fromEntries(new FormData(create));for(const a of arsenalAttrs)p[a.toLowerCase()]=Number(p[a.toLowerCase()]);const {error}=await api.from('arsenal_items').insert(p);status.textContent=error?error.message:'Item created.';if(!error){create.reset();await load();}};
 award.onsubmit=async e=>{e.preventDefault();const item=library.find(x=>x.id===award.elements.namedItem('item').value);if(!item||!award.elements.namedItem('crawler').value)return;if(!confirm('Award '+item.name+'?'))return;const {error}=await api.from('arsenal_owned').insert({item_id:item.id,slot:item.slot,crawler_id:award.elements.namedItem('crawler').value});status.textContent=error?error.message:'Equipment awarded.';};
 await load();
}
let arsenalBusy=false, arsenalFingerprint='';
async function syncArsenal(){
 if(arsenalBusy)return;
 if(!user){document.getElementById('arsenalPlayer')?.remove();window.gearBonuses=null;renderSidebarGear([]);arsenalFingerprint='';return;}
 arsenalBusy=true;const uid=user.id;
 try{
 const {data:character,error}=await api.from('crawlers').select('id,official_crawlers(*)').eq('owner_id',uid).maybeSingle();
 if(error||user?.id!==uid||!character)return;
 const {data:owned,error:err}=await api.from('arsenal_owned').select('id,slot,equipped,arsenal_items(*)').eq('revoked',false).eq('crawler_id',character.id).order('id');
 if(err||user?.id!==uid)return;
 const official=Array.isArray(character.official_crawlers)?character.official_crawlers[0]:character.official_crawlers;
 const fingerprint=JSON.stringify([uid,official,owned]);
 if(fingerprint===arsenalFingerprint&&el('arsenalPlayer'))return;
 arsenalFingerprint=fingerprint;
 let panel=el('arsenalPlayer');if(!panel){panel=document.createElement('section');panel.id='arsenalPlayer';el('view').after(panel);}
 const bonuses=Object.fromEntries(arsenalAttrs.map(a=>[a,owned.filter(x=>x.equipped).reduce((n,x)=>n+Number(x.arsenal_items?.[a.toLowerCase()]||0),0)]));
 window.gearBonuses=bonuses;renderSidebarGear(owned); if(!document.activeElement?.closest('#view'))render();
 panel.innerHTML='<h2>Dimensional Arsenal</h2><p class="note">Equipped loadout</p><div class="grid">'+arsenalSlots.map(slot=>{const item=owned.find(x=>x.equipped&&x.slot===slot)?.arsenal_items;return '<div class="stat"><small>'+safe(slot)+'</small><p class="rarity-'+safe(item?.rarity||'Common')+'">'+safe(item?.name||'Empty')+'</p></div>';}).join('')+'</div><h3>Equipment storage</h3><p role="status"></p>';
 const status=panel.querySelector('[role=status]');
 for(const row of [...owned].sort((a,b)=>Number(b.equipped)-Number(a.equipped))){const item=row.arsenal_items;if(!item)continue;const card=document.createElement('div');card.className='item';card.innerHTML='<strong class="rarity-'+safe(item.rarity)+'">'+safe(item.name)+'</strong> <small>'+(row.equipped?'EQUIPPED':'STORED')+'</small><p>'+safe(item.rarity)+' · '+safe(row.slot)+'</p><p>'+safe(item.description)+'</p><p>'+arsenalAttrs.filter(a=>Number(item[a.toLowerCase()])!==0).map(a=>safe(a)+' '+(Number(item[a.toLowerCase()])>0?'+':'')+safe(item[a.toLowerCase()])).join(' / ')+'</p>';const b=document.createElement('button');b.textContent=row.equipped?'Unequip':'Equip';card.append(b);panel.append(card);b.onclick=async()=>{b.disabled=true;const {error}=await api.from('arsenal_owned').update({equipped:!row.equipped}).eq('id',row.id);if(error){status.textContent=error.code==='23505'?'Unequip the existing item in this slot first.':error.message;b.disabled=false;}else{arsenalFingerprint='';await syncArsenal();}};}
 if(!owned.length)panel.append('No equipment awarded yet.');
 }finally{arsenalBusy=false;}
}
setInterval(syncArsenal,4000);
window.addEventListener('focus',syncArsenal);

async function achievementKeeper(roster,rows){
 const panel=document.createElement('section');roster.append(panel);
 panel.innerHTML='<h2 style="color:#fbbf24">Achievement Engine</h2><form><label>Achievement name<input name="title" required maxlength="120"></label><label>System description<textarea name="description"></textarea></label><label>Optional loot box reward<select name="loot"><option value="">No loot box</option></select></label><button>Create achievement</button></form><h3>Award achievement</h3><form><label>Achievement<select name="template"></select></label><label>Recipient<select name="recipient"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button>Award achievement</button></form><p role="status"></p>';
 const [create,award]=panel.querySelectorAll('form'),status=panel.querySelector('[role=status]');
 const {data:boxes,error:boxError}=await api.from('loot_templates').select('id,name,tier,loot_pool(item_id)').eq('archived',false).order('name');
 if(boxError){status.textContent=boxError.message;create.querySelector('button').disabled=true;}else create.elements.namedItem('loot').innerHTML='<option value="">No loot box</option>'+boxes.filter(x=>x.loot_pool.length).map(x=>'<option value="'+safe(x.id)+'">'+safe(x.tier)+' · '+safe(x.name)+'</option>').join('');
 async function load(){const {data,error}=await api.from('achievement_templates').select('*').eq('archived',false).order('name');if(error){status.textContent=error.message;return;}award.elements.namedItem('template').innerHTML=data.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('');}
 create.onsubmit=async e=>{e.preventDefault();const f=new FormData(create);const b=create.querySelector('button');b.disabled=true;try{const {error}=await api.from('achievement_templates').insert({name:String(f.get('title')).trim(),description:f.get('description'),loot_template_id:f.get('loot')||null});status.textContent=error?error.message:'Achievement created.';if(!error){create.reset();await load();}}finally{b.disabled=false;}};
 award.onsubmit=async e=>{e.preventDefault();const f=new FormData(award),id=f.get('template'),recipient=f.get('recipient');if(!id||!recipient)return;const targets=recipient==='all'?rows:rows.filter(x=>x.id===recipient);if(!targets.length||!confirm('Award achievement to '+targets.length+' crawler(s)?'))return;const b=award.querySelector('button');b.disabled=true;try{const {error}=await api.from('achievement_awards').upsert(targets.map(x=>({crawler_id:x.id,template_id:id})),{onConflict:'crawler_id,template_id',ignoreDuplicates:true});status.textContent=error?error.message:'Award processed. Existing awards are not duplicated.';}finally{b.disabled=false;}};
 await load();
}
let achievementBusy=false,achievementFingerprint='';
async function syncAchievements(){
 if(achievementBusy)return;
 if(!user){el('officialAchievements')?.remove();achievementFingerprint='';noticeQueue=[];el('systemInterrupt')?.remove();return;}
 const uid=user.id;achievementBusy=true;
 try{
 const {data:character,error}=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();
 if(error||!character||user?.id!==uid)return;
 const {data, error:err}=await api.from('achievement_awards').select('id,awarded_at,achievement_templates(name,description,loot_templates(name,tier))').eq('crawler_id',character.id).order('awarded_at',{ascending:false});
 if(err||user?.id!==uid)return;
 const fingerprint=JSON.stringify([uid,data]);if(fingerprint===achievementFingerprint&&el('officialAchievements'))return;
 achievementFingerprint=fingerprint;
 queueAchievementNotices(uid,data);
 let panel=el('officialAchievements');if(!panel){panel=document.createElement('section');panel.id='officialAchievements';el('view').after(panel);}
 panel.dataset.count=data.length;panel.innerHTML='<h2 style="color:#fbbf24">Official achievements</h2><p class="note">Keeper awarded · '+data.length+' unlocked</p>'+data.map(a=>'<div class="item"><strong style="color:#fbbf24">★ '+safe(a.achievement_templates?.name)+'</strong><p>'+safe(a.achievement_templates?.description)+'</p>'+achievementReward(a)+'<small>'+safe(new Date(a.awarded_at).toLocaleString())+'</small></div>').join('')+(data.length?'':'<p>No official achievements yet.</p>');
 }finally{achievementBusy=false;}
}
setInterval(syncAchievements,4000);
window.addEventListener('focus',syncAchievements);

let noticeQueue=[], noticeOwner=null, noticeSeen=new Set();
function queueAchievementNotices(uid,awards){
 if(noticeOwner!==uid){
  noticeOwner=uid;noticeQueue=[];el('systemInterrupt')?.remove();
  try{noticeSeen=new Set(JSON.parse(localStorage.getItem('lgc-achievement-seen-'+uid)||'[]'));}catch{noticeSeen=new Set();}
 }
 const active=el('systemInterrupt')?.dataset.award;
 for(const a of [...awards].reverse())if(!noticeSeen.has(a.id)&&a.id!==active&&!noticeQueue.some(x=>x.id===a.id))noticeQueue.push(a);
 showAchievementNotice();
}
function showAchievementNotice(){
 if(!user||user.id!==noticeOwner||el('systemInterrupt')||el('questInterrupt')||el('descentInterrupt')||el('jackpotReveal')||el('broadcastInterrupt')||!noticeQueue.length)return;
 const a=noticeQueue.shift(),uid=noticeOwner;
 const dialog=document.createElement('dialog');dialog.id='systemInterrupt';dialog.dataset.award=a.id;
 dialog.setAttribute('aria-labelledby','interruptTitle');
 dialog.innerHTML='<div class="interrupt-card"><div class="interrupt-trophy" aria-hidden="true">🏆</div><p class="interrupt-kicker">INCOMING SYSTEM TRANSMISSION</p><h2 id="interruptTitle">NEW ACHIEVEMENT!</h2><h3>'+safe(a.achievement_templates?.name)+'</h3><p class="interrupt-description">'+safe(a.achievement_templates?.description)+'</p>'+achievementReward(a)+'<p class="interrupt-added">ACHIEVEMENT ADDED TO COLLECTION</p><p class="interrupt-kicker">'+(noticeQueue.length?noticeQueue.length+' more queued':'')+'</p><button autofocus>ACKNOWLEDGE</button></div>';
 document.body.append(dialog);
 const acknowledge=()=>{noticeSeen.add(a.id);try{localStorage.setItem('lgc-achievement-seen-'+uid,JSON.stringify([...noticeSeen]));}catch{}dialog.close();dialog.remove();showAchievementNotice();};
 dialog.querySelector('button').onclick=acknowledge;
 dialog.addEventListener('cancel',e=>{e.preventDefault();acknowledge();});
 dialog.showModal();window.systemVoice?.play('achievement','New achievement! '+(a.achievement_templates?.name||''));
}

async function jackpotKeeper(panel,rows){
 panel.innerHTML='<h2 style="color:#fbbf24">PROJECT JACKPOT</h2><form><label>Box name<input name="title" required maxlength="120"></label><label>Tier<select name="tier">'+['Bronze','Silver','Gold','Platinum','Legendary','Celestial'].map(t=>'<option>'+t+'</option>').join('')+'</select></label><label>Description<textarea name="description"></textarea></label><h3>Reward pool</h3><p>Add only the items you want in this box. Weights determine their relative drop chances.</p><div class="jackpot-pool"></div><button type="button" class="jackpot-add">+ Add reward</button><button>Create loot box</button></form><h3>Award unopened box</h3><form><label>Box<select name="template"></select></label><label>Recipient<select name="recipient"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button>Award box</button></form><p role="status"></p><div class="jackpot-library"></div>';
 const [create,award]=panel.querySelectorAll('form'),status=panel.querySelector('[role=status]'),pool=panel.querySelector('.jackpot-pool');
 const {data:items,error}=await api.from('arsenal_items').select('id,name,rarity').eq('archived',false).order('name');
 if(error){status.textContent=error.message;return;}
 const add=panel.querySelector('.jackpot-add');
 function inputs(){return [...pool.querySelectorAll('input')];}
 function recalc(){const fields=inputs();const total=fields.reduce((n,x)=>n+Math.max(0,Number(x.value)||0),0);for(const x of fields)x.closest('.item').querySelector('small').textContent=(total?Math.max(0,Number(x.value)||0)/total*100:0).toFixed(2)+'%';const selects=[...pool.querySelectorAll('select')];for(const s of selects)for(const o of s.options)o.disabled=!!o.value&&selects.some(other=>other!==s&&other.value===o.value);add.disabled=selects.length>=items.length;}
 add.onclick=()=>{const used=new Set([...pool.querySelectorAll('select')].map(s=>s.value));const available=items.find(x=>!used.has(x.id));if(!available)return;const row=document.createElement('div');row.className='item jackpot-reward';row.innerHTML='<label>Arsenal item<select required>'+items.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+' · '+safe(x.rarity)+'</option>').join('')+'</select></label><label>Weight<input type="number" min="1" max="1000000" step="1" required value="100"></label><small>100%</small><button type="button" class="jackpot-remove">Remove reward</button>';const select=row.querySelector('select');select.value=available.id;row.querySelector('button').onclick=()=>{row.remove();recalc();};pool.append(row);recalc();select.focus();};
 pool.oninput=recalc;pool.onchange=recalc;recalc();
 if(!items.length)pool.textContent='Create Arsenal items first.';
 async function load(){const {data,error}=await api.from('loot_templates').select('id,name,tier,description,loot_pool(weight,item_id)').eq('archived',false).order('name');if(error){status.textContent=error.message;return;}award.elements.namedItem('template').innerHTML=data.filter(x=>x.loot_pool.length).map(x=>'<option value="'+safe(x.id)+'">'+safe(x.tier)+' · '+safe(x.name)+'</option>').join('');panel.querySelector('.jackpot-library').innerHTML='<h3>Box library</h3>'+data.map(x=>{const total=x.loot_pool.reduce((n,p)=>n+p.weight,0);return '<div class="item"><strong>'+safe(x.tier)+' · '+safe(x.name)+'</strong><p>'+safe(x.description)+'</p>'+x.loot_pool.map(p=>'<p>'+safe(items.find(i=>i.id===p.item_id)?.name)+' — '+(p.weight/total*100).toFixed(2)+'%</p>').join('')+(total?'':'<p>Incomplete pool; cannot award.</p>')+'</div>';}).join('');}
 create.onsubmit=async e=>{e.preventDefault();const weights=inputs().map(x=>({item_id:x.closest('.item').querySelector('select').value,weight:Number(x.value)}));if(!weights.length){status.textContent='Choose at least one reward.';return;}const f=new FormData(create),b=create.querySelector('button');b.disabled=true;try{const {data,error}=await api.from('loot_templates').insert({name:String(f.get('title')).trim(),tier:f.get('tier'),description:f.get('description')}).select('id').single();if(error){status.textContent=error.message;return;}const {error:err}=await api.from('loot_pool').insert(weights.map(w=>({...w,template_id:data.id})));status.textContent=err?'Box saved without pool: '+err.message:'Loot box created.';if(!err){create.reset();pool.replaceChildren();recalc();}await load();}finally{b.disabled=false;}};
 award.onsubmit=async e=>{e.preventDefault();const f=new FormData(award),id=f.get('template'),recipient=f.get('recipient'),targets=recipient==='all'?rows:rows.filter(x=>x.id===recipient);if(!id||!targets.length||!confirm('Award one unopened box to '+targets.length+' crawler(s)?'))return;const b=award.querySelector('button');b.disabled=true;try{const {error}=await api.from('loot_awards').insert(targets.map(x=>({crawler_id:x.id,template_id:id})));status.textContent=error?error.message:'Loot boxes awarded.';if(!error)syncLoot();}finally{b.disabled=false;}};
 await load();
}
let lootBusy=false,lootFingerprint='';
async function syncLoot(){if(lootBusy)return;if(!user){el('officialLoot')?.remove();lootFingerprint='';return;}const uid=user.id;lootBusy=true;try{const {data:c,error}=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(error||!c||user?.id!==uid)return;const {data,error:err}=await api.from('loot_awards').select('id,awarded_at,opened_at,reward_item_id,loot_templates(name,tier,description),arsenal_items(name,rarity)').eq('crawler_id',c.id).order('awarded_at',{ascending:false});if(err||user?.id!==uid)return;const fp=JSON.stringify([uid,data]);if(fp===lootFingerprint&&el('officialLoot'))return;lootFingerprint=fp;let panel=el('officialLoot');if(!panel){panel=document.createElement('section');panel.id='officialLoot';el('view').after(panel);}panel.dataset.count=data.filter(a=>!a.opened_at).length;panel.innerHTML='<h2 style="color:#fbbf24">Loot box collection</h2><p>'+data.filter(a=>!a.opened_at).length+' unopened</p>'+renderLootEntries(data.filter(a=>!a.opened_at))+'<details class="player-archive"><summary>Opened boxes ('+data.filter(a=>a.opened_at).length+')</summary>'+renderLootEntries(data.filter(a=>a.opened_at))+'</details>';function renderLootEntries(entries){return entries.map(a=>'<div class="item loot-entry"><div class="loot-thumbnail '+(a.opened_at?'revealed':'')+'">'+jackpotChest(a.loot_templates?.tier)+'</div><strong>'+safe(a.loot_templates?.tier)+' · '+safe(a.loot_templates?.name)+'</strong><p>'+safe(a.loot_templates?.description)+'</p>'+(a.opened_at?'<p>Opened · '+safe(a.arsenal_items?.name)+'</p>':'<button data-open="'+safe(a.id)+'">Open loot box</button>')+'</div>').join('');}for(const b of panel.querySelectorAll('[data-open]'))b.onclick=()=>openJackpot(data.find(a=>a.id===b.dataset.open));}finally{lootBusy=false;}}
setInterval(syncLoot,4000);window.addEventListener('focus',syncLoot);

async function openJackpot(a){
 if(el('jackpotReveal')||!user)return;const uid=user.id;
 const d=document.createElement('dialog');d.id='jackpotReveal';d.setAttribute('aria-label','Loot box opening');
 d.innerHTML='<div class="interrupt-card"><div class="jackpot-chest">'+jackpotChest(a.loot_templates?.tier)+'</div><p class="interrupt-kicker">SYSTEM REWARD DETECTED</p><h2>'+safe(a.loot_templates?.name)+'</h2><p class="jackpot-result">Opening your reward...</p><button disabled>Acknowledge</button></div>';
 document.body.append(d);d.showModal();const b=d.querySelector('button');let busy=true;d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});d.addEventListener('close',()=>d.remove());b.onclick=()=>d.close();
 try{const {data,error}=await api.rpc('open_loot_box',{box_id:a.id});await new Promise(resolve=>setTimeout(resolve,1100));if(user?.id!==uid){d.close();return;}const out=d.querySelector('.jackpot-result');if(error){out.textContent=error.message;}else{d.querySelector('.jackpot-chest').classList.add('revealed');window.systemVoice?.play('loot-'+String(a.loot_templates?.tier||'Bronze').toLowerCase(),'Reward unlocked. '+data.name);out.innerHTML='<strong class="rarity-'+safe(data.rarity)+'">'+safe(data.rarity)+' · '+safe(data.name)+'</strong><p>'+safe(data.description)+'</p><p>Reward delivered to your Arsenal. Try not to lose it.</p>';lootFingerprint='';await syncLoot();arsenalFingerprint='';await syncArsenal();}}catch(e){d.querySelector('.jackpot-result').textContent='Opening status uncertain. Refresh your collection to check your reward.';}finally{busy=false;b.disabled=false;}
}

function achievementReward(a){const box=a.achievement_templates?.loot_templates;return box?'<p class="achievement-reward">🎁 REWARD: 1 × '+safe(box.tier)+' · '+safe(box.name)+'</p>':'';}

function jackpotChest(tier){
 const palette={Bronze:['#cd925b','#70401f'],Silver:['#cbd5e1','#526474'],Gold:['#fbbf24','#92600c'],Platinum:['#67e8f9','#24546a'],Legendary:['#c084fc','#533078'],Celestial:['#f9a8d4','#54356e']};
 const [light,dark]=palette[tier]||palette.Bronze;
 const particles=Array.from({length:24},(_,i)=>'<circle cx="'+(130+Math.cos(i*2.4)*(52+i%5*12))+'" cy="'+(85+Math.sin(i*2.4)*(30+i%4*12))+'" r="'+(1+i%3)+'" fill="'+light+'" style="--delay:'+((i%7)*.09)+'s"/>').join('');
 return '<svg aria-hidden="true" viewBox="0 0 260 200" class="chest-art" style="--chest-light:'+light+'"><ellipse class="chest-halo" cx="130" cy="108" rx="94" ry="70" fill="'+light+'" opacity=".13"/><g class="chest-particles">'+particles+'</g><ellipse cx="130" cy="177" rx="85" ry="9" fill="'+light+'" opacity=".15"/><path d="M52 100 L130 78 L208 100 L208 157 L130 180 L52 157 Z" fill="'+dark+'" stroke="'+light+'" stroke-width="2"/><path d="M52 100 L130 78 L208 100 L130 123 Z" fill="#080d14" stroke="'+light+'" stroke-width="2"/><g class="chest-rays" stroke="'+light+'" stroke-width="3" stroke-linecap="round"><path d="M130 108 V25 M130 108 L70 36 M130 108 L190 36 M130 108 L30 78 M130 108 L230 78"/></g><path d="M130 123 V180 M52 128 L130 151 L208 128 M70 106 V162 M190 106 V162" stroke="'+light+'" stroke-width="4" fill="none"/><g class="chest-lid"><path d="M52 100 L66 66 L130 45 L194 66 L208 100 L130 123 Z" fill="'+dark+'" stroke="'+light+'" stroke-width="3"/><path d="M52 100 L130 123 L208 100 M66 66 L130 87 L194 66 M130 87 V123" fill="none" stroke="'+light+'" stroke-width="2"/><path d="M78 62 L78 108 M182 62 L182 108" stroke="'+light+'" stroke-width="8" opacity=".8"/><rect x="118" y="112" width="24" height="27" rx="4" fill="'+light+'"/><circle cx="130" cy="121" r="3" fill="#101923"/><path d="M130 123 V130" stroke="#101923" stroke-width="3"/></g></svg>';
}

async function questKeeper(panel,rows){
 panel.innerHTML='<h2 style="color:#43e7c4">PROJECT QUESTLINE</h2><form><label>Quest title<input name="title" required maxlength="120"></label><label>Description<textarea name="description"></textarea></label><label>Type<select name="kind"><option>Main</option><option>Side</option><option>Hidden</option></select></label><h3>Objectives</h3><div class="objective-builder"></div><button type="button" class="objective-add">+ Add objective</button><details><summary>Custom System dialogue (optional)</summary><label>new announcement<textarea name="dialogue_new"></textarea></label><label>hidden announcement<textarea name="dialogue_hidden"></textarea></label><label>complete announcement<textarea name="dialogue_complete"></textarea></label><label>failed announcement<textarea name="dialogue_failed"></textarea></label></details><label>Completion reward<select name="loot"><option value="">None</option></select></label><button>Create quest</button></form><h3>Assign quest</h3><form><label>Quest<select name="quest" required></select></label><label>Recipient<select name="recipient"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button>Assign quest</button></form><p role="status"></p><h3>Manage assigned quests</h3><button type="button" class="quest-refresh">Refresh quests</button><div class="quest-list"></div>';
 const [create,assign]=panel.querySelectorAll('form'),status=panel.querySelector('[role=status]'),list=panel.querySelector('.quest-list');
 const builder=create.querySelector('.objective-builder'),add=create.querySelector('.objective-add');
 function addObjective(){if(builder.children.length>=30)return;const row=document.createElement('div');row.className='quest-card';row.innerHTML='<label>Objective<input required maxlength="500" class="objective-label"></label><label>Target count<input type="number" min="1" max="1000000" value="1" required class="objective-target"></label><button type="button">Remove objective</button>';row.querySelector('button').onclick=()=>{if(builder.children.length>1)row.remove();};builder.append(row);}
 add.onclick=addObjective;addObjective();

 const {data:boxes,error:boxError}=await api.from('loot_templates').select('id,name,tier,loot_pool(item_id)').eq('archived',false).order('name');
 if(boxError){status.textContent=boxError.message;return;}
 create.elements.namedItem('loot').innerHTML='<option value="">None</option>'+boxes.filter(x=>x.loot_pool.length).map(x=>'<option value="'+safe(x.id)+'">'+safe(x.tier)+' · '+safe(x.name)+'</option>').join('');
 let templates=[];
 async function load(){
 const {data,error}=await api.from('quest_templates').select('*').eq('archived',false).order('title');if(error){status.textContent=error.message;return;}templates=data;
 assign.elements.namedItem('quest').innerHTML=data.map(q=>'<option value="'+safe(q.id)+'">'+safe(q.kind)+' · '+safe(q.title)+'</option>').join('');
 const {data:assigned,error:err}=await api.from('quest_assignments').select('*');if(err){status.textContent=err.message;return;}
 list.replaceChildren();
 for(const a of assigned){const q=templates.find(t=>t.id===a.quest_id);if(!q)continue;const card=document.createElement('details');card.className='keeper-crawler';card.innerHTML='<summary>'+safe(rows.find(x=>x.id===a.crawler_id)?.name)+' · '+safe(q.title)+' · '+safe(a.status)+'</summary><form>'+questFields(q,a)+'<label>Status<select name="status">'+['Active','Hidden','Completed','Failed'].map(s=>'<option '+(s===a.status?'selected':'')+'>'+s+'</option>').join('')+'</select></label><button>Save quest progress</button><p role="status"></p></form>';list.append(card);const f=card.querySelector('form'),b=f.querySelector('button');if(['Completed','Failed'].includes(a.status))for(const x of f.elements)x.disabled=true;
 f.onsubmit=async e=>{e.preventDefault();const v=new FormData(f);if(['Completed','Failed'].includes(v.get('status'))&&!confirm('Finalize this quest? This cannot be undone.'))return;b.disabled=true;try{const {error}=await api.from('quest_assignments').update({progress:q.objectives?0:Number(v.get('progress')),objective_progress:q.objectives?q.objectives.map((_,i)=>Number(v.get('objective_'+i))):null,status:v.get('status')}).eq('id',a.id);if(error)f.querySelector('[role=status]').textContent=error.message;else{status.textContent='Quest updated.';await load();syncQuests();}}finally{b.disabled=false;}};
 }
 }
 create.onsubmit=async e=>{e.preventDefault();const f=new FormData(create),b=create.querySelector('button');b.disabled=true;try{const {error}=await api.from('quest_templates').insert({title:String(f.get('title')).trim(),description:f.get('description'),kind:f.get('kind'),objective:'Complete all objectives',target:1,objectives:[...builder.children].map(row=>({label:row.querySelector('.objective-label').value.trim(),target:Number(row.querySelector('.objective-target').value)})),system_dialogue:Object.fromEntries(['new','hidden','complete','failed'].map(k=>[k,String(f.get('dialogue_'+k)||'').trim()])),loot_template_id:f.get('loot')||null});status.textContent=error?error.message:'Quest created.';if(!error){create.reset();builder.replaceChildren();addObjective();await load();}}finally{b.disabled=false;}};
 assign.onsubmit=async e=>{e.preventDefault();const f=new FormData(assign),q=templates.find(x=>x.id===f.get('quest')),targets=f.get('recipient')==='all'?rows:rows.filter(x=>x.id===f.get('recipient'));if(!q||!targets.length)return;const b=assign.querySelector('button');b.disabled=true;try{const {error}=await api.from('quest_assignments').upsert(targets.map(x=>({quest_id:q.id,crawler_id:x.id,status:q.kind==='Hidden'?'Hidden':'Active'})),{onConflict:'quest_id,crawler_id',ignoreDuplicates:true});status.textContent=error?error.message:'Quest assigned.';if(!error){await load();syncQuests();}}finally{b.disabled=false;}};
 panel.querySelector('.quest-refresh').onclick=load;await load();
}
let questBusy=false,questFingerprint='';
async function syncQuests(){if(questBusy)return;if(!user){el('officialQuests')?.remove();questFingerprint='';return;}const uid=user.id;questBusy=true;try{const {data:c,error}=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(error||!c||user?.id!==uid)return;const {data,error:err}=await api.from('quest_assignments').select('id,progress,status,objective_progress,quest_templates(title,description,kind,objective,target,loot_template_id,objectives,system_dialogue)').eq('crawler_id',c.id).neq('status','Hidden');if(err||user?.id!==uid)return;const fp=JSON.stringify([uid,data]);if(fp===questFingerprint&&el('officialQuests'))return;questFingerprint=fp;queueQuestNotices(uid,data);let panel=el('officialQuests');if(!panel){panel=document.createElement('section');panel.id='officialQuests';el('view').after(panel);}panel.dataset.count=data.filter(a=>a.status==='Active').length;panel.innerHTML='<h2 style="color:#43e7c4">Quest journal</h2>'+(['Active','Completed','Failed'].map(status=>(status==='Active'?'<h3>Active</h3>':'<details class="player-archive"><summary>'+status+' ('+data.filter(a=>a.status===status).length+')</summary>')+ (data.filter(a=>a.status===status).map(a=>{const q=a.quest_templates;if(!q)return '';return '<div class="item quest-card"><small>'+safe(q.kind)+' QUEST</small><h3>'+safe(q.title)+'</h3><p>'+safe(q.description)+'</p>'+questDisplay(q,a)+'</div>';}).join('')||'<p class="muted">None</p>')+(status==='Active'?'':'</details>')).join(''));}finally{questBusy=false;}}
setInterval(syncQuests,4000);window.addEventListener('focus',syncQuests);

let questNoticeOwner=null,questSeen=new Set(),questQueue=[],questInitialized=false;
function queueQuestNotices(uid,data){
 if(questNoticeOwner!==uid){questNoticeOwner=uid;questQueue=[];el('questInterrupt')?.remove();questInitialized=false;try{const stored=localStorage.getItem('lgc-quest-seen-'+uid);questInitialized=stored!==null;questSeen=new Set(JSON.parse(stored||'[]'));}catch{questSeen=new Set();}}
 for(const a of data){const key=a.id+':'+a.status;if(!questInitialized){questSeen.add(key);continue;}if(!questSeen.has(key)&&!questQueue.some(x=>x.key===key)&&el('questInterrupt')?.dataset.key!==key)questQueue.push({key,a});}
 if(!questInitialized){questInitialized=true;saveQuestSeen(uid);}
 showQuestNotice();
}
function saveQuestSeen(uid){try{localStorage.setItem('lgc-quest-seen-'+uid,JSON.stringify([...questSeen]));}catch{}}
function showQuestNotice(){
 if(!user||user.id!==questNoticeOwner){questQueue=[];el('questInterrupt')?.remove();questNoticeOwner=null;return;}
 if(el('systemInterrupt')||el('jackpotReveal')||el('descentInterrupt')||el('questInterrupt')||el('broadcastInterrupt')||!questQueue.length)return;
 const {key,a}=questQueue.shift(),uid=questNoticeOwner,q=a.quest_templates;if(!q)return;
 const mode=a.status==='Completed'?['QUEST COMPLETE!','🏆','#fbbf24','You actually did it. Nobody is more surprised than I am.']:a.status==='Failed'?['QUEST FAILED!','☠','#ef4444','I would say I am disappointed, but that would imply I had expectations.']:q.kind==='Hidden'?['HIDDEN QUEST DISCOVERED!','◉','#c084fc','Your questionable curiosity has finally paid off.']:['NEW QUEST!','📜','#43e7c4','The System has graciously provided you with something to do.'];
 const d=document.createElement('dialog');d.id='questInterrupt';d.dataset.key=key;d.style.setProperty('--quest-color',mode[2]);d.setAttribute('aria-label',mode[0]);d.innerHTML='<div class="interrupt-card"><div class="quest-symbol" aria-hidden="true">'+mode[1]+'</div><p class="interrupt-kicker">INCOMING SYSTEM TRANSMISSION</p><h2>'+mode[0]+'</h2><h3>'+safe(q.title)+'</h3><p>'+safe(q.description)+'</p>'+questDisplay(q,a)+'<p>'+safe(q.system_dialogue?.[a.status==='Completed'?'complete':a.status==='Failed'?'failed':q.kind==='Hidden'?'hidden':'new']||mode[3])+'</p>'+(a.status==='Completed'&&q.loot_template_id?'<p class="achievement-reward">🎁 Loot box reward delivered to collection</p>':'')+'<button autofocus>ACKNOWLEDGE</button></div>';
 document.body.append(d);const ack=()=>{questSeen.add(key);saveQuestSeen(uid);d.close();d.remove();showAchievementNotice();showQuestNotice();};d.querySelector('button').onclick=ack;d.addEventListener('cancel',e=>{e.preventDefault();ack();});d.showModal();window.systemVoice?.play(a.status==='Completed'?'quest-complete':a.status==='Failed'?'quest-failed':q.kind==='Hidden'?'quest-hidden':'quest-new',mode[0]+' '+(q.system_dialogue?.[a.status==='Completed'?'complete':a.status==='Failed'?'failed':q.kind==='Hidden'?'hidden':'new']||mode[3]));
}
setInterval(()=>{showAchievementNotice();showQuestNotice();},500);

function questFields(q,a){return (q.objectives||[{label:q.objective,target:q.target}]).map((o,i)=>'<label>'+safe(o.label)+' / '+o.target+'<input name="'+(q.objectives?'objective_'+i:'progress')+'" type="number" min="0" max="'+o.target+'" required value="'+(q.objectives?(a.objective_progress?.[i]||0):a.progress)+'"></label>').join('');}
function questDisplay(q,a){const os=q.objectives||[{label:q.objective,target:q.target}];const counts=q.objectives?os.map((_,i)=>a.objective_progress?.[i]||0):[a.progress];return os.map((o,i)=>'<p>'+ (counts[i]===o.target?'✓ ':'')+safe(o.label)+' · '+counts[i]+' / '+o.target+'</p><progress max="'+o.target+'" value="'+counts[i]+'"></progress>').join('')+'<p>Overall progress: '+Math.round(os.reduce((n,o,i)=>n+counts[i]/o.target,0)/os.length*100)+'%</p>';}

async function descentKeeper(panel,rows){
 panel.innerHTML='<h2 style="color:#43e7c4">PROJECT DESCENT</h2><form><label>Floor number<input name="number" type="number" min="1" required></label><label>Floor name<input name="name" required maxlength="120"></label><label>Description<textarea name="description"></textarea></label><label>Floor rules<textarea name="rules"></textarea></label><label>System arrival dialogue<textarea name="dialogue"></textarea></label><button>Save floor</button></form><h3>Move crawlers</h3><form><label>Destination<select name="destination" required></select></label><label>Recipient<select name="recipient"><option value="all">All official crawlers</option>'+rows.filter(x=>x.official_crawlers&&(Array.isArray(x.official_crawlers)?x.official_crawlers.length:true)).map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button>Authorize transition</button></form><p role="status"></p><div class="floor-library"></div>';
 const [create,move]=panel.querySelectorAll('form'),status=panel.querySelector('[role=status]');
 async function load(){const {data,error}=await api.from('dungeon_floors').select('*').order('number');if(error){status.textContent=error.message;return;}move.elements.namedItem('destination').innerHTML=data.map(f=>'<option value="'+f.number+'">Floor '+f.number+' · '+safe(f.name)+'</option>').join('');panel.querySelector('.floor-library').innerHTML=data.map(f=>'<details class="keeper-crawler"><summary>Floor '+f.number+' · '+safe(f.name)+'</summary><p>'+safe(f.description)+'</p><p>'+safe(f.rules)+'</p><p>'+safe(f.dialogue)+'</p><button type="button" data-edit="'+f.number+'">Edit floor</button></details>').join('');for(const b of panel.querySelectorAll('[data-edit]'))b.onclick=()=>{const f=data.find(x=>x.number===Number(b.dataset.edit));for(const k of ['number','name','description','rules','dialogue'])create.elements.namedItem(k).value=f[k];};}
 create.onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(create));f.number=Number(f.number);if(!confirm('Save floor definition?'))return;const {error}=await api.from('dungeon_floors').upsert(f,{onConflict:'number'});status.textContent=error?error.message:'Floor saved.';if(!error)await load();};
 move.onsubmit=async e=>{e.preventDefault();const f=new FormData(move),floor=Number(f.get('destination')),recipient=f.get('recipient');if(!floor||!confirm('Move selected official crawlers to floor '+floor+'?'))return;const b=move.querySelector('button');b.disabled=true;try{let query=api.from('official_crawlers').update({floor});if(recipient!=='all')query=query.eq('crawler_id',recipient);else query=query.in('crawler_id',rows.map(x=>x.id));const {data,error}=await query.select('crawler_id');status.textContent=error?error.message:(data.length+' crawler(s) moved. Re-enter Keeper Mode to refresh crawler forms.');if(!error){await syncOfficial();await syncDescent();}}finally{b.disabled=false;}};
 await load();
}
let descentBusy=false,descentFingerprint='',descentOwner=null,descentSeen=new Set(),descentQueue=[];
async function syncDescent(){if(descentBusy)return;if(!user){el('descentPlayer')?.remove();el('descentInterrupt')?.remove();descentOwner=null;descentQueue=[];descentFingerprint='';return;}const uid=user.id;descentBusy=true;try{const {data:c,error}=await api.from('crawlers').select('id,official_crawlers(floor)').eq('owner_id',uid).maybeSingle();if(error||!c||user?.id!==uid)return;const o=Array.isArray(c.official_crawlers)?c.official_crawlers[0]:c.official_crawlers;if(!o)return;const [{data:f,error:fe},{data:h,error:he}]=await Promise.all([api.from('dungeon_floors').select('*').eq('number',o.floor).maybeSingle(),api.from('floor_history').select('*').eq('crawler_id',c.id).order('changed_at',{ascending:false})]);if(fe||he||user?.id!==uid)return;const fp=JSON.stringify([uid,o,f,h]);if(fp===descentFingerprint)return;descentFingerprint=fp;let panel=el('descentPlayer');if(!panel){panel=document.createElement('section');panel.id='descentPlayer';el('view').after(panel);}panel.innerHTML='<h2 style="color:#43e7c4">Dungeon status</h2><h3>Floor '+o.floor+' · '+safe(f?.name||'Uncharted')+'</h3><p>'+safe(f?.description)+'</p><p>'+safe(f?.rules)+'</p><p>Normal: '+(o.floor<3?'D10':'D100')+' · Hard: '+(o.floor<3?'D20':'2D100')+'</p><details><summary>Floor history</summary>'+h.map(x=>'<p>'+safe(x.from_floor??'Entry')+' → '+x.to_floor+' · '+safe(new Date(x.changed_at).toLocaleString())+'</p>').join('')+'</details>';
 if(descentOwner!==uid){descentOwner=uid;descentQueue=[];el('descentInterrupt')?.remove();let raw=null;try{raw=localStorage.getItem('lgc-descent-'+uid);descentSeen=new Set(JSON.parse(raw||'[]'));}catch{descentSeen=new Set();}if(raw===null){for(const x of h)descentSeen.add(x.id);saveDescent();}}
 for(const x of [...h].reverse())if(x.from_floor!==null&&!descentSeen.has(x.id)&&!descentQueue.some(y=>y.id===x.id)&&el('descentInterrupt')?.dataset.key!==x.id)descentQueue.push({...x,definition:x.to_floor===o.floor?f:null});
 }finally{descentBusy=false;}}
function saveDescent(){try{localStorage.setItem('lgc-descent-'+descentOwner,JSON.stringify([...descentSeen]));}catch{}}
function showDescent(){if(!user||user.id!==descentOwner||!descentQueue.length||document.querySelector('dialog[open]'))return;const x=descentQueue.shift(),d=document.createElement('dialog');d.id='descentInterrupt';d.dataset.key=x.id;d.innerHTML='<div class="interrupt-card"><div class="quest-symbol">⇩</div><p class="interrupt-kicker">INCOMING SYSTEM TRANSMISSION</p><h2>FLOOR TRANSITION AUTHORIZED</h2><h3>FLOOR '+x.to_floor+'</h3><p>'+safe(x.definition?.name)+'</p><p>'+safe(x.definition?.dialogue||'Congratulations, crawler. You survived long enough for things to get significantly worse.')+'</p><p>Normal: '+(x.to_floor<3?'D10':'D100')+' · Hard: '+(x.to_floor<3?'D20':'2D100')+'</p><button autofocus>ACKNOWLEDGE</button></div>';document.body.append(d);const ack=()=>{descentSeen.add(x.id);saveDescent();d.close();d.remove();};d.querySelector('button').onclick=ack;d.addEventListener('cancel',e=>{e.preventDefault();ack();});d.showModal();window.systemVoice?.play('descent','Floor '+x.to_floor+'. '+(x.definition?.dialogue||'Congratulations, crawler. Things are about to get worse.')) ;}
setInterval(syncDescent,4000);setInterval(showDescent,500);window.addEventListener('focus',syncDescent);

async function broadcastKeeper(panel,rows){
 panel.innerHTML='<h2 style="color:#43e7c4">PROJECT BROADCAST</h2><form><label>Audience<select name="audience"><option value="all">All registered crawlers</option><option value="floor">Specific floor</option><option value="private">Individual crawler</option></select></label><label class="broadcast-floor" hidden>Floor<input name="floor" type="number" min="1" value="1"></label><label class="broadcast-private" hidden>Crawler<select name="crawler">'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><label>Priority<select name="severity"><option>Normal</option><option>Emergency</option></select></label><label>Transmission title<input name="title" required maxlength="120"></label><label>System dialogue<textarea name="body" required maxlength="10000"></textarea></label><button>Send transmission</button></form><p role="status"></p><h3>Delivery history</h3><button type="button" class="broadcast-refresh">Refresh delivery status</button><div class="broadcast-history"></div>';
 const f=panel.querySelector('form'),status=panel.querySelector('[role=status]'),history=panel.querySelector('.broadcast-history');
 f.elements.namedItem('audience').onchange=()=>{const a=f.elements.namedItem('audience').value;f.querySelector('.broadcast-floor').hidden=a!=='floor';f.querySelector('.broadcast-private').hidden=a!=='private';};
 async function load(){const {data,error}=await api.from('system_transmissions').select('*').order('sent_at',{ascending:false}).limit(500);if(error){status.textContent=error.message;return;}const groups=new Map();for(const x of data){if(!groups.has(x.batch_id))groups.set(x.batch_id,[]);groups.get(x.batch_id).push(x);}history.innerHTML=[...groups.values()].map(g=>'<details class="player-archive"><summary>'+safe(g[0].title)+' · '+g.filter(x=>x.acknowledged_at).length+'/'+g.length+' acknowledged</summary><p>'+safe(g[0].body)+'</p>'+g.map(x=>'<p>'+safe(rows.find(r=>r.id===x.crawler_id)?.name||x.crawler_id)+' · '+(x.acknowledged_at?'Acknowledged':'Pending')+'</p>').join('')+'</details>').join('');}
 f.onsubmit=async e=>{e.preventDefault();const v=new FormData(f),b=f.querySelector('button');b.disabled=true;try{let targets=rows;if(v.get('audience')==='private')targets=rows.filter(x=>x.id===v.get('crawler'));if(v.get('audience')==='floor'){const {data,error}=await api.from('official_crawlers').select('crawler_id').eq('floor',Number(v.get('floor')));if(error)throw error;targets=rows.filter(x=>data.some(y=>y.crawler_id===x.id));}if(!targets.length){status.textContent='No matching crawlers.';return;}if(!confirm('Send transmission to '+targets.length+' crawler(s)?'))return;const batch=crypto.randomUUID();const {error}=await api.from('system_transmissions').insert(targets.map(x=>({crawler_id:x.id,batch_id:batch,title:String(v.get('title')).trim(),body:String(v.get('body')).trim(),severity:v.get('severity')==='Emergency'?'Emergency':v.get('audience')==='private'?'Private':'Normal'})));if(error)throw error;status.textContent='Transmission sent.';f.reset();f.elements.namedItem('audience').onchange();await load();syncBroadcast();}catch(err){status.textContent=err.message;}finally{b.disabled=false;}};
 panel.querySelector('.broadcast-refresh').onclick=load;await load();
}
let broadcastBusy=false,broadcastOwner=null,broadcastData=[],broadcastFingerprint='';
async function syncBroadcast(){if(broadcastBusy)return;if(!user){el('broadcastPlayer')?.remove();el('broadcastInterrupt')?.remove();broadcastOwner=null;broadcastData=[];broadcastFingerprint='';return;}const uid=user.id;broadcastBusy=true;try{const {data:c,error}=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(error||!c||user?.id!==uid)return;const {data,error:err}=await api.from('system_transmissions').select('*').eq('crawler_id',c.id).order('sent_at',{ascending:false}).limit(500);if(err||user?.id!==uid)return;if(broadcastOwner!==uid){el('broadcastInterrupt')?.remove();broadcastOwner=uid;}broadcastData=data;const fp=JSON.stringify([uid,data]);if(fp===broadcastFingerprint)return;broadcastFingerprint=fp;let panel=el('broadcastPlayer');if(!panel){panel=document.createElement('section');panel.id='broadcastPlayer';el('view').after(panel);}panel.dataset.count=data.filter(x=>!x.acknowledged_at).length;panel.innerHTML='<h2 style="color:#43e7c4">Transmission inbox</h2>'+(data.map(x=>'<details class="player-archive"><summary>'+safe(x.title)+' · '+safe(x.severity)+(x.acknowledged_at?'':' · NEW')+'</summary><p style="white-space:pre-wrap">'+safe(x.body)+'</p><small>'+safe(new Date(x.sent_at).toLocaleString())+'</small></details>').join('')||'<p>No transmissions yet.</p>');}finally{broadcastBusy=false;}}
function showBroadcast(){if(!user||user.id!==broadcastOwner||document.querySelector('dialog[open]'))return;const x=[...broadcastData].reverse().find(a=>!a.acknowledged_at);if(!x)return;const uid=user.id,d=document.createElement('dialog');d.id='broadcastInterrupt';d.style.setProperty('--quest-color',x.severity==='Emergency'?'#ef4444':x.severity==='Private'?'#c084fc':'#43e7c4');d.innerHTML='<div class="interrupt-card"><div class="quest-symbol">📡</div><p class="interrupt-kicker">'+safe(x.severity.toUpperCase())+' SYSTEM TRANSMISSION</p><h2>'+safe(x.title)+'</h2><p style="white-space:pre-wrap">'+safe(x.body)+'</p><p role="status"></p><button autofocus>ACKNOWLEDGE</button></div>';document.body.append(d);const b=d.querySelector('button');b.onclick=async()=>{b.disabled=true;const {error}=await api.from('system_transmissions').update({acknowledged_at:new Date().toISOString()}).eq('id',x.id);if(error){d.querySelector('[role=status]').textContent=error.message;b.disabled=false;return;}if(user?.id===uid){broadcastData=broadcastData.map(a=>a.id===x.id?{...a,acknowledged_at:true}:a);broadcastFingerprint='';}d.close();d.remove();syncBroadcast();};d.addEventListener('cancel',e=>e.preventDefault());d.showModal();const sound=window.systemVoice?.catalog.find(([key,title,line])=>x.title==='Soundboard · '+title);const custom=x.title.match(/^Recording · ([a-f0-9-]{36}) · /);const event=custom?'custom':sound?sound[0]:'broadcast-'+x.severity.toLowerCase(),line=custom||sound?x.body:x.title+'. '+x.body;const replay=document.createElement('button');replay.type='button';replay.textContent='Replay audio';replay.onclick=()=>window.systemVoice?.previewExact(event,line,custom?.[1]||null);b.before(replay);window.systemVoice?.play(event,line,custom?.[1]||null);}
setInterval(syncBroadcast,4000);setInterval(showBroadcast,500);window.addEventListener('focus',syncBroadcast);

function soundboardKeeper(panel,rows){
 const voice=window.systemVoice;if(!voice){panel.textContent='Audio engine unavailable.';return;}
 panel.innerHTML='<h2 style="color:#43e7c4">SYSTEM VOICE TERMINAL</h2><p>Preview locally or send a soundboard line as a System transmission. Enable audio and text-to-speech in Settings until recordings are installed.</p><label>Recipient<select class="sound-target"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button type="button" class="sound-stop">Stop local audio</button><p role="status"></p><div class="sound-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px"></div>';
 const grid=panel.querySelector('.sound-grid'),status=panel.querySelector('[role=status]');
 panel.querySelector('.sound-stop').onclick=()=>voice.stop();
 for(const [key,title,line] of voice.catalog){
 const card=document.createElement('div');card.style.cssText='border:1px solid #35505e;border-radius:10px;padding:12px';
 card.innerHTML='<h3>'+safe(title)+'</h3><p>'+safe(line)+'</p><p class="muted">'+(voice.hasClip(key)?'Recording available':'Device voice fallback')+'</p><button type="button" class="preview-sound">Preview</button> <button type="button" class="send-sound">Broadcast</button>';
 card.querySelector('.preview-sound').onclick=()=>{voice.preview(key,line);status.textContent='Local preview requested. Check audio settings if silent.';};
 const send=card.querySelector('.send-sound');send.onclick=async()=>{const target=panel.querySelector('.sound-target').value,targets=target==='all'?rows:rows.filter(x=>x.id===target);if(!targets.length||!confirm('Send '+title+' to '+targets.length+' crawler(s)?'))return;send.disabled=true;try{const batch=crypto.randomUUID();const {error}=await api.from('system_transmissions').insert(targets.map(x=>({crawler_id:x.id,batch_id:batch,title:'Soundboard · '+title,body:line,severity:key==='broadcast-emergency'?'Emergency':target==='all'?'Normal':'Private'})));status.textContent=error?error.message:'Soundboard transmission sent.';if(!error)syncBroadcast();}catch(e){status.textContent=e.message;}finally{send.disabled=false;}};
 grid.append(card);
 }
}

window.systemVoice?.setProvider(async(key,exact)=>{
 if(!user)return null;const uid=user.id;
 let q=api.from('voice_recordings').select('object_path');q=exact?q.eq('id',exact):q.eq('event_key',key);
 const {data,error}=await q;if(error||!data?.length||user?.id!==uid)return null;
 const {data:url,error:err}=await api.storage.from('system-voice').createSignedUrl(data[Math.floor(Math.random()*data.length)].object_path,120);
 return err||user?.id!==uid?null:url.signedUrl;
});
function studioKeeper(panel,rows){
 const voice=window.systemVoice, categories=[...voice.catalog.map(([key,title])=>[key,title]),...['silver','gold','platinum','legendary','celestial'].map(t=>['loot-'+t,t+' loot box']),['quest-hidden','Hidden quest'],['broadcast-normal','Normal broadcast'],['broadcast-private','Private broadcast'],['custom','Custom soundboard']];
 panel.innerHTML='<h2 style="color:#43e7c4">RECORDING STUDIO</h2><p>MP3 only · 10 MB maximum · shared campaign library. Do not upload secret story dialogue.</p><form><label>Recording name / batch prefix (optional)<input name="title" maxlength="100" placeholder="Use filenames automatically"></label><label>Event category<select name="event">'+categories.map(([k,t])=>'<option value="'+safe(k)+'">'+safe(t)+'</option>').join('')+'</select></label><label>Transcript<textarea name="transcript" maxlength="10000"></textarea></label><label>MP3 recordings<input name="audio" type="file" accept=".mp3,audio/mpeg" multiple required></label><p class="batch-hint">Select one or more MP3s for the same event. Each file becomes a separate take.</p><button>Upload recordings</button></form><p role="status"></p><h3>Voice library</h3><label>Broadcast recipient<select class="studio-target"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button type="button" class="studio-refresh">Refresh library</button> <button type="button" class="studio-stop">Stop audio</button><div class="studio-list"></div>';
 const f=panel.querySelector('form'),status=panel.querySelector('[role=status]'),list=panel.querySelector('.studio-list'),bucket=api.storage.from('system-voice');
 async function load(){const {data,error}=await api.from('voice_recordings').select('*').order('created_at',{ascending:false});if(error){status.textContent=error.message;return;}list.replaceChildren();for(const [key,title] of categories){const group=data.filter(x=>x.event_key===key);if(!group.length)continue;const d=document.createElement('details');d.className='player-archive';const summary=document.createElement('summary');summary.textContent=title+' ('+group.length+')';d.append(summary);for(const x of group){const card=document.createElement('div');card.style.cssText='border:1px solid #35505e;padding:12px;border-radius:8px;margin:8px 0';card.innerHTML='<strong>'+safe(x.title)+'</strong><p>'+safe(x.transcript)+'</p><button type="button" data-action="preview">Preview</button> <button type="button" data-action="send">Broadcast</button> <button type="button" data-action="replace">Replace</button> <button type="button" data-action="delete">Remove</button><input type="file" accept=".mp3,audio/mpeg" hidden>';card.querySelector('[data-action=preview]').onclick=()=>voice.previewExact(x.event_key,x.transcript,x.id);
 card.querySelector('[data-action=send]').onclick=async()=>{const target=panel.querySelector('.studio-target').value,targets=rows.filter(r=>target==='all'||r.id===target);if(!targets.length||!confirm('Broadcast '+x.title+'?'))return;const batchId=crypto.randomUUID();const {error}=await api.from('system_transmissions').insert(targets.map(r=>({crawler_id:r.id,batch_id:batchId,title:'Recording · '+x.id+' · '+x.title.slice(0,60),body:x.transcript||x.title,severity:target==='all'?'Normal':'Private'})));status.textContent=error?error.message:'Recording broadcast sent.';};
 const input=card.querySelector('input');card.querySelector('[data-action=replace]').onclick=()=>input.click();input.onchange=async()=>{try{const path=await upload(input.files[0]);const {error}=await api.from('voice_recordings').update({object_path:path}).eq('id',x.id);if(error){await bucket.remove([path]);throw error;}const removed=await bucket.remove([x.object_path]);status.textContent=removed.error?'Replaced; old file cleanup failed.':'Recording replaced.';await load();}catch(e){status.textContent=e.message;}};
 card.querySelector('[data-action=delete]').onclick=async()=>{if(!confirm('Remove '+x.title+'?'))return;const {error}=await api.from('voice_recordings').delete().eq('id',x.id);if(error){status.textContent=error.message;return;}const removed=await bucket.remove([x.object_path]);status.textContent=removed.error?'Removed from library; file cleanup failed.':'Recording removed.';await load();};d.append(card);}list.append(d);}if(!data.length)list.textContent='No recordings yet.';}
 async function upload(file){if(!file||!file.name.toLowerCase().endsWith('.mp3')||file.size>10485760||!file.size)throw Error('Select an MP3 under 10 MB.');const path=crypto.randomUUID()+'.mp3';const {error}=await bucket.upload(path,file,{contentType:'audio/mpeg',cacheControl:'60'});if(error)throw error;return path;}
 const picker=f.elements.namedItem('audio'),hint=panel.querySelector('.batch-hint');
 picker.onchange=()=>{hint.textContent=picker.files.length?picker.files.length+' file(s) selected: '+Array.from(picker.files).map(x=>x.name).join(', '):'Select one or more MP3s for the same event.';};
 f.onsubmit=async e=>{e.preventDefault();const v=new FormData(f),files=Array.from(picker.files),prefix=String(v.get('title')).trim(),event=v.get('event'),transcript=String(v.get('transcript'));if(!files.length)return;
 if(files.some(file=>!file.name.toLowerCase().endsWith('.mp3')||!file.size||file.size>10485760)){status.textContent='Every file must be a nonempty MP3 of 10 MB or less.';return;}
 if(files.length>1&&transcript&&!confirm('Apply the same transcript to every selected recording?'))return;
 const controls=Array.from(f.elements);controls.forEach(x=>x.disabled=true);let success=0;const failures=[];
 try{for(let i=0;i<files.length;i++){const file=files[i];status.textContent='Uploading '+(i+1)+' of '+files.length+': '+file.name;let path=null;try{path=await upload(file);const title=(prefix?(files.length===1?prefix:prefix+' — '+file.name.replace(/\.mp3$/i,'')):file.name.replace(/\.mp3$/i,'')).trim().slice(0,120)||'Recording '+(i+1);const {error}=await api.from('voice_recordings').insert({event_key:event,title,transcript,object_path:path});if(error)throw error;success++;}catch(err){let cleanup='';if(path){try{const removed=await bucket.remove([path]);if(removed.error)cleanup=' (file cleanup failed)';}catch{cleanup=' (file cleanup failed)';}}failures.push({file,message:file.name+': '+(err.message||String(err))+cleanup});}}
 await load();if(!failures.length){f.reset();picker.onchange();}else{try{const remaining=new DataTransfer();failures.forEach(x=>remaining.items.add(x.file));picker.files=remaining.files;picker.onchange();}catch{picker.value='';hint.textContent='Reselect only the failed files before retrying.';}}
 status.textContent=success+' of '+files.length+' recordings uploaded.'+(failures.length?' Failed: '+failures.map(x=>x.message).join('; '):'');
 }finally{controls.forEach(x=>x.disabled=false);}
 };
 panel.querySelector('.studio-refresh').onclick=load;panel.querySelector('.studio-stop').onclick=()=>voice.stop();load();
}

function combatKeeper(panel,rows){
 let encounter=null,hpBusy=false;
 panel.innerHTML='<h2 style="color:#ef7777">PROJECT COMBAT PROTOCOL</h2><p>Keeper-controlled initiative and outcomes.</p><div class="combat-status" role="status"></div><div class="combat-control"></div>';
 const status=panel.querySelector('.combat-status'),area=panel.querySelector('.combat-control');
 async function refresh(){const {data,error}=await api.from('combat_encounters').select('*').eq('status','active').maybeSingle();if(error){status.textContent=error.message;return;}encounter=data;draw();}
 async function change(patch){const {data,error}=await api.from('combat_encounters').update({...patch,revision:encounter.revision+1}).eq('id',encounter.id).eq('revision',encounter.revision).select().maybeSingle();if(error||!data){status.textContent=error?.message||'Encounter changed; refresh and retry.';await refresh();return;}encounter=data.status==='active'?data:null;draw();}
 function draw(){area.replaceChildren();const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){status.textContent=e.message||String(e);}finally{b.disabled=false;}};return b;};
 area.append(button('Refresh encounter',refresh));
 if(!encounter){const f=document.createElement('form');f.innerHTML='<label>Encounter name<input name="title" required maxlength="120"></label><p>Select approved crawlers:</p>'+rows.filter(r=>(Array.isArray(r.official_crawlers)?r.official_crawlers[0]:r.official_crawlers)?.approved).map(r=>'<label><input type="checkbox" name="crawler" value="'+safe(r.id)+'" checked> '+safe(r.name)+'</label>').join('')+'<button>Start encounter</button>';f.onsubmit=async e=>{e.preventDefault();const v=new FormData(f),ids=v.getAll('crawler');if(!ids.length){status.textContent='Select at least one crawler.';return;}const combatants=rows.filter(r=>ids.includes(r.id)).map(r=>({id:crypto.randomUUID(),crawler_id:r.id,name:r.name,initiative:0}));const {error}=await api.from('combat_encounters').insert({title:String(v.get('title')).trim(),combatants});status.textContent=error?error.message:'Encounter started.';if(!error)await refresh();};area.append(f);return;}
 const e=encounter, a=e.combatants;const h=document.createElement('h3');h.textContent=e.title+' · Round '+e.round;area.append(h);
 area.append(button('Next turn',()=>change({turn_index:(e.turn_index+1)%a.length,round:e.round+(e.turn_index+1>=a.length?1:0)})),button('Sort initiative',()=>change({combatants:[...a].sort((x,y)=>y.initiative-x.initiative),turn_index:0})));
 const enemy=document.createElement('form');enemy.innerHTML='<label>Enemy name<input name="name" required maxlength="120"></label><label>Max HP<input name="hp" type="number" min="1" max="1000000000" required></label><label>Initiative<input name="initiative" type="number" step="1" value="0" required></label><button>Add enemy</button>';enemy.onsubmit=async ev=>{ev.preventDefault();const v=new FormData(enemy);await change({combatants:[...a,{id:crypto.randomUUID(),name:String(v.get('name')).trim(),hp:Number(v.get('hp')),max_hp:Number(v.get('hp')),initiative:Number(v.get('initiative'))}]});};area.append(enemy);
 a.forEach((x,i)=>{const card=document.createElement('div');card.style.cssText='border:1px solid '+(i===e.turn_index?'#43e7c4':'#35505e')+';padding:12px;margin:8px 0;border-radius:8px';card.innerHTML='<h3>'+safe(x.name)+(i===e.turn_index?' · CURRENT TURN':'')+'</h3><p class="combat-hp">'+(x.crawler_id?'Loading official HP…':x.hp+' / '+x.max_hp+' HP')+'</p><label>Initiative<input type="number" step="1" value="'+Number(x.initiative)+'"></label><label>Damage / healing amount<input type="number" min="1" max="1000000000" step="1" value="1"></label>';const [init,amount]=card.querySelectorAll('input');const hp=card.querySelector('.combat-hp');if(x.crawler_id)hp.dataset.crawlerId=x.crawler_id;
 card.append(button('Set initiative',()=>{if(!Number.isSafeInteger(Number(init.value)))throw Error('Enter integer initiative.');return change({combatants:a.map(y=>y.id===x.id?{...y,initiative:Number(init.value)}:y)});}));
 for(const [label,sign] of [['Damage',-1],['Heal',1]])card.append(button(label,async()=>{const n=Number(amount.value);if(!Number.isInteger(n)||n<1||n>1000000000)throw Error('Enter a valid amount.');if(x.crawler_id){const {error}=await api.rpc('combat_adjust_hp',{p_crawler:x.crawler_id,p_delta:sign*n});if(error)throw error;await syncKeeperHp();}else await change({combatants:a.map(y=>y.id===x.id?{...y,hp:Math.max(0,Math.min(y.max_hp,y.hp+sign*n))}:y)});}));
 if(x.crawler_id)for(const [key,title,line] of window.systemVoice.catalog.filter(v=>['critical-success','critical-failure','crawler-death'].includes(v[0])))card.append(button(title,async()=>{if(!confirm('Send '+title+' to '+x.name+'?'))return;const {error}=await api.from('system_transmissions').insert({crawler_id:x.crawler_id,batch_id:crypto.randomUUID(),title:'Soundboard · '+title,body:line,severity:'Private'});status.textContent=error?error.message:'Announcement sent.';}));area.append(card);});
 for(const [label,state] of [['Declare victory','victory'],['End encounter','ended']])area.append(button(label,async()=>{if(confirm(label+'?'))await change({status:state});}));
 syncKeeperHp();
 }
 async function syncKeeperHp(){if(hpBusy||!panel.isConnected||!user)return;const nodes=Array.from(area.querySelectorAll('[data-crawler-id]'));if(!nodes.length)return;hpBusy=true;const uid=user.id;try{const {data,error}=await api.from('official_crawlers').select('crawler_id,hp,max_hp').in('crawler_id',nodes.map(n=>n.dataset.crawlerId));if(error||user?.id!==uid)return;for(const n of nodes){if(!n.isConnected)continue;const x=data.find(x=>x.crawler_id===n.dataset.crawlerId);n.textContent=x?x.hp+' / '+x.max_hp+' HP':'HP unavailable';}}finally{hpBusy=false;}}
 const hpTimer=setInterval(()=>{if(!panel.isConnected||!area.isConnected){clearInterval(hpTimer);return;}syncKeeperHp().catch(()=>{});},2000);
 refresh();
}
const combatPlayer=document.createElement('section');combatPlayer.id='combatPlayer';combatPlayer.innerHTML='<h2>Combat tracker</h2><p>No active encounter.</p>';document.getElementById('view').after(combatPlayer);
let combatBusy=false;
async function syncCombat(){if(combatBusy)return;const idle=message=>{combatPlayer.dataset.count='0';combatPlayer.innerHTML='<h2>Combat tracker</h2><p>'+safe(message)+'</p>';};if(!user){idle('Sign in to view combat.');return;}combatBusy=true;const uid=user.id;try{const {data:own,error:ownError}=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(user?.id!==uid)return;const {data,error}=await api.from('combat_player_order').select('id,title,round,turn_index,combatants').eq('status','active').maybeSingle();if(user?.id!==uid)return;if(error||ownError){idle('Combat synchronization unavailable.');return;}if(!own||!data||!data.combatants.some(x=>x.crawler_id===own.id)){idle('No active encounter.');return;}const current=data.combatants[data.turn_index];combatPlayer.dataset.count='1';combatPlayer.innerHTML='<h2 style="color:#ef7777">COMBAT · '+safe(data.title)+'</h2><p>Round '+data.round+' · '+safe(current?.name||'')+(current?.crawler_id===own.id?' · YOUR TURN!':'')+'</p><h3>Initiative order</h3>'+data.combatants.map((x,i)=>'<div style="padding:12px;margin:6px 0;border:1px solid '+(i===data.turn_index?'#43e7c4':'#35505e')+';border-radius:8px;color:'+(i===data.turn_index?'#43e7c4':'inherit')+'">'+(i+1)+'. '+(i===data.turn_index?'▶ ':'')+safe(x.name)+' · Initiative '+Number(x.initiative)+'</div>').join('');}finally{combatBusy=false;}}
setInterval(()=>syncCombat().catch(()=>{}),4000);window.addEventListener('focus',()=>syncCombat().catch(()=>{}));syncCombat().catch(()=>{});

function quickKeeper(panel,rows){
 panel.innerHTML='<h2>QUICKDRAW · Item workshop</h2><form><label>Item name<input name="name" required maxlength="120"></label><label>Description / custom effect<textarea name="description"></textarea></label><label>Usage type<select name="kind"><option>Consumable</option><option>Charged</option><option>Reusable</option></select></label><label>Rarity<select name="rarity">'+['Common','Uncommon','Rare','Epic','Legendary','Mythic'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>HP restored per use (0 = manual effect)<input name="heal" type="number" min="0" max="1000000" value="0" required></label><button>Create item</button></form><h3>Award usable item</h3><form><label>Item<select name="item" required></select></label><label>Recipient<select name="crawler"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><label>Quantity / charges<input name="remaining" type="number" min="1" max="1000000" required value="1"></label><button>Award item</button></form><p role="status"></p><h3>Recent item usage</h3><button type="button" class="quick-refresh">Refresh</button><div class="quick-log"></div>';
 const [create,award]=panel.querySelectorAll('form'),status=panel.querySelector('[role=status]');
 async function load(){const {data,error}=await api.from('quick_items').select('*').eq('archived',false).order('name');if(error){status.textContent=error.message;return;}award.elements.namedItem('item').innerHTML=data.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+' · '+safe(x.kind)+'</option>').join('');const log=await api.from('quick_usage').select('*').order('used_at',{ascending:false}).limit(50);panel.querySelector('.quick-log').innerHTML=(log.data||[]).map(x=>'<p>'+safe(rows.find(r=>r.id===x.crawler_id)?.name||'Crawler')+' used '+safe(x.item_name)+(x.healed?' · +'+x.healed+' HP':' · manual effect')+'</p>').join('')||'No uses recorded.';}
 create.onsubmit=async e=>{e.preventDefault();const v=new FormData(create),b=create.querySelector('button');b.disabled=true;try{const {error}=await api.from('quick_items').insert({name:String(v.get('name')).trim(),description:v.get('description'),kind:v.get('kind'),rarity:v.get('rarity'),heal:Number(v.get('heal'))});status.textContent=error?error.message:'Item created.';if(!error){create.reset();await load();}}finally{b.disabled=false;}};
 award.onsubmit=async e=>{e.preventDefault();const v=new FormData(award),b=award.querySelector('button'),targets=rows.filter(x=>v.get('crawler')==='all'||x.id===v.get('crawler'));if(!targets.length||!v.get('item'))return;b.disabled=true;try{const {error}=await api.from('quick_owned').insert(targets.map(x=>({crawler_id:x.id,item_id:v.get('item'),remaining:Number(v.get('remaining'))})));status.textContent=error?error.message:'Items awarded.';}finally{b.disabled=false;}};
 panel.querySelector('.quick-refresh').onclick=load;load();
}
const quickPanel=document.createElement('section');quickPanel.id='quickPanel';quickPanel.innerHTML='<h2>QUICKDRAW</h2><p>Sign in to access usable items.</p>';document.getElementById('crawlerHud').after(quickPanel);
let quickBusy=false,quickFingerprint='',quickMessage='',quickAction=false;
async function syncQuick(force=false){if(quickBusy||quickAction)return;quickBusy=true;try{if(!user){quickFingerprint='';quickPanel.innerHTML='<h2>QUICKDRAW</h2><p>Sign in to access usable items.</p>';return;}const uid=user.id;const own=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(user?.id!==uid)return;const res=own.data?await api.from('quick_owned').select('*,quick_items(*)').eq('revoked',false).eq('crawler_id',own.data.id).order('id'):{data:[]};if(user?.id!==uid)return;if(res.error||own.error){quickPanel.textContent='Quickdraw synchronization unavailable.';quickFingerprint='';return;}const data=res.data||[],fp=JSON.stringify([uid,data]);if(!force&&fp===quickFingerprint)return;if(!force&&quickPanel.contains(document.activeElement))return;const wasOpen=quickPanel.querySelector('details')?.open||false;quickFingerprint=fp;quickPanel.innerHTML='<h2>QUICKDRAW</h2><div class="quick-slots"></div><p class="quick-message" role="status">'+safe(quickMessage)+'</p><details class="player-archive"><summary>Usable inventory ('+data.length+')</summary><div class="quick-inventory"></div></details>';quickPanel.querySelector('details').open=wasOpen;const slots=quickPanel.querySelector('.quick-slots'),inventory=quickPanel.querySelector('.quick-inventory');slots.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px';
 const act=async fn=>{if(quickAction)return;quickAction=true;try{await fn();}catch(e){quickMessage=e.message||String(e);}finally{quickAction=false;await syncQuick(true);}};
 const use=x=>act(async()=>{if(!confirm('Use '+x.quick_items.name+'?'))return;const {data:result,error}=await api.rpc('quick_use',{p_owned:x.id,p_request:crypto.randomUUID()});if(error)throw error;quickMessage=result.name+' used'+(result.healed?' · Restored '+result.healed+' HP':' · Resolve effect with Keeper.');await syncOfficial();});
 for(let i=1;i<=6;i++){const x=data.find(y=>y.slot===i),b=document.createElement('button');b.type='button';b.textContent=i+' · '+(x?x.quick_items.name+' · '+(x.quick_items.kind==='Reusable'?'∞':x.remaining):'Empty');b.disabled=!x||(x.quick_items.kind!=='Reusable'&&x.remaining===0);if(x)b.onclick=()=>use(x);slots.append(b);}
 for(const x of data){const t=x.quick_items;if(!t)continue;const card=document.createElement('div');card.className='item';card.innerHTML='<strong>'+safe(t.name)+'</strong><p>'+safe(t.rarity)+' · '+safe(t.kind)+' · '+(t.kind==='Reusable'?'Unlimited':x.remaining+' remaining')+'</p><p>'+safe(t.description)+(t.heal?' · Restores '+t.heal+' HP':'')+'</p><label>Hotbar slot<select><option value="">Unassigned</option>'+Array.from({length:6},(_,i)=>'<option value="'+(i+1)+'" '+(x.slot===i+1?'selected':'')+' '+(data.some(y=>y.id!==x.id&&y.slot===i+1)?'disabled':'')+'>'+(i+1)+'</option>').join('')+'</select></label>';const select=card.querySelector('select');const assign=document.createElement('button');assign.type='button';assign.textContent='Assign to hotbar';assign.onclick=()=>{const value=select.value;if(!value){quickMessage='Choose a slot first.';quickPanel.querySelector('.quick-message').textContent=quickMessage;return;}act(async()=>{const {error}=await api.from('quick_owned').update({slot:Number(value)}).eq('id',x.id);if(error)throw error;quickMessage=t.name+' assigned to slot '+value+'.';});};const unassign=document.createElement('button');unassign.type='button';unassign.textContent='Unassign';unassign.disabled=x.slot==null;unassign.onclick=()=>act(async()=>{const {error}=await api.from('quick_owned').update({slot:null}).eq('id',x.id);if(error)throw error;quickMessage=t.name+' removed from hotbar.';});const b=document.createElement('button');b.textContent='Use item';b.disabled=t.kind!=='Reusable'&&x.remaining===0;b.onclick=()=>use(x);const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:8px';actions.append(b,assign,unassign);card.append(actions);inventory.append(card);}
 }finally{quickBusy=false;}}
setInterval(()=>syncQuick().catch(()=>{}),4000);window.addEventListener('focus',()=>syncQuick().catch(()=>{}));syncQuick().catch(()=>{});

function renderSidebarGear(owned){window.reforgeGear=owned;window.refreshPortraitGear?.();const target=document.getElementById('sidebarGear');if(!target)return;target.innerHTML=arsenalSlots.map(slot=>{const item=owned.find(x=>x.equipped&&x.slot===slot)?.arsenal_items;return '<div class="sidebar-gear-row"><small>'+safe(slot)+'</small><span class="rarity-'+safe(item?.rarity||'Common')+'">'+safe(item?.name||'Empty')+'</span></div>';}).join('');}
renderSidebarGear([]);

function skillKeeper(panel,rows){
const opts=a=>a.map(v=>'<option>'+safe(v)+'</option>').join('');
panel.innerHTML='<h2>AWAKENING · Skill Workshop</h2><form><label>Name<input name="name" maxlength="120" required></label><label>Description / effect<textarea name="description"></textarea></label><label>Type<select name="kind">'+opts(['Active','Passive','Reaction','Toggle'])+'</select></label><label>Rarity<select name="rarity">'+opts(['Common','Uncommon','Rare','Epic','Legendary','Mythic'])+'</select></label><label>Associated stat<select name="stat">'+opts(['None','Strength','Dexterity','Constitution','Intelligence','Charisma'])+'</select></label><label>Charges (blank = unlimited)<input name="charges" type="number" min="1" max="1000000"></label><label>Cooldown in rounds<input name="cooldown" type="number" min="0" max="1000" value="0" required></label><label>Future unlock level<input name="required_level" type="number" min="1" max="1000000" value="1" required></label><button>Create skill</button></form><h3>Award skill</h3><form><label>Skill<select name="skill"></select></label><label>Recipient<select name="crawler"><option value="all">All registered crawlers</option>'+rows.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+'</option>').join('')+'</select></label><button>Award skill</button></form><p role="status"></p><h3>Recent skill usage</h3><button type="button" class="skill-refresh">Refresh</button><div class="skill-log"></div>';
const [create,award]=panel.querySelectorAll('form'),status=panel.querySelector('[role=status]');let templates=[];
async function load(){const {data,error}=await api.from('skill_templates').select('*').eq('archived',false).order('name');if(error){status.textContent=error.message;return;}templates=data;award.elements.namedItem('skill').innerHTML=data.map(t=>'<option value="'+safe(t.id)+'">'+safe(t.name)+' · '+safe(t.kind)+'</option>').join('');const log=await api.from('skill_usage').select('*').order('used_at',{ascending:false}).limit(50);panel.querySelector('.skill-log').innerHTML=(log.data||[]).map(x=>'<p>'+safe(rows.find(r=>r.id===x.crawler_id)?.name||'Crawler')+' · '+safe(x.action)+' '+safe(x.skill_name)+'</p>').join('')||'No activations yet.';}
create.onsubmit=async e=>{e.preventDefault();const v=new FormData(create),b=create.querySelector('button');b.disabled=true;try{const {error}=await api.from('skill_templates').insert({name:String(v.get('name')).trim(),description:v.get('description'),kind:v.get('kind'),rarity:v.get('rarity'),stat:v.get('stat'),charges:v.get('charges')?Number(v.get('charges')):null,cooldown:Number(v.get('cooldown')),required_level:Number(v.get('required_level'))});status.textContent=error?error.message:'Skill created.';if(!error){create.reset();await load();}}finally{b.disabled=false;}};
award.onsubmit=async e=>{e.preventDefault();const v=new FormData(award),t=templates.find(t=>t.id===v.get('skill')),targets=rows.filter(r=>v.get('crawler')==='all'||r.id===v.get('crawler')),b=award.querySelector('button');if(!t||!targets.length)return;b.disabled=true;try{const {error}=await api.from('skill_owned').upsert(targets.map(r=>({crawler_id:r.id,skill_id:t.id,remaining:t.charges})),{onConflict:'crawler_id,skill_id',ignoreDuplicates:true});status.textContent=error?error.message:'Skill awarded (existing skills retained).';}finally{b.disabled=false;}};
panel.querySelector('.skill-refresh').onclick=load;load();
}
const skillPanel=document.createElement('section');skillPanel.id='skillPanel';document.getElementById('view').after(skillPanel);const skillBar=document.createElement('section');skillBar.id='skillBar';document.getElementById('quickPanel').after(skillBar);
let skillBusy=false,skillAction=false,skillFp='',skillMsg='';
async function syncSkills(force=false){if(skillBusy||skillAction)return;skillBusy=true;try{if(!user){skillFp='';skillPanel.textContent='Sign in to view official skills.';skillBar.textContent='';return;}const uid=user.id,own=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(user?.id!==uid)return;const result=own.data?await api.from('skill_owned').select('*,skill_templates(*)').eq('revoked',false).eq('crawler_id',own.data.id):{data:[]};if(user?.id!==uid)return;if(result.error||own.error){skillPanel.textContent='Skill synchronization unavailable.';skillFp='';return;}const data=result.data||[],fp=JSON.stringify([uid,data]);if(!force&&(fp===skillFp||skillPanel.contains(document.activeElement)))return;skillFp=fp;skillPanel.innerHTML='<h2>Official skills</h2><p role="status">'+safe(skillMsg)+'</p>';skillBar.innerHTML='<h3>ABILITIES</h3><div class="skill-slots"></div><p role="status">'+safe(skillMsg)+'</p>';const grid=skillBar.querySelector('.skill-slots');grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px';
const act=async fn=>{if(skillAction)return;skillAction=true;try{await fn();}catch(e){skillMsg=e.message||String(e);}finally{skillAction=false;await syncSkills(true);}};
const use=x=>act(async()=>{if(!confirm((x.enabled?'Deactivate ':'Activate ')+x.skill_templates.name+'?'))return;const {data,error}=await api.rpc('skill_activate',{p_owned:x.id,p_request:crypto.randomUUID()});if(error)throw error;skillMsg=data.action+' '+data.name+' · Resolve effect with Keeper.';});
for(let i=1;i<=6;i++){const x=data.find(x=>x.slot===i),b=document.createElement('button');b.textContent=i+' · '+(x?x.skill_templates.name+' · '+(x.remaining??'∞'):'Empty');b.disabled=!x||x.skill_templates.kind==='Passive'||(x.remaining===0&&!x.enabled);if(x)b.onclick=()=>use(x);grid.append(b);}
for(const x of data){const t=x.skill_templates;if(!t)continue;const card=document.createElement('div');card.className='stat';card.innerHTML='<h3 class="rarity-'+safe(t.rarity)+'">'+safe(t.name)+'</h3><p>'+safe(t.kind)+' · '+safe(t.stat)+' · '+safe(t.rarity)+'</p><p>'+safe(t.description)+'</p><p>Charges: '+(x.remaining??'Unlimited')+' · Cooldown: '+t.cooldown+' rounds'+(x.enabled?' · ACTIVE':'')+'</p>';if(t.kind!=='Passive'){const select=document.createElement('select');select.innerHTML='<option value="">Unassigned</option>'+Array.from({length:6},(_,i)=>'<option value="'+(i+1)+'" '+(x.slot===i+1?'selected':'')+' '+(data.some(y=>y.id!==x.id&&y.slot===i+1)?'disabled':'')+'>Slot '+(i+1)+'</option>').join('');const b=document.createElement('button');b.textContent=x.enabled?'Deactivate':'Activate';b.disabled=x.remaining===0&&!x.enabled;b.onclick=()=>use(x);const assign=document.createElement('button');assign.textContent='Save hotbar assignment';assign.onclick=()=>act(async()=>{const {error}=await api.from('skill_owned').update({slot:select.value?Number(select.value):null}).eq('id',x.id);if(error)throw error;skillMsg='Assignment saved.';});card.append(b,select,assign);}skillPanel.append(card);}if(!data.length)skillPanel.append('No official skills awarded yet.');
}finally{skillBusy=false;}}
setInterval(()=>syncSkills().catch(()=>{}),4000);window.addEventListener('focus',()=>syncSkills().catch(()=>{}));syncSkills().catch(()=>{});

const identity=document.createElement('section');identity.id='identityPanel';document.getElementById('view').before(identity);
identity.innerHTML='<h2>Crawler identity</h2><div class="identity-grid"><div class="gear-left"></div><div class="portrait-center"><div class="portrait-art"></div><label>Upload portrait<input type="file" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="portrait-remove">Remove portrait</button><p role="status"></p></div><div class="gear-right"></div></div><p class="gear-detail" role="status">Select an equipment slot to inspect it.</p>';
const mini=document.createElement('div');mini.id='miniPortrait';document.getElementById('crawlerHud').before(mini);
let portraitUid=null,portraitUrl=null,portraitBusy=false,portraitLast=0;
const portraitStatus=identity.querySelector('[role=status]'),portraitInput=identity.querySelector('input');
function paintPortrait(){for(const node of [mini,identity.querySelector('.portrait-art')]){node.replaceChildren();if(portraitUrl){const img=document.createElement('img');img.src=portraitUrl;img.alt='Crawler portrait';node.append(img);}else{node.innerHTML='<svg viewBox="0 0 100 120" aria-label="Default crawler silhouette"><circle cx="50" cy="30" r="20" fill="#38515e"/><path d="M12 112V95a38 38 0 0 1 76 0v17Z" fill="#38515e"/></svg>';}}}
async function loadPortrait(force=false){if(portraitBusy)return;const uid=user?.id||null;if(uid!==portraitUid){if(portraitUrl)URL.revokeObjectURL(portraitUrl);portraitUrl=null;portraitUid=uid;portraitLast=0;paintPortrait();}portraitInput.disabled=!uid;identity.querySelector('.portrait-remove').disabled=!uid;if(!uid||(!force&&Date.now()-portraitLast<30000))return;portraitBusy=true;try{const {data,error}=await api.storage.from('crawler-portraits').download(uid+'/portrait.webp');if(user?.id!==uid)return;if(!error&&data){if(portraitUrl)URL.revokeObjectURL(portraitUrl);portraitUrl=URL.createObjectURL(data);paintPortrait();}else if(error&&/404|not found/i.test(String(error.statusCode)+' '+error.message)){if(portraitUrl)URL.revokeObjectURL(portraitUrl);portraitUrl=null;paintPortrait();}portraitLast=Date.now();}finally{portraitBusy=false;}}
portraitInput.onchange=async()=>{const file=portraitInput.files[0],uid=user?.id;if(!file||!uid)return;portraitInput.disabled=true;try{if(file.size>15000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP under 15 MB.');const bmp=await createImageBitmap(file);const canvas=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(bmp.width,bmp.height));canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.88));if(!blob||blob.type!=='image/webp'||blob.size>5242880)throw Error('Image conversion failed.');if(user?.id!==uid)return;const {error}=await api.storage.from('crawler-portraits').upload(uid+'/portrait.webp',blob,{upsert:true,contentType:'image/webp',cacheControl:'0'});if(error)throw error;if(user?.id!==uid)return;if(portraitUrl)URL.revokeObjectURL(portraitUrl);portraitUrl=URL.createObjectURL(blob);paintPortrait();portraitStatus.textContent='Portrait saved to cloud.';}catch(e){portraitStatus.textContent=e.message;}finally{portraitInput.value='';portraitInput.disabled=!user;}};
identity.querySelector('.portrait-remove').onclick=async()=>{const uid=user?.id;if(!uid||!confirm('Remove your cloud portrait?'))return;const {error}=await api.storage.from('crawler-portraits').remove([uid+'/portrait.webp']);if(user?.id!==uid)return;if(error){portraitStatus.textContent=error.message;return;}if(portraitUrl)URL.revokeObjectURL(portraitUrl);portraitUrl=null;paintPortrait();portraitStatus.textContent='Portrait removed.';};
window.refreshPortraitGear=()=>{const owned=window.reforgeGear||[];for(const [selector,slots] of [['.gear-left',arsenalSlots.slice(0,5)],['.gear-right',arsenalSlots.slice(5)]]){const root=identity.querySelector(selector);root.replaceChildren();for(const slot of slots){const item=owned.find(x=>x.equipped&&x.slot===slot)?.arsenal_items,b=document.createElement('button');b.type='button';b.className='identity-slot rarity-'+(item?.rarity||'Common');b.dataset.rarity=item?.rarity||'Empty';b.innerHTML='<small>'+safe(slot)+'</small><strong>'+safe(item?.name||'Empty')+'</strong>';b.onclick=()=>{identity.querySelector('.gear-detail').textContent=item?[item.name,item.rarity,item.description,...['strength','dexterity','constitution','intelligence','charisma'].filter(k=>Number(item[k])).map(k=>k+' '+(item[k]>0?'+':'')+item[k])].filter(Boolean).join(' · '):slot+' is empty.';};root.append(b);}}};
window.refreshPortraitGear();paintPortrait();loadPortrait().catch(()=>{});setInterval(()=>loadPortrait().catch(()=>{}),4000);window.addEventListener('focus',()=>loadPortrait(true).catch(()=>{}));

function overseerCatalog(panel){
 panel.innerHTML='<h2>Catalog browser</h2><label>Catalog<select><option value="arsenal_items">Equipment</option><option value="quick_items">Usable items</option><option value="skill_templates">Skills</option><option value="achievement_templates">Achievements</option><option value="quest_templates">Quests</option><option value="loot_templates">Loot boxes</option></select></label><label>Search<input type="search" placeholder="Search names, descriptions, rarity…"></label><button type="button">Refresh catalog</button><p role="status"></p><div class="overseer-catalog"></div>';
 const select=panel.querySelector('select'),search=panel.querySelector('input'),status=panel.querySelector('[role=status]'),list=panel.querySelector('.overseer-catalog');let records=[],generation=0;
 function paint(){const q=search.value.trim().toLowerCase();list.replaceChildren();for(const item of records.filter(x=>[x.name,x.description,x.rarity,x.kind,x.slot,x.content_class].join(' ').toLowerCase().includes(q))){const d=document.createElement('details');const s=document.createElement('summary');s.textContent=(item.name||item.title||'Untitled')+' · '+[item.archived?'ARCHIVED':null,item.content_class,item.rarity,item.kind,item.slot].filter(Boolean).join(' · ');const p=document.createElement('p');p.textContent=item.description||'No description';d.append(s,p);for(const key of ['heal','charges','cooldown','stat','required_level','strength','dexterity','constitution','intelligence','charisma'])if(item[key]!=null){const line=document.createElement('small');line.textContent=key+': '+item[key];d.append(line);}unboundEditor(d,item,select.value);archiveEditor(d,item,select.value,load);classificationEditor(d,item,select.value,load);authorityEditor(d,item,select.value,load);list.append(d);}status.textContent=list.children.length+' of '+records.length+' entries';}
 async function load(){const g=++generation;status.textContent='Loading…';const {data,error}=await api.from(select.value).select('*').limit(1000);if(g!==generation)return;if(error){records=[];list.replaceChildren();status.textContent=error.message;return;}records=(data||[]).sort((a,b)=>String(a.name||a.title||'').localeCompare(String(b.name||b.title||'')));paint();}
 select.onchange=load;search.oninput=paint;panel.querySelector('button').onclick=load;load();
}

function authorityEditor(panel,item,table,reload){
 const fields={arsenal_items:['name','description','rarity','strength','dexterity','constitution','intelligence','charisma'],quick_items:['name','description','rarity','heal'],skill_templates:['name','description','rarity','stat','charges','cooldown','required_level'],achievement_templates:['name','description']}[table];
 if(!fields)return;
 const form=document.createElement('form');form.className='overseer-crawler-form';
 const inputs={};
 for(const key of fields){const label=document.createElement('label');label.textContent=key.replaceAll('_',' ');let input;
 if(key==='rarity'||key==='stat'){input=document.createElement('select');for(const v of key==='rarity'?['Common','Uncommon','Rare','Epic','Legendary','Mythic']:['None','Strength','Dexterity','Constitution','Intelligence','Charisma']){const o=document.createElement('option');o.value=o.textContent=v;input.append(o);}}
 else {input=document.createElement(key==='description'?'textarea':'input');if(typeof item[key]==='number'){input.type='number';input.step='any';input.required=true;}}
 input.value=item[key]??'';inputs[key]=input;label.append(input);form.append(label);}
 const b=document.createElement('button');b.textContent='Save catalog changes';form.append(b);const status=document.createElement('p');status.setAttribute('role','status');form.append(status);
 form.onsubmit=async e=>{e.preventDefault();if(!confirm('Apply changes to '+item.name+'? All awarded copies use this template.'))return;const patch={};for(const key of fields)patch[key]=typeof item[key]==='number'?Number(inputs[key].value):inputs[key].value;b.disabled=true;try{const {data,error}=await api.from(table).update(patch).eq('id',item.id).select('id').single();if(error)throw error;status.textContent='Saved.';await reload();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};
 panel.append(form);
}

function authorityInventory(entry,c){
 const panel=document.createElement('details');const heading=document.createElement('summary');heading.textContent='Manage Inventory & Skills';panel.append(heading);const body=document.createElement('div');panel.append(body);entry.append(panel);
 async function load(){body.textContent='Loading…';const tables=[['arsenal_owned','arsenal_items','Equipment'],['quick_owned','quick_items','Usable items'],['skill_owned','skill_templates','Skills']];
 body.replaceChildren();for(const [table,join,label] of tables){const h=document.createElement('h3');h.textContent=label;body.append(h);const {data,error}=await api.from(table).select('*, '+join+'(*)').eq('crawler_id',c.id);if(error){body.append(document.createTextNode(error.message));continue;}if(!data.length)body.append(document.createTextNode('None'));
 for(const item of data){const d=document.createElement('div');d.className='overseer-crawler-form';const title=document.createElement('p');title.textContent=(item[join]?.name||'Unknown')+(item.remaining!=null?' · Remaining: '+item.remaining:'')+(item.equipped?' · Equipped':'');d.append(title);const status=document.createElement('p');
 function action(label,act,quantity){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=async()=>{const n=quantity?Number(quantity.value):null;if(quantity&&(!quantity.value||!Number.isInteger(n)||n<0||n>1000000)){status.textContent='Enter a valid quantity.';return;}if(!confirm(label+' for '+c.name+'?'))return;b.disabled=true;const {error}=await api.rpc('keeper_adjust_reward',{p_table:table,p_id:item.id,p_action:act,p_quantity:n});if(error){status.textContent=error.message;b.disabled=false;}else await load();};d.append(b);}
 if(table==='arsenal_owned'){title.textContent+=(item.revoked?' · REVOKED':' · Active');const b=document.createElement('button');b.type='button';b.textContent=item.revoked?'Restore equipment':'Revoke equipment';b.onclick=async()=>{if(!confirm(b.textContent+' for '+c.name+'?'))return;b.disabled=true;const {error}=await api.rpc('keeper_revoke_equipment',{p_id:item.id,p_revoked:!item.revoked});if(error){status.textContent=error.message;b.disabled=false;}else await load();};d.append(b);}
 if(table!=='arsenal_owned'){title.textContent+=item.revoked?' · REVOKED':' · Active';const b=document.createElement('button');b.type='button';b.textContent=item.revoked?'Restore reward':'Revoke reward';b.onclick=async()=>{if(!confirm(b.textContent+' for '+c.name+'?'))return;b.disabled=true;const {error}=await api.rpc('keeper_revoke_reward',{p_table:table,p_id:item.id,p_revoked:!item.revoked});if(error){status.textContent=error.message;b.disabled=false;}else await load();};d.append(b);}
 if(!item.revoked&&table==='quick_owned'){const q=document.createElement('input');q.type='number';q.min=0;q.max=1000000;q.value=item.remaining??0;q.setAttribute('aria-label','New remaining quantity');d.append(q);action('Set remaining quantity','replenish',q);}
 if(!item.revoked&&table==='skill_owned'){action('Recharge skill','recharge');action('Reset cooldown','cooldown');}d.append(status);body.append(d);}}
 }panel.addEventListener('toggle',()=>{if(panel.open)load();});
}
function authorityAudit(panel){const b=document.createElement('button');b.type='button';b.textContent='View administrative audit';const out=document.createElement('div');panel.append(b,out);b.onclick=async()=>{out.textContent='Loading…';const {data,error}=await api.from('keeper_admin_audit').select('*').order('changed_at',{ascending:false}).limit(100);out.replaceChildren();if(error){out.textContent=error.message;return;}for(const a of data){const d=document.createElement('details');const s=document.createElement('summary');s.textContent=new Date(a.changed_at).toLocaleString()+' · '+a.target_table+' · '+(a.after_state?.name||a.before_state?.name||a.target_id);const pre=document.createElement('pre');pre.style.whiteSpace='pre-wrap';pre.style.overflowWrap='anywhere';pre.textContent='Keeper: '+a.actor+'\nBefore: '+JSON.stringify(a.before_state,null,2)+'\nAfter: '+JSON.stringify(a.after_state,null,2);d.append(s,pre);out.append(d);}if(!data.length)out.textContent='No administrative changes yet.';};}

function classificationEditor(panel,item,table,reload){
 const wrap=document.createElement('div');wrap.className='overseer-crawler-form';const label=document.createElement('label');label.textContent='Content classification';const select=document.createElement('select');for(const v of ['Unclassified','Test','Campaign']){const o=document.createElement('option');o.value=o.textContent=v;select.append(o);}select.value=item.content_class||'Unclassified';label.append(select);wrap.append(label);const b=document.createElement('button');b.type='button';b.textContent='Save classification';wrap.append(b);const status=document.createElement('p');wrap.append(status);b.onclick=async()=>{if(!confirm('Classify '+(item.name||item.title||'this template')+' as '+select.value+'?'))return;b.disabled=true;const {error}=await api.from(table).update({content_class:select.value}).eq('id',item.id).select('id').single();if(error){status.textContent=error.message;b.disabled=false;}else await reload();};panel.append(wrap);
}

function archiveEditor(panel,item,table,reload){
 if(item.content_class!=='Test')return;
 const b=document.createElement('button');b.type='button';b.textContent=item.archived?'Restore archived template':'Archive test template';const status=document.createElement('p');panel.append(b,status);
 b.onclick=async()=>{if(!confirm(b.textContent+'? Existing awards are preserved.'))return;b.disabled=true;const {error}=await api.from(table).update({archived:!item.archived}).eq('id',item.id).eq('content_class','Test').select('id').single();if(error){status.textContent=error.message;b.disabled=false;}else await reload();};
}
function cleanSlatePanel(panel){
 const wrap=document.createElement('section');wrap.innerHTML='<h2>Project Clean Slate</h2><p>Archive test templates only. Existing awards remain intact. Linked templates may be blocked.</p><button type="button">Preview cleanup</button><div></div>';panel.prepend(wrap);const out=wrap.querySelector('div');const tables=['arsenal_items','quick_items','skill_templates','achievement_templates','quest_templates','loot_templates'];
 wrap.querySelector('button').onclick=async()=>{out.textContent='Scanning…';const rows=[];for(const table of tables){const {data,error}=await api.from(table).select('*').eq('content_class','Test').eq('archived',false);if(error){out.textContent=error.message;return;}for(const item of data)rows.push({table,item});}out.replaceChildren();for(const {table,item} of rows){const p=document.createElement('p');p.textContent=table+' · '+(item.name||item.title);out.append(p);}const b=document.createElement('button');b.type='button';b.style.cssText='background:#601d25;color:white;border-color:#f87171';b.textContent='ARCHIVE '+rows.length+' TEST TEMPLATES';b.disabled=!rows.length;out.append(b);const status=document.createElement('p');out.append(status);b.onclick=async()=>{if(!confirm('Archive these '+rows.length+' test templates? Existing awards are preserved.'))return;b.disabled=true;let count=0;const failures=[];for(const {table,item} of rows){const {error}=await api.from(table).update({archived:true}).eq('id',item.id).eq('content_class','Test').eq('archived',false).select('id').single();if(error)failures.push((item.name||item.title)+': '+error.message);else count++;}status.textContent='Archived '+count+'. '+failures.join(' | ')+' Refresh catalog or reopen Keeper Mode to update award lists.';};};
}

function unboundEditor(panel,item,table){
 if(!['arsenal_items','loot_templates','achievement_templates','quest_templates'].includes(table))return;
 const d=document.createElement('details');d.innerHTML='<summary>Linked rewards manager</summary><div></div>';panel.append(d);const body=d.querySelector('div');
 d.ontoggle=()=>{if(d.open)load();};
 async function load(){
 body.textContent='Loading links…';
 const box=table==='loot_templates',equipment=table==='arsenal_items';
 if(box||equipment){
 const q=api.from('loot_pool').select('template_id,item_id,weight,loot_templates(name),arsenal_items(name)').eq(box?'template_id':'item_id',item.id);
 const {data,error}=await q;if(error){body.textContent=error.message;return;}body.replaceChildren();
 const status=document.createElement('p');
 async function edit(b,i,w){if(!confirm(w===0?'Unlink reward?':'Change reward pool? Unopened boxes use the updated pool.'))return;const {error}=await api.rpc('keeper_edit_pool',{p_box:b,p_item:i,p_weight:w});if(error)status.textContent=error.message;else await load();}
 for(const row of data){const line=document.createElement('div');const label=document.createElement('p');label.textContent=(box?row.arsenal_items?.name:row.loot_templates?.name)+' · Weight '+row.weight;const weight=document.createElement('input');weight.type='number';weight.min=1;weight.max=1000000;weight.value=row.weight;const save=document.createElement('button');save.textContent='Save weight';save.onclick=()=>{if(weight.checkValidity())edit(row.template_id,row.item_id,Number(weight.value));};const remove=document.createElement('button');remove.textContent='Unlink';remove.onclick=()=>edit(row.template_id,row.item_id,0);line.append(label,weight,save,remove);body.append(line);}
 if(box&&!item.archived){const {data:items,error}=await api.from('arsenal_items').select('id,name').eq('archived',false).order('name');if(error){status.textContent=error.message;}else{const sel=document.createElement('select');for(const i of items.filter(i=>!data.some(r=>r.item_id===i.id)))sel.add(new Option(i.name,i.id));const add=document.createElement('button');add.textContent='Add reward';add.disabled=!sel.options.length;add.onclick=()=>edit(item.id,sel.value,1);body.append(sel,add);}}
 if(box){for(const t of ['achievement_templates','quest_templates']){const {data:links,error}=await api.from(t).select('*').eq('loot_template_id',item.id);if(error){status.textContent=error.message;continue;}for(const link of links){const p=document.createElement('p');p.textContent=(link.name||link.title)+' · '+t;const b=document.createElement('button');b.textContent='Unlink loot reward';b.onclick=async()=>{if(!confirm('Remove this loot reward link?'))return;const {error}=await api.from(t).update({loot_template_id:null}).eq('id',link.id).select('id').single();if(error)status.textContent=error.message;else load();};body.append(p,b);}}const {data:awards,error}=await api.from('loot_awards').select('id,opened_at').eq('template_id',item.id);const p=document.createElement('p');p.textContent=error?error.message:awards.length+' awarded · '+awards.filter(a=>!a.opened_at).length+' unopened';body.append(p);}
 body.append(status);
 }else{
 const {data:boxes,error}=await api.from('loot_templates').select('id,name').eq('archived',false).order('name');if(error){body.textContent=error.message;return;}const current=await api.from(table).select('loot_template_id').eq('id',item.id).single();if(current.error){body.textContent=current.error.message;return;}body.replaceChildren();const sel=document.createElement('select');sel.add(new Option('No loot reward',''));for(const b of boxes)sel.add(new Option(b.name,b.id));sel.value=current.data.loot_template_id||'';const save=document.createElement('button');save.textContent='Save reward link';const status=document.createElement('p');save.onclick=async()=>{if(!confirm('Change loot reward link?'))return;const {error}=await api.from(table).update({loot_template_id:sel.value||null}).eq('id',item.id).select('id').single();status.textContent=error?error.message:'Reward link saved.';};body.append(sel,save,status);
 }
 }
}

const whisperRpc=(action,args={})=>api.rpc('whisper_action',{p_action:action,...args});
function whisperKeeper(panel){
 panel.innerHTML='<h2>Project Whisper</h2><p>Monitoring applies only to messages sent in monitored mode. Players must acknowledge each change.</p><select><option value="private">Private</option><option value="monitored">Monitored</option><option value="disabled">Blackout</option></select><button>Apply privacy mode</button><p role="status"></p><button>Review monitored messages</button><div></div>';
 const sel=panel.querySelector('select'),[save,review]=panel.querySelectorAll('button'),status=panel.querySelector('[role=status]'),out=panel.querySelector('div');
 api.from('whisper_policy').select('*').single().then(({data})=>{if(data)sel.value=data.mode;});
 save.onclick=async()=>{if(!confirm('Change campaign communications privacy?'))return;const {error}=await whisperRpc('mode',{p_body:sel.value});status.textContent=error?error.message:'Privacy updated.';};
 review.onclick=async()=>{const {data,error}=await api.from('whisper_messages').select('*').eq('monitored',true).order('sent_at',{ascending:false}).limit(100);out.replaceChildren();if(error){out.textContent=error.message;return;}const {data:names}=await api.from('crawlers').select('id,name');const map=Object.fromEntries((names||[]).map(x=>[x.id,x.name]));for(const m of data){const p=document.createElement('p');p.textContent=(map[m.sender]||m.sender)+' → '+(map[m.recipient]||m.recipient)+': '+m.body;out.append(p);}if(!data.length)out.textContent='No monitored messages.';};
}
let whisperUid=null,whisperBusy=false;
async function whisperSync(){
 if(whisperBusy)return;whisperBusy=true;
 try{
 const uid=user?.id;let panel=document.getElementById('whisperPlayer');
 if(uid!==whisperUid){panel?.remove();panel=null;whisperUid=uid;}
 if(!uid)return;
 if(!panel){panel=document.createElement('section');panel.id='whisperPlayer';panel.innerHTML='<h2>CRAWLER COMMS</h2><p data-policy></p><button data-ack>Acknowledge privacy policy</button><label>Recipient<select></select></label><div data-history style="max-height:420px;overflow:auto"></div><form><textarea maxlength="2000" required placeholder="Transmit message…"></textarea><button>Send message</button></form><p role="status"></p>';document.getElementById('workspace').append(panel);
 const sel=panel.querySelector('select'),status=panel.querySelector('[role=status]');
 sel.onchange=()=>whisperSync();
 panel.querySelector('[data-ack]').onclick=async()=>{const {error}=await whisperRpc('ack',{p_revision:Number(panel.dataset.revision)});status.textContent=error?error.message:'Policy acknowledged.';whisperSync();};
 panel.querySelector('form').onsubmit=async e=>{e.preventDefault();const input=panel.querySelector('textarea'),btn=panel.querySelector('form button');btn.disabled=true;const {error}=await whisperRpc('send',{p_target:sel.value,p_body:input.value});status.textContent=error?error.message:'Message sent.';if(!error)input.value='';btn.disabled=false;whisperSync();};
 }
 const [policy,ack,own,dir]=await Promise.all([api.from('whisper_policy').select('*').single(),api.from('whisper_ack').select('revision').eq('user_id',uid).maybeSingle(),api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle(),whisperRpc('directory')]);
 if(user?.id!==uid)return;
 if(policy.error||own.error||dir.error){panel.querySelector('[role=status]').textContent=(policy.error||own.error||dir.error).message;return;}
 const p=policy.data,me=own.data?.id;if(!me)return;
 panel.dataset.revision=p.revision;panel.querySelector('[data-policy]').textContent=({private:'PRIVATE — only participants can read these messages in the app. Infrastructure administrators may access stored data.',monitored:'MONITORED — Keepers can review messages sent in this mode.',disabled:'BLACKOUT — sending disabled.'})[p.mode];
 const accepted=ack.data?.revision===p.revision;panel.querySelector('[data-ack]').hidden=accepted;const sel=panel.querySelector('select'),old=sel.value;const fingerprint=JSON.stringify(dir.data);if(sel.dataset.fingerprint!==fingerprint){sel.replaceChildren(new Option('Choose crawler',''));for(const x of dir.data)sel.add(new Option(x.name,x.id));sel.value=old;sel.dataset.fingerprint=fingerprint;}
 panel.querySelector('form button').disabled=!accepted||p.mode==='disabled'||!sel.value;
 const unread=await api.from('whisper_messages').select('id',{count:'exact',head:true}).eq('recipient',me).is('read_at',null);panel.dataset.count=unread.count||0;
 const nav=[...document.querySelectorAll('#nav button')].find(b=>b.textContent.includes('Comms'));if(nav)nav.textContent='Comms'+(unread.count?' ('+unread.count+')':'');
 const target=sel.value,history=panel.querySelector('[data-history]');if(!target){history.textContent='Choose a crawler to start a conversation.';return;}
 const {data,error}=await api.from('whisper_messages').select('*').or('and(sender.eq.'+me+',recipient.eq.'+target+'),and(sender.eq.'+target+',recipient.eq.'+me+')').order('sent_at',{ascending:false}).limit(100);
 if(user?.id!==uid||sel.value!==target)return;if(error){history.textContent=error.message;return;}
 const key=JSON.stringify(data);if(history.dataset.key!==key){history.replaceChildren();for(const m of data.slice().reverse()){const line=document.createElement('p');line.style.cssText='padding:10px;border:1px solid #35505e;border-radius:8px;overflow-wrap:anywhere;white-space:pre-wrap';line.textContent=(m.sender===me?'You':sel.selectedOptions[0].text)+' · '+new Date(m.sent_at).toLocaleString()+(m.monitored?' · Monitored':'')+'\n'+m.body;history.append(line);}history.dataset.key=key;history.scrollTop=history.scrollHeight;}
 if(document.body.dataset.playerTab==='Comms'&&data.some(m=>m.recipient===me&&!m.read_at))await whisperRpc('read',{p_target:target});
 }finally{whisperBusy=false;}
}
setInterval(()=>whisperSync().catch(console.error),4000);

function npcChat(panel,getPair,keeper){
 const history=document.createElement('div');history.style.cssText='max-height:360px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere';const form=document.createElement('form');form.innerHTML='<textarea required maxlength="2000" placeholder="Message…"></textarea><button>Send</button>';const status=document.createElement('p');panel.append(history,form,status);
 let busy=false,key='';
 async function refresh(){if(!panel.isConnected||busy)return;busy=true;try{const pair=getPair();if(!pair){history.textContent='Select a contact';form.hidden=true;key='';return;}form.hidden=!keeper&&!pair.can_send;const {data,error}=await api.from('npc_messages').select('*').eq('npc_id',pair.npc_id).eq('crawler_id',pair.crawler_id).order('sent_at',{ascending:false}).limit(100);const now=getPair();if(!now||now.npc_id!==pair.npc_id||now.crawler_id!==pair.crawler_id)return;if(error){history.textContent=error.message;return;}const next=JSON.stringify([pair.npc_id,pair.crawler_id,data]);if(next!==key){key=next;history.replaceChildren();for(const m of data.reverse()){const p=document.createElement('p');p.textContent=(m.from_npc?pair.name:'Crawler')+' · '+new Date(m.sent_at).toLocaleString()+'\n'+m.body;history.append(p);}history.scrollTop=history.scrollHeight;}}finally{busy=false;}}
 form.onsubmit=async e=>{e.preventDefault();const pair=getPair();if(!pair)return;const input=form.querySelector('textarea'),button=form.querySelector('button');button.disabled=true;const {error}=await api.rpc('npc_send',{p_npc:pair.npc_id,p_crawler:pair.crawler_id,p_body:input.value,p_from_npc:keeper});status.textContent=error?error.message:'Sent';if(!error)input.value='';button.disabled=false;refresh();};
 const timer=setInterval(()=>{if(!panel.isConnected){clearInterval(timer);return;}refresh().catch(console.error);},4000);refresh();return refresh;
}
function npcKeeper(panel,rows){
 panel.innerHTML='<h2>NPC Contact Manager</h2><form><label>Name<input name="name" required maxlength="120"></label><label>Description<textarea name="description"></textarea></label><button>Create NPC</button></form><label>NPC<select></select></label><h3>Grant contact to selected crawlers</h3><div data-roster></div><button data-all>Select all</button><label><input type="checkbox" data-send checked>Allow crawler messages</label><button data-grant>Grant / restore selected</button><button data-revoke>Revoke selected</button><p role="status"></p><div data-access></div><h3>Roleplay conversation</h3><select data-chat></select><div data-thread></div>';
 const sel=panel.querySelector('select'),chat=panel.querySelector('[data-chat]'),status=panel.querySelector('[role=status]'),roster=panel.querySelector('[data-roster]');let npcs=[],access=[];
 for(const c of rows){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.value=c.id;l.append(i,' '+c.name);roster.append(l);}
 panel.querySelector('[data-all]').onclick=()=>{for(const i of roster.querySelectorAll('input'))i.checked=true;};
 async function load(){const {data,error}=await api.from('npc_contacts').select('*').order('name');if(error){status.textContent=error.message;return;}npcs=data;const old=sel.value;sel.replaceChildren(new Option('Choose NPC',''));for(const n of data)sel.add(new Option(n.name,n.id));sel.value=old;await links();}
 async function links(){const old=chat.value;chat.replaceChildren(new Option('Choose crawler',''));const out=panel.querySelector('[data-access]');out.replaceChildren();access=[];if(!sel.value)return;const {data,error}=await api.from('npc_access').select('*').eq('npc_id',sel.value);if(error){status.textContent=error.message;return;}access=data;for(const a of data){const name=rows.find(c=>c.id===a.crawler_id)?.name||a.crawler_id;const p=document.createElement('p');p.textContent=name+' · '+(a.active?(a.can_send?'Two-way':'Receive only'):'Revoked');out.append(p);if(a.active)chat.add(new Option(name,a.crawler_id));}chat.value=old;refresh();}
 const refresh=npcChat(panel.querySelector('[data-thread]'),()=>sel.value&&chat.value?{npc_id:sel.value,crawler_id:chat.value,name:npcs.find(n=>n.id===sel.value)?.name}:null,true);
 sel.onchange=links;chat.onchange=refresh;
 panel.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await api.from('npc_contacts').insert({name:String(f.get('name')).trim(),description:String(f.get('description'))});status.textContent=error?error.message:'NPC created';if(!error){e.target.reset();load();}};
 async function grant(active){if(!sel.value)return;const ids=[...roster.querySelectorAll('input:checked')].map(i=>i.value);if(!ids.length)return;const can_send=panel.querySelector('[data-send]').checked;for(const id of ids){const existing=access.some(a=>a.crawler_id===id);if(!active&&!existing)continue;const q=existing?api.from('npc_access').update({active,can_send}).eq('npc_id',sel.value).eq('crawler_id',id):api.from('npc_access').insert({npc_id:sel.value,crawler_id:id,active,can_send});const {error}=await q;if(error){status.textContent=error.message;await links();return;}}status.textContent='Contact access updated';links();}
 panel.querySelector('[data-grant]').onclick=()=>grant(true);panel.querySelector('[data-revoke]').onclick=()=>grant(false);load();
}
let npcUid=null,npcBusy=false;
async function npcPlayerSync(){
 if(npcBusy)return;npcBusy=true;try{
 const uid=user?.id;let panel=document.getElementById('npcPlayer');if(uid!==npcUid){panel?.remove();panel=null;npcUid=uid;}if(!uid)return;
 const {data:own,error}=await api.from('crawlers').select('id').eq('owner_id',uid).maybeSingle();if(error||!own||user?.id!==uid)return;
 const result=await api.from('npc_access').select('npc_id,crawler_id,can_send,npc_contacts(name,description)').eq('crawler_id',own.id).eq('active',true);if(result.error||user?.id!==uid)return;
 if(!panel){panel=document.createElement('section');panel.id='npcPlayer';panel.innerHTML='<h2>NPC CONTACTS</h2><p>NPC conversations are operated and visible to Keepers.</p><select></select><p data-description></p><div data-thread></div>';document.getElementById('workspace').append(panel);panel.contacts=[];const sel=panel.querySelector('select');const refresh=npcChat(panel.querySelector('[data-thread]'),()=>{const a=panel.contacts.find(x=>x.npc_id===sel.value);return a?{...a,name:a.npc_contacts.name}:null;},false);sel.onchange=()=>{panel.querySelector('[data-description]').textContent=panel.contacts.find(x=>x.npc_id===sel.value)?.npc_contacts?.description||'';refresh();};}
 const sel=panel.querySelector('select'),old=sel.value;const data=result.data;const fingerprint=JSON.stringify(data);if(panel.dataset.fingerprint!==fingerprint){panel.contacts=data;sel.replaceChildren(new Option('Choose NPC',''));for(const a of data)sel.add(new Option(a.npc_contacts.name,a.npc_id));sel.value=old;panel.dataset.fingerprint=fingerprint;sel.onchange();}
 }finally{npcBusy=false;}
}
setInterval(()=>npcPlayerSync().catch(console.error),4000);

function flatlineKeeper(panel,rows){
 panel.innerHTML='<h2>PROJECT FLATLINE</h2><p>Official mortality is independent of combat HP. History is preserved.</p><label>Contact type<select data-kind><option value="npc">NPC</option><option value="crawler">Crawler</option></select></label><label>Character<select data-target></select></label><label>Life status<select data-life><option value="alive">Alive</option><option value="missing">Missing</option><option value="deceased">Deceased</option><option value="resurrected">Resurrected</option></select></label><label>Automated System response<textarea maxlength="2000" data-response></textarea></label><label><input type="checkbox" data-reveal>Reveal status before attempted contact</label><button data-save>Confirm life status</button><h3>Send official death announcement</h3><div data-recipients></div><button data-all>Select all</button><button data-announce>Send System announcement</button><p role="status"></p>';
 const q=s=>panel.querySelector(s),kind=q('[data-kind]'),target=q('[data-target]'),life=q('[data-life]'),response=q('[data-response]'),reveal=q('[data-reveal]'),status=q('[role=status]');const defaultResponse='The individual you are attempting to contact is deceased. This communication channel is no longer operational. Thank you for participating in the crawl.';
 for(const c of rows){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.value=c.id;l.append(i,' '+c.name);q('[data-recipients]').append(l);}
 q('[data-all]').onclick=()=>{for(const i of q('[data-recipients]').querySelectorAll('input'))i.checked=true;};
 async function load(){const type=kind.value;const result=type==='npc'?await api.from('npc_contacts').select('id,name').order('name'):{data:rows};if(kind.value!==type)return;if(result.error){status.textContent=result.error.message;return;}target.replaceChildren(new Option('Choose character',''));for(const x of result.data)target.add(new Option(x.name,x.id));}
 async function current(){if(!target.value)return;const id=target.value,type=kind.value;const {data,error}=await api.rpc('flatline_action',{p_action:'get',p_kind:type,p_target:id});if(id!==target.value||type!==kind.value)return;if(error){status.textContent=error.message;return;}life.value=data.status;response.value=data.response||defaultResponse;reveal.checked=!!data.reveal;}
 kind.onchange=load;target.onchange=current;response.value=defaultResponse;
 q('[data-save]').onclick=async()=>{if(!target.value||!response.value.trim())return;if(!confirm('Confirm '+life.value+' status for '+target.selectedOptions[0].text+'?'))return;const {error}=await api.rpc('flatline_action',{p_action:'set',p_kind:kind.value,p_target:target.value,p_status:life.value,p_response:response.value.trim(),p_reveal:reveal.checked});status.textContent=error?error.message:'Official status saved.';};
 q('[data-announce]').onclick=async()=>{if(!target.value)return;const {data,error}=await api.rpc('flatline_action',{p_action:'get',p_kind:kind.value,p_target:target.value});if(error||data.status!=='deceased'){status.textContent=error?error.message:'Confirm deceased status first.';return;}const ids=[...q('[data-recipients]').querySelectorAll('input:checked')].map(i=>i.value);if(!ids.length)return;const name=target.selectedOptions[0].text;if(!confirm('Announce death of '+name+' to '+ids.length+' crawlers?'))return;const batch=crypto.randomUUID();const result=await api.from('system_transmissions').insert(ids.map(id=>({crawler_id:id,batch_id:batch,title:'DECEASED: '+name.slice(0,100),body:data.response,severity:'Normal'})));status.textContent=result.error?result.error.message:'Death announcement transmitted.';};load();
}
async function flatlineNotice(panel,kind,id){
 let notice=panel.querySelector('[data-flatline]');if(!notice){notice=document.createElement('p');notice.dataset.flatline='';notice.style.color='#f87171';panel.prepend(notice);}if(!id){notice.textContent='';return;}const {data,error}=await api.rpc('flatline_action',{p_action:'get',p_kind:kind,p_target:id});if(!panel.isConnected||panel.querySelector('select')?.value!==id)return;notice.textContent=!error&&['missing','deceased'].includes(data.status)?data.status.toUpperCase()+' — '+(data.response||'Contact unavailable'):'';
}
setInterval(()=>{for(const [id,kind] of [['whisperPlayer','crawler'],['npcPlayer','npc']]){const panel=document.getElementById(id);if(panel&&user&&document.body.dataset.playerTab==='Comms')flatlineNotice(panel,kind,panel.querySelector('select')?.value).catch(console.error);}},4000);
