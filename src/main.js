'use strict'
const $=s=>document.querySelector(s), app=$('#app'), V=vocabulary, ids=V.map((_,i)=>i)
const modes=['Picture Catch','Reverse Catch','Mixed Catch']
const defaults={mode:2,count:20,words:ids,easy:false,sound:true,bonus:true,hints:true,voice:true}
const fresh=()=>({version:3,opt:{...defaults},pets:[],items:[],decor:{},history:[],game:null})
let data=fresh()
try{
 const d=JSON.parse(localStorage.getItem('penguin1'))
 // Keep collections and ongoing rounds from the old five-mode format.
 if(d?.version===1){
 const convert=i=>[0,0,1,2,3][i]
 d.opt.mode=convert(d.opt.mode)
 if(d.game){
 d.game.type=convert(d.game.type)
 d.game.types=(d.game.types||[]).filter(i=>i!==1).map(convert)
 delete d.game.reverse
 }
 d.version=2
 }
 if(d?.version===2){
   d.version=3
   d.opt.mode=[0,1,0,2][d.opt.mode]
   if(d.opt.words.length===1)d.opt.words.push(ids.find(i=>i!==d.opt.words[0]))
   const round=d.game
   if(round){
     round.types=(round.types||[]).filter(i=>i===0||i===1)
     if(round.type===2){
       round.type=0
       if(!round.extra)round.options=shuffle([round.id,...shuffle(d.opt.words.filter(i=>i!==round.id)).slice(0,3)])
     }
     delete round.spell
   }
 }
 if(d?.version===3&&Array.isArray(d.history)&&Array.isArray(d.pets)&&Array.isArray(d.items)&&d.items.every(i=>V[i])&&d.decor&&d.opt.words.length&&d.opt.words.every(i=>V[i])&&modes[d.opt.mode]){
 data=d
 if(!Array.isArray(d.opt.words)||!d.pets.every(n=>Number.isInteger(n)&&n>=0&&n<=6)||!Object.values(d.decor).every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)))throw Error();if(d.game&&(!Array.isArray(d.game.plan)||!d.game.plan.every(i=>V[i])||!d.game.stats?.review||!d.game.options?.every(i=>V[i])))d.game=null
 }
}catch{data=fresh()}
// Vocabulary belongs to the collection only, including in older saves.
for(const key of Object.keys(data.decor))if(/^gem[0-9]+$/.test(key))delete data.decor[key]
if(!data.scales||typeof data.scales!=="object")data.scales={}
data.owned=goods.map((_,i)=>Boolean(data.owned?.[i]||data.decor['shop'+i]))
let opt=data.opt,g=data.game,screen='',state='',fish=[],hook,held,keys={},drag,clock=0,elapsed=0,ctx,ac,voice,returnTo,particles=[],pets=[],feed=[],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
if(!data.perLessonBalance){
 data.perLessonBalance=true
 data.flakes=0
 if(g)g.earned=0
 save()
}
if(!Number.isSafeInteger(data.flakes)||data.flakes<0)data.flakes=0
function save(){data.game=g;try{localStorage.setItem('penguin1',JSON.stringify(data))}catch{}}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const img=(path,cl='')=>'<img draggable="false" alt="" class="'+cl+'" src="'+path+'">',icon=n=>img('assets/ui/'+n+'.svg'),obj=n=>'assets/objects/'+n+'.svg',animal=n=>'assets/fish/sprites/'+(n===6?'golden-fish':'fish-0'+(n+1))+'.svg',bird=n=>'assets/characters/penguin-'+n+'.webp'
const btn=(a,t,c='')=>'<button class="'+c+'" data-a="'+a+'">'+t+'</button>', pic=i=>img(V[i].image,'reward')
function audio(type){
 if(!opt.sound||!window.AudioContext)return
 if(ac?.state==='suspended')ac.resume()
 ac??=new AudioContext()
 const notes={reel:[330,370,415,466],success:[523,659,784,1047],splash:[450,270,190],bubble:[650,900],unlock:[392,523,659,784,1047]}[type]||[500]
 notes.forEach((f,i)=>{let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+i*.085;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(type==='bubble'?1.5:.94),t+.13);v.gain.setValueAtTime(.055,t);v.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+.3)})
}
function listen(i){return opt.voice?voice&&opt.sound?btn('say'+i,icon('sound')+'Listen'):'<button disabled>'+(opt.sound?'No English voice':'Sound off')+'</button>':''}
function voices(){voice=window.speechSynthesis?.getVoices().filter(v=>v.lang.startsWith('en')).sort((a,b)=>Number(b.lang==='en-US')-Number(a.lang==='en-US'))[0]}
voices();window.speechSynthesis?.addEventListener('voiceschanged',voices)
function clear(){keys={};drag=null}
function scene(name,html){
 clear();screen=name;particles=[];app.className=name;app.innerHTML=html;ctx=$('canvas')?.getContext('2d');resize()
}
function resize(){if(!ctx)return;let r=Math.min(devicePixelRatio,3);ctx.canvas.width=app.clientWidth*r;ctx.canvas.height=app.clientHeight*r;ctx.setTransform(r,0,0,r,0,0);if(screen==='game')layout();if(screen==='aqua')app.querySelectorAll('.decor').forEach(el=>el.reposition())}
window.onresize=resize
function modal(html){clear();$('.shade')?.remove();app.insertAdjacentHTML('beforeend','<div class="shade"><section class="panel" role="dialog" aria-modal="true">'+html+'</section></div>');for(let el of app.children)el.inert=!el.classList.contains('shade');$('.panel button:not(:disabled)')?.focus({preventScroll:true})}
function closePanel(){$('.shade')?.remove();for(let el of app.children)el.inert=false}
const sky='<div class="lake"></div>',canvas='<canvas></canvas>'
function menuButton(action,label,art){
 return btn(action,'<span class="badge">'+img(art)+'</span><span>'+label+'</span>','launch '+action)
}
function home(){
 scene('home',sky+img('assets/objects/winter-sled.png','sled')+'<div class="hero"><div class="hole"></div>'+img(bird('idle'),'bird')+'</div>'+canvas+'<a class="channel" href="https://t.me/cherryladyenglish" target="_blank" rel="noopener noreferrer" aria-label="Cherry Lady English on Telegram (opens in a new tab)" title="@cherryladyenglish"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="white" d="M2 11 21 3q2-1 1.5 1.5L19 20q-.3 2-2 .9l-7-5.3q-.8-.6.2-1.6l7.5-7q.5-.6-.3-.2L7 13.4q-.8.5-1.6.2L2 12.5q-2-.7 0-1.5Z"/></svg><span>@cherryladyenglish</span></a><section class="menu"><h1>Penguin<br>Fishing</h1><div class="subtitle">Christmas Catch</div>'+menuButton('play','Play','assets/ui/play-gem.svg')+menuButton('aquarium','My Aquarium',animal(0))+menuButton('teacher','Teacher’s Mode','assets/ui/book.svg')+'</section>')
}
function stats(s){return s?'<p>Completed '+s.n+' · First try '+s.first+' · Accuracy '+(s.n?Math.round(s.first/s.n*100)+'%':'—')+'</p><p>Mistakes '+s.errors+' · Hints '+s.hints+'</p>Review · '+(s.review.map(i=>V[i]?.en).join(', ')||'—'):''}
function teacher(){
 let check=(k,t,b)=>'<label><input type="checkbox" name="'+k+'" '+(b?'checked':'')+'>'+t+'</label>'
 let select=(k,a)=>'<select aria-label="'+k+'" name="'+k+'">'+a.map((v,i)=>'<option '+((k==='mode'?i:v)===opt[k]?'selected':'')+'>'+v+'</option>').join('')+'</select>'
 modal('<h2>Teacher’s Mode</h2><div class="row">'+select('mode',modes)+select('count',[10,15,20,25])+' tasks</div><div class="grid">'+['easy','sound','bonus','hints','voice'].map((k,i)=>check(k,['Easy (off = Normal)','Sound','Bonuses','Hints','Pronunciation'][i],opt[k])).join('')+'</div><div class="row">'+btn('all','Select All')+btn('none','Clear All')+'</div><div class="grid">'+V.map((v,i)=>check('w'+i,v.en,opt.words.includes(i))).join('')+'</div><p id="warn"></p><div class="row">'+btn('home','Back')+btn('start','Start Lesson','gold')+btn('reset','Clear collection')+'</div><h3>Results</h3>'+stats(g?.stats||data.history.at(-1)))
 $('.panel').onchange=validate;validate()
}
function chosen(){return ids.filter(i=>$('[name=w'+i+']').checked)}
function validate(){
 const insufficient=chosen().length<2
 $('#warn').textContent=insufficient?'Choose at least two words.':''
 $('[data-a=start]').disabled=insufficient
}
function start(){
 let plan=shuffle(opt.words),total=Math.min(opt.count,plan.length+Math.max(1,Math.ceil(plan.length/4)))
 if(opt.words.length===16)total=opt.count
 data.pets=[];data.petSizes=[];pets=[];feed=[]
 data.flakes=0;data.decor={};data.moved={};data.scales={}
 g={caught:[],plan:plan.slice(0,total),total,stats:{n:0,first:0,errors:0,hints:0,review:[]},types:[],options:[]}
 round(data.trained?'':'training')
}
function round(extra=''){
 let n=g.stats.n
 if(!extra&&n===g.total)return finish()
 if(n>=g.plan.length){
 let a=shuffle(opt.words).filter(i=>opt.words.length===1||i!==g.plan.at(-1))
 const score=i=>Number(g.stats.review.includes(i))*5+Number(i<2)-g.plan.filter(j=>j===i).length*10
 g.plan.push(a.sort((i,j)=>score(j)-score(i))[0])
 }
 g.earned=0;g.sizes=null;g.extra=extra;g.solved=false;g.errors=0;g.hint=false;g.id=g.plan[n]
 if(!extra){
 if(!g.types.length)g.types=shuffle([0,1])
 g.type=opt.mode===2?g.types.pop():opt.mode

 }
 let others=shuffle(opt.words.filter(i=>i!==g.id)).sort((a,b)=>Number(V[b].group===V[g.id].group)-Number(V[a].group===V[g.id].group))
 g.options=extra?[g.id]:shuffle([g.id,...others.slice(0,3)])
 g.colors=extra==='bonus'?[6]:shuffle([0,1,2,3,4,5])
 save();game()
}
function target(){
 let v=V[g.id]
 if(g.extra)return (g.extra==='bonus'?'Catch the golden fish!':'Drag the hook to the fish. Then reel in!')+btn('skip','Skip')
 return ['Catch the correct word!'+img(v.image),'Catch the matching picture!<b>'+v.en+'</b>'][g.type]
}
function transition(s){
 state=s;elapsed=0;clear()
 app.classList.toggle('hooked',s==='hooked')
}
function releaseFish(){
 if(state!=='hooked'||!held)return
 burst(hook.x,hook.y,7);audio('bubble')
 held.boost=.72
 held.dir=held.x>.45?-1:1
 held=null
 hook.auto=false
 hook.tension=0
 transition('returning')
 $('[data-a=reel]').textContent='Reel in'
 $('.tip').textContent='Drag or WASD · Space to drop / stop'
 hintButton()
}
const fishSizes=[.58,.76,.94,1.12]
data.petSizes=data.pets.map((_,i)=>fishSizes.includes(data.petSizes?.[i])?data.petSizes[i]:fishSizes[i%4])
// Legacy saves appended one ordinary fish per completed task across all lessons.
if(g&&!Array.isArray(g.caught)){
 const end=g.stats.n
 const count=Math.min(data.pets.length,end)
 const colors=data.pets.slice(data.pets.length-count)
 const sizes=data.petSizes.slice(data.petSizes.length-count)
 data.pets=[];data.petSizes=[];g.caught=[]
 colors.forEach((color,i)=>keepFish(g.plan[end-count+i],color,sizes[i]))
 save()
}
if(!g){data.pets=[];data.petSizes=[]}
function keepFish(key,color,size){
 if(g.caught.includes(key))return
 g.caught.push(key)
 data.pets.push(color)
 data.petSizes.push(size)
}
function game(resume=false){
 if(g.done)return finish()
 if(!resume){
 hook={x:.58,y:.36,auto:false};held=null
 if(!g.sizes){
   g.sizes=g.extra?[1.12]:shuffle(fishSizes)
   save()
 }
 const starts=shuffle([.18,.38,.55,.72])
 fish=g.options.map((id,i)=>({
   id,color:g.colors[i],size:g.sizes[i],x:starts[i],dir:starts[i]>.45?-1:1,
   speed:.17+Math.random()*.055,phase:Math.random()*Math.PI*2,
   change:.7+Math.random()*2,boost:0
 }))
 transition('ready')
 }
 scene('game',sky+'<div class="water"></div><div class="hole"></div><div class="hero">'+img(bird('fishing'),'bird')+'</div><div id="pond"></div>'+canvas+'<div class="task">'+target()+'</div><div class="hud"><span>'+Math.min(g.stats.n+(g.solved||g.extra==='bonus'?0:1),g.total)+' / '+g.total+'</span>'+balance()+['home','restart','fish','sound','pause'].map((n,i)=>'<button aria-label="'+['Home','Restart','Aquarium','Sound','Pause'][i]+'" data-a="'+['home','restart','aquarium','sound','pause'][i]+'">'+icon(n)+'</button>').join('')+'</div><div class="controls"><span class="tip">Drag or WASD · Space to drop / stop</span>'+['left','up','down','right'].map((n,i)=>'<button class="dir" aria-label="'+n+'" data-dir="'+n+'"><img alt="" style="transform:rotate('+[-90,0,180,90][i]+'deg)" src="assets/ui/arrow.svg"></button>').join('')+btn('release','Release · R')+btn('reel','Reel in','gold')+'</div>')
 $('[data-a=sound]').style.opacity=opt.sound?1:.5
 fish.forEach(f=>{
 let v=V[f.id],tag=g.extra?'':[v.en,img(v.image)][g.type]
 let el=document.createElement('div');el.className='swimmer';el.style.setProperty('--size',f.size);el.append(fishArt(f.color,'body'));if(tag)el.insertAdjacentHTML('beforeend','<div class="tag">'+tag+'</div>');app.insertBefore(el,$('canvas'));f.el=el
 })
 layout()
 if(state==='hooked')showCatch()
 if(g.solved){transition('feedback');reward()}
 else if(g.errors>=2)hintButton()
}
function layout(){
 if(!hook)return
 let W=app.clientWidth,H=app.clientHeight
 fish.forEach((f,i)=>{
 if(!f.el?.isConnected)return
 f.r=f.el.firstChild.offsetWidth/2/W;f.max=1-f.el.offsetWidth/W+f.r-.015
 const spacing=fish.length===1?0:.39/(fish.length-1)
 const amplitude=fish.length===4?.009:.016
 f.y=(fish.length===1?.59:.414+i*spacing)+amplitude*Math.sin(clock*2.7+f.phase)
 if(f!==held)f.x=clamp(f.x,f.r+.02,f.max)
 f.el.style.left=(f.x-f.r)*100+'%';f.el.style.top=f.y*100+'%'
 })
}
function fishArt(n,cls){
 const el=document.createElement('div')
 el.className=cls+' fishArt'
 const sprite=animal(n)
 el.innerHTML=img(sprite,'front')+img(sprite,'tail')
 return el
}
function showCatch(){
 app.classList.add('hooked')
 $('.toast')?.remove()
 $('.tip').textContent='Keep this fish?'
 $('[data-a=reel]').textContent='Reel in!'
}
function reel(){
 if(state==='hooked'||state==='fishing'){transition('reeling');audio('reel');if(held){$('.tip').textContent='Steer against the pull!';$('[data-a=reel]').textContent='Reeling…'}}
}
function space(){
 if(state==='hooked')reel()
 else if(['ready','fishing'].includes(state)){state='fishing';hook.auto=!hook.auto}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
function swimLake(f,dt){
 const practice=g.extra==='training'
 const pace=practice?.43:g.extra==='bonus'?1.25:opt.easy?.7:1
 f.change-=dt*pace
 f.boost=Math.max(0,f.boost-dt)
 if(!practice&&f.change<=0){
   f.change=1.5+Math.random()*2
   if(Math.random()<.42&&f.x>f.r+.1&&f.x<f.max-.08)f.dir*=-1
   f.boost=.72
 }
 const surge=Math.sin(Math.PI*f.boost/.72)
 const speed=f.speed*(1.34-.4*f.size)*pace*(1+.18*Math.sin(clock*3+f.phase)+.56*surge)
 f.x+=f.dir*speed*dt
 const min=f.r+.02
 if(f.x>=f.max||f.x<=min){
   f.dir=f.x>=f.max?-1:1
   f.x=clamp(f.x,min,f.max)
   f.change=Math.max(.85,f.change)
 }
 f.el.style.left=(f.x-f.r)*100+'%'
}
function step(dt,W,H){
 elapsed+=dt
 if(g.solved){
   if(elapsed>(g.extra?1.6:.85))next()
   return
 }
 if(state==='returning'){
   hook.y=Math.max(.36,hook.y-dt*.92)
   if(hook.y===.36)transition('ready')
 }
 if(state==='ready'&&(drag||Object.keys(keys).length))state='fishing'
 if(state==='fishing'){
 let dx=+!!keys.right-!!keys.left,dy=+!!keys.down-!!keys.up
 if(dy||drag)hook.auto=false
 hook.x=clamp(hook.x+(drag?clamp(drag.x-hook.x,-dt*.62,dt*.62):dx*dt*.36),.055,.945)
 hook.y=clamp(hook.y+(drag?clamp(drag.y-hook.y,-dt*.62,dt*.62):(dy||+hook.auto)*dt*.42),.355,.855)
 if(hook.y>=.855)hook.auto=false
 }
 if(state==='reeling'){
 if(!held)hook.y-=dt*.69
 else{
   // Reel against a short alternating pull. The catch always remains secured.
   const pull=Math.sin(elapsed*5.5)*held.dir
   const steerHint=pull>0?'left':'right'
   if(hook.hint!==steerHint){
     $('.dir.pull')?.classList.remove('pull')
     $('[data-dir='+steerHint+']').classList.add('pull')
     hook.hint=steerHint
   }
   const steer=drag?clamp((drag.x-hook.x)*9,-1,1):Number(!!keys.right)-Number(!!keys.left)
   const assist=Math.max(0,-pull*steer)
   const weight=held.size*(opt.easy?.78:1)
   hook.tension=weight*Math.abs(pull)
   hook.x=clamp(hook.x+dt*(pull*.29*weight+steer*.19+(hook.anchor-hook.x)*2.5),.055,.945)
   hook.y-=dt*(.51-.22*weight+.24*assist-.35*weight*Math.sin(elapsed*10))
   if(Math.floor(elapsed*4)!==Math.floor((elapsed-dt)*4))burst(hook.x,hook.y,3)
 }
 if(hook.y<=.28){
 hook.y=.28;hook.hint=null;$('.dir.pull')?.classList.remove('pull')
 if(!held){hook.y=.36;transition('ready')}
 else{transition('checking');audio('splash');burst(hook.x,.30)}
 }
 }
 if(state==='checking'&&elapsed>.48){
 if(g.extra||held.id===g.id)return win()
 else{mistake();transition('feedback');toast('Try again!');$('.bird').src=bird('surprised')}
 }
 if(state==='feedback'&&!g.solved&&elapsed>1.3){
 held=null;hook.y=.36;hook.auto=false;$('[data-a=reel]').textContent='Reel in';$('.tip').textContent='Drag or WASD · Space to drop / stop';transition('ready');$('.bird').src=bird('fishing');$('.toast')?.remove();hintButton()
 }
 layout()
 fish.forEach(f=>{
 if(f!==held){
 swimLake(f,dt)
 if(state==='fishing'&&hook.y>.365&&((hook.x-f.x)/(f.r*1.12))**2+((hook.y-f.y)/(f.r*W/H*.57+.014))**2<=1){
 held=f;hook.x=f.x;hook.y=f.y;hook.anchor=hook.x;hook.tension=0;transition('hooked');audio('bubble');burst(f.x,f.y);showCatch()
 }
 }
 let caught=f===held
 const beat=reduced||caught?1:1+.028*Math.sin(clock*(f.boost?17:10)+f.phase)
 f.el.firstChild.style.setProperty('--wag',(reduced?0:Math.sin(clock*(caught?22:f.boost?16:9)+f.phase)*12)+'deg')
 const tilt=reduced?0:caught?Math.sin(clock*15)*15-21:Math.cos(clock*2.7+f.phase)*3
 f.el.firstChild.style.transform='scaleX('+(f.dir*beat)+') rotate('+tilt+'deg)'
 if(f.el.children[1])f.el.children[1].hidden=caught&&state!=='hooked'
 f.el.style.zIndex=caught?2:1;f.el.style.opacity=held&&!caught&&state==='reeling'?.6:1
 if(caught){
 let jump=state==='checking'?.065*Math.sin(Math.PI*elapsed/.48):0
 let y=state==='feedback'&&!g.solved?.28+(f.y-.28)*Math.min(1,elapsed*2):hook.y-jump
 const cx=clamp(hook.x,f.r,state==='hooked'?f.max:1-f.r)
 f.el.style.left=(cx-f.r)*100+'%';f.el.style.top=y*100+'%'
 }
 })
}
function toast(t){$('.toast')?.remove();app.insertAdjacentHTML('beforeend','<div class="toast">'+t+'</div>')}
function mistake(){g.errors++;g.stats.errors++;if(!g.stats.review.includes(g.id))g.stats.review.push(g.id);save()}
function hintButton(){
 if(opt.hints&&g.errors>=2){
 let h=g.hint?V[g.id].en.slice(0,2)+'…':btn('hint','Hint')
 toast(h)
 }
}
function win(){
 if(g.solved)return
 transition('feedback');g.solved=true
 if(g.extra==='training'){data.trained=true;save();return round()}
 keepFish(g.extra==='bonus'?'gold-'+g.stats.n:g.id,held.color,held.size)
 if(g.extra==='bonus')data.decor[g.stats.n===5?'glowing-coral':'garland']??=g.stats.n===5?[.2,.81]:[.5,.13]
 else{
 earn();g.stats.n++;if(!g.errors)g.stats.first++
 if(!data.items.includes(g.id)){
 data.items.push(g.id)
 }
 }
 save();audio(g.extra?'unlock':'success');reward()
}
function reward(){
 $('.bird').src=bird('happy')
 $('.toast')?.remove()
 const task=$('.task')
 task.classList.add('caught')
 task.setAttribute('role','status')
 if(g.extra){
   const coral=g.stats.n===5
   task.innerHTML=reefSprite(coral?'glowing-coral':'garland').outerHTML+(coral?'Glowing coral':'Garland')+' for your aquarium!'
 }else{
   task.innerHTML=img(V[g.id].image)+'<b>✓ '+V[g.id].en+'</b>'
 }
 tally()
 $('.hud span').textContent=g.stats.n+' / '+g.total
 $('.controls').style.visibility='hidden'
 if(held)held.el.hidden=true
 burst(hook.x,.29)
}
function next(){
 transition('nextRound')
 if(g.extra==='training')data.trained=true
 round(!g.extra&&g.stats.n<g.total&&opt.bonus&&[5,10].includes(g.stats.n)?'bonus':'')
}
function finish(){
 if(!g.done){
 data.history.push(g.stats);data.decor['ice-castle']??=[.78,.8];g.done=true;save();audio('unlock')
 }
 aquarium()
}
function aquarium(){
 returnTo=screen==='game'&&!g.done?'game':'home'
 scene('aqua','<div class="room '+(data.dark?'night':'')+'"></div><h2>My Aquarium</h2><div id="tank"></div>'+canvas+'<div class="row">'+btn('back',returnTo==='game'?'Back to Fishing':'Home')+(g?.done?btn('new','New Game','gold'):'')+btn('feed','Feed fish')+btn('day','Day / Night')+btn('bubbles','Bubbles')+btn('collection','Christmas Treasures','gold')+btn('shop','Shop '+balance())+'</div>')
 feed=[]
 let tank=$('#tank')
 tank.onpointerdown=e=>{if(!e.target.closest('.decor'))closeEditor()}
 if(data.pets.length){
   data.decor.west??=[.09,.8]
   data.decor.east??=[.91,.8]
 }
 pets=data.pets.map((n,i)=>{
 let el=fishArt(n,'pet');el.dataset.size=data.petSizes[i];tank.append(el)
 let p={el,x:.1+Math.random()*.8,y:.13+Math.random()*.7,d:i%2?1:-1,s:.04+Math.random()*.08}
 el.onpointerdown=()=>{p.d*=-1;p.boost=.7;burst(.08+.84*p.x,.13+.63*p.y);audio('bubble')}
 return p
 })
 $('[data-a=feed]').disabled=!pets.length
 for(let [n,pos] of Object.entries(data.decor))placeDecor(n,pos)
}
function closeEditor(){
 $('#sizeEditor')?.remove()
 $('#tank .selected')?.classList.remove('selected')
 app.classList.remove('editing')
}
function editSize(el,n){
 closeEditor()
 app.classList.add('editing')
 el.classList.add('selected')
 const bar=document.createElement('div')
 bar.id='sizeEditor'
 bar.innerHTML='<label for="scale">Size</label><button aria-label="Smaller">−</button><input id="scale" type="range" min="40" max="200" step="5"><button aria-label="Larger">+</button><output for="scale"></output><button class="gold">Done</button>'
 app.append(bar)
 const range=bar.querySelector('input'),[minus,plus,done]=bar.querySelectorAll('button')
 function update(value){
   range.value=value
   data.scales[n]=range.valueAsNumber
   bar.querySelector('output').value=range.value+'%'
   minus.disabled=range.value===range.min
   plus.disabled=range.value===range.max
   el.reposition()
 }
 update(data.scales[n]??100)
 range.oninput=()=>update(range.value)
 range.onchange=save
 minus.onclick=()=>{update(range.valueAsNumber-10);save()}
 plus.onclick=()=>{update(range.valueAsNumber+10);save()}
 done.onclick=()=>{closeEditor();el.focus({preventScroll:true})}
 bar.onkeydown=e=>{if(e.key==='Escape')done.click()}
}
function placeDecor(n,pos){
 const tank=$('#tank')
 const bought=n.startsWith('shop'),plant=n==='west'||n==='east'
 if(!bought&&!plant&&!reefNames.includes(n))return
 const el=plant?document.createElement('span'):bought?ornament(Number(n.slice(4))):reefSprite(n)
 if(plant){
   el.className='plant'
   el.append(reefSprite('kelp'))
   el.setAttribute('aria-label','Seaweed')
 }
 el.classList.add('decor')
 el.setAttribute('role','button')
 el.tabIndex=0
 el.title='Select to resize'
 tank.append(el)
 const place=()=>{
   el.style.setProperty('--scale',clamp(Number(data.scales[n])||100,40,200)/100)
   const rx=el.offsetWidth/(2*tank.clientWidth),ry=el.offsetHeight/(2*tank.clientHeight)
   el.style.left=clamp(pos[0],rx,1-rx)*100+'%'
   const anchored=pos[1]>=.74&&pos[1]<=.82&&!data.moved?.[n]&&n!=='garland'
   el.style.top=(anchored?.98-ry:clamp(pos[1],ry,1-ry))*100+'%'
 }
 place()
 el.reposition=place
 el.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();editSize(el,n);$('#scale').focus()}
   if(e.key==='Escape')closeEditor()
 }
 let offsetX,offsetY
 el.onpointerdown=e=>{
   const rect=el.getBoundingClientRect()
   offsetX=e.clientX-rect.left-rect.width/2
   offsetY=e.clientY-rect.top-rect.height/2
   editSize(el,n)
   el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{
   if(!el.hasPointerCapture(e.pointerId))return
   data.moved??={};data.moved[n]=true
   const r=tank.getBoundingClientRect()
   pos[0]=clamp((e.clientX-r.left-offsetX)/r.width,0,1)
   pos[1]=clamp((e.clientY-r.top-offsetY)/r.height,0,1)
   place()
 }
 el.onlostpointercapture=save
}
function collection(){modal('<h2>Christmas Treasures · '+data.items.length+'/16</h2><div class="row cards">'+(data.items.map(i=>btn('card'+i,img(V[i].image)+V[i].en)).join('')||'Catch your first fish to unlock a treasure!')+'</div>'+btn('resume','Back'))}
function swim(dt,W,H){
 driftFood(dt)
 const tank=$('#tank')
 pets.forEach((p,i)=>{
 const width=p.el.offsetWidth
 const food=feed.find(f=>f.fish===p&&f.delay<=0)
 p.pitch=0
 p.chew=Math.max(0,(p.chew||0)-dt)
 if(food)seekFood(p,food,dt,tank,width)
 else{
   p.x+=dt*p.d*p.s*(p.boost>0?4:p.chew?.25:1)
   p.boost=(p.boost||0)-dt
   if(p.x<.09||p.x>.91)p.d=p.x>.5?-1:1
 }
 for(let q of pets){
 if(p===q)continue
 const span=(width+q.el.offsetWidth)/2,rx=span/tank.clientWidth,ry=.67*span/tank.clientHeight
 let dx=(p.x-q.x)/rx,dy=(p.y-q.y)/ry,d=Math.hypot(dx,dy)
 if(d<1.12){let push=dt*(1.12-d)*(food?.6:3)/Math.max(.05,d);p.x+=dx*rx*push;p.y+=dy*ry*push}
 }
 const margin=Math.max(.085,width/(2*tank.clientWidth))
 p.x=clamp(p.x,margin,1-margin);if(p.x===margin||p.x===1-margin)p.d=p.x>.5?-1:1
 p.y=clamp(p.y,Math.max(.07,width*.32/tank.clientHeight),.86)
 p.el.style.cssText='--wag:'+(reduced?0:Math.sin(clock*(food||p.boost>0?17:8)+i)*10)+'deg;--size:'+p.el.dataset.size+';left:'+p.x*100+'%;top:'+(p.y*100+(food||reduced?0:1.3*Math.sin(clock+i)))+'%;transform:translate(-50%,-50%) scaleX('+p.d+') rotate('+p.pitch+'deg) scaleY('+(reduced?1:1+.16*Math.sin(p.chew*24))+')'
 })
}
function pause(){modal('<h2>Paused</h2><p>Move with arrows or WASD, or drag in the water.</p><p>Space starts or stops the drop. When hooked, press R to release without a penalty, or Space to reel in. Follow the glowing arrows to reel faster.</p><div class="row">'+btn('resume','Resume','gold')+btn('new','New Game')+btn('home','Home')+'</div>')}
app.onclick=e=>{
 let a=e.target.closest('[data-a]')?.dataset.a
 if(!a)return
 if(a==='home')home()
 if(a==='play'){audio('bubble');start()}
 if(a==='teacher')teacher()
 if(a==='all'||a==='none'){ids.forEach(i=>$('[name=w'+i+']').checked=a==='all');validate()}
 if(a==='start'){
 opt.words=chosen();opt.mode=$('[name=mode]').selectedIndex;opt.count=+$('[name=count]').value
 for(let k of ['easy','sound','bonus','hints','voice'])opt[k]=$('[name='+k+']').checked
 start()
 }
 if(a==='reset'&&confirm('Clear all fish, treasures, decorations and snowflakes?')){if(g)g.caught=[];data.flakes=0;data.owned=[];data.items=[];data.pets=[];data.petSizes=[];data.decor={};data.moved={};data.scales={};save()}
 if(a==='restart')modal('<h2>Start over?</h2><p>Clear the tank and reset snowflakes to zero? You can place purchased items again for free.</p><div class="row">'+btn('resume','Cancel')+btn('new','Restart','gold')+'</div>')
 if(a==='new')start()
 if(a==='release')releaseFish()
 if(a==='pause')pause()
 if(a==='resume')closePanel()
 if(a==='sound'){opt.sound=!opt.sound;if(!opt.sound){window.speechSynthesis?.cancel();ac?.suspend()}else ac?.resume();$('[data-a=sound]').style.opacity=opt.sound?1:.5;save()}
 if(a==='reel')reel()
 if(a==='skip'&&g.extra&&!g.solved)next()
 if(a==='hint'&&!g.hint){g.hint=true;g.stats.hints++;hintButton();save()}
 if(a==='aquarium')aquarium()
 if(a==='back'){if(returnTo==='game')game(true);else home()}
 if(a==='shop')shop()
 if(a.startsWith('buy'))buy(Number(a.slice(3)))
 if(a==='collection')collection()
 if(a==='feed')serveFood()
 if(a==='day'){data.dark=$('.room').classList.toggle('night');save()}
 if(a==='bubbles'){data.noBubbles=!data.noBubbles;if(!data.noBubbles)burst(.5,.7);save()}
 let i=+a.replace(/\D/g,'')
 if(a.startsWith('card'))modal(pic(i)+'<h2>'+V[i].en+'</h2><div class="row">'+btn('show'+i,'Reveal')+listen(i)+btn('collection','Back')+'</div>')
 if(a.startsWith('show'))e.target.textContent=V[i].ru
 if(a.startsWith('say')){let u=new SpeechSynthesisUtterance(V[i].en);u.voice=voice;u.lang='en-US';u.rate=.8;speechSynthesis.speak(u)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game'&&!$('.shade'))pause()})
const dirs={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'}
window.onkeydown=e=>{
 if(screen!=='game'||$('.shade'))return
 if(e.code==='Escape')pause()
 if(e.code==='KeyR'&&!e.repeat)releaseFish()
 if(dirs[e.code]||e.code==='Space'){e.preventDefault();if(e.code==='Space'){if(!e.repeat)space()}else keys[dirs[e.code]]=true}
}
window.onkeyup=e=>delete keys[dirs[e.code]]
window.onblur=clear
app.onpointerdown=e=>{
 if(screen!=='game'||$('.shade'))return
 let b=e.target.closest('[data-dir]')
 if(b){keys[b.dataset.dir]=true;b.setPointerCapture(e.pointerId)}
 if(e.target.id==='pond'){e.target.setPointerCapture(e.pointerId);drag={};move(e)}
}
function move(e){if(drag){let r=app.getBoundingClientRect();drag.x=(e.clientX-r.x)/r.width;drag.y=(e.clientY-r.y)/r.height}}
app.onpointermove=move
app.onpointerup=app.onpointercancel=e=>{drag=null;let d=e.target.closest('[data-dir]')?.dataset.dir;if(d)delete keys[d]}
function burst(x,y,count=15){for(let i=0;i<count;i++)particles.push({x,y,v:Math.random()-.5,t:Math.random()*.7})}
const dots=Array.from({length:175},()=>[Math.random(),Math.random(),1+Math.random()*3])
function dot(x,y,r,b){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle='#cfffff88';ctx.lineWidth=1;ctx.fillStyle=b?'#aafaff25':'#ffffffcc';ctx.fill();if(b)ctx.stroke()
}
function pose(hero,s,lean){
 const angle=reduced?0:lean*Math.PI/180
 const breath=reduced?1:1+.014*Math.sin(clock*3)
 const bird=hero.querySelector('.bird')
 bird.style.transform='rotate('+angle+'rad) scaleY('+breath+')'
 const dx=.385*s,dy=-.48*s*breath
 if(!reduced&&clock%4.6>4.455&&bird.src.match(/(idle|fishing)\.webp/)){
   ctx.save()
   const bounds=hero.getBoundingClientRect(),base=app.getBoundingClientRect()
   ctx.translate(bounds.x-base.x+s*.5,bounds.y-base.y+s)
   ctx.rotate(angle);ctx.scale(s/300,breath*s/300);ctx.translate(-150,-300)
   for(const [x,y,w,h,angle] of [[173,112,19,17,-.28],[222,96,9,14,-.46]]){
     ctx.save();ctx.translate(x,y);ctx.rotate(angle)
     ctx.beginPath();ctx.ellipse(0,0,w,h,0,0,Math.PI*2)
     ctx.fillStyle='#ffedd9';ctx.fill()
     ctx.beginPath();ctx.moveTo(-w*.86,0);ctx.quadraticCurveTo(0,h*.56,w*.9,0)
     ctx.strokeStyle='#442532';ctx.lineWidth=2.5;ctx.stroke();ctx.restore()
   }
   ctx.restore()
 }
 return {x:.5*s+dx*Math.cos(angle)-dy*Math.sin(angle),y:s+dx*Math.sin(angle)+dy*Math.cos(angle)}
}
function draw(W,H){
 if(!reduced)dots.forEach(([x,y,r],i)=>{
 let b=screen==='aqua'||screen==='game'&&i%2
 if(b){
 if(screen==='aqua'&&(data.noBubbles||x<.09||x>.91||i%2))return
 dot(x*W+6*Math.sin(clock+i),H*((screen==='aqua'?.77:1)-(y+clock*r*.016)%1*.625),r*1.6,true)
 }else dot(x*W+9*Math.sin(i+clock),H*((y+clock*r*.026)%1)*(screen==='game'?.3:1),r*.75,false)
 })
 if(screen==='home'){
   const hero=$('.hero'),s=hero.offsetWidth
   const grip=pose(hero,s,0),x=hero.offsetLeft+grip.x,y=hero.offsetTop+grip.y
   const tip=hero.offsetLeft+s*1.22,t=hero.offsetTop+s*.115
   paintRod(ctx,x,y,s,tip,t,0)
   ctx.beginPath();ctx.moveTo(tip,t);ctx.lineTo(tip,hero.offsetTop+s*.97)
   ctx.strokeStyle='#253662';ctx.lineWidth=1.6;ctx.stroke()
   return
 }
 if(screen!=='game')return
 const h=$('.hero'),s=h.offsetWidth,u=hook.x*W,v=hook.y*H
 const left=(hook.x-.055)/.89*(W-1.38*s)
 const moving=Math.abs(left-(hook.previous??left))>.1
 hook.previous=left
 const jump=g.solved?Math.sin(Math.PI*Math.min(1,elapsed/.52))*.095:0
 const bob=reduced?0:s*(jump+(moving?Math.abs(Math.sin(left/s*12))*.035:0))
 const lean=state==='reeling'&&held?-5*hook.tension:state==='feedback'&&!g.solved?6*Math.sin(elapsed*9):0
 h.style.transform='translate('+left+'px,'+(-bob)+'px)'
 const grip=pose(h,s,lean)
 if(!reduced&&state==='checking'){
   const k=elapsed/.48
   ctx.save();ctx.globalAlpha=Math.max(0,1-k)
   ctx.beginPath();ctx.ellipse(u,.296*H,8+65*k,3+9*k,0,0,Math.PI*2)
   ctx.strokeStyle='#cbffff';ctx.lineWidth=3;ctx.stroke()
   for(let i=0;i<14;i++){
     const a=i*2.4
     dot(u+Math.cos(a)*k*92,H*.296-(30+i%5*11)*4*k*(1-k),2+i%3,false)
   }
   ctx.restore()
 }
 const x=left+grip.x,y=h.offsetTop+grip.y-bob
 const strain=held&&state!=='feedback'?(state==='hooked'?Math.min(1,elapsed*6):.64+.5*hook.tension):0
 const tip=left+s*1.35,t=h.offsetTop+s*(.28+strain*.22)-bob
 ctx.lineCap='round'
 function line(color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
 paintRod(ctx,x,y,s,tip,t,hook.y*30)
 ctx.beginPath();ctx.moveTo(tip,t)
 // Let the line bend at the water surface when the hook trails the rod.
 const surface=H*.294
 const entry=clamp(u,tip-s*.23,tip+s*.18)
 if(v-12>surface){
 ctx.lineTo(entry,surface)
 ctx.quadraticCurveTo(entry+(u-entry)*.55,surface+(v-12-surface)*.32,u,v-12)
 }else ctx.lineTo(u,v-12);line('#0d426a',3);line('#fff',1.6)
 ctx.beginPath();ctx.moveTo(u,v-12);ctx.lineTo(u,v+5);ctx.bezierCurveTo(u,v+20,u-19,v+14,u-13,v-2);ctx.lineTo(u-8,v+3);line('#0d3458',6);line('#fff',3)
 ctx.beginPath();ctx.arc(u,v-15,6,0,7);ctx.fillStyle='#ff4933';ctx.fill()
}
let last=0
function frame(ms){
 requestAnimationFrame(frame)
 let dt=Math.min(.04,(ms-last)/1000);last=ms
 if(!ctx||$('.shade'))return
 let W=app.clientWidth,H=app.clientHeight
 clock+=dt;ctx.clearRect(0,0,W,H)
 if(screen==='game')step(dt,W,H)
 if(screen==='aqua')swim(dt,W,H)
 draw(W,H)
 if(!reduced)particles=particles.filter(p=>{p.t-=dt;p.x+=p.v*dt*.16;p.y-=dt*.22;dot(p.x*W,p.y*H,4,true);return p.t>0})
}
Promise.all(["assets/objects/winter-sled.png","assets/objects/reef.png","assets/objects/shop.png",...V.map(v=>v.image),...['underwater','ice-lake','aquarium-room'].map(n=>'assets/backgrounds/'+n+'.webp'),...['idle','happy','fishing','surprised'].map(bird),...Array.from({length:7},(_,i)=>animal(i))].map(src=>new Promise((resolve,reject)=>{let i=new Image();i.onload=resolve;i.onerror=()=>reject(src);i.src=src}))).then(()=>{home();requestAnimationFrame(frame)}).catch(e=>app.textContent='Could not load '+e+'. Please reload.')
