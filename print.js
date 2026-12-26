// 双联展签与独幅展签。两张局部图始终从相同原稿坐标裁出。
window.exhibitPrint=function exhibitPrint({artwork,plates,ending,guess,signature}){
 const sheet=Object.assign(document.createElement('canvas'),{width:3840,height:2160});
 const c=sheet.getContext('2d',{alpha:false}),dual=ending==='dual';
 const night='#08292a',ink='#103634',gold='#e2b96f',ivory='#ffedc4',muted='#a68650',red='#a93722';
 const song='"Noto Serif SC","STZhongsong","Songti SC",SimSun,serif',kai='"STKaiti","KaiTi","Kaiti SC",'+song;
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const border=(x,y,w,h,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)};
 function gradient(x,y,w,h,colors){
  const g=c.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g
 }
 function type(str,x,y,size,color,weight=500,align='left',max=3700,font=song){
  c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  c.fillText(str,x,y,max)
 }
 function vertical(str,x,y,step,size,color,font=song,weight=500){
  [...str].forEach((char,i)=>type(char,x,y+i*step,size,color,weight,'center',size*1.18,font))
 }
 function rule(x,y,w,color=muted){
  box(x,y,w,2,color);
  c.save();c.translate(x+w/2,y);c.rotate(Math.PI/4);box(-8,-8,16,16,color);c.restore()
 }
 function print(src,x,y,w,h,crop=[0,0,1672,941]){
  c.drawImage(src,...crop,x,y,w,h);
  border(x-2,y-2,w+4,h+4,'#674a29',3);
  border(x-10,y-10,w+20,h+20,muted,2)
 }
 function seal(x,y){
  box(x,y,104,104,red);border(x+7,y+7,90,90,ivory,3);
  for(const [i,t] of [...'丹青探微'].entries())type(t,x+31+i%2*42,y+32+(i>>1)*42,39,ivory,600,'center',39,kai)
 }
 c.imageSmoothingQuality='high';
 // 侧签下方取自同一画卷的远峰，以淡墨压低对比度。
 box(0,0,3840,2160,gradient(988,0,2852,2160,['#e4c998','#f4e6bf','#fff1d2','#f0d8ad']));
 box(0,0,980,2160,night);
 c.save();c.globalAlpha=.24;c.drawImage(artwork,690,0,980,941,0,890,980,1270);c.restore();
 box(0,890,980,1270,gradient(0,890,0,1270,[night,'#04232330','#041f20c9']));
 for(let y=0;y<2160;y+=6)box(0,y,3840,1,'#ab763008');
 for(let x=0;x<3840;x+=5)box(x,0,1,2160,'#ffdf8c09');
 box(978,0,11,2160,gradient(978,0,11,0,['#ac7d3b','#fbeab0','#815321']));
 border(46,46,888,2068,'#bc9b5e',2);border(56,56,868,2048,'#8a7448',1.4);
 seal(123,110);type('画里还有一幅画',269,165,77,ivory,600,'left',600);
 rule(122,277,738);
 const brush=gradient(563,320,255,999,['#f3c168','#fff1b9','#ce9b4e','#ffe6a0']);
 vertical(dual?'两次落笔':'一舟入画',682,452,241,226,brush,kai,600);
 const lines=dual?['先看船头的那个人','再看水上的空篷','你看见了几只船']:['画里只见一叶舟','红外却照见了空篷','画师也曾犹豫过吗'];
 lines.forEach((s,i)=>vertical(s,427-i*111,452,82,59,i===0?ivory:'#e8d6b0'));
 box(159,1141,96,176,red);border(166,1148,82,162,ivory,2);
 vertical('展签',207,1191,74,63,ivory,kai,600);
 rule(122,1410,738);
 type('开 卷 时 的 猜 想',129,1507,44,gold);
 type(+guess===1?'空船是最初的构思。':'第二只船曾被损毁。',126,1611,65,ivory,600,'left',746);
 type('我 的 展 出 决 定',129,1785,44,gold);
 type(dual?'两图并看，留问江上。':'一舟入画，底稿另记。',126,1890,65,ivory,600,'left',746);
 type('溪山访隐图',1108,145,96,ink,700);
 border(1652,107,276,81,red,3);type('数字副本',1790,148,49,red,600,'center');
 type(signature?'修复记录　/　'+signature:'丹 青 探 微    /    个 人 展 签',3724,149,50,ink,500,'right',1520);
 const crop=[290,568,350,138];
 if(dual){
  rule(1110,245,2610);
  [artwork,plates.infrared].forEach((src,i)=>{
   const x=1120+i*1335;
   type(i?'乙   红外反射':'甲   可见光',x,340,59,ink,600);
   type('全卷与局部',x+1260,340,40,'#745834',500,'right');
   print(src,x,422,1260,709);
   print(src,x,1184,1260,497,crop)
  });
  type('水面上，多出了一只船。',1112,1801,75,ink,600);
  type('请对照两幅图中船夫右上方的水面。红外图里的空篷有了轮廓，画师是否真的为它上过色？',1114,1926,53,'#483f2a',500,'left',2600)
 }else{
  // 卷轴的装裱与轴头。
  const x=1195,y=250,w=2440,h=1373;
  box(1110,y-10,2610,h+20,'#c9a772');
  for(const edge of [1106,3686]){
   const g=gradient(edge,0,40,0,['#3c2b21','#8b6136','#edc98a','#75522d','#37271e']);
   box(edge,y-34,40,h+68,g);box(edge,y-17,40,8,night);box(edge,y+h+9,40,8,night)
  }
  print(artwork,x,y,w,h);
  [artwork,plates.infrared].forEach((src,i)=>{
   const l=1120+i*817;
   print(src,l,1684,766,302,crop);
   box(l,1684,i?239:189,76,night);type(i?'红外反射':'可见光',l+25,1723,43,ivory)
  });
  type('一只船，还是两只？',2788,1739,65,ink,600);
  type('红外图里，江面上多出空船的墨线。',2788,1845,50,'#483f2a',500,'left',940);
  type('它或许是早期构思，不能据此添画。',2788,1930,50,'#483f2a',500,'left',940)
 }
 rule(1110,2032,2610);
 type('虚构教学画作    ·    成像为教学模拟    ·    插图由 AI 辅助绘制',1114,2092,41,'#5e4b30');
 type(dual?'双 联 展 示':'独 幅 展 示',3720,2092,40,'#5e4b30',600,'right');
 return sheet
};
