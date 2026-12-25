// ─── 데이터: 맛·식감·조리법·재료·레시피·손님·사건·개조 ───
const TASTE=['단맛','짠맛','신맛','매운맛','감칠맛'];
const TEX=['바삭','묵직','부드러움','촉촉','쫄깃','산뜻'];
const RARE=['일반','고급','희귀','전설'];
// tex: 조리법이 더해 주는 식감, taste: 더해 주는 맛, speed: 재료가 익는 빠르기, form: 기본 그릇
const METHODS={
 grill:{name:'굽기',k:'g',tex:[0],taste:[0,0,0,0,1],speed:1},
 fry:{name:'튀기기',k:'f',tex:[0,1],taste:[0,1,0,0,1],speed:.88},
 boil:{name:'끓이기',k:'b',tex:[2,3],taste:[0,0,0,0,2],speed:1.12},
 stir:{name:'볶기',k:'s',tex:[4],taste:[0,1,0,0,1],speed:.88},
 steam:{name:'찌기',k:'t',tex:[2,3],taste:[0,0,0,0,0],speed:1.06},
 mix:{name:'버무리기',k:'m',tex:[5,3],taste:[1,0,1,0,0],speed:.8},
 oven:{name:'오븐',k:'o',tex:[2,1],taste:[1,0,0,0,0],speed:1.12}
};
const MIDS=Object.keys(METHODS),BYK=Object.fromEntries(MIDS.map(m=>[METHODS[m].k,m]));

/* 조건 하나로 재료 특성·손님 취향·사건·오늘의 목표를 전부 표현해요. 재료나 손님 이름을 직접 보는 코드는 없어요.
   method cat rarity(이상) maxRarity(이하) min max(재료 수) tex taste:[맛,이상] recipe score fav(손님이 좋아하는 종류) */
const has=(a,b)=>a.some(x=>b.includes(x));
function fits(w,x){
 if(w.method&&!w.method.includes(x.method))return false;
 if(w.cat&&!has(w.cat,x.cats))return false;
 if(w.rarity!=null&&x.maxRarity<w.rarity)return false;
 if(w.maxRarity!=null&&x.maxRarity>w.maxRarity)return false;
 if(w.min&&x.n<w.min)return false;
 if(w.max&&x.n>w.max)return false;
 if(w.tex&&!has(w.tex,x.tex))return false;
 if(w.taste&&x.taste[w.taste[0]]<w.taste[1])return false;
 if(w.recipe&&!x.recipe)return false;
 if(w.score&&!(x.score>=w.score))return false;
 if(w.fav&&!(x.guest&&x.guest.fav.includes(x.self&&x.self.cat)))return false;
 return true;
}
function sayCond(w){
 const o=[];
 if(w.fav)o.push('이 종류를 좋아하는 손님');
 if(w.method)o.push(w.method.map(m=>METHODS[m].name).join('·'));
 if(w.cat)o.push(w.cat.join('·')+(w.min||w.max?'':' 넣은')+' 요리');
 if(w.rarity!=null)o.push(RARE[w.rarity]+' 재료를 넣은 요리');
 if(w.maxRarity!=null)o.push(RARE[w.maxRarity]+' 재료만 쓴 요리');
 if(w.min)o.push(`재료 ${w.min}개 이상`);
 if(w.max)o.push(`재료 ${w.max}개 이하`);
 if(w.tex)o.push(w.tex.map(t=>TEX[t]).join('·')+' 식감');
 if(w.taste)o.push(`${TASTE[w.taste[0]]} ${w.taste[1]} 이상`);
 if(w.recipe)o.push('레시피대로 만든 요리');
 if(w.score)o.push(`${w.score}점 이상`);
 return o.join(', ');
}

// id|이름|희귀도|종류|품질|단짠신매감|식감|어울리는 조리법|보관일|양념|익는 시간|조각 모양|색1|색2
const ING_T=`
egg|달걀|0|알|3|11002|2|fbso|3|0|2.2|yolk|#fffaf0|#f2a51f
potato|감자|0|채소|2|01001|1|fbo|3|0|4|cube|#edc977|#c9953f
onion|양파|0|채소|2|10002|3|sbg|4|0|3|ring|#f6ead8|#c9a3b8
carrot|당근|0|채소|2|20001|0|bst|4|0|3.8|coin|#ef7d2c|#c9551a
cabbage|양배추|0|채소|2|10001|05|sbm|4|0|2.4|leaf|#b9d97e|#7fae4a
tomato|토마토|0|채소|3|10202|35|bms|3|0|2|wedge|#e2442f|#f58c5f
rice|쌀|0|곡물|2|00001|4|sbt|8|0|4.6|grain|#fffdf6|#e3dac2
flour|밀가루|0|곡물|2|10000|1|fo|8|0|4.4|dough|#f3dfb2|#d6a75d
milk|우유|0|유제품|3|20001|23|bmo|3|0|1.4|dollop|#ffffff|#dfe9ee
butter|버터|0|유제품|3|11002|12|gso|5|1|1|cube|#f8d566|#dba72f
salt|소금|0|향신료|2|02000||gfbstmo|10|1|.8|flake|#ffffff|#d9e4ea
pepper|후추|0|향신료|2|00011||gfbs|9|1|.8|flake|#4a3d36|#7d6a5c
sugar|설탕|0|향신료|2|20000||mo|10|1|.8|flake|#ffffff|#f3dfc8
chicken|닭고기|0|육류|3|01003|4|gfbs|2|0|5|slab|#e8b178|#b8733b
pork|돼지고기|0|육류|3|01003|14|gfbs|2|0|5|slab|#d98d78|#a4523f
smallfish|작은 생선|0|해산물|2|01003|3|gfbt|2|0|3|fish|#a9c4cc|#5d8794
mushroom|버섯|0|채소|3|00003|4|gbst|3|0|2.8|mush|#e6cfae|#9a7049
apple|사과|0|과일|3|30100|05|mo|4|0|1.6|wedge|#d8382f|#fbf0c9
lemon|레몬|0|과일|3|10300|5|mg|4|1|.9|coin|#f7d63c|#fdf3a6
chili|고추|0|향신료|2|00021||gfsb|4|1|.9|coin|#d62f23|#f7a13c
garlic|마늘|0|향신료|3|00002||gsb|5|1|1|mush|#fbf1dc|#d9c29a
beef|소고기|1|육류|4|01004|14|gfbs|2|0|5|slab|#a3483a|#6b2a22
salmon|연어|1|해산물|4|01004|3|gtb|2|0|3|fish|#f5885d|#ffc3a0
shrimp|새우|1|해산물|4|01003|43|gfst|2|0|2.6|curl|#f7936b|#ffd2b8
cheese|치즈|1|유제품|4|12003|12|gfo|5|0|1.6|melt|#f9c846|#e09a25
cream|생크림|1|유제품|4|30001|23|mob|3|0|1.4|dollop|#fffdf5|#ecdfc4
honey|꿀|1|소스|4|40000|3|mog|7|0|1.2|drizzle|#eba11f|#ffd76b
avocado|아보카도|1|과일|4|10002|25|mg|3|0|1.4|wedge|#6f9a3b|#dbe48c
asparagus|아스파라거스|1|채소|4|00102|05|gts|3|0|2.4|stick|#86b04c|#4f7a30
bacon|훈제 베이컨|1|육류|4|03004|01|gfso|4|0|4|strip|#c4483a|#f4c9a6
herb|허브 묶음|1|향신료|4|00101|5|gbmt|4|1|.8|leaf|#5d9a4a|#35692f
truffle|검은 송로버섯|2|채소|5|00004|41|gbs|3|0|2.6|mush|#4a3b34|#8d7767
goldtuna|황금 참치|2|해산물|5|01004|34|gtm|2|0|3|fish|#f2b53a|#fbe29a
startomato|별빛 토마토|2|채소|5|20303|35|bms|3|0|2|wedge|#e23f6a|#ffc65a
firechili|화염 고추|2|향신료|5|00042|0|gfs|4|1|.9|coin|#ff4a1c|#ffb52e
snowcheese|설산 치즈|2|유제품|5|22003|21|ogm|5|0|1.6|melt|#e8f3fb|#a8cde6
phoenixegg|불사조 알|3|알|6|11034|02|go|3|0|2.2|yolk|#ffe3b0|#ff5a1f
kingprawn|심해왕 새우|3|해산물|6|01104|43|gft|1|0|2.8|curl|#5a6fd6|#b9e0ff
moonmushroom|달빛 버섯|3|채소|6|10004|24|bs|3|0|2.8|mush|#cfd6ff|#7d86d9
goldfruit|황금 용과|3|과일|6|40300|53|mo|4|0|1.6|wedge|#f0a52a|#fff2c4
cloudmilk|구름고래 우유|3|유제품|6|40002|23|mo|3|0|1.4|dollop|#f4faff|#b9d7f2
tofu|두부|0|채소|3|00002|23|bst|4|0|2.4|cube|#fdf8ea|#e2d3ae
noodles|면|0|곡물|3|01002|4|bs|7|0|4.4|noodle|#f8dc92|#d8ab4c
corn|옥수수|0|채소|3|20001|03|bsto|4|0|2.6|grain|#fbce3f|#dd9a1d
pumpkin|단호박|0|채소|3|30001|21|bto|4|0|4|wedge|#f0962b|#3f7a44
spinach|시금치|0|채소|3|00102|52|fst|3|0|1.2|leaf|#4d9143|#2f6330
seaweed|김|0|해산물|3|02003|0|stm|8|0|1|sheet|#2f4a3c|#16291f
squid|오징어|1|해산물|4|01003|4|gfst|2|0|2.6|ring|#f6e3e4|#c98a98
crabmeat|게살|1|해산물|4|11004|32|bst|2|0|2.4|strip|#f0644a|#fff1e6
chocolate|초콜릿|1|소스|4|40001|12|mo|7|0|1.4|cube|#6d3f28|#3f2214
yogurt|요거트|1|유제품|4|20201|52|mo|4|0|1.4|dollop|#ffffff|#f3c9d2
vanilla|바닐라|2|향신료|5|30000|2|mo|8|1|.8|flake|#3d2a20|#f6e3b5
rainbowpepper|무지개 피망|2|채소|5|20212|05|gsm|4|0|2.4|ring|#e9473b|#f7c531
eggplant|가지|0|채소|3|10002|32|gst|4|0|2.8|coin|#5d3a78|#e9dcc0
peach|복숭아|0|과일|3|30200|53|mo|4|0|1.6|wedge|#ffab7d|#ffe0bd
clam|조개|1|해산물|4|01104|43|bst|2|0|2.6|shell|#d8c3a5|#8b7156
buckwheat|메밀|1|곡물|4|01002|45|bs|7|0|4.4|noodle|#b49a7e|#7f6650
maplesyrup|메이플 시럽|2|소스|5|40100|3|mo|8|1|.9|drizzle|#b5561d|#f0a24c
volcanosalt|화산 소금|2|향신료|5|03022|0|gfs|9|1|.8|flake|#d9533a|#3a2a2a
kimchi|김치|0|채소|3|01223|03|sbg|5|0|2.8|leaf|#dd4a2a|#f3c68a
gochujang|고추장 소스|1|소스|4|11032|13|fsbmg|8|1|1|drizzle|#b3231a|#ee5a3a
soysauce|간장|0|소스|3|02002|3|gfbst|10|1|.9|drizzle|#3b2219|#7a4b32
curry|카레가루|1|향신료|4|11023|1|bsf|8|1|1|flake|#d99a1e|#a5650f
chunjang|춘장|1|소스|4|12003|13|sb|9|1|1|drizzle|#2a1a16|#5b3a30
`;
// 희귀·전설 재료의 특성도 위의 조건으로만 적어요.
const TRAITS={
 truffle:[{when:{taste:[4,6]},v:6}],goldtuna:[{when:{max:2},v:7}],startomato:[{when:{method:['boil','mix']},v:5}],
 firechili:[{when:{taste:[3,5]},v:4}],snowcheese:[{when:{method:['oven','grill']},v:5}],rainbowpepper:[{when:{min:4},v:7}],
 vanilla:[{when:{method:['oven','mix']},v:5}],maplesyrup:[{when:{method:['oven']},v:6}],volcanosalt:[{when:{method:['grill','fry']},v:5}],
 phoenixegg:[{when:{method:['grill','oven']},v:9}],kingprawn:[{when:{fav:true},v:10}],moonmushroom:[{when:{method:['boil']},v:9}],
 goldfruit:[{when:{score:85},coin:35}],cloudmilk:[{when:{method:['mix','oven']},v:8},{when:{cat:['육류']},v:-12}]
};
const I={},CATS=['육류','해산물','채소','곡물','알','유제품','과일','소스','향신료'];
for(const l of ING_T.trim().split('\n')){const [id,name,r,cat,q,t,tx,m,shelf,season,sec,piece,c1,c2]=l.split('|');
 I[id]={id,name,r:+r,cat,q:+q,taste:[...t].map(Number),tex:[...tx].map(Number),methods:[...m].map(k=>BYK[k]),shelf:+shelf,season:season==='1',sec:+sec,piece,c1,c2,traits:TRAITS[id]||[]}}
// 더 좋은 재료가 기본 재료 자리를 대신할 수 있어요.
const UPGRADE={egg:['phoenixegg'],salt:['volcanosalt'],chili:['firechili'],mushroom:['truffle','moonmushroom'],truffle:['moonmushroom'],tomato:['startomato'],cheese:['snowcheese'],shrimp:['kingprawn'],milk:['cloudmilk'],cream:['cloudmilk'],smallfish:['salmon','goldtuna'],salmon:['goldtuna'],apple:['goldfruit'],peach:['goldfruit'],honey:['maplesyrup']};

// 조리법마다 id:이름:재료 (뒤에 :모양이 있으면 담는 모양이 달라요)
const REC_T=`
stir
egg_rice:달걀볶음밥:rice egg
garlic_shrimp:마늘 새우볶음:shrimp garlic
pork_cabbage:돼지고기 채소볶음:pork cabbage
bacon_rice:베이컨 볶음밥:bacon rice egg
noodle_stir:채소 볶음면:noodles cabbage onion
seaweed_rice:김 달걀밥:seaweed rice egg
squid_stir:마늘 오징어볶음:squid garlic
buckwheat_stir:메밀 채소볶음면:buckwheat cabbage
crab_rice:게살 달걀볶음밥:crabmeat rice egg
beef_fried_rice:소고기 볶음밥:beef rice onion
shrimp_fried_rice:새우 볶음밥:shrimp rice egg
spicy_pork_stir:매운 돼지고기볶음:pork cabbage chili
chicken_stir_noodles:닭고기 볶음면:chicken noodles cabbage
seafood_stir_noodles:해물 볶음면:squid shrimp noodles
mushroom_scrambled_egg:버섯 달걀볶음:mushroom egg onion
beef_asparagus_stir:소고기 아스파라거스볶음:beef asparagus garlic
tofu_vegetable_stir:두부 채소볶음:tofu carrot cabbage
bacon_potato_stir:베이컨 감자볶음:bacon potato onion
spicy_squid_rice:매운 오징어덮밥:squid rice onion chili
bacon_cream_pasta:베이컨 크림파스타:noodles bacon cream
shrimp_tomato_pasta:새우 토마토파스타:noodles shrimp tomato
garlic_mushroom_pasta:마늘 버섯파스타:noodles mushroom garlic
beef_tomato_pasta:소고기 토마토파스타:noodles beef tomato
spicy_squid_stir_noodles:매운 오징어볶음면:noodles squid cabbage chili
cheese_bacon_noodles:치즈 베이컨볶음면:noodles bacon cheese
tofu_mushroom_noodles:두부 버섯볶음면:noodles tofu mushroom
shrimp_asparagus_pasta:새우 아스파라거스파스타:noodles shrimp asparagus garlic
chicken_buckwheat_stir:닭고기 메밀볶음면:buckwheat chicken cabbage
beef_buckwheat_stir:소고기 메밀볶음면:buckwheat beef onion
tomato_spaghetti:토마토 스파게티:noodles tomato garlic
carbonara:까르보나라:noodles bacon egg cream
aglio_olio:알리오 올리오:noodles garlic
vongole_pasta:봉골레 파스타:noodles clam garlic
kimchi_fried_rice:김치볶음밥:rice kimchi egg
bulgogi:소고기 불고기:beef onion soysauce
jeyuk_bokkeum:제육볶음:pork cabbage gochujang
omurice:오므라이스:rice egg tomato onion
jjajang_noodles:짜장면:noodles pork onion chunjang
jjajang_rice:짜장밥:rice pork onion chunjang
seafood_jjajang:삼선짜장:noodles shrimp squid chunjang
mushroom_jjajang:버섯짜장면:noodles mushroom onion chunjang
fry
fries:감자튀김:potato salt
omelet:우유 오믈렛:egg milk
shrimp_fry:바삭 새우튀김:shrimp flour
spinach_omelet:시금치 오믈렛:spinach egg
chicken_cutlet:치킨가스:chicken flour egg
fish_cutlet:생선가스:smallfish flour egg
fried_squid:오징어튀김:squid flour
onion_rings:양파링:onion flour
vegetable_tempura:채소튀김:carrot onion flour
cheese_fries:치즈 감자튀김:potato cheese salt
bacon_fried_egg:베이컨 달걀프라이:bacon egg
fried_tofu:두부튀김:tofu flour salt
classic_fried_chicken:후라이드 치킨:chicken flour salt
seasoned_chicken:양념치킨:chicken flour gochujang
soy_chicken:간장치킨:chicken flour soysauce
honey_chicken:허니치킨:chicken flour honey
pork_cutlet:돈가스:pork flour egg
cheese_pork_cutlet:치즈 돈가스:pork flour egg cheese
grill
herb_salmon:허브 연어구이:salmon herb
beef_steak:버터 소고기 스테이크:beef butter
eggplant_grill:허브 가지구이:eggplant herb
volcano_squid:화산 소금 오징어구이:squid volcanosalt
garlic_chicken_grill:마늘 닭구이:chicken garlic
salt_pork_grill:소금 돼지고기구이:pork salt
butter_salmon_grill:연어 버터구이:salmon butter
garlic_fish_grill:마늘 생선구이:smallfish garlic
butter_mushroom_grill:버터 버섯구이:mushroom butter
bacon_asparagus_roll:베이컨 아스파라거스말이:bacon asparagus
cheese_tomato_grill:토마토 치즈구이:tomato cheese
butter_corn_grill:버터 옥수수구이:corn butter
cheese_eggplant_grill:가지 치즈구이:eggplant cheese
truffle_beef_steak:송로버섯 스테이크:beef truffle butter
oven
cake:기본 케이크:flour egg milk:cake
cheese_bread:치즈빵:flour cheese milk:bread
honey_apple:꿀 사과구이:apple honey
phoenix_cake:불사조 알 케이크:phoenixegg flour cloudmilk:cake
chocolate_cake:초콜릿 케이크:chocolate flour egg:cake
vanilla_cloud:바닐라 구름푸딩:vanilla cloudmilk egg:pudding
maple_cake:메이플 팬케이크:flour egg maplesyrup:cake
apple_pie:사과 파이:apple flour butter:pie
potato_gratin:감자 치즈 그라탱:potato cheese cream
bacon_quiche:베이컨 키슈:bacon egg cream flour:pie
cheese_pizza:치즈 피자:flour tomato cheese:pizza
bacon_pizza:베이컨 피자:flour tomato cheese bacon:pizza
mushroom_pizza:버섯 피자:flour tomato cheese mushroom:pizza
vegetable_pizza:채소 피자:flour tomato cheese rainbowpepper:pizza
boil
tomato_soup:토마토 수프:tomato onion
chicken_soup:닭고기 채소수프:chicken carrot onion
mushroom_soup:버섯 크림수프:mushroom cream
truffle_rice:송로버섯 리소토:truffle rice cream
star_soup:별빛 토마토 수프:startomato onion
moon_stew:달빛 버섯 스튜:moonmushroom beef
tofu_stew:두부 버섯찌개:tofu mushroom
corn_soup:옥수수 크림수프:corn cream
pumpkin_soup:단호박 수프:pumpkin milk
clam_soup:조개 양파수프:clam onion
beef_onion_soup:소고기 양파수프:beef onion
pork_potato_stew:돼지고기 감자찌개:pork potato onion
seafood_stew:해물탕:smallfish shrimp clam chili
salmon_cream_soup:연어 크림수프:salmon cream onion
cabbage_vegetable_soup:양배추 채소수프:cabbage carrot onion
tomato_clam_soup:토마토 조개수프:tomato clam onion
mushroom_tofu_soup:버섯 두부국:mushroom tofu onion
beef_noodle_soup:소고기 국수:beef noodles onion
clam_noodle_soup:조개 국수:clam noodles garlic
seaweed_egg_soup:김 달걀국:seaweed egg garlic
chicken_warm_noodles:닭고기 온면:noodles chicken onion
pork_noodle_soup:돼지고기 국수:noodles pork onion
mushroom_banquet_noodles:버섯 잔치국수:noodles mushroom onion
shrimp_noodle_soup:새우 국수:noodles shrimp onion
spicy_seafood_noodle_soup:매운 해물국수:noodles squid clam chili
tomato_noodle_soup:토마토 국수:noodles tomato onion
salmon_cream_pasta:연어 크림파스타:noodles salmon cream
mushroom_cream_pasta:버섯 크림파스타:noodles mushroom cream
seaweed_egg_noodles:김 달걀국수:noodles seaweed egg
tofu_vegetable_noodles:두부 채소국수:noodles tofu spinach
warm_buckwheat_noodles:버섯 메밀온면:buckwheat mushroom onion
beef_buckwheat_noodles:소고기 메밀국수:buckwheat beef onion
classic_ramen:달걀 라면:noodles egg chili
cheese_ramen:치즈 라면:noodles egg cheese chili
seafood_ramen:해물 라면:noodles shrimp squid chili
kimchi_ramen:김치 라면:noodles kimchi egg
mushroom_ramen:버섯 라면:noodles mushroom egg chili
kimchi_stew:김치찌개:kimchi pork tofu
curry_rice:카레라이스:rice potato carrot curry
mix
fruit_bowl:사과 크림볼:apple cream
avocado_salad:아보카도 토마토 샐러드:avocado tomato
tuna_salad:황금 참치 샐러드:goldtuna lemon
yogurt_bowl:사과 요거트볼:yogurt apple honey
rainbow_salad:무지개 채소 샐러드:rainbowpepper tomato avocado
peach_yogurt:복숭아 요거트볼:peach yogurt
tomato_cabbage_salad:토마토 양배추 샐러드:tomato cabbage lemon
avocado_egg_salad:아보카도 달걀 샐러드:avocado egg lemon
peach_cream_bowl:복숭아 크림볼:peach cream honey
apple_cheese_salad:사과 치즈 샐러드:apple cheese honey
spicy_tomato_mixed_noodles:토마토 비빔면:noodles tomato cabbage chili
spicy_buckwheat_mixed_noodles:메밀 비빔국수:buckwheat cabbage carrot chili
bibim_noodles:고추장 비빔국수:noodles cabbage gochujang
bibimbap:채소 비빔밥:rice carrot spinach gochujang
steam
fish_steam:레몬 생선찜:smallfish lemon
asparagus_steam:아스파라거스 치즈찜:asparagus cheese
crab_steam:게살 채소찜:crabmeat asparagus
tofu_spinach:두부 시금치찜:tofu spinach
salmon_vegetable_steam:연어 채소찜:salmon asparagus carrot
shrimp_steamed_egg:새우 달걀찜:shrimp egg
garlic_steamed_clam:마늘 조개찜:clam garlic
fish_cabbage_steam:레몬 생선 양배추찜:smallfish cabbage lemon
tofu_mushroom_steam:마늘 두부 버섯찜:tofu mushroom garlic
`;
const RECIPES=[];{let m='';for(const l of REC_T.trim().split('\n')){if(!l.includes(':')){m=l;continue}const [id,name,ing,form]=l.split(':');RECIPES.push({id,name,ing:ing.split(' '),method:m,form:form||''})}}
const RID=Object.fromEntries(RECIPES.map(r=>[r.id,r]));
// 처음부터 아는 요리
const STARTERS=['egg_rice','fries','tomato_soup','aglio_olio','fried_tofu','tofu_stew','cabbage_vegetable_soup','salt_pork_grill','fruit_bowl','omelet'];

// like: 좋아하는 맛, hate: 싫어하는 맛, fav: 좋아하는 재료 종류, ban: 못 먹는 종류, wants: 조건으로 적은 취향
const GUESTS={
 raccoon:{name:'너구리',job:'퇴근한 회사원',like:[1,4],hate:2,tex:1,fav:['육류','곡물'],ban:[],pay:1,say:'짭짤하고 든든한 걸로 한 그릇 주세요.'},
 rabbit:{name:'토끼',job:'꽃집 주인',like:[0,2],hate:3,tex:5,fav:['채소','과일'],ban:['육류'],pay:.95,say:'고기는 빼고 산뜻하게 부탁드려요.'},
 fox:{name:'여우',job:'기타 치는 단골',like:[3,4],hate:0,tex:0,fav:['육류','향신료'],ban:[],pay:1.05,say:'바삭하고 매운 거, 오늘은 그게 당기네.'},
 otter:{name:'수달',job:'잠수부',like:[4,1],hate:3,tex:3,fav:['해산물'],ban:[],pay:1.1,say:'바다에서 방금 나왔어! 촉촉한 해산물!'},
 cat:{name:'고양이',job:'헌책방 주인',like:[4],hate:2,tex:2,fav:['해산물','유제품'],ban:[],pay:1.15,wants:[{when:{rarity:2},v:6}],say:'좋은 재료를 쓰면 티가 나는 법이야.'},
 boar:{name:'멧돼지',job:'이삿짐 기사',like:[1,4],hate:2,tex:1,fav:['육류'],ban:[],pay:1.05,wants:[{when:{min:3},v:6},{when:{max:2},v:-10}],say:'양이 적으면 섭섭해. 푸짐하게!'},
 tortoise:{name:'거북이',job:'시계방 할아버지',like:[4],hate:3,tex:2,fav:['채소','곡물'],ban:['육류'],pay:1.02,say:'천천히 해도 되네. 부드러운 걸로 주게.'},
 penguin:{name:'펭귄',job:'항구 선원',like:[1,4],hate:0,tex:3,fav:['해산물'],ban:[],pay:1.12,say:'배 들어왔습니다. 바다 맛으로 부탁합니다.'},
 goat:{name:'산양',job:'우체부',like:[0,4],hate:3,tex:2,fav:['유제품','채소'],ban:['해산물'],pay:1.05,say:'비린 것만 빼고요. 우유 들어간 게 좋아요.'},
 squirrel:{name:'다람쥐',job:'제과점 수습생',like:[0,2],hate:1,tex:0,fav:['과일','곡물'],ban:[],pay:.98,wants:[{when:{max:3},v:5}],say:'작고 바삭하고 달콤한 거 있어요?'},
 capybara:{name:'카피바라',job:'목욕탕 주인',like:[4,0],hate:3,tex:3,fav:['채소','곡물'],ban:[],pay:1.08,wants:[{when:{method:['boil','steam']},v:6}],say:'뜨끈하고 촉촉한 거면 뭐든 좋아.'},
 seal:{name:'물범',job:'등대지기',like:[1,2],hate:0,tex:4,fav:['해산물'],ban:[],pay:1.13,say:'쫄깃한 거에 새콤한 맛 조금만 얹어 줘.'},
 deer:{name:'사슴',job:'산장 화가',like:[0,2],hate:1,tex:5,fav:['과일','채소'],ban:['육류'],pay:1.08,say:'고기 없이, 숲 냄새 나는 접시로 부탁해.'},
 owl:{name:'부엉이',job:'미식 기자',like:[4,2],hate:3,tex:3,fav:['향신료','알'],ban:[],pay:1.5,rep:45,wants:[{when:{recipe:true},v:5}],say:'비싸다고 맛있는 건 아니지. 균형을 보겠네.'},
 dragon:{name:'꼬마 용',job:'산 너머 손님',like:[3,4],hate:2,tex:0,fav:['육류','향신료'],ban:[],pay:1.45,rep:65,wants:[{when:{rarity:3},v:10}],say:'불맛! 매운맛! 전설 재료면 더 좋고!'}
};
// 마지막 날 평론가의 주문. 지금까지 해 온 요리를 보고 하나를 골라요.
const FINALES=[
 {id:'fresh',like:[2,0],tex:5,wants:[{when:{tex:[5]},v:10}],say:'기름진 걸 많이 냈더군. 산뜻한 접시를 보여 주게.'},
 {id:'dessert',like:[0,2],tex:2,wants:[{when:{method:['oven'],taste:[0,4]},v:10}],say:'디저트 솜씨를 아직 못 봤네. 달콤한 걸 부탁하지.'},
 {id:'humble',like:[4,1],tex:3,wants:[{when:{maxRarity:0},v:12}],say:'비싼 재료 없이도 되는지, 그게 궁금하군.'},
 {id:'hearty',like:[4,2],tex:3,wants:[{when:{min:4},v:10}],say:'재료가 많아도 맛이 안 싸우는 접시, 가능한가?'}
];

/* 사건 효과: odds(캡슐에 잘 나오는 종류) guests(자주 오는 손님) pay(보상 배수) bonus(점수) age(더 빨리 상하는 종류) legend staple cheap */
const EVENTS=[
 {id:'calm',name:'조용한 골목',desc:'별일 없는 하루예요.'},
 {id:'veg',name:'채소 풍년',desc:'채소 캡슐이 많이 나와요.',odds:['채소']},
 {id:'grain',name:'곡물 장날',desc:'곡물 캡슐이 많이 나와요.',odds:['곡물']},
 {id:'fish',name:'새벽 어시장',desc:'해산물 캡슐이 많이 나와요.',odds:['해산물']},
 {id:'meat',name:'정육점 세일',desc:'고기 캡슐이 많이 나와요.',odds:['육류']},
 {id:'sea',name:'항구 축제',desc:'해산물 요리는 값을 30% 더 받아요.',pay:{when:{cat:['해산물']},x:1.3}},
 {id:'soup',name:'쌀쌀한 날',desc:'끓이거나 찐 요리는 값을 25% 더 받아요.',pay:{when:{method:['boil','steam']},x:1.25}},
 {id:'dessert',name:'디저트 장터',desc:'단맛 4 이상인 요리는 값을 30% 더 받아요.',pay:{when:{taste:[0,4]},x:1.3}},
 {id:'spicy',name:'매운맛 대회',desc:'매운맛 3 이상이면 점수 +8.',bonus:{when:{taste:[3,3]},v:8}},
 {id:'big',name:'배고픈 날',desc:'재료를 4개 쓰면 점수 +8.',bonus:{when:{min:4},v:8}},
 {id:'sweet',name:'소풍 가는 날',desc:'단것 좋아하는 손님이 많이 와요.',guests:['rabbit','squirrel','goat','deer','capybara']},
 {id:'harbor',name:'배 들어온 날',desc:'바다 손님이 많이 와요.',guests:['otter','penguin','seal','cat']},
 {id:'hot',name:'찌는 더위',desc:'유제품과 해산물이 하루 더 빨리 상해요.',age:['유제품','해산물']},
 {id:'broken',name:'냉장고 고장',desc:'오늘 밤엔 모든 재료가 하루 더 빨리 상해요.',age:CATS},
 {id:'cheap',name:'캡슐 할인',desc:'다시 뽑는 값이 절반이에요.',cheap:true},
 {id:'legend',name:'별똥별 치는 밤',desc:'전설 캡슐이 훨씬 잘 나와요.',legend:.09},
 {id:'share',name:'이웃의 나눔',desc:'기본 재료를 하나 더 받아요.',staple:1}
];
const EID=Object.fromEntries(EVENTS.map(e=>[e.id,e]));
const GOALS=[
 {when:{recipe:true,min:3},text:'재료 3개 이상 쓴 레시피 요리 내기'},
 {when:{score:70},text:'70점 이상 받기'},{when:{score:80},text:'80점 이상 받기'},
 {when:{min:4},text:'재료 4개로 요리하기'},{when:{max:2,score:60},text:'재료 2개 이하로 60점 받기'},
 ...MIDS.filter(m=>m!=='oven').map(m=>({when:{method:[m],score:60},text:`${METHODS[m].name}로 60점 받기`}))
];
const UPGRADES={
 shelf1:{name:'선반 한 칸 더',cost:1,desc:'재료를 3개 더 보관해요.',cap:3},
 shelf2:{name:'큰 냉장고',cost:2,desc:'재료를 3개 더 보관해요.',cap:3,need:'shelf1'},
 dial:{name:'기름칠한 손잡이',cost:1,desc:'공짜로 다시 뽑기가 하루 한 번 늘어요.',reroll:1},
 memo:{name:'예약 장부',cost:1,desc:'내일 올 손님을 미리 봐요.',memo:1},
 knife:{name:'잘 드는 칼',cost:2,desc:'조리 타이밍이 40% 넉넉해져요.',ease:.4},
 board:{name:'레시피 칠판',cost:2,desc:'레시피 요리 점수 +5.',recipe:5},
 rack:{name:'양념 선반',cost:2,desc:'아침마다 양념을 하나 받아요.',season:1},
 supply:{name:'단골 쌀집',cost:2,desc:'아침마다 기본 재료를 하나 더 받아요.',staple:1},
 oven:{name:'큰 오븐',cost:1,desc:'오븐을 하루 1번 더 써요.',oven:1},
 fridge:{name:'새 냉매',cost:3,desc:'짝수 날 밤엔 재료가 안 상해요.',cold:1},
 sign:{name:'네온 간판',cost:3,desc:'손님마다 8코인을 더 내요.',tip:8},
 bin:{name:'퇴비 통',cost:1,desc:'안 담은 캡슐 하나에 2코인을 받아요.',scrap:2}
};
const RENTS={3:250,6:620,10:1120};
const STAPLES=[['rice','egg'],['noodles','tofu'],['potato','onion'],['flour','egg'],['noodles','garlic']];
const GRADES=[[90,'걸작'],[75,'훌륭해요'],[60,'맛있어요'],[40,'평범해요'],[20,'아쉬워요'],[0,'망했어요']];
