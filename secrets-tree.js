const el=id=>document.getElementById(id);
const panel=el('treeLetters'), grid=el('letterGrid'), branches=el('hangingLetters'), form=el('writeLetter'), status=el('treeStatus'), reader=el('readLetter');
let before=0,pending=false;
const known=new Set();
const pins=[[.683,.34],[.747,.42],[.655,.52],[.780,.57],[.692,.64],[.746,.67]];
async function api(path,options){
  const response=await fetch("https://shidet-shunu-2026.remarkablepear3.chatgpt.site"+path,options), data=await response.json();
  if(!response.ok)throw Error(data.error);
  return data;
}
function paper(note,small){
  const button=document.createElement('button');
  button.className='tree-paper'+(small?' branch-paper':'');
  button.textContent='Захидал '+note.id;
  button.onclick=()=>{
    if(!panel.open)panel.showModal();
    reader.textContent=note.message;reader.hidden=false;reader.focus();
  };
  return button;
}
function insert(note,first=false){
  if(known.has(note.id))return;
  known.add(note.id);
  const card=paper(note,false);
  if(first)grid.prepend(card);else grid.append(card);
  if(first&&branches.children.length>=pins.length)branches.lastElementChild.remove();
  const pin=pins[branches.children.length];
  if(pin){
    const hanging=paper(note,true);
    hanging.style.setProperty('--px',pin[0]);hanging.style.setProperty('--py',pin[1]);branches.append(hanging);
  }
}
async function load(){
  if(pending)return;
  pending=true;
  try{
    const {letters,next}=await api('/api/letters'+(before?'?before='+before:''));
    letters.forEach(note=>insert(note));before=next;
    el('moreLetters').hidden=!next;
    status.textContent=grid.children.length?'':'Гацуурт өлгөсөн захидал хараахан алга.';
  }catch(error){status.textContent=error.message;}
  finally{pending=false;}
}
el('openTree').onclick=()=>{reader.hidden=true;panel.showModal();if(!known.size)load();};
el('closeTree').onclick=()=>panel.close();
el('moreLetters').onclick=load;
form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('button');
  button.disabled=true;status.textContent='Захидлыг өлгөж байна…';
  try{
    const {letter}=await api('/api/letters',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:form.elements.message.value})});
    insert(letter,true);form.reset();status.textContent='Таны захидал гацуурт өлгөгдлөө.';
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=false;}
};
load();