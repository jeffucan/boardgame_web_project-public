const roles={
  coup:['공작','암살자','사령관','외교관','귀부인'],
  avalon:['멀린','퍼시벌','모르가나','암살자','모드레드의 하수인','아서 왕의 충성스러운 신하'],
  wolf:['늑대인간','예언자','강도','말썽쟁이','마을주민'],
  bid:['레이즈','덫','속임수'],
};
export function piece(family,index,className){
  const img=document.createElement('img');
  img.src='/pieces/'+family+'-'+index+'.webp';img.alt='';img.decoding='async';
  if(className)img.className=className;
  return img;
}
export function portrait(family,role){
  const index=roles[family].indexOf(role);
  return index<0?null:piece(family,index);
}

