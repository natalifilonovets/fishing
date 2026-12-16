// Local coordinates use the penguin's height as 100 units.
function paintRod(c,x,y,size,tipX,tipY,turn){
 c.save()
 c.translate(x,y)
 c.scale(size/100,size/100)
 const w=100*(tipX-x)/size,h=100*(tipY-y)/size
 const point=t=>[w*t, -94*t*(1-t)+h*t*t]
 const gold=['#80410e','#f3ab33','#fff7a2','#f8b32e','#883308']
 const red=['#400e22','#c12423','#ff8154','#bc162c','#501027']
 function gradient(a,b,d,e,colors){
   const g=c.createLinearGradient(a,b,d,e)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
   return g
 }
 function disk(a,b,r,colors){
   c.beginPath();c.arc(a,b,r,0,Math.PI*2)
   c.fillStyle=gradient(a-r,b-r*.5,a+r,b+r*.5,colors);c.fill()
   c.lineWidth=.4;c.strokeStyle='#421626';c.stroke()
 }
 function segment(a,b,r,color){
   c.beginPath();c.moveTo(...a);c.lineTo(...b)
   c.strokeStyle=color;c.lineWidth=r;c.stroke()
 }
 c.lineCap='round'
 // Tapered lacquered blank and its reflected strip of light.
 // Paint each layer continuously so overlapping segments have no seams.
 for(const [offset,width,color] of [[0,1.18,'#33162a'],[0,1,'#812321'],[-.1,.7,'#e84a23'],[-.27,.15,'#ffb873']]){
   for(let i=0;i<36;i++){
     const t=i/36,a=point(t),b=point((i+1)/36)
     const r=4.2-3*t
     segment([a[0],a[1]+offset*r],[b[0],b[1]+offset*r],r*width,color)
   }
 }
 for(const t of [.29,.53,.75,.96]){
   const [a,b]=point(t),r=4.2-3*t
   c.save();c.translate(a,b);c.rotate(Math.atan2(-94+2*t*(94+h),w))
   c.fillStyle=gradient(0,-r*.6,0,r*.6,gold)
   c.fillRect(-1,-r*.6,2,r*1.2)
   c.restore()
 }
 const guides=[.32,.56,.78,1].map(t=>{
   const [a,b]=point(t)
   const r=1.5-t*.75
   c.beginPath();c.arc(a,b+r,r,0,Math.PI*2)
   c.strokeStyle='#301834';c.lineWidth=1.15;c.stroke()
   c.strokeStyle='#ffe49c';c.lineWidth=.47;c.stroke()
   return [a,b+r]
 })
 c.beginPath();c.moveTo(6,1)
 for(const p of guides)c.lineTo(...p)
 c.strokeStyle='#381c44';c.lineWidth=.57;c.stroke()
 c.strokeStyle='#efffff';c.lineWidth=.27;c.stroke()
 // Wrapped cork grip in the flipper.
 c.save();c.rotate(Math.atan2(w,94))
 c.fillStyle=gradient(-3,0,3,0,['#582411','#c16c2b','#ffd691','#cb6b25','#542139'])
 c.beginPath();c.roundRect(-3,-13,6,20,2);c.fill()
 for(let n=-12;n<=6;n+=2){
   c.fillStyle=n===-12||n===6?gradient(-3,0,3,0,gold):'#71301677'
   c.fillRect(-3,n,6,n===-12||n===6?1.6:.38)
 }
 c.restore()
 // Brass spool with enamel side plate and rotating handle.
 segment([3,-6],[7,1],2.7,'#72301b')
 disk(6,0,6.6,gold)
 disk(7.4,.5,6.2,red)
 disk(7.4,.5,4.7,gold)
 disk(7.4,.5,3.8,['#121733','#265576','#142042'])
 c.translate(7.4,.5);c.rotate(turn)
 for(let i=0;i<6;i++){
   c.rotate(Math.PI/3);disk(2.85,0,.62,gold)
 }
 segment([0,0],[4.4,2.4],1.45,'#ffcc68')
 disk(0,0,1.35,gold);disk(4.4,2.4,1.5,red)
 c.restore()
}
