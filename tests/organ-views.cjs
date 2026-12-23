// Identical normal and isolated close views for both shipped modules.
const organs={
 stomach:[[23,251,15],74,.14],liver:[[-21,247,7],110,.15],
 kidney:[[-37,267,-22],66,-.18],small:[[0,317,0],110,.15],
 large:[[0,317,0],135,.12],lungs:[[-39,188,0],106,-.27],brain:[[0,39,0],88,.67]
};
async function view(p,id,close){
 return p.evaluate(({id,close,frame:[center,span,yaw]})=>{
  const cat={...atlasTour.cat};
  if(close)cat[id]=[cat[id][0],'',center,span,cat[id][4]];
  return shot({id,cat,isolate:close,skin:close?0:.5,t:.32,yaw}).canvas.toDataURL('image/jpeg',.97);
 },{id,close,frame:organs[id]});
}
module.exports={organs,view};
