import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const endpoint = 'https://rylaamkbnewprsuvwtvf.supabase.co';
const publishable = 'sb_publishable_hzPSPKKigRmyK7tdQW0O5A_YMklsFvQ';
const api = createClient(endpoint, publishable);
let user = null;
const el = id => document.getElementById(id);
const message = msg => { if(el('cloudStatus')) el('cloudStatus').textContent = msg; };
const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function authView(){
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
  const {data,error}=await api.from('crawlers').select('*').eq('owner_id',user.id).maybeSingle();
  if(error){message('Cloud load failed: '+error.message);return;}
  if(!data){message('No cloud character yet. Use Upload this local character first.');return;}
  if(!confirm('Replace the character in this browser with your saved cloud character? Export a local backup first if you want to keep it.'))return;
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
