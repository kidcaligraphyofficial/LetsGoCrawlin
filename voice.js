(()=>{
'use strict';
const defaults={enabled:false,volume:0.75,tts:false};
let prefs={...defaults};try{prefs={...defaults,...JSON.parse(localStorage.getItem('lgc-voice')||'{}')}}catch{}
prefs.volume=Math.max(0,Math.min(1,Number(prefs.volume)||0));
let unlocked=false,active=null,sequence=0;
// A real interaction in each page session enables subsequent system announcements.
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>{if(prefs.enabled)unlocked=true;},{capture:true});
const clips={};
fetch('./voice-library.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('library unavailable');return r.json()}).then(data=>{for(const [key,values] of Object.entries(data))if(Array.isArray(values))clips[key]=values.filter(v=>typeof v==='string'&&/^audio\/[a-z0-9_-]+\.mp3$/i.test(v));}).catch(()=>{});
const catalog=[
['achievement','New achievement','NEEEW ACHIEVEMENT!'],
['loot-bronze','Bronze loot box',"Congratulations! Here's something barely worth having."],
['quest-new','New quest','Congratulations! You have more responsibilities!'],
['quest-complete','Quest complete','You actually did it. How deeply unsettling.'],
['quest-failed','Quest failed',"I'd call you a disappointment, but that implies I had expectations."],
['broadcast-emergency','Emergency','Attention! You should probably duck.'],
['crawler-death','Crawler death','And another one bites the dust.'],
['descent','Floor descent','Going down! Your life expectancy, that is.'],
['critical-success','Critical success','Even a broken clock is right twice a day!'],
['critical-failure','Critical failure','That was certainly a decision. Not a good decision.'],
['taunt','System taunt','Have you considered not doing that?'],
['test','Welcome crawler','System audio online. Good luck, crawler. You will need it.']];
function save(){try{localStorage.setItem('lgc-voice',JSON.stringify(prefs))}catch{}}
function stop(){sequence++;if(active){active.pause();active=null;}if('speechSynthesis' in window)window.speechSynthesis.cancel();}
function speak(line){if(!prefs.tts||!('speechSynthesis' in window)||!line)return;const u=new SpeechSynthesisUtterance(String(line).slice(0,10000));u.volume=prefs.volume;u.rate=.95;window.speechSynthesis.speak(u);}
let provider=null;
async function play(event,line,exact=null){if(!prefs.enabled||!unlocked||prefs.volume===0)return;stop();const token=sequence;let choices=clips[event]||[];if(provider){try{const url=await provider(event,exact);if(token!==sequence)return;if(url)choices=[url];}catch{if(token!==sequence)return;}}if(!choices.length){speak(line);return;}const a=new Audio(choices[Math.floor(Math.random()*choices.length)]);active=a;a.volume=prefs.volume;const fallback=()=>{if(token===sequence){active=null;speak(line);}};a.addEventListener('error',fallback,{once:true});a.play().catch(()=>{if(active===a)fallback();});}
window.systemVoice={play,stop,catalog,setProvider:p=>{provider=p;},previewExact:(key,line,id)=>{unlocked=true;return play(key,line,id);},hasClip:key=>Boolean(clips[key]?.length),preview:(key,line)=>{unlocked=true;return play(key,line);}};
const panel=document.createElement('section');panel.id='voiceSettings';panel.innerHTML='<h2 style="color:#43e7c4">System audio · PROJECT LOUDMOUTH</h2><p>Audio is optional. Enable it on each device after opening the app.</p><label><input id="voiceEnabled" type="checkbox"> Enable System audio</label><label>Volume <span id="voicePercent"></span><input id="voiceVolume" type="range" min="0" max="100" step="5"></label><label><input id="voiceTts" type="checkbox"> Use device text-to-speech when no recording is available</label><button id="voiceActivate" type="button">Activate / test audio</button> <button id="voiceStop" type="button">Stop audio</button><p id="voiceStatus" role="status"></p>';
document.getElementById('view').after(panel);
const $=id=>document.getElementById(id),enabled=$('voiceEnabled'),volume=$('voiceVolume'),tts=$('voiceTts'),status=$('voiceStatus');
enabled.checked=prefs.enabled;volume.value=Math.round(prefs.volume*100);tts.checked=prefs.tts;$('voicePercent').textContent=volume.value+'%';
enabled.onchange=()=>{prefs.enabled=enabled.checked;save();if(!prefs.enabled)stop();status.textContent=prefs.enabled?'Press Activate / test audio to allow playback.':'System audio muted.';};
volume.oninput=()=>{prefs.volume=Number(volume.value)/100;$('voicePercent').textContent=volume.value+'%';if(active)active.volume=prefs.volume;if(!prefs.volume)stop();save();};
tts.onchange=()=>{prefs.tts=tts.checked;save();if(!prefs.tts)stop();};
$('voiceActivate').onclick=()=>{unlocked=true;prefs.enabled=true;enabled.checked=true;save();status.textContent=prefs.tts?'Audio activated. Testing device voice.':'Audio activated. Recorded clips are not installed yet.';play('test','System audio online. Good luck, crawler. You will need it.');};
$('voiceStop').onclick=stop;
document.addEventListener('close',e=>{if(['systemInterrupt','questInterrupt','descentInterrupt','jackpotReveal','broadcastInterrupt'].includes(e.target.id))stop();},true);
const style=document.createElement('style');style.textContent='#voiceSettings{display:none}body[data-player-tab="Settings"] #voiceSettings{display:block}#voiceSettings input[type=checkbox]{width:auto;margin-right:8px}#voiceSettings input[type=range]{width:100%}';document.head.append(style);
})();