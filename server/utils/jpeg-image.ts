export function jpegDimensions(bytes: Buffer) {
 if(bytes.length<4||bytes[0]!==255||bytes[1]!==216)return null;
 let offset=2;
 while(offset+4<bytes.length){
  if(bytes[offset++]!==255)return null;
  while(bytes[offset]===255)offset++;
  const marker=bytes[offset++];
  if(marker===undefined||marker===218||marker===217)return null;
  if(offset+2>bytes.length)return null;
  const length=bytes.readUInt16BE(offset);
  if(length<2||offset+length>bytes.length)return null;
  if([192,193,194].includes(marker)&&length>=8)return {height:bytes.readUInt16BE(offset+3),width:bytes.readUInt16BE(offset+5)};
  offset+=length;
 }
 return null;
}
