const reefNames=['glowing-coral','ice-castle','garland','kelp','star','pellet']
function reefSprite(id){
 const i=reefNames.indexOf(id)
 const el=document.createElement('span')
 el.className='reef '+id
 el.style.backgroundPosition=(i%3*50)+'% '+(i<3?0:100)+'%'
 el.setAttribute('aria-label',id.replaceAll('-',' '))
 el.setAttribute('role','img')
 return el
}
function serveFood(){
 if(!pets.length||feed.length)return
 const tank=$('#tank')
 const count=Math.min(12,Math.max(4,pets.length))
 const available=[...pets]
 for(let i=0;i<count;i++){
   const x=.14+.72*(i+Math.random()*.6)/count
   const el=reefSprite(i%3?'star':'pellet')
   el.classList.add('food')
   el.hidden=true
   tank.append(el)
   // Reserve one morsel per fish before assigning another helping.
   const score=p=>Math.abs(p.x-x)+.32*p.y
   const fish=available.sort((a,b)=>score(a)-score(b)).shift()
   feed.push({x,y:0,el,fish,delay:Math.random()*1.25,age:0,speed:.11+Math.random()*.055,phase:i*2.7})
 }
 audio('bubble')
}
function driftFood(dt){
 const free=pets.filter(p=>!feed.some(f=>f.fish===p)&&!p.chew)
 feed=feed.filter(f=>{
   if(f.eaten||f.age>7||f.y>.96){f.el.remove();return false}
   if(!f.fish&&free.length)f.fish=free.shift()
   f.delay-=dt
   if(f.delay>0)return true
   f.age+=dt
   f.y+=dt*f.speed
   f.x+=dt*.04*Math.sin(f.age*3+f.phase)
   f.el.hidden=false
   f.el.style.left=f.x*100+'%'
   f.el.style.top=f.y*100+'%'
   f.el.style.transform='translate(-50%,-50%) rotate('+(reduced?0:f.age*80+f.phase*40)+'deg)'
   return true
 })
}
function seekFood(p,f,dt,tank,width){
 const rx=width/tank.clientWidth,ry=width/tank.clientHeight
 if(!f.side)f.side=p.x<f.x?1:-1
 if(f.x<rx)f.side=-1
 if(f.x>1-rx)f.side=1
 p.d=f.side
 const dx=f.x-p.x-p.d*rx*.45,dy=f.y-p.y+.025*ry
 const distance=Math.hypot(dx,dy)
 const k=Math.min(1,dt*.57/Math.max(.001,distance))
 p.x+=dx*k;p.y+=dy*k
 p.pitch=reduced?0:clamp(dy*100,-24,24)
 if(Math.hypot(dx*tank.clientWidth,dy*tank.clientHeight)<width*.095+4){
   f.eaten=true
   f.el.hidden=true
   p.chew=.38
   const x=(tank.offsetLeft+f.x*tank.clientWidth)/app.clientWidth
   const y=(tank.offsetTop+f.y*tank.clientHeight)/app.clientHeight
   burst(x,y,5)
   if(!reduced)for(let i=0;i<5;i++){
     const piece=document.createElement('i')
     piece.className='crumb'
     piece.style.left=f.x*100+'%'
     piece.style.top=f.y*100+'%'
     tank.append(piece)
     piece.animate([{transform:'scale(1)'},{transform:'translate('+(Math.random()*36-18)+'px,'+(5+Math.random()*19)+'px) scale(.2)',opacity:0}],{duration:420}).onfinish=()=>piece.remove()
   }
 }
}
