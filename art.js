const basePic="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 660 325\" fill=\"none\">\n <defs>\n <linearGradient id=\"fu\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop stop-color=\"#639de6\"/><stop offset=\"1\" stop-color=\"#a4d5f1\"/></linearGradient>\n <linearGradient id=\"lake\" x2=\"0\" y2=\"1\"><stop stop-color=\"#91d3ee\"/><stop offset=\"1\" stop-color=\"#ceeeff\"/></linearGradient>\n <linearGradient id=\"tree\" x2=\"0\" y2=\"1\"><stop stop-color=\"#59b894\"/><stop offset=\"1\" stop-color=\"#329989\"/></linearGradient>\n <linearGradient id=\"fur\" x2=\".2\" y2=\"1\"><stop stop-color=\"#ffbf5a\"/><stop offset=\"1\" stop-color=\"#f59837\"/></linearGradient>\n <path id=\"spark\" d=\"M0-15Q2-2 11 0Q2 2 0 15Q-2 2-11 0Q-2-2 0-15\" fill=\"#ffc13f\" stroke=\"#fff9cc\" stroke-width=\"1.3\"/>\n <g id=\"flower\"><path d=\"M0-4C-9-19 9-19 4-4C16-14 20 2 6 2C21 6 10 18 2 6C4 21-12 15-4 4C-18 12-19-6-5-2C-17-12-3-18 0-4Z\" fill=\"#fffdf4\"/><circle r=\"4.5\" fill=\"#ffb928\"/></g>\n <path id=\"leaf\" d=\"M0 0Q-20-23-10-29Q0-31 0 0\" fill=\"#aee083\"/>\n <g id=\"pine\"><path d=\"M0 0L-19 0-12-10-16-10-8-21-12-21-1-40 11-21 7-21 15-10 11-10 18 0Z\"/></g>\n <filter id=\"grain\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".54\" numOctaves=\"3\" stitchTiles=\"stitch\"/></filter>\n </defs>\n <circle cx=\"163\" cy=\"109\" r=\"45\" fill=\"#ff9280\"/>\n <g fill=\"white\" opacity=\".9\">\n <path d=\"M32 103q0-9 26-9c-2-17 17-23 27-14 7-34 51-29 55 0 19-11 30 4 30 10q24-3 25 11Z\"/>\n <path d=\"M450 85q3-9 31-9c2-13 12-18 22-14 5-27 46-29 50 3q27-8 29 10 25-1 29 9Z\"/>\n <path d=\"M263 43q3-6 20-6c4-15 24-17 31-3q17-4 22 4 19 0 23 6Z\"/>\n </g>\n <path d=\"M1 226Q152 177 226 98Q237 96 247 99L263 98Q330 166 458 221Z\" fill=\"url(#fu)\"/>\n <path d=\"M247 99L263 98Q330 166 458 221L325 215 267 146 289 181 252 142 256 158 238 123Z\" fill=\"#75a8e4\"/>\n <path d=\"M173 145Q208 118 226 98Q237 96 247 99L263 98Q285 120 318 145L290 137 296 151 266 132 267 141 250 128 240 147 234 135 203 163 215 139 192 151 200 141Z\" fill=\"#fffefa\"/>\n <path d=\"M112 178L222 170M122 186L173 183M286 163L368 168\" stroke=\"white\" stroke-width=\"5\" opacity=\".58\" stroke-linecap=\"round\"/>\n <path fill=\"#85c6ca\" d=\"M0 193Q56 157 104 193Q149 183 186 214Q262 211 323 182L375 174 602 164 660 130V256H0Z\"/>\n <path d=\"M0 192Q35 180 90 210T185 228Q183 216 218 218Q226 201 253 204Q260 189 291 197Q310 175 332 190L660 185V241H0Z\" fill=\"#60b3ac\"/>\n <g fill=\"#479f9b\"><use href=\"#pine\" x=\"238\" y=\"233\"/><use href=\"#pine\" x=\"259\" y=\"226\"/><use href=\"#pine\" x=\"284\" y=\"218\"/><use href=\"#pine\" x=\"636\" y=\"189\"/><use href=\"#pine\" x=\"610\" y=\"193\"/></g>\n <path d=\"M0 232H660V325H0Z\" fill=\"url(#lake)\"/>\n <g stroke=\"#eaffff\" stroke-width=\"4\" stroke-linecap=\"round\"><path d=\"M45 248h90m66-7h85m-170 25h67m13 0h44m-8 16h70m-143 9h36m380-50h38m-54 19h82\"/></g>\n <g transform=\"translate(600 170) scale(.84)\" stroke-linejoin=\"round\">\n <path d=\"M-32 75L-28 7M34 75L30 7M1 10V25\" stroke=\"#da5441\" stroke-width=\"9\"/>\n <path d=\"M-44 24H44M-51 2Q0 11 51 2\" stroke=\"#fa6d46\" stroke-width=\"7\"/>\n <path d=\"M-58-4Q0 4 58-4\" stroke=\"#394b64\" stroke-width=\"7\"/>\n <path d=\"M-33 78L-32 67M34 78L33 67\" stroke=\"#394b64\" stroke-width=\"11\"/>\n </g>\n <g stroke=\"#466991\" stroke-width=\"2.7\" stroke-linecap=\"round\"><path d=\"M168 49q8 0 11 6 3-8 11-10m10 19q5 0 8 4 2-6 7-7M55 138q8-1 11 6 3-8 10-8\"/></g>\n <path fill=\"url(#tree)\" d=\"M56 325Q75 299 108 306Q112 284 137 291Q143 274 176 287Q200 264 230 286Q270 253 311 288L501 290Q515 259 554 271Q557 249 586 256Q599 228 626 238Q624 215 660 201V325Z\"/>\n <path fill=\"#8cd278\" d=\"M130 325Q259 275 338 306L520 312Q533 286 571 284Q594 252 628 267Q635 249 660 246V325Z\"/>\n <use href=\"#spark\" transform=\"translate(313 86) scale(.9)\"/><use href=\"#spark\" transform=\"translate(548 135) scale(1.16)\"/><use href=\"#spark\" transform=\"translate(572 115) scale(.55)\"/><use href=\"#spark\" transform=\"translate(277 183) scale(.72)\"/>\n ";
// Each verb has a scene and an action or object. Coordinates use a 660 × 325 viewBox.
function drawVerb(id){
 
 const ink='#303d58',cream='#fff9e8',red='#ff705f',blue='#4986e8',aqua='#61cef1',mint='#6ed6af',gold='#ffcd56',navy='#334666',pink='#ffafbc',white='#fffdfa'
 const p=(d,f='none',c=ink,w=4)=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>',
 rect=(x,y,w,h,f,r=8,c=ink,l=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+l+'"/>',
 dot=(x,y,r,f,c='none',w=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>',
 g=(x,y,d,s=1,r=0)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')" stroke-linejoin="round" stroke-linecap="round">'+d+'</g>',
 fill=(d,f)=>p(d,f,'none'),line=(d,c=ink,w=4)=>p(d,'none',c,w),
 many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),
 sparkle=(x,y,s=1)=>'<use href="#spark" transform="translate('+x+' '+y+') scale('+s+')"/>'
 const heart=p('M0 22Q-40-4-22-18Q-11-27 0-13Q11-27 22-18Q40-4 0 22Z',red,'#c64446',3),
 note=fill('M-14 8V-24L19-32V2H13V-20L-8-15V10Z',navy)+dot(-16,10,9,navy)+dot(11,3,9,navy),
 bolt=p('M4-28L-19 4H-4L-10 30L20-5H7L15-27Z',gold,'#efa125',3),
 tick=line('M-17 0l12 12 25-27','#1d946d',8),
 cross=line('M-14-14L14 14M-14 14L14-14','#ee5255',8),
 plus=line('M-14 0H14M0-14V14','#1d946d',8),
 arrow=p('M-8 26V-3H-22L0-28 22-3H8V26Z',red,'#be4740',3),
 drop=p('M0-28Q-33 15 0 19Q32 14 0-28Z',aqua,'#427bba',3)+dot(-6,5,4,white),
 cloud=rect(-43,-29,86,57,white,22,navy,3)+p('M-10 0h.1M2 0h.1M14 0h.1','none',navy,7)+fill('M-21 25l-10 19 27-17',white),
 question=line('M-15-10C-14-36 27-27 14-5Q1 2 0 10',navy,8)+dot(0,23,4.5,navy),
 bulb=p('M-10 14C-45-36 44-39 10 14Z',gold)+line('M-7 20h14M-4 26h8M0-31v-9M-27-19l-8-6M27-19l8-6'),
 face=dot(0,0,31,gold,ink)+dot(-11,-5,3,ink)+dot(11,-5,3,ink)+line('M-12 7q12 13 24 0'),
 clock=dot(0,0,42,red,ink)+dot(0,0,34,cream)+line('M0-25V0l18 9')+dot(0,0,5,ink)+line('M-27 0h2M27 0h-2M0 27v-2'),
 alarm=line('M-20 31l-12 10M20 31l12 10')+g(-34,-33,rect(-15,-8,30,16,gold),1,-36)+g(34,-33,rect(-15,-8,30,16,gold),1,36)+clock,
 envelope=rect(-59,-35,118,70,cream)+line('M-56-31L0 7 56-31M-56 30l38-33M56 30L18-3')+g(0,3,heart,.55),
 book=(color=blue)=>p('M-70-26Q-33-33 0-15Q33-33 70-26V43Q26 34 0 46Q-26 34-70 43Z',color)+p('M-61-39Q-20-41 0-23Q20-41 61-39V27Q28 20 0 37Q-28 20-61 27Z',cream)+line('M0-22V34')+many(3,i=>g(0,i*13,line('M-48-21q23 0 35 8M48-21q-23 0-35 8','#b59678',3))),
 pencil=g(0,0,rect(-10,-52,20,80,gold,3)+rect(-10,-57,20,16,pink,4)+p('M-10 28L0 48 10 28Z',cream)+line('M0 41v6'),1,36),
 paper=rect(-49,-45,98,92,cream,5)+many(3,i=>g(0,i*15,line('M-31-19h61','#8eacca',4))),
 pad=paper+rect(-24,-50,48,15,mint,6),
 bag=(color=gold)=>line('M-22-17v-16a22 22 0 0144 0v16',ink,7)+p('M-51-23L-58 42H58L51-23Z',color)+dot(-20,-11,4,ink)+dot(20,-11,4,ink)+g(0,14,heart,.56),
 box=rect(-62,-38,124,81,'#e9a762',4)+rect(-13,-37,26,36,'#ffe8a6',2,ink,2)+rect(7,13,30,18,cream,2,'none')+line('M13 18h18m-18 7h10','#896748',2),
 home=rect(-42,-9,84,52,cream,4)+p('M-57-7L0-55 57-7Z',red)+rect(-9,12,18,31,'#cf8b58',2)+rect(-33,6,13,17,aqua,1)+rect(20,6,13,17,aqua,1),
 train=rect(-47,-46,94,89,cream,17)+rect(-39,-29,78,40,navy,8)+rect(-20,-41,40,9,gold,4,'none')+line('M0-26V8',cream,4)+line('M-44 17h88',blue,8)+dot(-27,30,6,gold,ink,2)+dot(27,30,6,gold,ink,2)+line('M-24 44l-12 10M24 44l12 10'),
 lens= line('M16 15l35 35',ink,16)+line('M17 16l32 32','#ee9653',8)+dot(-3,-3,33,aqua,navy,7)+line('M-24-6q2-13 18-18',white,6),
 letter=rect(-45,-33,90,74,blue,7)+rect(-34,-29,69,57,cream,4)+line('M-21-11h39m-39 12h32m-32 12h39','#c5a379',3),
 cal=rect(-54,-37,108,80,cream,7)+rect(-54,-40,108,23,red,6)+line('M-29-48v15M29-48v15',ink,7)+many(6,i=>rect(-34+i%3*25,-6+Math.floor(i/3)*22,14,14,i===4?red:'#b9cee3',3,'none')),
 mug= line('M35-20q65-5 25 42l-25 5',ink,19)+line('M35-20q65-5 25 42l-25 5',white,10)+p('M-48-31H48L40 28Q38 43 22 43H-22Q-38 43-40 28Z',aqua)+p('M-48-31Q0-48 48-31Q0-16-48-31Z',cream)+g(0,9,heart,.65),
 ball=dot(0,0,48,cream,ink)+p('M-18-6L0-19 18-6 12 14H-12Z',navy)+line('M0-19V-44M18-6L42-14M12 14L28 36M-12 14L-28 36M-18-6L-42-14',navy)+many(5,i=>g(0,0,fill('M-18-42L0-33 18-42Q0-51-18-42',navy),1,72*i)),
 plant=rect(-32,6,64,38,'#ff9879',5)+rect(-37,2,74,13,'#ffc799',5)+line('M0 0V-23','#307f60',6)+p('M0-16q-39 2-39-29 33-2 39 29M0-18q10-35 41-30-4 31-41 30',mint,'#307f60'),
 phone=rect(-27,-49,54,98,navy,9)+rect(-21,-40,42,72,'#cbf3ff',4,'none')+dot(0,40,4,white),
 fish=p('M-43 0Q-15-42 22-8L44-25V25L22 8Q-15 42-43 0Z','#ff9162')+dot(-22,-3,4,ink)+line('M-10-18Q2 0-10 18'),
 star=g(0,0,p('M0-26L8-9 27-7 13 7 17 25 0 16-17 25-13 7-27-7-8-9Z',gold,'#ed9c36',3)),
 key=dot(-24,-4,21,gold,ink)+dot(-24,-4,8,cream,ink,3)+p('M-5-10H49V14H38V3H26V14H16V3H-5Z',gold),
 ticket=rect(-57,-28,114,56,cream,5)+line('M22-25V25M-43-11H5M-43 12H0',navy,4)+rect(30,-21,20,42,blue,4,'none'),
 pal=dot(0,1,35,'#efe5cc',ink)+p('M-31-12l2-30 21 12M31-12l-2-30-21 12','#efe5cc')+dot(-12,1,4,ink)+dot(12,1,4,ink)+line('M-8 13q4 5 8 0 4 5 8 0M-31 6l-14-5M31 6l14-5'),
 bubbles=many(6,i=>dot(Math.cos(i*2.6)*33,Math.sin(i*2.6)*29,14+i*2,'#effdff','#6bc9e0',3)),
 headphones=line('M-110 3C-116-117 106-117 110 3',navy,16)+line('M-110 3C-116-117 106-117 110 3',aqua,7)+[-1,1].map(n=>g(111*n,6,rect(-17,-33,34,66,navy,16)+rect(-12,-24,24,48,blue,12,'none'))).join(''),
 glasses=dot(-48,0,31,'#efffff60',navy,6)+dot(48,0,31,'#efffff60',navy,6)+line('M-17 0q17-16 34 0M-80-8l-17-5M80-8l17-5',navy,6),
 hat=p('M-93 0Q-87-84 0-77Q86-85 93 0Z',gold)+rect(-110,-8,220,22,gold,11)+line('M-84-20H84','#e68742',11),
 page=pad+g(0,18,tick,.72),
 stop=dot(0,0,41,red,cream,5)+rect(-28,-6,56,12,white,3,'none'),
 chart=(up=true)=>rect(-61,-38,122,84,cream)+g(0,0,many(3,i=>rect(-43+i*30,30-(up?i+1:3-i)*15,20,(up?i+1:3-i)*15,up?mint:blue,3,'none'))+g(0,-10,arrow,.83,up?52:128)),
 laptop=rect(-68,-36,136,76,'#66768e',9)+rect(-74,36,148,11,'#b6cadb',5)+g(0,2,star,.7),
 car=rect(-36,-30,72,48,aqua,15)+rect(-56,-5,112,38,red,12)+dot(-32,33,12,navy)+dot(32,33,12,navy)+dot(40,10,6,cream),
 suitcase=rect(-21,-49,42,25,navy,6)+rect(-56,-35,112,78,'#fdb151')+line('M-32-31v70M32-31v70','#ba6639',8)+g(0,0,star,.8),
 windowPic=(open)=>rect(-56,-41,112,85,aqua,4)+rect(-52,-37,open?22:50,76,cream,1)+rect(open?30:2,-37,open?22:50,76,cream,1)+line('M-28-36v73M28-36v73','#d9aa75',3),
 flag=line('M-20-50V43',ink,6)+p('M-17-48Q7-57 42-40V4Q6-9-17-1Z',red)+g(8,-28,star,.5),
 tray=rect(-58,-12,116,51,'#e8af74',6)+line('M-60 0H60',cream,6),
 soup=p('M-64-8Q-54 42 0 41Q54 42 64-8Z',red)+p('M-64-8Q0-42 64-8Q0 16-64-8Z',gold)+dot(-25,-9,8,mint)+dot(10,-11,6,red)+line('M20-11L58-66',ink,8),
 music= g(-22,0,note,1.25,-9)+g(28,9,note,.8,5),
 eyes=dot(-45,0,8,ink)+dot(45,0,8,ink)+dot(-47,-3,2.6,white)+dot(43,-3,2.6,white)
 const memo=paper+g(21,-5,pencil,.8),swap=g(0,-16,arrow,.8,90)+g(0,17,arrow,.8,-90)
 // Environment, foreground, visual cue, facial expression, accessory.
 const specs=[
 ['cafe'],['cafe',mug,drop,'sip'],['road',suitcase,g(0,0,arrow,1,90),'run',hat],['park',null,heart,'wave'],['sunset',key,home,'run'],
 ['night',rect(-58,-29,116,73,navy)+rect(-47,-20,94,53,aqua,4,'none')+fill('M-9-11L16 6-9 21Z',white),star,'look',glasses],
 ['studio',phone+g(0,0,note,.68),music,'happy',headphones],['study',book(),g(0,0,star,.9),'look',glasses],['desk',memo,pencil,'look'],['park',phone+g(0,-6,cloud,.44),cloud,'talk'],
 ['shop',bag(),ticket,'happy'],['town',clock,cloud,'look'],['park',pal,heart,'wave'],['dawn',alarm,bolt,'up'],['night',null,null,'sleep'],
 ['desk',page,tick,'look'],['study',book(mint),pencil,'look',glasses],['park',ball,star,'run'],['sea',null,drop,'swim'],['sunset',mug,heart,'rest'],
 ['rail',ticket,train,'look'],['rail',suitcase,g(0,0,arrow,1,180),'run'],['road',null,note,'run',hat],['park',null,bolt,'dash'],
 ['home',key,g(0,0,arrow,1,90),'run'],['town',bag(mint),g(0,0,arrow,1,-90),'run'],['home',windowPic(true),g(0,0,arrow,1,90),'look'],['desk',windowPic(false),cross,'look'],
 ['study',book(red),bulb,'look'],['park',pal,cloud,'happy'],
 ['cafe',soup,heart,'happy'],['desk',laptop,bulb,'look',glasses],['sea',bubbles,drop,'happy'],['town',null,heart,'coat'],
 ['studio',paper+g(10,-10,dot(-10,21,10,red,ink)+dot(10,21,10,red,ink)+line('M-7 11L17-32M7 11L-17-32',navy,6),1.1,15),null,'look'],
 ['study',book(pink),g(0,0,arrow,1,-90),'look'],['study',book(gold),g(0,0,arrow,1,90),'happy'],['desk',pad+g(0,20,bulb,.6),bulb,'talk',glasses],['studio',rect(-64,-23,128,60,white)+many(6,i=>rect(-58+i*20,-20,15,32,navy,1)),note,'look'],['sunset',g(0,0,fish,1,-164),null,'sad'],
 ['shop',windowPic(true),clock,'happy'],['night',windowPic(false),clock,'rest'],['dawn',alarm,flag,'look'],['park',flag,bolt,'run'],['town',stop,car,'look'],['road',car,stop,'look'],['studio',cal,tick,'happy'],['desk',page,pencil,'look'],['rail',clock,swap,'look'],['study',swap,cal,'happy'],
 ['desk',null,question,'think'],['night',null,cloud,'think'],['study',book(mint),bulb,'happy'],['studio',letter,star,'look'],['rail',null,question,'sad'],['town',lens,question,'look'],['park',key,sparkle(0,0,2.2),'happy'],['cafe',tray,heart,'happy'],['home',bag(red),star,'look'],['town',box,g(0,0,arrow,1,90),'run'],
 ['road',clock,bolt,'dash'],['rail',alarm,drop,'sad'],['rail',train,swap,'run'],['town',bag(blue),train,'run',hat],['home',home,heart,'happy'],['desk',laptop,clock,'look',glasses],
 ['night',stop,cross,'look'],['home',suitcase,page,'happy'],['studio',phone+g(0,0,tick,.75),cal,'look'],['study',chart(),cloud,'talk',glasses],
 ['town',chart(),plus,'happy'],['study',book(),plus,'look'],['sunset',chart(false),g(0,0,arrow,1,180),'sad'],['cafe',soup,line('M-20 0h40',red,9),'look'],['road',null,arrow,'run'],['park',ball,clock,'dash'],
 ['shop',chart(),arrow,'look'],['studio',arrow,note,'up'],['night',chart(false),drop,'look'],['home',g(0,0,arrow,1,180),drop,'rest'],
 ['desk',memo,cal,'look',glasses],['studio',envelope,cross,'sad'],['study',letter,tick,'think'],['shop',g(-24,0,bag(mint),.57)+g(28,0,bag(red),.63),question,'look'],['study',book(red)+g(26,-8,lens,.7),question,'look'],['town',envelope,cloud,'talk'],
 ['home',box,g(0,0,arrow,1,-90),'happy'],['road',box,home,'run',hat],['rail',ticket,tick,'run'],['park',home,face,'happy'],
 ['study',book(gold),star,'happy',glasses],['park',g(0,-8,heart,1.8),plant,'happy'],['town',p('M0-46Q32-32 48-32Q48 26 0 46Q-48 26-48-32Q-32-32 0-46Z',blue)+g(0,0,star,.95),heart,'look'],
 ['desk',null,question,'wave'],['study',page,tick,'look',glasses],['desk',laptop,bolt,'look'],['cafe',rect(-34,-27,68,68,white)+p('M-34-27L-20-47H20L34-27Z',blue)+g(0,5,drop,.76),drop,'happy'],['sunset',g(0,0,heart,1.7),cloud,'talk'],['park',flag,pal,'wave'],['studio',page,lens,'look']
 ]
 const [place,thing,sign,mood,acc]=specs[id]
 const between=(a,b)=>basePic.slice(basePic.indexOf(a),basePic.indexOf(b,basePic.indexOf(a)+1))
 const defs=basePic.slice(0,basePic.indexOf('</defs>')+7)
 const clouds=between('<g fill="white"','<path d="M1 226')
 const night=place==='night',inside=['cafe','studio','study','desk','home'].includes(place)
 const street=['town','shop','road','rail'].includes(place)
 const sky=night?'#7086c6':place==='sunset'?'#ffc89f':place==='dawn'?'#ffdfb9':inside?['#f7dfbc','#cbe9e4','#f8dbd9'][id%3]:'#bde7ff'
 const meadow=between('<path fill="#85c6ca"','<path d="M0 232')
 const rug=fill('M0 235Q163 198 340 250T660 233V325H0Z','#94d58c')+fill('M160 325Q401 163 660 246Q431 196 264 325Z','#ffe6ac')
 const frame=rect(102,34,400,208,'#fffdf6',16,'#dfa26a',7)+rect(117,48,370,179,'#bce9fc',7,'none')+dot(181,108,31,'#ffda73')+g(101,68,clouds,.54)+g(120,98,meadow,.55)+line('M275 47V228M120 146H490',white,8)
 const shelf=many(2,j=>g(488,130+j*88,many(9,i=>rect(i*20,-56+(i%3)*8,17,58-(i%3)*8,[red,blue,gold,mint,cream][(j+i)%5],3,'#986247',1.6))+rect(-8,0,202,13,'#bf805d',3,'#996145',2)))
 let env=rect(-2,-1,664,328,sky,0,'none')
 if(inside){
 env+=frame+rect(0,267,680,61,'#e6ad7d',0,'none')+rect(0,260,680,12,'#ffcf94',0,'none')
 if(place==='study'||place==='desk')env+=shelf
 else if(place!=='studio')env+=g(570,146,plant,1.65)
 if(place==='cafe')env+=many(12,i=>rect(65+i*53,-25,54,72,i%2?cream:'#e88d73',17,'none'))
 }else if(night){
 env+=dot(226,93,45,'#ffeb95')+dot(246,75,42,sky)+many(12,i=>sparkle(112+i*49,18+(i*76)%155,.5+(i%3)/3))+g(0,116,meadow)+rect(0,260,660,76,'#b5b9f8',0,'none')
 }else{
 env+=dot(220,99,42,place==='sunset'?red:'#ffda6c')+clouds
 if(street){
 env+=many(10,i=>g(i*75,140-[31,5,55,16,22][(i+id)%5],rect(0,0,75,162,['#88b9df','#f4d89b','#bbcadc','#c4dfec'][(i+id)%4],3,'none')+many(6,j=>rect(10+j%2*32,14+Math.floor(j/2)*32,21,20,'#ffffffab',2,'none'))))
 env+=rect(0,256,660,70,'#aab9c6',0,'none')+line('M75 293h92m34 0h83m284 0h68',cream,7)
 if(place==='rail')env+=g(39,100,rect(0,0,600,148,'#eff9ff',18,navy,3)+many(6,i=>rect(18+i*98,20,75,74,'#6ca3c3',7,navy,3))+rect(0,107,600,23,'#49b68b',0,'none')+line('M0 153h600',navy,9))
 if(place==='shop')env+=g(80,104,rect(0,0,278,154,cream,7,'#ad734f')+rect(27,55,211,86,'#76b4c8',4,'#ad734f')+many(7,i=>rect(i*40,-4,40,48,i%2?cream:red,11,'none')))
 }else if(place==='sea')env+=rect(0,170,660,155,'#6fcbec',0,'none')+g(205,152,p('M-26 0H20L7 14H-17Z',red)+p('M-5-45V-6H22Z',cream),1.3)
 else env+=meadow+rug+g(570,175,home,1.45)+g(0,8,between('<path fill="url(#tree)"','<use href="#spark"'))
 }
 const ellipse=(x,y,rx,ry,color,stroke='none',width=3)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
 const paperWhite='#fffaf2',tangerine='#ff8e4c',lilac='#a4a1ed',pine='#246659',dark='#36486e',wood='#bd7048',oat='#f9ddad',skin='#ffcb9e'
 const shine=(x,y)=>g(x,y,fill('M0-21Q2-2 15 0Q2 2 0 21Q-2 2-15 0Q-2-2 0-21',gold))
 const sprig= line('M0 24Q2-13 36-40',pine,4)+many(3,i=>g(i*9,19-18*i,fill('M0 0Q-25-6-17-28Q0-25 0 0Q19-15 31-9Q24 10 0 0',i%2?'#70bd78':'#399a7c'),1,16))
 const stars=(x,y)=>shine(x,y)+g(x-26,y+23,shine(0,0),.52)
 const shadows=(x,y,w)=>ellipse(x,y,w,15,'#4e374a22')
 const sunbeam=fill('M250 0h100L0 296V184ZM390 0h36L0 325H0Z','#ffffff39')
 const plate=ellipse(0,12,134,111,'#b6724440')+ellipse(0,0,137,111,cream,ink,4)+ellipse(0,0,122,96,white,'#75b5cb',6)
 const egg=p('M-40-18C-31-52 29-48 38-21C71-19 61 28 26 29C9 60-50 49-48 20C-72 6-66-14-40-18Z',white,'#de9d55',3)+ellipse(2,1,27,23,tangerine,'#e49327',3)+ellipse(3,-4,24,17,gold)+ellipse(-5,-10,8,4,'#fff8b6')
 const toast=p('M-78 80L-77-23C-111-40-93-85-56-88Q0-107 56-85C98-79 108-42 81-25L77 78Q76 96 61 96H-61Q-77 96-78 80Z','#c7773a','#7b4625',4)+p('M-66 72V-33Q-104-72-45-77Q12-90 55-73Q99-60 68-31V72Q67 82 59 82H-59Q-67 82-66 72Z','#ffcf71','#f8a344',4)+many(10,i=>ellipse(-54+(i*59)%113,-60+(i*67)%120,4,2,'#eca852'))+g(2,-1,egg,1.04,-8)
 const cup=ellipse(0,8,68,65,'#573f4130')+ellipse(0,0,68,61,cream,ink)+rect(30,-12,37,26,cream,12)+ellipse(0,1,48,46,'#e9d7ba',ink)+ellipse(0,-5,47,43,cream,ink)+ellipse(0,-5,39,35,'#904b34')+ellipse(-1,-6,33,30,'#bb7743')+g(-1,-6,fill('M0 14Q-37-8-17-17Q-7-20 0-10Q14-24 21-12Q27 1 0 14',cream))
 const wall=(color,floor)=>rect(-2,-1,664,328,color,0,'none')+rect(0,232,660,94,floor,0,'none')+sunbeam
 const picnic=wall('#ffdfae','#ffdfae')+g(474,158,rect(-256,-230,490,465,'#ffbca2',3,'none')+many(10,i=>rect(-246+i*51,-246,21,490,'#ffffff62',0,'none')+rect(-260,-230+i*51,510,21,'#ffffff55',0,'none')),1,16)
 const apple=fill('M0-21C-48-43-39 28-14 28L0 24 16 27C38 20 43-44 0-21',red)+line('M0-21l-5-16',ink,4)+fill('M-4-27Q10-53 26-36Q11-22-4-27',pine)+dot(-18,-8,5,cream)
 const glass=p('M-72-91L-54 98Q-3 111 54 98L72-91Z','#dfedffb5','#417fae',5)+fill('M-60-34L-48 93Q0 106 48 93L61-34Z','#61bdeb')+ellipse(0,-34,60,13,'#a7ecff')+ellipse(0,-91,72,15,'#ffffff77','#417fae',4)+many(4,i=>g(-29+(i%2)*55,-34+Math.floor(i/2)*51,rect(-22,-21,43,43,'#eaffffa5',8,white,2),.9,i*23-15))+line('M-56-68L-48 23M-45 39l1 11',white,6)+many(5,i=>dot(4+(i*17)%30,-4+(i*31)%86,2+i%3,white))
 const town=rect(-2,-1,664,328,'#bde7ff',0,'none')+g(78,-6,between('<circle cx="163"','<path d="M0 232'),1.06)+fill('M20 216H660V325H20Z','#91cda2')+rect(0,266,660,60,'#697d9d',0,'none')+many(7,i=>rect(110*i,303,68,7,cream,3,'none'))
 const wheel=dot(0,0,27,ink)+dot(0,0,15,'#add3e1')+dot(0,0,6,navy)
 const bus=rect(-153,-68,296,131,'#edfaf8',21)+p('M-152 2H142V43Q143 60 127 60H-130Q-153 60-152 42Z','#f86f47')+many(4,i=>g(-143+i*54,-52,rect(0,0,46,44,navy,6)+fill('M2 4h36L3 39Z','#5a82a8')))+rect(77,-54,51,99,navy,6)+line('M101-50v90',aqua,2)+rect(131,14,12,19,gold,4)+line('M-137 21h185',cream,5)+g(-93,58,wheel)+g(84,58,wheel)+rect(-108,-79,75,12,white,5)+line('M142-40h16v19',ink,6)
 const hair=['#453342','#23324a','#75452d','#56333b'][id%4]
 function person(shirt,pose='still',long=false,style=0){
 let walk=pose==='walk',fast=pose==='run'
 let legs=fast?'M-3 4L-44 47-88 23M2 4L54 27 54 85':walk?'M-4 4L-16 48-47 85M8 4L26 47 57 85':'M-12 0L-16 86M13 0L17 86'
 let arms=pose==='hey'?'M-19-49L-47-71-53-104M22-48L43-10':fast?'M-20-50L-64-41-79-13M21-48L54-19 77-55':walk?'M-19-47L-58-8M19-48L55-8':'M-20-49L-35-4M20-49L34-4'
 return (long?rect(-38,-112,77,95,hair,28,'none'):'')+line(legs,navy,22)+(fast?line('M-88 24l8-13M52 86h18',red,15):walk?line('M-48 84l12 4M56 85h18',white,14):line('M-16 86h-13M17 86h13',ink,15))+line(arms,skin,15)+line(arms,shirt,19).replace('stroke-width="19"','stroke-width="19" stroke-dasharray="43 170"')+p('M-31 0L-24-57Q-5-74 21-58L31 0Q-4 12-31 0Z',shirt,shirt)+line('M-9-62q8 12 18 0',cream,5)+dot(1,-97,38,hair)+dot(2,-90,32,skin)+dot(-27,-89,7,skin)+fill('M-33-82Q-48-139 3-136Q38-136 37-102Q14-100 4-116Q-2-104-21-98L-22-84Z',hair)+(long?dot(-21,-132,16,hair):'')+dot(-6,-90,3,ink)+dot(19,-90,3,ink)+ellipse(-12,-80,6,3,'#ff9f83')+ellipse(23,-80,5,3,'#ff9f83')+line('M1-78q6 6 12-1','#9f5144',2.8)+(style===1?g(4,-94,glasses,.33):style===2?g(0,-118,hat,.39):'')
 }
 const bookstack=many(4,i=>g(i%2*12,-i*25,rect(-75,-22,150,26,[red,blue,gold,mint][i],7)+rect(-66,-16,133,13,cream,3,'none')))
 const desk=wall('#ffe0a0','#d79969')+line('M0 250H660M0 308H660','#bc8656',2)
 const platform=rect(0,249,660,76,'#9aabbb',0,'none')+line('M0 272H660',gold,8)
 const bubble=(col,reverse)=>g(0,0,rect(-53,-33,106,64,col,25,ink,3)+p(reverse?'M12 29l21 19-5-20':'M-29 28l-6 22 27-22',col,ink,3)+many(3,i=>dot(-23+i*23,-2,5,navy)))
 const trainScene=g(38,0,rect(-20,5,642,254,cream,30,navy)+many(4,i=>rect(i*175,34,145,109,'#6893aa',12,navy))+line('M5 180h610','#24ae79',30)+rect(286,24,151,235,navy,9)+rect(294,31,135,217,'#a0d2e7',6)+line('M364 27v231',navy,6))+platform
 const door=(open)=>rect(-89,-126,178,252,wood,4)+rect(-78,-116,156,242,'#604451',1,'none')+p(open?'M-77-115L18-88V149L-77 126Z':'M-77-115H77V126H-77Z',oat)+rect(-63,-86,open?64:126,75,aqua,4)+dot(open?1:54,23,8,gold,ink,3)
 const sceneOfNight=rect(-2,-1,664,328,'#34497e',0,'none')+dot(505,91,54,'#ffe291')+dot(528,78,50,'#34497e')+many(19,i=>dot(220+i*24,24+i*73%173,1+i%4,'#fff2ab'))+g(0,35,meadow)
 const hand=fill('M-137-19H-58Q-28-34-4-45L35-52Q54-55 51-42L9-21H92Q110-18 94-5L81-1Q96 11 79 17L68 19Q76 29 61 35L46 36Q46 48 29 48H-31L-69 31H-137Z',skin)+rect(-150,-27,77,69,blue,6,'none')+line('M42-2h39M36 17l34 1M31 34h18','#da8967',3)
 const pane=(isOpen)=>rect(-154,-114,308,231,white,8,'#966553')+rect(-141,-101,282,204,'#b1e7fa',4,'none')+dot(62,-49,30,'#ffcf5e')+g(-135,-46,meadow,.52)+rect(-140,68,281,34,'#7cc49a',0,'none')+(isOpen?p('M-141-101L-187-128V125L-141 102Z',cream)+p('M141-101L188-128V125L141 102Z',cream):rect(-141,-101,282,204,'#dcecf287',3,'none')+line('M0-105V103M-138-4H139',white,10))+rect(-170,110,340,14,wood,4)
 const coffee=rect(-2,-1,664,328,'#e2edcb',0,'none')+g(140,15,clouds,.8)+fill('M60 270Q213 132 425 239T660 152V325H0Z','#9bcda0')+rect(0,241,660,86,'#d99667',1,'none')
 let subject=''
 const stage=(item,x=421,y=171,z=2.1,r=0)=>shadows(x,Math.min(302,y+z*48),Math.min(140,z*53))+g(x,y,item,z,r)
 const compare=(a,b,ratio=1)=>stage(a,323,170,1.22)+stage(b,540,170,1.24*ratio)+g(433,173,arrow,.62,90)
 const timerClock=(n)=>clock.replace('M0-25V0l18 9','M0-25V0l'+n)
 const chill=sceneOfNight+g(415,206,rect(-190,-12,390,144,'#9f96dc',22,ink,4)+rect(-167,-36,140,72,cream,34,'none')+dot(-90,-28,40,hair)+ellipse(-80,-17,36,29,skin)+line('M-83-19q5 7 11 0M-60-18q4 6 8 0',ink,3)+p('M-70 9Q20-24 188 6V124H-99Z','#656dba')+many(6,i=>g(-66+i*45,36+i%2*26,star,.54))+g(-115,-107,line('M-12-14h24L-12 14H12',white,6),.91,-10)+g(-72,-143,line('M-12-14h24L-12 14H12',white,6),1.1,6))
 const bank=place==='studio'?desk:env
 switch(id){
 case 0:env=picnic;subject=g(415,169,plate+g(-4,-2,toast,.99,-12)+g(88,-32,sprig,1.35,17)+dot(91,17,19,red)+dot(107,-10,13,red)+dot(85,13,4,cream),1.1,-6)+g(581,78,cup,.85,-12)+g(591,278,apple,1.08,12)+g(274,80,stars(0,0),.83)+line('M550 8q-12 11-2 23M526 0q-11 15 1 26',white,5);break
 case 1:env=wall('#a5e2ed','#e5f8f8');subject=shadows(411,289,123)+g(405,170,glass,1.07)+g(532,22,rect(-55,-134,109,217,'#478fb6',28)+rect(-24,66,48,54,aqua)+rect(-33,100,66,20,white)+rect(-53,-88,105,121,mint,5,'none')+g(0,-32,drop),1,55)+p('M437 89Q405 93 409 142L430 143Q421 102 454 101','#74c7f3','none')+g(574,252,sprig,2)+g(326,70,stars(0,0));break
 case 2:env=town;subject=shadows(439,290,160)+g(442,201,bus,1.06)+line('M245 187h-80M255 216h-39M262 244h-83',white,6);break
 case 3:env=wall('#ffe6cc','#e5b17e')+g(402,155,door(true));subject=g(458,198,person(red,'hey',true),.92)+g(581,253,plant,1.4);break
 case 4:env=town.replace('#bde7ff','#ffc5ab');subject=g(525,178,home,1.98)+g(322,219,person(blue,'walk',false,2),.92)+g(293,186,bag(gold),.56);break
 case 5:env=sceneOfNight;subject=rect(234,44,380,206,cream,12,ink)+g(259,52,between('<circle cx="163"','<path d="M0 232'),.78)+rect(239,190,370,53,'#7eb6c5',2,'none')+many(4,i=>g(i*114+248,320,dot(0,-53,34,[navy,hair,wood,navy][i])+rect(-48,-31,96,68,'#a94653',23)));break
 case 6:env=wall('#c7bbf3','#aaa2eb');subject=g(426,255,person('#ffc56c','still',true),1.42).replace('translate(426 255)','translate(426 283)')+g(426,155,headphones,.55)+g(296,91,music,1.28,-13)+g(542,168,note,1.5,18)+shine(547,79);break
 case 7:env=desk;subject=stage(book('#3f9d8b'),416,173,2.36,-7)+g(521,212,glasses,.85,9)+g(565,67,cup,.69);break
 case 8:env=wall('#a7d6d1','#a7d6d1');subject=g(414,156,paper,2.54,-9)+g(359,225,heart,.74)+g(502,144,pencil,2.16,4)+g(558,273,envelope,.94,12);break
 case 9:env=wall('#ffe5b7','#ffd49c');subject=g(313,282,person(mint,'still',true),1.11)+g(528,282,person(blue,'still',false,1),1.11)+g(359,68,bubble(white,false),.94)+g(500,63,bubble(aqua,true));break
 case 10:subject=stage(bag(gold),394,196,2.15,-5)+g(546,200,bag(pink),1.48,12)+g(311,80,ticket,.94,-30);break
 case 11:subject=g(381,204,person('#efa353','still',true),1.04)+g(513,112,clock,1.35)+line('M515 170v106',navy,8);break
 case 12:subject=g(352,207,person(red,'hey',true),1.07)+g(504,211,person(blue,'hey',false,1))+g(423,60,heart,.92);break
 case 13:env=wall('#ffdc9e','#f4a873');subject=stage(alarm,420,175,2.46,-8)+line('M301 60l-19-17M279 91l-29-7M555 70l19-18M563 100l31-5',red,7);break
 case 14:env=chill;break
 case 15:env=desk;subject=stage(memo,423,170,2.43,6)+g(585,224,tick,1.3);break
 case 16:env=desk;subject=g(352,202,bookstack,1.45)+g(511,242,book(mint),1.46,8)+g(497,87,bulb,1.38);break
 case 17:subject=g(346,187,person(tangerine,'run',false,2),1.03)+g(517,175,ball,1.28)+line('M420 183l27 5M399 201l51 5',white,6);break
 case 18:env=rect(0,0,660,325,'#a5e4ff',0,'none')+clouds+dot(558,79,38,gold)+rect(0,150,660,175,'#55b8ec',0,'none');subject=g(439,148,dot(0,0,51,skin,ink)+p('M-53-4Q-46-93 19-48Q48-37 49-23Z',red)+g(22,-5,glasses,.44))+p('M300 188L333 90Q342 76 352 85L429 112Q448 128 424 136L354 114L345 196Z',skin)+many(3,i=>g(30*i,40*i,fill('M0 178Q50 152 100 178T200 178T300 178T400 178T500 178T600 178T700 178V332H0Z',['#d8fbff','#429ddd','#2070c4'][i])))+g(547,142,drop,.93,44)+g(268,114,drop,1.1,-42);break
 case 19:env=coffee;subject=stage(mug,408,213,1.9)+line('M368 109q-22-19-4-36t0-45M410 108q-22-18 0-39M452 105q-23-16-6-35t0-35',white,6)+g(563,234,sprig,1.59);break
 case 20:case 21:env=trainScene;subject=g(id===20?294:482,203,person(id===20?blue:red,'walk',id===21),.95)+g(id===20?386:566,128,arrow,1.34,90);break
 case 22:case 23:case 60:case 63:case 88:env=id===22?env:town;subject=g(395,192,person([mint,red,blue,gold][id%4],id===22||id===63?'walk':'run',id%2===0,id===63?2:0),1.15)+(id>=60?g(558,91,id===63?train:id===88?ticket:alarm,1.19):'')+(id===22?'':line('M316 174h-85M299 204h-40M321 245h-68',white,7));break
 case 24:case 25:env=wall('#efd4b3','#d49967')+g(422,154,door(true));subject=g(id===24?314:488,198,person(mint,'walk',id===25),.94)+g(id===24?544:317,111,arrow,1.4,id===24?90:-90);break
 case 26:case 27:env=wall('#f8d2ad','#f1ac81');subject=g(419,140,pane(id===26),.97)+g(528,262,plant,1.1);break
 case 28:env=desk;subject=g(457,230,letter,2,-64)+g(317,195,plant,1.49);break
 case 29:subject=g(428,168,ellipse(0,52,41,46,cream,ink)+pal,2.12)+g(539,266,sprig,1.5);break
 case 30:env=picnic;subject=stage(soup,420,179,2.59)+g(274,66,sprig,1.22);break
 case 31:env=desk;subject=stage(laptop,418,184,2.34)+g(273,99,bulb,1.35);break
 case 32:env=wall('#c9edff','#a5dfef');subject=line('M601 5v51H407v42',navy,38)+line('M601 0v55H407v40','#8eb4c5',29)+line('M407 115v104',aqua,25)+g(352,197,hand,1.1,-4)+g(458,242,hand,1.06,170)+g(414,199,bubbles,1.17);break
 case 33:env=wall('#b9dadd','#ffe5c2');subject=fill('M262 47H581V55H262Z',wood)+line('M425 89Q391 56 418 43Q451 28 448 66L365 129H495L420 76',navy,6)+g(429,179,p('M-65-90L-24-105 0-79 24-105 65-90 97 18 64 34 45-14 54 104H-54L-45-14-64 34-97 18Z',tangerine)+line('M0-79v183',cream,6)+dot(15,-44,6,navy)+dot(15,-7,6,navy)+dot(15,32,6,navy));break
 case 35:case 36:case 57:case 58:case 59:case 86:case 87:case 91:case 93:
 subject=g(414,242,hand,1.31,-4)+g(425,151,id===93?question:thing||heart,id===91||id===93?1.06:1.42)+(id===35||id===36||id===86||id===87?g(552,80,arrow,1.1,id===35||id===86?-90:90):'');break
 case 37:case 69:env=wall('#ffecbb','#d6ac86')+rect(306,36,308,186,pine,7,wood,8);subject=g(467,136,id===37?book():chart(),1.43)+g(299,232,person(gold,'hey',id===37,1),1.23)+line('M328 180l88-62',cream,5);break
 case 38:subject=stage(thing,424,186,2.57,-7)+g(495,57,music,1.27);break
 case 39:env=wall('#ffdfc8','#e9a977');subject=g(425,160,p('M-112-83C-231 109-36 177 91 112Q194 52 111-83Z','#b9dff4','#526e93',5)+ellipse(0,-83,113,17,'#d0eaf4','#526e93',5)+g(5,-19,fish,1.52,180)+g(38,-14,cross,.44)+g(-56,87,sprig,1.51));break
 case 40:case 41:env=id===41?sceneOfNight:town;subject=g(420,181,rect(-153,-84,306,186,cream,4)+g(0,17,windowPic(id===40),1.83)+many(9,i=>rect(i*36-162,-110,36,56,i%2?cream:red,10,ink,2))+g(114,43,plant,1.22));break
 case 44:env=town;subject=stage(bus,392,208,.86)+line('M563 131v155',navy,7)+g(563,101,stop,1.12);break
 case 45:env=town;subject=stage(car,392,212,1.84)+line('M565 121v161',navy,6)+g(564,97,rect(-36,-34,72,68,blue)+line('M-12 19V-20H4Q29-4 4 4H-12',white,9));break
 case 48:subject=compare(clock,timerClock('-20 0'));break
 case 54:subject=g(273,205,person(red,'walk'),.86)+g(506,234,line('M0-92V20q22 32 25 0',navy,6)+p('M-54-44Q0-127 54-44Q30-52 16-38Q-1-52-16-38Q-29-54-54-44Z',gold))+g(339,86,question);break
 case 50:case 51:case 66:case 89:subject=g(407,269,person(id===50?mint:lilac,'still',id%2===0,id===50?1:0),1.46)+g(551,78,sign||question,1.23);break
 case 61:env=trainScene;subject=g(319,203,person(red,'run'),1.0)+g(517,114,alarm,1.5,10);break
 case 62:subject=compare(train,train.replace(blue,red));break
 case 64:env=town;subject=stage(home,427,169,2.34)+g(582,214,plant,1.35);break
 case 70:case 71:case 72:case 73:{
 let more=id<72,unit=id===70||id===72?person(mint):id===71?book(mint):rect(-22,-20,48,47,white)
 let cluster=many(3,i=>g((i-1)*48,i%2*17,unit,id%2?.67:.6))
 let solo=g(0,0,unit,id%2?.67:.6)
 subject=g(314,183,more?solo:cluster)+g(547,183,more?cluster:solo)+g(425,162,arrow,1,90)+g(430,72,more?plus:line('M-15 0h30',red,8),1.2);break}
 case 74:env=town;subject=many(4,i=>g(256+i*95,160,cal,.79))+line('M254 244h285',navy,4)+g(557,244,arrow,.84,90);break
 case 75:subject=g(398,187,person(red,'run'),1.13)+g(522,86,clock,1.1);break
 case 76:case 78:subject=stage(id===76?apple:rect(-10,-81,20,118,white,8)+dot(0,39,20,blue,ink)+line('M0 33V-2',blue,10),362,162,id===76?2.7:1.23)+g(518,143,arrow,1.99,id===76?0:180);break
 case 77:case 79:subject=g(389,166,id===77?music:drop,2.28)+g(523,165,arrow,1.89,id===77?0:180);break
 case 82:subject=compare(book(blue),book(red))+g(547,81,tick,1.27);break
 case 83:subject=compare(bag(gold),bag(mint),1.23)+g(448,85,question);break
 case 85:subject=g(350,180,phone,2.22,-9)+g(500,134,envelope,1.39,13);break
 case 95:env=desk;subject=stage(laptop,390,182,1.86)+g(541,88,bolt,1.6);break
 case 96:env=picnic;subject=stage(thing,422,169,2.44)+g(552,201,glass,.64);break
 case 98:subject=many(3,i=>g(315+105*i,207,person([mint,gold,red][i],'hey',i===1,i),.96));break
 default:subject=stage(thing||bulb,412,177,2.18,id%2?6:-7)+g(555,78,sign||stars(0,0),1.25)
 }
 return defs+env+subject+'</svg>'
}
const pictureCache=new Map()
function picture(id){
 if(!pictureCache.has(id))pictureCache.set(id,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawVerb(id)).replaceAll("'",'%27'))
 return pictureCache.get(id)
}
