// Floor divan. The long rails recede towards the high back on the left.
// Rasterise the profiles on the same integer grid as the korsi.
export function divan(c){
 const ink='#231329',plum='#4e142c',amber='#e8964c',gold='#ffd07b',teal='#24767b'
 function pixel(x,y,k,w=1,h=1){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
 function profile(points,x){
 for(let i=2;i<points.length;i+=2){
 const a=points[i-2],b=points[i]
 if(x<=b)return Math.round(points[i-1]+(points[i+1]-points[i-1])*(x-a)/(b-a))
 }
 return points.at(-1)
 }
 function strip(top,base,shade){
 for(let x=top[0];x<=top.at(-2);x++){
 const a=profile(top,x),b=profile(base,x)
 for(let y=a;y<=b;y++)pixel(x,y,shade(y-a,b-y,x,y))
 }
 }
 function diamond(x,y,r,k){
 for(let j=-r;j<=r;j++)pixel(x-r+Math.abs(j),y+j,k,2*(r-Math.abs(j))+1)
 }
 // Low continuous plinth with two steps of walnut and brass.
 strip([11,65,56,41,125,49,128,54],[11,69,14,75,20,78,87,87,95,86,125,65,128,60],
 (t,b,x)=>b<2||t<2||x===128?ink:b<4?'#552032':b===4?'#a95334':b===5?amber:b<8?'#73302c':ink)
 // Rolled crest, shaded return and inset peacock velvet.
 const crown=[1,29,3,23,8,19,17,16,24,11,30,5,36,2,43,2,48,5,51,11,57,38]
 // A slim walnut return two pixels above and three behind the front rim.
 const rear=crown.map((v,i)=>v-(i%2?2:3))
 strip(rear,[-2,31,4,62,12,70,54,39],(t,b,x,y)=>{
 const edge=Math.min(t,b,x+2+Math.floor((31-y)*.16))
 return edge<1?ink:edge<2?'#773337':edge<3?'#9c4938':'#4a1d30'
 })
 strip(crown,[1,31,7,64,16,72,57,41],(t,b,x,y)=>{
 const edge=Math.min(t,b,x-1+Math.floor((31-y)*.16),56-x)
 if(edge<2)return ink
 if(edge<5)return edge===2?'#b56836':'#713232'
 if(edge<7)return '#421b2a'
 if(edge===7)return gold
 if(edge===8)return '#a95837'
 if(edge<11)return '#123047'
 if(edge===11)return '#4a9a8b'
 return t<16?'#28737a':t<24?'#205865':t<31?'#184356':'#102e43'
 })
 for(let i=0;i<3;i++){
 const x=19+i*11,y=35-i*6
 diamond(x,y,4,'#1b4b5a');diamond(x,y,2,'#0f3041')
 pixel(x-1,y,amber,3);pixel(x,y-1,gold);pixel(x,y+3,'#488c83',2)
 }
 // Low far rail is hidden behind the seat at its foot.
 strip([48,17,51,12,56,13,64,20,77,24,99,26,111,24,116,21,121,22,125,27],
 [48,37,120,47,125,39],(t,b,x)=>t<2||b<2||x===125?ink:t===2?gold:t<5?'#cf5941':t<8?'#a7203b':t===8?amber:'#64172f')
 const front=[15,62,86,72,95,71,125,50,128,46]
 // Boxed seat, double welt and a warm highlight on the turned edge.
 strip([15,55,50,32,58,31,119,38,125,40,128,44],
 [15,72,85,81,94,80,124,59,128,53],(t,b,x,y)=>{
 const depth=y-profile(front,x)
 if(t<2||b<2||x===128)return ink
 if(depth>0)return b===2?'#ae5538':depth<3?'#841932':'#5c1629'
 if(depth===0)return amber
 if(depth>=-2)return '#d84239'
 if(t<4)return '#65132d'
 if(t<6||t<9&&depth<-15)return '#871730'
 return depth>=-5?'#c83239':'#b42438'
 })
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
 const x=47+i*21+j*12,y=52+i*2-j*9
 pixel(x-3,y+1,'#da5543',7);pixel(x-3,y,'#991733',7)
 pixel(x-1,y-1,plum,3,2);pixel(x,y-1,amber)
 }
 // A carved, tapering side panel with a running tulip border.
 const rail=[6,44,8,39,12,36,17,36,23,39,28,44,36,48,48,51,62,52,71,51,78,47,83,46,89,48,93,54]
 strip(rail,[6,55,9,65,15,70,23,72,81,80,89,78,93,70],(t,b,x)=>{
 if(t<2||b<2||x===6||x===93)return ink
 if(t===2)return gold
 if(t<5)return '#da6047'
 if(t<8)return '#ae1f3a'
 if(t<10||b<4)return plum
 if(b<6&&x>75)return plum
 if(t===10||b===4)return amber
 if(t===11||b===5)return '#8b452f'
 return '#153a50'
 })
 for(let j=0;j<5;j++){
 const x=16+j*12,y=[57,62,65,67,68][j]
 for(const d of [-1,1]){
 pixel(x+d*2,y-3,amber);pixel(x+d,y-2,'#ec6745',1,3)
 pixel(x+d*4,y,teal);pixel(x+d*3,y+1,'#58ae93');pixel(x+d*2,y+2,teal)
 }
 pixel(x,y-3,gold,1,3);pixel(x,y,'#dc4937');pixel(x,y+1,amber,1,3)
 }
 // Rounded end cap follows the rail instead of protruding past the seat.
 for(let y=-15;y<=15;y++)for(let x=-10;x<=10;x++){
 const r=Math.hypot(x,y*.66)
 if(r<=10)pixel(83+x,62+y,r>8.5?ink:r>7.5?amber:r>6?plum:y<0?'#b5263e':'#8c1a34')
 }
 diamond(83,62,5,amber);diamond(83,62,4,plum);diamond(83,62,3,teal);diamond(83,62,1,gold)
}
