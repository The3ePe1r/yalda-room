export const groceries={
  apple:['سیب سرخ','🍎'],pear:['گلابی','🍐'],grapes:['انگور','🍇'],
  berry:['توت‌فرنگی','🍓'],donut:['دونات شکلاتی','🍩'],baklava:['باقلوای پسته‌ای','🥮'],
  pistachio:['پسته','🌱'],almond:['بادام','🌰']
}
export const stores={
  greengrocer:{title:'میوه‌فروشی',items:['apple','pear','grapes','berry']},
  bakery:{title:'شیرینی‌سرا',items:['donut','baklava']},
  roaster:{title:'آجیل‌فروشی',items:['pistachio','almond']}
}
export const emptyFridge=()=>({revision:0,stock:{}})
export function changeFridge(current,{revision,order,eat,store}){
  const {stock,revision:version}=current??emptyFridge()
  if(revision!==version)return
  const next={...stock}
  if(typeof eat==='string'&&Object.hasOwn(groceries,eat)&&order===undefined){
    if(!next[eat])return
    next[eat]--
  }else{
    if(eat!==undefined||!Array.isArray(order)||!order.length||order.length>6||new Set(order).size!==order.length)return
    if(typeof store!=='string'||!Object.hasOwn(stores,store))return
    for(const id of order){
      if(typeof id!=='string'||!stores[store].items.includes(id)||(next[id]||0)>=99)return
      next[id]=(next[id]||0)+1
    }
  }
  return {revision:version+1,stock:next}
}
