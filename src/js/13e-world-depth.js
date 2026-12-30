// ═══════════════════════════════════════════════
// WORLD DEPTH — names that fit the country, more countries, fighter
// backstories, a living trainer market and named gym staff
// ═══════════════════════════════════════════════
// [men's first names, women's first names, surnames]
const NAME_POOLS={
  anglo:[['James','John','Michael','David','Chris','Daniel','Matthew','Ryan','Tyler','Jake','Billy','Tommy','Lee','Josh','Callum','Jamie','Danny','Ricky','Ben','Sam','Joe','Kyle','Brandon','Cody','Logan','Shane','Wade','Craig','Gavin','Scott','Lewis','Owen','Jack','Harry','George','Charlie','Alfie','Archie','Dean','Wayne','Carl','Gary','Reece','Jordan','Mason','Cole'],
    ['Sarah','Emma','Jessica','Laura','Katie','Chantelle','Natasha','Savannah','Amanda','Lauren','Hannah','Chloe','Megan','Rachel','Kerry','Stacey','Jodie','Shannon','Holly','Terri','Caroline','Becky','Sophie','Kirsty'],
    ['Smith','Jones','Williams','Brown','Taylor','Davies','Evans','Thomas','Johnson','Roberts','Walker','Wright','Robinson','Thompson','White','Hughes','Edwards','Green','Hall','Wood','Harris','Martin','Clarke','Turner','Hill','Scott','Cooper','Morris','Ward','Moore','King','Watson','Baker','Harrison','Morgan','Young','Allen','Mitchell','Anderson','Carter','Bennett','Lawson','Fletcher','Holt','Barnes']],
  afam:[['Terrence','Jermaine','Darnell','Andre','Marcus','Jamal','DeShawn','Tyrell','Malik','Rashad','Devon','Lamont','Dwayne','Shawn','Keyshawn','Jaron','Darius','Lamar','Reggie','Isaiah','Xavier','Quincy','Tavon','Cedric','Antoine','Maurice','Demetrius','Calvin'],
    ['Tanisha','Keisha','Danyelle','Alicia','Monique','Shanice','Brianna','Jasmine','Imani','Raven','Ebony','Tiara','Aaliyah','Destiny','Crystal','Kiara'],
    ['Washington','Jefferson','Jackson','Robinson','Harris','Coleman','Jenkins','Booker','Banks','Freeman','Gaines','Mosley','Bradley','Lewis','Hayes','Simmons','Brooks','Pierce','Reed','Rhodes','Dawson','Mack','Fletcher','Cole','Grant','Ellis','Price','Gibson','Bell','Russell','Tucker','Blackwell','Sanders']],
  latin:[['José','Juan','Luis','Carlos','Miguel','Jesús','Alejandro','Francisco','Javier','Ricardo','Eduardo','Fernando','Roberto','Raúl','Óscar','Rubén','Julio','Andrés','Diego','Emanuel','Gilberto','Erik','Jaime','Marco','Héctor','Isaac','Armando','Orlando','Rigoberto','Edgar','Abraham','Adrián'],
    ['María','Guadalupe','Alejandra','Daniela','Yesenia','Mariana','Erika','Brenda','Lupita','Esmeralda','Paola','Ximena','Valeria','Karla','Itzel','Yamileth'],
    ['García','Rodríguez','Martínez','Hernández','López','González','Pérez','Sánchez','Ramírez','Torres','Flores','Rivera','Gómez','Díaz','Cruz','Morales','Reyes','Gutiérrez','Ortiz','Chávez','Ramos','Ruiz','Mendoza','Vargas','Castillo','Jiménez','Moreno','Romero','Herrera','Medina','Aguilar','Vázquez','Castro','Valdez','Navarrete','Soto','Estrada','Zepeda','Cuevas','Arce','Montiel']],
  cu:[['Yoel','Yunieski','Lázaro','Dainier','Yordan','Reinier','Osvaldo','Yunier','Erislandy','Robeisy','Andy','Yoenis','Luis','Alexei'],
    ['Yaimara','Yanet','Dayami','Yudelkis','Maydelin'],null],
  br:[['João','Pedro','Lucas','Gabriel','Rafael','Thiago','Bruno','Felipe','Matheus','Gustavo','Rodrigo','Leandro','Anderson','Wellington','Everton','Robson','Adilson'],
    ['Ana','Beatriz','Juliana','Camila','Fernanda','Larissa','Bianca','Adriana'],
    ['Silva','Santos','Oliveira','Souza','Costa','Pereira','Ferreira','Almeida','Lima','Carvalho','Ribeiro','Gomes','Martins','Rocha','Barbosa','Nascimento','Conceição','Freitas']],
  slav:[['Dmitry','Sergey','Alexander','Andrei','Ivan','Nikolai','Vladimir','Maxim','Artem','Denis','Roman','Oleksandr','Vasyl','Taras','Bohdan','Yevgeny','Mikhail','Pavel','Igor','Viktor','Ruslan','Vadim','Kirill'],
    ['Natalia','Anna','Olga','Irina','Svetlana','Yulia','Elena','Tatiana','Oksana','Kateryna','Daria','Anastasia'],
    ['Ivanov','Petrov','Smirnov','Volkov','Kuznetsov','Popov','Sokolov','Lebedev','Kozlov','Morozov','Novikov','Pavlov','Shevchenko','Kovalenko','Bondarenko','Tkachenko','Kravchenko','Melnyk','Boyko','Lysenko','Zinchenko','Yakovenko']],
  casia:[['Daniyar','Yerlan','Bakhodir','Shakhram','Murodjon','Zhanibek','Sanzhar','Dilshod','Ravshan','Aslan','Bekzod','Nurlan','Temirlan','Azamat','Olzhas','Otabek'],
    ['Aigerim','Dina','Madina','Zarina','Gulnara','Nigora','Aida'],
    ['Abdullaev','Karimov','Yusupov','Akhmedov','Rakhimov','Tursunov','Saidov','Zhakupov','Bekmurzaev','Sultanov','Ismoilov','Kenzhebekov','Sadykov','Utegenov']],
  waf:[['Chukwuma','Emeka','Oluwaseun','Tunde','Adebayo','Ikenna','Obinna','Kelechi','Babatunde','Femi','Kwame','Kofi','Kojo','Yaw','Kwabena','Ebenezer','Isaac','Samuel','Emmanuel','Joseph','Prince','Richard'],
    ['Ngozi','Chiamaka','Adaeze','Funmi','Yetunde','Abena','Akosua','Esi','Efua','Blessing','Comfort'],
    ['Okafor','Okonkwo','Adeyemi','Ogunleye','Eze','Nwosu','Balogun','Olaniyan','Mensah','Boateng','Asante','Owusu','Appiah','Agyeman','Ofori','Darko','Addo','Quaye','Tetteh','Lartey']],
  cm:[['Jean-Pierre','Serge','Hervé','Arsène','Yannick','Didier','Christian','Fabrice','Thierry','Patrice'],
    ['Ange','Carine','Joëlle','Sandrine'],
    ['Ndongo','Mballa','Ekane','Nkongo','Fotso','Tchakounté','Essomba','Onana','Mvondo','Biyik','Abega','Kamga']],
  jm:[['Leon','Delroy','Junior','Desmond','Winston','Errol','Courtney','Andre','Oneil','Kemar','Omar','Damion','Rohan'],
    ['Shericka','Elaine','Shelly','Natoya','Kimberly','Tanya'],
    ['Campbell','Brown','Williams','Thompson','Clarke','Grant','Reid','Morgan','Henry','Edwards','Gordon','Bailey','McKenzie','Dixon','Powell']],
  irish:[['Conor','Seán','Ciarán','Cian','Darragh','Eoin','Paddy','Michael','Niall','Shane','Kieran','Aidan','Ronan','Declan','Cathal'],
    ['Aoife','Niamh','Siobhán','Ciara','Saoirse','Gráinne','Katie','Orla'],
    ['Murphy','Kelly',"O'Sullivan",'Walsh',"O'Brien",'Byrne','Ryan',"O'Connor","O'Neill",'Doyle','McCarthy','Gallagher','Doherty','Kennedy','Lynch','Murray','Quinn','McLaughlin','Carroll','Flanagan']],
  ph:[['Jerwin','Mark','Jonas','Rey','Romero','Vincent','Albert','Melvin','Arnel','Jayson','Rodel','Jerry','Christian','Jhunriel'],
    ['Josie','Gretchen','Maricel','Joan','Rosalinda'],
    ['Santos','Reyes','Cruz','Bautista','Ocampo','Garcia','Mendoza','Villanueva','Dela Cruz','Macaraeg','Dizon','Manalo','Aquino','Navarro','Salazar','Tolentino','Panganiban']],
  jp:[['Takuma','Kenshiro','Daigo','Ryota','Shota','Yuki','Kazuto','Hiroto','Takeshi','Masayuki','Kosei','Junto','Riku','Sho'],
    ['Yuko','Naoko','Mika','Sumire','Ayaka','Haruka'],
    ['Tanaka','Suzuki','Takahashi','Watanabe','Ito','Yamamoto','Nakamura','Kobayashi','Kato','Yoshida','Yamada','Sasaki','Inoue','Kimura','Shimizu','Matsumoto','Ishida','Fukuda']],
  th:[['Somchai','Kittipong','Thammanoon','Chatchai','Sakda','Pongsak','Anucha','Nawaphon','Panya','Surachai'],
    ['Siriporn','Kanya','Pimchanok','Nong'],
    ['Srisuk','Chaiyaphum','Rattanakorn','Sombat','Kaewkla','Wongsa','Boonmee','Thongdee','Saelim']],
  de:[['Felix','Lukas','Maximilian','Jan','Tobias','Florian','Sebastian','Dennis','Marco','Kevin','Patrick','Agit','Artur','Leon'],
    ['Lena','Anna','Julia','Nina','Sarah','Christina'],
    ['Müller','Schmidt','Schneider','Fischer','Weber','Meyer','Wagner','Becker','Hoffmann','Schulz','Koch','Richter','Wolf','Krüger','Braun','Zimmermann','Hartmann','Lange','Yildiz','Kaya']],
  fr:[['Tony','Mohamed','Souleymane','Christian','Brahim','Karim','Yvan','Hugo','Mathieu','Romain','Nicolas','Jordy','Kévin'],
    ['Estelle','Maïva','Amina','Léa','Manon','Sarah'],
    ['Martin','Bernard','Dubois','Thomas','Robert','Richard','Petit','Durand','Leroy','Moreau','Simon','Laurent','Lefebvre','Michel','Diallo','Traoré','Benali','Koné','Sylla','Mendy']],
  it:[['Marco','Luca','Alessandro','Giovanni','Francesco','Emiliano','Fabio','Daniele','Matteo','Salvatore','Michele','Antonio'],
    ['Giulia','Irma','Francesca','Sara','Chiara'],
    ['Rossi','Russo','Ferrari','Esposito','Bianchi','Romano','Colombo','Ricci','Marino','Greco','Bruno','Gallo','Conti','De Luca','Mancini','Giordano','Rizzo','Lombardi','Moretti']],
  pl:[['Krzysztof','Piotr','Tomasz','Łukasz','Mateusz','Kamil','Michał','Damian','Artur','Mariusz','Paweł','Grzegorz'],
    ['Agnieszka','Karolina','Ewa','Magdalena','Natalia'],
    ['Nowak','Kowalski','Wiśniewski','Wójcik','Kowalczyk','Kamiński','Lewandowski','Zieliński','Szymański','Woźniak','Dąbrowski','Kozłowski','Jankowski','Mazur']],
  es:[['Sergio','Kiko','Jon','Aitor','Iker','Javier','Pablo','Álvaro','Unai','Adrián','Gabriel','Samuel'],
    ['Joana','Miriam','Lucía','Sara','Paula'],
    ['García','Fernández','González','Rodríguez','López','Martínez','Sánchez','Pérez','Martín','Gómez','Ruiz','Jiménez','Díaz','Moreno','Muñoz','Álvarez','Romero','Navarro']],
  hu:[['Zsolt','László','Gábor','Attila','Tamás','Balázs','Norbert','Krisztián','Péter','István'],
    ['Anikó','Zsófia','Réka','Eszter'],
    ['Nagy','Kovács','Tóth','Szabó','Horváth','Varga','Kiss','Molnár','Németh','Farkas','Balogh','Papp','Takács']],
};
// which pools a country draws from (weights)
const NAT_NAMES={US:{anglo:5,afam:3,latin:2},UK:{anglo:8,irish:1,jm:1},AU:{anglo:1},IE:{irish:1},MX:{latin:1},PR:{latin:1},DR:{latin:1},VE:{latin:1},CO:{latin:1},AR:{latin:1},NI:{latin:1},
  CU:{cu:1},BR:{br:1},RU:{slav:1},UA:{slav:1},KZ:{casia:1},UZ:{casia:1},NG:{waf:1},GH:{waf:1},CM:{cm:1},JM:{jm:1},PH:{ph:1},JP:{jp:1},TH:{th:1},DE:{de:1},FR:{fr:1},IT:{it:1},PL:{pl:1},ES:{es:1},HU:{hu:1}};
function namePool(code){const w=NAT_NAMES[code]||{anglo:1};let t=Object.values(w).reduce((a,b)=>a+b,0),r=Math.random()*t;for(const k in w){r-=w[k];if(r<=0)return k;}return 'anglo';}
function fighterName(code,fem){
  const k=namePool(code),P=NAME_POOLS[k],last=P[2]||NAME_POOLS.latin[2];
  return pick(fem?P[1]:P[0])+' '+pick(last);
}
// more boxing nations
[{name:'Italy',code:'IT',w:2},{name:'Poland',code:'PL',w:2},{name:'Spain',code:'ES',w:1},{name:'Uzbekistan',code:'UZ',w:2},{name:'Nicaragua',code:'NI',w:2},{name:'Hungary',code:'HU',w:1}]
  .forEach(n=>{if(!NATIONS.some(x=>x.code===n.code)){NATIONS.push(n);for(let i=0;i<n.w;i++)NAT_POOL.push(n);}});
Object.assign(FLAGS,{
  IT:()=>fVt(['#009246','#fff','#CE2B37']),PL:()=>fHz(['#fff','#DC143C']),ES:()=>fHz(['#AA151B','#F1BF00','#F1BF00','#AA151B']),
  UZ:()=>fHz(['#0099B5','#fff','#1EB53A']),NI:()=>fHz(['#0067C6','#fff','#0067C6'])+`<circle cx="15" cy="10" r="1.8" fill="#C8A400" opacity=".8"/>`,HU:()=>fHz(['#CE2939','#fff','#477050']),
});
Object.assign(CITIES,{IT:['Rome','Naples','Milan'],PL:['Warsaw','Kraków','Gdańsk'],ES:['Madrid','Barcelona','Bilbao'],UZ:['Tashkent','Samarkand'],NI:['Managua','León'],HU:['Budapest','Debrecen']});

// ── Backstories: a couple of lines, the same every time you look
function seeded(id){let s=(Math.imul(id||1,2654435761)>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const BIO_START=[
  'walked into a boxing gym at twelve to stay out of trouble','followed his father into the sport','was dragged to the gym by an older brother and never left',
  'started out as a kickboxer and switched codes at nineteen','came to boxing late — his first bout was at twenty-one','grew up fighting in the street before a coach took him in',
  'was a promising footballer until a knee injury pushed him towards the ring','learned to box in a police youth club','took up boxing after watching a world title fight on TV with his grandfather',
  'started boxing to lose weight and found out he could fight'];
const BIO_JOB=['worked nights as a security guard','laboured on building sites','drove a delivery van','worked in his family\'s restaurant','stacked shelves in a supermarket','was a firefighter','worked as a mechanic','taught PE at a local school'];
function bioOf(f){
  if(f.myFighter&&f.boxer&&isBoxer())return '';
  const R=seeded(f.id),p=a=>a[Math.floor(R()*a.length)],city=hometown(f).city,n=(f.wins||0)+(f.losses||0);
  let t=`Born and raised in ${city}, ${surname(f)} ${p(BIO_START)}.`;
  if(f.fastTrack||(f.medals&&f.medals.length))t+=' A decorated amateur, he turned over with a lot of noise behind him.';
  else if(f.losses>f.wins&&n>=15)t+=` For years he ${p(BIO_JOB)} by day and took fights at short notice by night — the man promoters call when they need a tough opponent.`;
  else if(f.age>=33)t+=' A veteran now, he knows every trick in the book.';
  else if(f.age<=23)t+=` Still young — he ${p(BIO_JOB)} until boxing started to pay.`;
  else t+=` Before boxing paid the bills, he ${p(BIO_JOB)}.`;
  if(stanceOf(f)!=='O')t+=stanceOf(f)==='S'?' A natural southpaw.':' Switches stances at will.';
  return isFem(f)?sheify(t):t;
}

// ═══════════════════════════════════════════════
// TRAINER MARKET — specialities, track records, retirements and new faces
// ═══════════════════════════════════════════════
const TR_SPEC={
  power:{name:'Power coach',desc:'Teaches leverage and shot selection — his fighters hit harder.'},
  speed:{name:'Speed & timing',desc:'Sharper hands, cleaner combinations, better accuracy.'},
  defence:{name:'Defensive guru',desc:'Head movement and a high guard — his fighters take less.'},
  conditioning:{name:'Conditioning',desc:'His fighters are still fresh in the championship rounds.'},
  corner:{name:'Corner craft',desc:'Calm between rounds: better recovery, cuts closed, problems fixed.'},
  prospects:{name:'Develops young talent',desc:'Young fighters improve much faster in his gym.'},
};
const TR_SPEC_KEYS=Object.keys(TR_SPEC);
const trSpec=t=>t.spec||TR_SPEC_KEYS[(t.id||0)%TR_SPEC_KEYS.length];
function trRecordSeed(t){if(t.w==null){t.w=Math.round(t.stars*(8+Math.random()*30));t.l=Math.round(t.w*(.25+Math.random()*.35)/(t.stars>=4?1.6:1));t.champs=t.stars>=4?1+rnd(t.stars===5?5:3):t.stars===3&&Math.random()<.3?1:0;}}
function newTrainer(o){
  const P=trPool(),id=P.reduce((m,t)=>Math.max(m,t.id),0)+1,nat=o.nat||pick(Object.keys(OFF_NATS));
  const t={id,name:o.name||fighterName(nat,false),nat,stars:o.stars||1,phil:o.phil||pick(Object.keys(TR_PHIL)),spec:o.spec||pick(TR_SPEC_KEYS),caution:+(.1+Math.random()*.5).toFixed(2),
    age:o.age||32+rnd(14),fee:TR_FEE[o.stars||1],hired:false,aiId:null,yw:0,titles:0,w:o.w||0,l:o.l||0,champs:o.champs||0,exF:o.exF||null,since:S.week};
  P.push(t);return t;
}
// famous fighters become trainers when they retire
function trFromRetired(f){
  if(!(f.wins>=22||(f.titlesWon||0)>0)||Math.random()>.35)return;
  S.trQueue=S.trQueue||[];if(S.trQueue.length>6)return;
  const phil=f.styleKey==='SWARMER'||f.styleKey==='SLUGGER'?'pressure':f.styleKey==='OUTBOXER'||f.styleKey==='COUNTER'?'technician':'strategist';
  const spec=f.power>=f.speed&&f.power>=f.chin?'power':f.speed>=f.chin?'speed':'defence';
  S.trQueue.push({name:f.name,nat:f.nat.code==='CU'?'US':f.nat.code,phil,spec,stars:(f.titlesWon||0)>=2?3:2,age:Math.max(36,f.age+1),exF:`${f.wins}-${f.losses}${f.titlesWon?`, ${f.titlesWon}× world champion`:''}`});
}
function trTurnover(evts){
  const P=trPool();
  if(S.week%52===26){
    P.forEach(t=>{t.age++;});
    P.slice().forEach(t=>{
      const old=t.age>=72||(t.age>=67&&Math.random()<.3);if(!old)return;
      if(t.hired){fireTrainer(t);log(`🧢 ${t.name} hangs up the pads at ${t.age}. Your fighters need new corners.`,'red');}
      else if(t.aiId){const f=fById(t.aiId);if(f){f.trainerId=null;f.trBond=0;}}
      S.trainers=S.trainers.filter(x=>x!==t);
      if(t.stars>=4)log(`🧢 Legendary trainer ${t.name} retires at ${t.age}.`,'world');
    });
    // the next generation: ex-fighters and assistants stepping out on their own
    (S.trQueue||[]).splice(0).forEach(q=>{const t=newTrainer(q);log(`🧢 ${t.name} (${q.exF}) retires from fighting and opens his own gym as a trainer.`,'world');if(evts)evts.push(`🧢 New trainer: ${t.name}`);});
    while(S.trainers.length<60){const t=newTrainer({stars:Math.random()<.25?2:1});if(Math.random()<.4)log(`🧢 ${t.name}, an assistant for years, sets up as a head trainer.`,'world');}
    // a good year lifts a trainer's name
    S.trainers.forEach(t=>{if(!t.hired&&t.stars<4&&(t.w||0)>40&&Math.random()<.08){t.stars++;t.fee=Math.max(t.fee,TR_FEE[t.stars]);}});
  }
}
let trFilter='all';
function trFilterHTML(){
  const b=(k,l)=>`<button class="dft-btn ${trFilter===k?'on':''}" data-trf="${k}">${l}</button>`;
  return `<div class="div-filter">${b('all','ALL')}${b('free','AVAILABLE')}${Object.entries(TR_PHIL).map(([k,p])=>b(k,p.name.toUpperCase())).join('')}${b('exf','EX-FIGHTERS')}</div>`;
}
const trShown=t=>trFilter==='all'||(trFilter==='free'&&!t.aiId)||(trFilter==='exf'&&t.exF)||t.phil===trFilter;

// ═══════════════════════════════════════════════
// NAMED GYM STAFF — real people in every role: quality, fee, personality
// ═══════════════════════════════════════════════
const STAFF_Q_FEE=[0,.5,.75,1,1.5,2.3];
const STAFF_TRAITS={loyal:{name:'Loyal',desc:'Won\'t be tempted away.'},ambitious:{name:'Ambitious',desc:'Gets better quickly — and rival gyms notice.'},steady:{name:'Steady',desc:'Reliable, does the job.'},oldschool:{name:'Old school',desc:'Knows the game inside out; your fighters respect him.'}};
const staffRole=id=>GYM_STAFF.find(s=>s.id===id);
function staffPerson(id){
  S.staffP=S.staffP||{};
  if(S.staff&&S.staff.has(id)&&!S.staffP[id]){const r=staffRole(id);if(r)S.staffP[id]={name:fighterName(pick(['US','UK','US','IE','MX']),Math.random()<.3),nat:'US',q:3,fee:r.cost,trait:'steady',since:S.week};}
  return S.staff&&S.staff.has(id)?S.staffP[id]:null;
}
const staffQ=id=>{const p=staffPerson(id);return p?p.q:0;};
const staffQf=id=>staffQ(id)/3; // 3★ is the old standard
function staffCand(id){
  const r=staffRole(id),nat=pick(Object.keys(OFF_NATS)),q=Math.max(1,Math.min(5,1+rnd(3)+(S.rep>=40&&Math.random()<.5?1:0)+(S.rep>=70&&Math.random()<.3?1:0)));
  return{name:fighterName(nat,Math.random()<.35),nat,q,fee:Math.round(r.cost*STAFF_Q_FEE[q]/50)*50,trait:pick(['loyal','ambitious','steady','steady','oldschool'])};
}
function staffMkt(){
  if(!S.staffMkt||S.week>=S.staffMkt.refresh){S.staffMkt={refresh:S.week+8,c:{}};GYM_STAFF.forEach(s=>{S.staffMkt.c[s.id]=[staffCand(s.id),staffCand(s.id),staffCand(s.id)];});}
  return S.staffMkt;
}
function staffHire(id,i){
  const p=staffMkt().c[id][i];if(!p)return;
  if(S.cash<p.fee*4){toast(`You need ${money(p.fee*4)} in the bank (four weeks' wages).`,'r');return;}
  if(S.staff.has(id))staffRelease(id,true);
  S.staff.add(id);S.staffP=S.staffP||{};S.staffP[id]={...p,since:S.week};staffMkt().c[id].splice(i,1);
  log(`✍️ ${p.name} joins as ${staffRole(id).name} — ${'★'.repeat(p.q)}, ${money(p.fee)}/wk.`,'green');toast(`✓ ${p.name} hired`,'g',3000);
}
function staffRelease(id,quiet){
  const p=S.staffP&&S.staffP[id];S.staff.delete(id);if(S.staffP)delete S.staffP[id];
  if(p&&!quiet)log(`${p.name} leaves the ${staffRole(id).name} job.`,'');
}
function staffTick(){
  if(!S.staff||!S.staff.size)return;
  S.stCalls=S.stCalls||[];
  [...S.staff].forEach(id=>{const p=staffPerson(id);if(!p)return;
    if(S.week%52===13&&p.trait==='ambitious'&&p.q<5&&Math.random()<.4){p.q++;log(`📈 ${p.name} is getting better at the job — now ${'★'.repeat(p.q)}.`,'blue');}
    if(p.q>=4&&p.trait!=='loyal'&&!S.stCalls.some(c=>c.role===id)&&Math.random()<(p.trait==='ambitious'?.008:.004)){
      const by=pick(RIVALS);S.stCalls.push({id:++S.decSeq,role:id,by,exp:S.week+2});log(`🦈 ${by} want your ${staffRole(id).name}, ${p.name}.`,'red');}
  });
  S.stCalls.slice().forEach(c=>{if(S.week>=c.exp)staffCall(c.id,'go');});
}
function staffCall(cid,k){
  const c=(S.stCalls||[]).find(x=>x.id===cid);if(!c)return;S.stCalls=S.stCalls.filter(x=>x!==c);
  const p=staffPerson(c.role);if(!p)return;
  if(k==='match'){p.fee=Math.round(p.fee*1.4/50)*50;log(`🤝 ${p.name} stays — on ${money(p.fee)} a week.`,'blue');}
  else{staffRelease(c.role,true);log(`👋 ${p.name} leaves for ${c.by}.`,'red');}
}
function staffInbox(items){
  (S.stCalls||[]).forEach(c=>{const p=staffPerson(c.role);if(!p)return;
    items.push({type:'urg',icon:'🦈',title:`${c.by.toUpperCase()} WANT ${p.name.toUpperCase()}`,desc:`Your ${'★'.repeat(p.q)} ${staffRole(c.role).name}. Match their offer (fee rises 40% to ${money(Math.round(p.fee*1.4/50)*50)}/wk) or let them go.`,
      btns:[{l:'MATCH IT',c:'g',fn:()=>staffCall(c.id,'match')},{l:'LET THEM GO',c:'r',fn:()=>staffCall(c.id,'go')}]});});
}
function staffCardHTML(s){
  const p=staffPerson(s.id),M=staffMkt(),wk=Math.max(0,M.refresh-S.week);
  const pc=(x,btn)=>`<div class="st-p"><div>${flag(x.nat)} <b>${x.name}</b> <span class="tr-st">${'★'.repeat(x.q)}${'☆'.repeat(5-x.q)}</span></div><div class="st-m">${STAFF_TRAITS[x.trait].name} — ${STAFF_TRAITS[x.trait].desc} · ${money(x.fee)}/wk</div>${btn}</div>`;
  return `<div class="staff-card ${p?'hired':''}"><div class="staff-icon">${s.icon}</div><div class="staff-info">
    <div class="staff-name">${s.name}</div><div class="staff-role">${s.role}</div><div class="staff-effect">${s.effect}${p?` <span style="color:var(--gold)">(${Math.round(staffQf(s.id)*100)}% strength)</span>`:''}</div>
    ${p?pc(p,`<button class="btn r" data-strel="${s.id}" style="font-size:calc(12.5px * var(--fs,1));padding:2px 9px">RELEASE</button>`)
      :`<div class="st-cands">${M.c[s.id].map((x,i)=>pc(x,`<button class="btn g" data-sthire="${s.id}:${i}" style="font-size:calc(12.5px * var(--fs,1));padding:2px 9px">HIRE</button>`)).join('')||'<div class="st-m">Nobody available.</div>'}<div class="st-m">New candidates in ${wk} week${wk===1?'':'s'}.</div></div>`}
  </div></div>`;
}

// ── Old saves: top divisions up to the bigger world
function poolMigrate4(){
  if((S.poolV||0)>=4)return;
  let added=0;
  for(let d=0;d<DIVS.length;d++){let n=S.fighters.filter(f=>f.dIdx===d).length;while(n<poolTarget(d)){if(Math.random()<.5)newImport(d);else newProspect(d);n++;added++;}}
  S.poolV=4;rebuildR();
  if(added)log(`🌍 The boxing world grows: ${added} more fighters across the divisions.`,'world');
}

// ═══════════════════════════════════════════════
// SIGNING MARKET FILTERS — every fighter in the world, sliced by division,
// level, contract and price (shared by the Stable and Promotion markets)
// ═══════════════════════════════════════════════
const MKT_LEVEL={all:['ALL LEVELS',()=>true],top:['WORLD TOP 25',f=>f.rank<=25],mid:['RANKED 26–60',f=>f.rank>25&&f.rank<=60],low:['61 AND BELOW',f=>f.rank>60]};
const MKT_CON={free:['FREE AGENTS',f=>!f.stable],ending:['DEALS ENDING',f=>!f.stable||(f.contract?.until!=null&&f.contract.until-S.week<=10)],any:['EVERYONE',()=>true]};
const MKT_SORT={rank:'WORLD RANK',cheap:'CHEAPEST',young:'YOUNGEST',pot:'MOST POTENTIAL'};
const mktF={div:null,lvl:'all',con:null,sort:'rank',rev:false,n:40};
const MKT_DIR={rank:1,name:1,young:1,cheap:1,pot:-1,rtg:-1,rec:-1,star:-1};   // which way each runs first
function mktTh(k,label){
  const dir=mktF.sort===k?MKT_DIR[k]*(mktF.rev?-1:1):0;
  return `<th class="srt-h${dir>0?' s-asc':dir<0?' s-desc':''}" data-msort="${k}" tabindex="0" aria-sort="${dir>0?'ascending':dir<0?'descending':'none'}">${label}</th>`;
}
// each mode opens the market its own way: a promotion on its divisions, a gym on free agents everywhere
function mktInit(){const m=S.mode||'stable';if(mktF.mode===m)return;Object.assign(mktF,{mode:m,div:isPromo()?'home':'all',lvl:'all',con:isPromo()?'any':'free',sort:'rank',rev:false,n:40});}
function mktList(divs,askOf){
  const L=MKT_LEVEL[mktF.lvl][1],C=MKT_CON[mktF.con][1];
  const list=S.fighters.filter(f=>!f.myFighter&&!f.retired&&divs.includes(f.dIdx)&&L(f)&&C(f));
  const rk=f=>f.dIdx*1000+(f.rank||999);
  const key={rank:rk,cheap:askOf,young:f=>f.age*1000+(f.rank||999),pot:f=>-(potEst(f)*1000)+(f.rank||999),name:f=>f.name,
    rtg:f=>-(rtgEst(f)*100000)+rk(f),rec:f=>-((f.wins*1000-f.losses*10)*100000)+rk(f),star:f=>-(Math.round(f.starPower||0)*100000)+rk(f)}[mktF.sort];
  list.sort((a,b)=>{const x=key(a),y=key(b);return typeof x==='string'?x.localeCompare(y):x-y;});
  return mktF.rev?list.reverse():list;
}
function mktBarHTML(divOpts){
  const b=(k,v,l)=>`<button class="dft-btn ${mktF[k]===v?'on':''}" data-mkf="${k}:${v}">${l}</button>`;
  return `<div class="cf-open"><button class="btn" data-cfopen="1">✏️ Create a fighter</button></div><div class="div-filter">${divOpts.map(([v,l])=>b('div',v,l)).join('')}</div>
    <div class="div-filter">${Object.entries(MKT_LEVEL).map(([v,[l]])=>b('lvl',v,l)).join('')}<span class="mkt-sep"></span>${Object.entries(MKT_CON).map(([v,[l]])=>b('con',v,l)).join('')}<span class="mkt-sep"></span>${Object.entries(MKT_SORT).map(([v,l])=>b('sort',v,l)).join('')}</div>`;
}
function mktMoreHTML(total){return total>mktF.n?`<button class="btn" data-mkmore="1" style="width:100%;margin-top:6px">SHOW MORE (${Math.min(40,total-mktF.n)} of ${total-mktF.n} more)</button>`:'';}
function mktWire(el,re){
  el.querySelectorAll('[data-mkf]').forEach(b=>b.onclick=()=>{const[k,v]=b.dataset.mkf.split(':');mktF[k]=v;if(k==='sort')mktF.rev=false;mktF.n=40;re();});
  el.querySelectorAll('th[data-msort]').forEach(th=>th.addEventListener('click',()=>{const k=th.dataset.msort;if(mktF.sort===k)mktF.rev=!mktF.rev;else{mktF.sort=k;mktF.rev=false;}mktF.n=40;re();}));
  el.querySelectorAll('[data-mkmore]').forEach(b=>b.onclick=()=>{mktF.n+=40;re();});
}
