const goods=[
 ['Pearl shell',3,.18,.72],['Starfish',4,.42,.48],['Pirate ship',9,.65,.63],
 ['Igloo',5,.34,.65],['Lighthouse',8,.86,.48],['Christmas tree',7,.12,.43]
]
function ornament(index){
 const el=document.createElement('span')
 el.className='ornament'
 el.style.backgroundPosition=(index%3*50)+'% '+(index>2?100:0)+'%'
 el.setAttribute('role','img')
 el.setAttribute('aria-label',goods[index][0])
 return el
}
function balance(){
 return '<span class="wallet" aria-label="'+data.flakes+' snowflakes">❄ '+data.flakes+'</span>'
}
function earn(){
 g.streak=g.errors?0:(g.streak||0)+1
 g.earned=g.streak&&g.streak%3===0?3:1
 data.flakes+=g.earned
}
function tally(){
 const wallet=$('.wallet')
 wallet.outerHTML=balance()
 if(!g.earned||g.extra)return
 const token=document.createElement('b')
 token.className='flakeGain'
 token.textContent='+'+g.earned+' ❄'
 app.append(token)
 const rect=app.getBoundingClientRect(),to=$('.wallet').getBoundingClientRect()
 const x=to.x-rect.x+to.width/2-24,y=to.y-rect.y
 token.style.left=x+'px';token.style.top=(y+to.height)+'px'
 if(!reduced)token.animate([
 {transform:'translate('+(hook.x*rect.width-x)+'px,'+(.3*rect.height-y)+'px) scale(1.3)'},
 {transform:'translate(0,0) scale(1)',offset:.75},
 {opacity:0}],{duration:790,fill:'forwards'})
}
function shop(){
 const cards=goods.map(([name,price],i)=>{
 const own=!!data.decor['shop'+i]
 return '<button data-a="buy'+i+'" '+(own||(!data.owned[i]&&data.flakes<price)?'disabled':'')+'>'+ornament(i).outerHTML+name+'<b>'+(own?'In tank':data.owned[i]?'Place':'❄ '+price)+'</b></button>'
 }).join('')
 modal('<div class="shopHead"><strong>Snowflake Shop</strong>'+balance()+'</div><p>Earn 1 ❄ per catch and 2 extra for 3 first tries in a row.</p><div class="wares">'+cards+'</div>'+btn('resume','Back to aquarium'))
}
function buy(index){
 const item=goods[index],key='shop'+index
 if(!item||data.decor[key])return
 if(!data.owned[index]){
   if(data.flakes<item[1])return
   data.flakes-=item[1]
   data.owned[index]=true
 }
 data.decor[key]=item.slice(2)
 save();closePanel()
 placeDecor(key,data.decor[key])
 $('[data-a=shop]').innerHTML='Shop '+balance()
 audio('unlock')
}
