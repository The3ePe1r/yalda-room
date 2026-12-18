// Pick a stable sequence so adding letters never moves earlier stars.
export function constellation(w,h,header,count){
 const stars=[], top=header+20,bottom=Math.max(top+45,h*.55)
 const moonX=w*.756, moonY=h*.242, radius=Math.min(h*.074,w*.089)+16
 const anchors=[[.17,.23],[.85,.72],[.41,.84],[.58,.12]]
 let seed=833
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<count;i++){
 let best=-1,point
 for(let k=0;k<200;k++){
 const [u,v]=k===0&&anchors[i]?anchors[i]:[random(),random()]
 const x=24+(w-48)*u,y=top+(bottom-top)*v
 if(Math.hypot(x-moonX,y-moonY)<radius)continue
 let distance=Infinity
 for(const s of stars)distance=Math.min(distance,Math.max(Math.abs(x-s.x),Math.abs(y-s.y)))
 if(distance>best){best=distance;point={x,y}}
 if(k===0&&anchors[i]&&distance>46)break
 }
 stars.push(point)
 }
 return stars.map(p=>({...p,hit:Math.floor(Math.min(44,...stars.filter(q=>q!==p).map(q=>Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y)))))}))
}
