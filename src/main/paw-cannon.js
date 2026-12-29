// The desktop hook only relays positions while firework aiming is armed.
function createCannon({screen},pet,globalActive=()=>true){
  let round=null;
  function pointShot(){
    if(!round?.fireworks||!globalActive())return;
    const {x,y}=screen.getCursorScreenPoint();
    pet.send('pet:cannon-point',{token:round.token,point:[x,y]});
  }
  async function act(op,token,flag=0){
    if(!Number.isSafeInteger(token)||token<1)return null;
    if(op==='open'){
      round={token,fireworks:false};
      return {status:'open'};
    }
    if(!round||round.token!==token)return null;
    if(op==='close')round=null;
    if(op!=='fireworks'||(flag!==0&&flag!==1))return null;
    round.fireworks=flag===1;
    return {status:'fireworks',enabled:round.fireworks,global:globalActive()};
  }
  return {act,pointShot,cancel:()=>{round=null}};
}
module.exports={createCannon};
