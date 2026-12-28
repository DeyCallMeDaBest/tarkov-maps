"use strict";
/* curated.js — hand-researched content carried over from v1: map configs, curated markers, notes, guides, builds. Pure data + tiny helpers. */
/* ============ MAP CONFIGS (from tarkov.dev maps.json) ============ */
const MAPS=[
{id:"ground-zero",label:"Ground Zero",api:["Ground Zero 21","Ground Zero"],norms:["ground-zero","ground-zero-21"],t:[0.524,167.3,0.524,65.1],rot:180,bounds:[[249,-124],[-99,364]],mnz:1,mxz:6,tile:"https://assets.tarkov.dev/maps/groundzero/main_summer/{z}/{x}/{y}.png",layers:[["Garage","https://assets.tarkov.dev/maps/groundzero/garage/{z}/{x}/{y}.png"],["2nd Floor","https://assets.tarkov.dev/maps/groundzero/2nd/{z}/{x}/{y}.png"],["3rd Floor","https://assets.tarkov.dev/maps/groundzero/3rd/{z}/{x}/{y}.png"]],northDown:false},
{id:"customs",label:"Customs",api:["Customs"],norms:["customs"],t:[0.239,168.65,0.239,136.35],rot:180,bounds:[[698,-307],[-372,237]],mnz:2,mxz:6,tile:"https://assets.tarkov.dev/maps/customs_0.16/main/{z}/{x}/{y}.png",layers:[["Underground","https://assets.tarkov.dev/maps/customs_0.16/underground/{z}/{x}/{y}.png"],["2nd Floor","https://assets.tarkov.dev/maps/customs_0.16/2nd/{z}/{x}/{y}.png"],["3rd Floor","https://assets.tarkov.dev/maps/customs_0.16/3rd/{z}/{x}/{y}.png"],["4th Floor","https://assets.tarkov.dev/maps/customs_0.16/4th/{z}/{x}/{y}.png"]],northDown:true},
{id:"factory",label:"Factory",api:["Factory"],norms:["factory","night-factory"],t:[1.629,119.9,1.629,139.3],rot:90,bounds:[[77,-64.5],[-65.5,67.4]],mnz:1,mxz:6,tile:"https://assets.tarkov.dev/maps/factory/main/{z}/{x}/{y}.png",layers:[["2nd Floor","https://assets.tarkov.dev/maps/factory/2nd/{z}/{x}/{y}.png"],["3rd Floor","https://assets.tarkov.dev/maps/factory/3rd/{z}/{x}/{y}.png"],["Tunnels","https://assets.tarkov.dev/maps/factory/tunnels/{z}/{x}/{y}.png"]],northDown:false},
{id:"woods",label:"Woods",api:["Woods"],norms:["woods"],t:[0.1855,112.95,0.1855,167.85],rot:180,bounds:[[646,-914],[-761,442]],mnz:2,mxz:6,tile:"https://assets.tarkov.dev/maps/woods/main_0.16/{z}/{x}/{y}.png",layers:[],northDown:true},
{id:"shoreline",label:"Shoreline",api:["Shoreline"],norms:["shoreline"],t:[0.16,83.2,0.16,111.1],rot:180,bounds:[[504,-415],[-1056,618]],mnz:2,mxz:6,tile:"https://assets.tarkov.dev/maps/shoreline/main_summer/{z}/{x}/{y}.png",layers:[],northDown:true},
{id:"interchange",label:"Interchange",api:["Interchange"],norms:["interchange"],t:[0.265,150.6,0.265,134.6],rot:180,bounds:[[598,-442],[-433,426]],mnz:1,mxz:6,tile:"https://assets.tarkov.dev/maps/interchange/main/{z}/{x}/{y}.png",layers:[],northDown:true},
{id:"reserve",label:"Reserve",api:["Reserve"],norms:["reserve"],t:[0.395,122.0,0.395,137.65],rot:180,bounds:[[289,-293],[-303,244]],mnz:2,mxz:6,tile:"https://assets.tarkov.dev/maps/reserve/main/{z}/{x}/{y}.png",layers:[["Bunkers","https://assets.tarkov.dev/maps/reserve/bunkers/{z}/{x}/{y}.png"],["2nd Floor","https://assets.tarkov.dev/maps/reserve/2nd/{z}/{x}/{y}.png"],["3rd Floor","https://assets.tarkov.dev/maps/reserve/3rd/{z}/{x}/{y}.png"],["4th Floor","https://assets.tarkov.dev/maps/reserve/4th/{z}/{x}/{y}.png"],["5th Floor","https://assets.tarkov.dev/maps/reserve/5th/{z}/{x}/{y}.png"]],northDown:true},
{id:"lighthouse",label:"Lighthouse",api:["Lighthouse"],norms:["lighthouse"],svg:"https://assets.tarkov.dev/maps/svg/Lighthouse.svg",rot:180,bounds:[[515,-998],[-545,725]],mnz:1,mxz:6,layers:[],northDown:true},
{id:"streets-of-tarkov",label:"Streets",api:["Streets of Tarkov"],norms:["streets-of-tarkov"],svg:"https://assets.tarkov.dev/maps/svg/StreetsOfTarkov.svg",rot:180,bounds:[[323,-295],[-280,532]],mnz:1,mxz:6,layers:[],northDown:true},
{id:"the-lab",label:"The Lab",api:["The Lab","Lab"],norms:["the-lab"],t:[0.575,281.2,0.575,193.7],rot:270,bounds:[[-80,-477],[-287,-193]],mnz:2,mxz:6,ts:175,tile:"https://assets.tarkov.dev/maps/labs_v4/1st/{z}/{x}/{y}.png",layers:[["Second Level","https://assets.tarkov.dev/maps/labs_v4/2nd/{z}/{x}/{y}.png"],["Technical","https://assets.tarkov.dev/maps/labs_v4/technical/{z}/{x}/{y}.png"]],northDown:false},
{id:"terminal",label:"Terminal",api:["Terminal"],norms:["terminal"],t:[0.20,0,0.20,0],rot:180,bounds:[[463,-580],[-433,475]],mnz:2,mxz:6,svg:"https://assets.tarkov.dev/maps/svg/Terminal.svg",layers:[],northDown:true},
{id:"the-labyrinth",label:"Labyrinth",api:["The Labyrinth","Labyrinth"],norms:["the-labyrinth"],t:[2.115,85.5,2.115,128.0],rot:270,bounds:[[-52,-37],[53,76]],mnz:1,mxz:6,tile:"https://assets.tarkov.dev/maps/labyrinth/main/{z}/{x}/{y}.png",layers:[],northDown:false},
{id:"icebreaker",label:"Icebreaker",api:["Icebreaker"],norms:["icebreaker"],t:[2.0,125.0,3.5,91.0],rot:180,bounds:[[77,-64.5],[-65.5,67.4]],mnz:1,mxz:5,compass:false,baseName:"Infirmary deck",tile:"https://assets.tarkov.dev/maps/icebreaker/06_infirmary/{z}/{x}/{y}.png",layers:[["Helipad","https://assets.tarkov.dev/maps/icebreaker/07_helipad/{z}/{x}/{y}.png"],["Gym / Canteen","https://assets.tarkov.dev/maps/icebreaker/08_gym-canteen/{z}/{x}/{y}.png"],["Accommodation (lower)","https://assets.tarkov.dev/maps/icebreaker/09_accommodation_lower/{z}/{x}/{y}.png"],["Accommodation (mid)","https://assets.tarkov.dev/maps/icebreaker/10_accommodation_mid/{z}/{x}/{y}.png"],["Accommodation (upper)","https://assets.tarkov.dev/maps/icebreaker/11_accommodation_upper/{z}/{x}/{y}.png"],["Officers' Deck","https://assets.tarkov.dev/maps/icebreaker/12_officers_deck/{z}/{x}/{y}.png"],["Stairs (blocked)","https://assets.tarkov.dev/maps/icebreaker/13_stairs_blocked/{z}/{x}/{y}.png"],["Bridge","https://assets.tarkov.dev/maps/icebreaker/14_bridge/{z}/{x}/{y}.png"],["Bridge Roof","https://assets.tarkov.dev/maps/icebreaker/15_bridge_roof/{z}/{x}/{y}.png"],["Control Room","https://assets.tarkov.dev/maps/icebreaker/00_control_room/{z}/{x}/{y}.png"],["Engine Room","https://assets.tarkov.dev/maps/icebreaker/01_engine_room/{z}/{x}/{y}.png"],["Engine Room (upper)","https://assets.tarkov.dev/maps/icebreaker/02_engine_room_upper/{z}/{x}/{y}.png"],["Fuel Pumps (lower)","https://assets.tarkov.dev/maps/icebreaker/03_fuel_pumps_lower/{z}/{x}/{y}.png"],["Fuel Pumps","https://assets.tarkov.dev/maps/icebreaker/04_fuel_pumps/{z}/{x}/{y}.png"],["Storage / Security","https://assets.tarkov.dev/maps/icebreaker/05_storage_ecurity/{z}/{x}/{y}.png"]],northDown:true},
];
/* synth transform for svg maps (rot 180 convention) */
MAPS.forEach(c=>{if(!c.t&&c.svg){const b=c.bounds,sx=Math.abs(b[0][0]-b[1][0]),sz=Math.abs(b[0][1]-b[1][1]);const a=256/Math.max(sx,sz);c.t=[a,a*b[0][0],a,-a*b[0][1]];}});

/* ============ CURATED DATA (Ground Zero & Customs) ============ */
const GZg=(px,py)=>({x:249-(px-80)/3,z:(py-40)/3-124});
const CUg=(px,py)=>({x:(px-40)/1.9-372,z:237-(py-40)/1.9});
function cur(mapId,conv,arr){return arr.map(e=>{const g=e.gx!==undefined?{x:e.gx,z:e.gz}:conv(e.px,e.py);return {map:mapId,cat:e.cat,g:e.g,name:e.name,sub:e.sub,body:e.body,x:g.x,z:g.z,badge:e.badge,fb:e.fb};});}
const CURATED=[
/* ---- FALLBACK EXTRACTS: exact API coordinates captured before the outage. fb:1 = auto-hidden the moment live data returns ---- */
...cur("woods",null,[
{fb:1,gx:349.0,gz:358.6,cat:"extract",g:"O",name:"Outskirts",sub:"PMC · offline marker (exact coords)",body:"<p><b>HOW TO USE:</b> The NW classic — reliable walk-out for most spawns, no requirements. Stand in the zone, timer runs.</p><p style='font-size:10.5px;color:var(--dim)'>Offline fallback marker at the exact API position — live data (and any switches) reattach automatically when the community database recovers.</p>"},
{fb:1,gx:-535.2,gz:287.1,cat:"extract",g:"U",name:"UN Roadblock",sub:"PMC · offline marker",body:"<p><b>HOW TO USE:</b> South-east road by the UN vehicles — standard walk-out when it's on your double-tap-O list.</p>"},
{fb:1,gx:-557.3,gz:-67.0,cat:"extract",g:"N",name:"Northern UN Roadblock",sub:"PMC · offline marker",body:"<p><b>HOW TO USE:</b> The northern UN post — availability varies by raid; check your in-game list.</p>"},
{fb:1,gx:-141.7,gz:446.8,cat:"extract",g:"R",name:"RUAF Gate",sub:"PMC · not every raid",body:"<p><b>HOW TO USE:</b> Not active every raid — confirm on your list before committing to the walk. No item needed when active.</p>"},
{fb:1,gx:-389.2,gz:11.0,cat:"extract",g:"Z",name:"ZB-016",sub:"PMC · offline marker",body:"<p><b>HOW TO USE:</b> South bunker — go down the hatch, wait inside. No key, no requirements.</p>"},
{fb:1,gx:447.2,gz:57.5,cat:"extract",g:"Z",name:"ZB-014",sub:"PMC · NEEDS ZB-014 KEY",body:"<p><b>HOW TO USE:</b> Locked bunker — you need the <b>ZB-014 key ON YOU</b> to open the door, and the exit is only active in some raids (check your list). The key is a WOODS key — cheap on flea, never consumed: buy one and it lives in your gamma forever. Bonus: the bunker inside has loose loot/weapon spawns worth a look even when the exit is closed.</p>"},
{fb:1,gx:-485.3,gz:-504.1,cat:"extract",g:"V",name:"Bridge V-Ex",sub:"PAID CAR · offline marker",body:"<p><b>HOW TO USE:</b> Paid car at the bridge — bring roubles (≈5-8k), pay at the vehicle, 60s countdown, ONE use per raid, limited seats.</p>"},
{fb:1,gx:574.0,gz:-85.3,cat:"extract",g:"P",name:"Power Line Passage (Flare)",sub:"SIGNAL EXIT · green flare",body:"<p><b>HOW TO USE:</b> Stand in the zone and fire a <b>GREEN flare</b> into the sky to start the timer. Bring the flare in your inventory.</p>"},
{fb:1,gx:-730.4,gz:129.3,cat:"extract",g:"R",name:"Railway Bridge to Tarkov",sub:"PMC · spawn-side gated",body:"<p><b>HOW TO USE:</b> The 1.0 rail exit on the far west. It's <b>spawn-side gated</b> — if it isn't on your double-tap-O list at raid start, it's simply not yours this raid (this is the one that confused you before). Nothing you carry changes it.</p>"}]),
...cur("ground-zero",null,[
{fb:1,gx:-16.1,gz:335.1,cat:"extract",g:"N",name:"Nakatani Basement Stairs",sub:"PMC · offline marker",body:"<p><b>HOW TO USE:</b> Staircase in the back corner of the Nakatani construction building — green EXIT sign, go down. No requirements.</p>"},
{fb:1,gx:218.2,gz:-38.5,cat:"extract",g:"M",name:"Mira Ave (Flare)",sub:"SIGNAL EXIT · green flare",body:"<p><b>HOW TO USE:</b> Fire a <b>GREEN flare</b> into the sky inside the signal area by the yellow bus. A Scav body on the bus holds one flare each raid. ⚠ Don't cross the blockade — border sniper.</p>"},
{fb:1,gx:-19.5,gz:114.9,cat:"extract",g:"V",name:"Police Cordon V-Ex",sub:"PAID CAR · ~5,000₽",body:"<p><b>HOW TO USE:</b> Paid car — ≈5,000₽ per player, 60s timer, single use, max 4 seats. Completes Burning Rubber.</p>"},
{fb:1,gx:190.8,gz:133.4,cat:"extract",g:"T",name:"Tartowers Sales Office",sub:"HIDDEN · needs code word note",body:"<p><b>HOW TO USE:</b> Hidden exit — requires the <b>Note with code word 'Adaptation'</b> (extraction intel item). By the flickering screen in the sales office.</p>"},
{fb:1,gx:25.2,gz:-79.5,cat:"extract",g:"C",name:"Scav Checkpoint (Co-op)",sub:"CO-OP · PMC + player Scav",body:"<p><b>HOW TO USE:</b> Needs 1 PMC + 1 player-Scav standing together at the blockade. Solo PvE: treat as unavailable.</p>"}]),
...cur("ground-zero",GZg,[
{px:346,py:141,cat:"quest",g:"★",name:"First in Line (Therapist)",sub:"Emercom camp + 3 FIR meds",body:"<p>Locate the Emercom medical camp, then hand any 3 found-in-raid meds to Therapist. The tents spawn meds.</p>"},
{px:672,py:786,cat:"quest",g:"★",name:"Shooting Cans — Utyos (Prapor)",sub:"Tarbank 3F, door '5'",body:"<p>Locate the NSV Utyos: 3rd-floor office of Tarbank. Also locate the AGS + kill any 5 targets on GZ.</p>"},
{px:546,py:1232,cat:"quest",g:"★",name:"Shooting Cans — AGS (Prapor)",sub:"Capital Insight 3F back office",body:"<p>The AGS-30 in the back office, 3rd floor of Capital Insight.</p>"},
{px:575,py:512,cat:"quest",g:"★",name:"Luxurious Life (Prapor)",sub:"ASAP winery — Le Jean wine",body:"<p>FIR <b>Bottle of Le Jean wine</b> in the ASAP liquor store (Skyside, across from TerraGroup): shelves left/right of the bar, behind the bar, back storage.</p>"},
{px:843,py:641,cat:"quest",g:"★",name:"Saving the Mole — Scientist",sub:"TerraGroup entrance hall",body:"<p>Scientist under rubble behind the big TerraGroup sign in the lobby — take the <b>science office key</b>.</p>"},
{px:893,py:590,cat:"quest",g:"★",name:"Saving the Mole — Office 4",sub:"TerraGroup 2F · science key",body:"<p>Office No. 4, 2nd floor. Hard drive on the only desk with screens on.</p>"},
{px:902,py:740,cat:"quest",g:"★",name:"Burning Rubber (Skier)",sub:"Use the V-Ex",body:"<p>Extract via Police Cordon V-Ex (Survived/Run-through). Bring 5,000₽.</p>"},
{gx:55.3,gz:252.8,cat:"quest",g:"★",name:"Shady Contractor (Mechanic) — the car",sub:"Black sedan by the M Showroom · exact zone",body:"<p>The <b>black sedan (BMW-style)</b> parked beside the building with the big <b>M logo (M Showroom)</b>, opposite Gagarin Hotel — an ambulance sits in the middle of the road nearby as your landmark.</p><p><b>Manager's diary</b> spawns in one of three spots on the car: <b>driver's dashboard, driver's seat, or the right wall of the trunk</b>. Grab it FIR and extract, then hand to Mechanic.</p><p>⚠ <b>This spot is watched:</b> Capital Insight's upper windows and the AGS have line of sight to the street. Approach through the <b>small parking lot behind the M Showroom and hit the car from the north</b> — don't stand on the road side while searching.</p>"},
{px:960,py:480,cat:"loot",g:"$",name:"TerraGroup offices",sub:"Best building on the map",body:"<p>Floors of offices: PCs (GPU chance), drawers, suitcases. Better rares on 21+.</p>"},
{px:398,py:98,cat:"loot",g:"$",name:"Emercom medical camp",sub:"Medical loot",body:"<p>Med spawns in the tents.</p>"},
{px:558,py:540,cat:"loot",g:"$",name:"ASAP winery",sub:"Food, drink, quest wine",body:"<p>Le Jean wine + food/drink.</p>"},
{px:712,py:600,cat:"loot",g:"$",name:"Tarbank",sub:"Money spawns",body:"<p>Registers, loose cash, suitcases; Utyos on 3F.</p>"},
{px:742,py:840,cat:"loot",g:"$",name:"Empire offices",sub:"Office & tech loot",body:"<p>PCs, drawers, filing cabinets.</p>"},
{px:515,py:690,cat:"loot",g:"$",name:"Fusion offices",sub:"Office loot",body:"<p>Central offices — fight-prone.</p>"},
{px:700,py:462,cat:"loot",g:"$",name:"Oasis café",sub:"Food & drink",body:"<p>Food/drink spawns.</p>"},
{px:470,py:990,cat:"loot",g:"$",name:"Gagarin Hotel",sub:"Duffles & jackets",body:"<p>Hotel rooms: duffles, jackets, suitcases.</p>"},
{px:480,py:1318,cat:"loot",g:"$",name:"Capital Insight",sub:"Offices + AGS tower",body:"<p>Office loot; AGS 3F.</p>"},
{px:850,py:1330,cat:"loot",g:"$",name:"Nakatani construction",sub:"Weapon crates & tools",body:"<p>Weapon crates, toolboxes, ammo boxes; extract in basement.</p>"},
{px:540,py:740,cat:"loot",g:"$",name:"Underground parking",sub:"Dark — bring a light",body:"<p>Cars, toolboxes, crates; locked utility room. Use the Garage floor.</p>"},
{px:462,py:330,cat:"loot",g:"$",name:"Skyside offices",sub:"Office loot",body:"<p>PCs, drawers, suitcases; ASAP in SE corner.</p>"},
{px:172,py:314,cat:"land",g:"◆",name:"Yellow bus",sub:"Mira Ave anchor",body:"<p>Yellow bus = Mira Ave, west edge. Free flare on the Scav body each raid.</p>"},
{px:836,py:610,cat:"land",g:"◆",name:"TerraGroup sign & lobby",sub:"East anchor",body:"<p>Giant TERRAGROUP letters — central plaza, facing east. Scientist behind the sign.</p>"},
{px:762,py:148,cat:"land",g:"◆",name:"NE road blockade",sub:"Scav Checkpoint",body:"<p>North edge; TerraGroup south of you.</p>"},
{px:150,py:648,cat:"land",g:"◆",name:"Western blockade",sub:"Streets transit",body:"<p>Transit crossing; Tartowers south, then mines.</p>"},
{px:588,py:1008,cat:"land",g:"◆",name:"Metro 'M' sign",sub:"approx. · Gagarin block",body:"<p>Center-south; Capital Insight south, Empire NE.</p>"},
{px:912,py:1288,cat:"land",g:"◆",name:"Construction cranes",sub:"Nakatani, SE",body:"<p>Cranes = SE corner; basement extract there.</p>"},
{px:240,py:790,cat:"land",g:"◆",name:"Flickering screen",sub:"Tartowers",body:"<p>West-center; hidden 'Adaptation' extract by it.</p>"},
]),
...cur("customs",CUg,[
{px:940,py:501,cat:"quest",g:"★",name:"Background Check (Prapor)",sub:"Pocket watch — fuel tanker",body:"<p><b>Bronze pocket watch</b> in the locked tanker cab near the boiler towers (<b>Machinery key</b> — jackets in room 205, 2F of 3-story dorms; rubble-blocked doorway, jump &amp; crouch). ⚠ Scav sniper often on the boiler roof.</p>"},
{px:1180,py:233,cat:"quest",g:"★",name:"Operation Aquarius P1 (Therapist)",sub:"2-story dorms · room 206",body:"<p>Water stash in room 206, 2F of 2-story dorms (206 key — Scav bags, filing cabinets, flea). Part 2: eliminate Scavs on Customs.</p>"},
{px:1081,py:205,cat:"quest",g:"★",name:"Golden Swag ① (Skier)",sub:"3-story dorms · room 303",body:"<p><b>Golden Zibbo lighter</b> on the desk in room 303 (needs key). Spawns only while the quest is active.</p>"},
{px:377,py:884,cat:"quest",g:"★",name:"Golden Swag ② (Skier)",sub:"Plant — trailer-park cabin",body:"<p>Plant the lighter in the portable cabin at the trailer parking south of Big Red (Skier gives the key). Hold F ~30s.</p>"},
{px:1450,py:585,cat:"quest",g:"★",name:"The Extortionist (Skier)",sub:"Crane yard cabin · Unknown key",body:"<p>Messenger's stash in the locked crane-yard cabin (<b>Unknown key</b> — guaranteed on a dead Scav in a bush behind the garages, near the bus station; approximate).</p>"},
{px:356,py:699,cat:"quest",g:"★",name:"Delivery from the Past (Prapor)",sub:"Big Red office",body:"<p><b>Secure folder 0022</b> upstairs in Big Red (Tarcone Director's key or balcony entry). Plant on Factory — the Factory transit near old gas chains both in one run.</p>"},
{gx:266,gz:-57,cat:"quest",g:"★",name:"Provide Viewership (Ref) — overview",sub:"Industrial plant · 4 cameras then 15 kills",body:"<p>The 'industrial plant' = <b>the multi-story factory buildings here, NE of the Stronghold and across from Warehouse 4</b> (two buildings joined by a connector walkway).</p><p><b>Bring 4 Wi-Fi Cameras.</b> The four 📷 waypoints on this map are the <b>exact install zones from game data</b>. Suggested order: 📷2 (ground floor, south corner) → stairs up to 📷1 (top floor, same corner) → across the connector to 📷3 (2nd floor, north side) → down and east to 📷4 (ground).</p><p><b>Phase 2 appears only after all 4 are placed:</b> eliminate <b>15 targets inside the plant</b> — camp the stairwells, Scavs count. ⚠ Stronghold mounted guns cover the south approach.</p>"},
{gx:254.8,gz:-75.2,cat:"quest",g:"★",name:"📷 Camera 2 — ground floor, south corner",sub:"Provide Viewership · exact zone",body:"<p>Ground level of the south corner (the pipes with the <b>small blue barrel + glass bottle</b> spot). Plant the Wi-Fi Camera in the highlighted zone. Start here, then take the stairs up for 📷1.</p>"},
{gx:256.9,gz:-75.1,cat:"quest",g:"★",name:"📷 Camera 1 — top floor, south corner",sub:"Provide Viewership · exact zone",body:"<p>Top floor, same corner as 📷2 (the <b>barrels covered with white cloth</b> — up the staircase left of the ramp room, height ~13m). Second stop on the loop.</p>"},
{gx:262.4,gz:-39.4,cat:"quest",g:"★",name:"📷 Camera 3 — 2nd floor, north building",sub:"Provide Viewership · exact zone",body:"<p>Second floor of the north building — <b>pipes to the left after crossing the connector</b>, next to the staircase. Third stop.</p>"},
{gx:278.6,gz:-52.2,cat:"quest",g:"★",name:"📷 Camera 4 — ground floor, east side",sub:"Provide Viewership · exact zone",body:"<p>Ground level on the east side of the complex. Last plant — the kill-15 phase pops the moment this one is down, so reload before placing it.</p>"},
{gx:230,gz:142,cat:"quest",g:"★",name:"Accidental Witness — Kozlov's door (room 110)",sub:"Story chapter · 2-story dorms 1F",body:"<p><b>The note on the door where somebody lived:</b> room <b>110, 1st floor of the 2-story dorms</b> — read the note on the wall below the room number (this is Kozlov's room; the scribbled-on car that starts the chapter is in the dorms courtyard just outside).</p><p>Then open 110 with the <b>Dorm room 110 key</b> and read the letter on the nightstand. Key location: see the Warehouse 17 marker.</p>"},
{gx:48,gz:-64,cat:"quest",g:"★",name:"Accidental Witness — room 110 key",sub:"Warehouse 17 locker",body:"<p>The <b>Dorm room 110 key</b> spawns in <b>Warehouse 17</b>: 1st-floor dressing room near the stairs, in a locker behind the wall paintings.</p>"},
{gx:240,gz:152,cat:"quest",g:"★",name:"Accidental Witness — Pasha's ambush spot",sub:"Behind 2-story dorms · approx.",body:"<p>Later chapter step: the courier Pasha's belongings are <b>behind the 2-story dorms, next to the bicycle</b> — read the note there. <i>Position approximate (a few meters around the back side).</i></p>"},
{px:1125,py:158,cat:"loot",g:"$",name:"Dorms (both)",sub:"High value · high risk",body:"<p>Best loot density: locked rooms, marked room, weapon/med spawns. Reshala possible.</p>"},
{px:1560,py:445,cat:"loot",g:"$",name:"New Gas Station",sub:"Registers · Reshala",body:"<p>Registers, food, meds + locked office/storage. Most common Reshala spawn.</p>"},
{px:380,py:690,cat:"loot",g:"$",name:"Big Red / terminal",sub:"Offices & containers",body:"<p>Offices upstairs, crates in the container yard.</p>"},
{px:1352,py:805,cat:"loot",g:"$",name:"Old Gas Station",sub:"Food, meds, toolboxes",body:"<p>Quieter stop; Salewa checks for Shortage.</p>"},
{px:826,py:610,cat:"loot",g:"$",name:"Warehouses 17 & 4",sub:"Crates & industrial",body:"<p>Weapon crates, toolboxes, grenade boxes.</p>"},
{px:463,py:385,cat:"loot",g:"$",name:"Crackhouse & river",sub:"Weapon spawns",body:"<p>River house + duffles on the bank.</p>"},
{px:1045,py:700,cat:"loot",g:"$",name:"Stronghold",sub:"Fortified · mounted guns",body:"<p>3 Utyos + AGS on the walls; ZB-013 at its edge.</p>"},
{px:1810,py:610,cat:"loot",g:"$",name:"USEC camp",sub:"Locked stashes",body:"<p>Stash doors + military loot en route to ZB-1011.</p>"},
{px:941,py:540,cat:"land",g:"◆",name:"Boiler twin towers",sub:"Center anchor · sniper on roof",body:"<p>Visible map-wide — your compass anchor. Killable Scav sniper often on the catwalk.</p>"},
{px:360,py:650,cat:"land",g:"◆",name:"Big Red warehouse",sub:"West anchor",body:"<p>The giant red customs terminal.</p>"},
{px:1095,py:120,cat:"land",g:"◆",name:"Dorms pair",sub:"North-center anchor",body:"<p>3-story + 2-story side by side.</p>"},
{px:1070,py:640,cat:"land",g:"◆",name:"Stronghold crane",sub:"Center-east anchor",body:"<p>Tower crane + concrete walls.</p>"},
]),
...cur("customs",null,[
{gx:200,gz:-13,cat:"land",g:"◆",name:"Skeleton building",sub:"Bare concrete frame · center",body:"<p>The unfinished concrete skeleton by old construction — see through-and-through floors = you're center-map, north of the stronghold, with the main road just south.</p>"},
{gx:-69,gz:9,cat:"land",g:"◆",name:"Main bridge",sub:"River crossing · center-west",body:"<p>The road bridge over the stream — the center-west chokepoint between crackhouse/river side and the boiler area.</p>"},
]),
...cur("interchange",null,[
{gx:-18,gz:-25,cat:"loot",g:"$",name:"KIBA Arms gun store",sub:"Best weapon loot · double-locked",body:"<p>The mall's famous gun store (main shop floor). Locked behind <b>two keys</b> — the outer door key and the inner grate key. Opening it tells everyone nearby where you are; clear angles first and plan the exit before you loot.</p>"},
{gx:91,gz:54,cat:"loot",g:"$",name:"Techlight",sub:"GPUs & tech",body:"<p>Electronics store on the top level — graphics cards, CPU fans, tech loot. One of the best GPU checks in the game.</p>"},
{gx:19.5,gz:26,cat:"loot",g:"$",name:"Rasmussen / tech row",sub:"More tech spawns",body:"<p>Second tech store cluster near Techlight's level — worth sweeping in the same loop.</p>"},
{gx:18,gz:-103,cat:"loot",g:"$",name:"EMERCOM medical unit",sub:"Med loot & medcase",body:"<p>Medical store on the main shop floor — meds, medcase spawns. Quick stop between IDEA and center.</p>"},
{gx:-28,gz:140,cat:"loot",g:"$",name:"OLI hardware",sub:"Hideout heaven",body:"<p>Hardware superstore: <b>bolts, screw nuts, hoses, tools, fuel</b> — the single best aisle-run for hideout items in the game. Check the racks and the OLI logistics offices.</p>"},
{gx:-115,gz:-45,cat:"loot",g:"$",name:"Goshan",sub:"Food anchor · Killa lane",body:"<p>Grocery anchor store: food, drink, registers along the front. <b>Killa patrols the central lanes</b> around here — listen before crossing the open aisles.</p>"},
{gx:-34,gz:-235,cat:"loot",g:"$",name:"IDEA",sub:"Office-type loot",body:"<p>Furniture anchor: drawers, office loot, registers; quieter than center mall most raids.</p>"},
{gx:263,gz:-11,cat:"loot",g:"$",name:"Scav camp",sub:"Loot + co-op extract",body:"<p>Scav camp on the east side — loose loot and the Scav Camp co-op extract. AI Scavs cluster here.</p>"},
{gx:-186.4,gz:-318.7,cat:"land",g:"◆",name:"Power Station (main breaker)",sub:"Saferoom step 1 · V-Ex nearby",body:"<p>Flip the <b>main breaker</b> here to power the mall — step 1 of the <b>Saferoom extract</b> (and it powers store shutters/alarms). The Power Station V-Ex car is just outside. Killa never comes out here.</p>"},
{gx:-27,gz:-103,cat:"land",g:"◆",name:"Burger Spot — Saferoom entrance",sub:"Urinal → keypad → 11SR keycard",body:"<p>With power ON: go to the <b>men's toilet in Burger Spot</b>, <b>flush the urinal</b> to reveal a hidden keypad, swipe the <b>Object #11SR keycard</b> → the Saferoom opens (extract inside, plus the switch for the Object #14 container). Not a beginner extract — practice the route offline first.</p>"},
]),
/* ---- PLAYER'S ACTIVE QUESTS (exact zones from game data) ---- */
...cur("ground-zero",null,[
{gx:-15.4,gz:68.9,cat:"quest",g:"★",name:"Needle in a Haystack ① (Mechanic)",sub:"Courtyard park by TerraGroup · exact zone",body:"<p>Investigate the <b>courtyard park next to TerraGroup HQ</b> — stand in the zone until the objective ticks. Part of a 6-spot tour across 4 maps (all six are starred on their maps).</p>"},
]),
...cur("interchange",null,[
{gx:159.9,gz:-246.7,cat:"quest",g:"★",name:"Needle in a Haystack ② (Mechanic)",sub:"Go-kart track · exact zone",body:"<p>Investigate the <b>kart track</b> outside the mall (IDEA end). Outdoor zone — quick touch-and-go.</p>"},
{gx:42.5,gz:-216.4,cat:"quest",g:"★",name:"Needle in a Haystack ③ (Mechanic)",sub:"Garage A side · exact zone",body:"<p>Second Interchange spot (your task list shows it as one Interchange step, but the data has <b>two zones</b> — this one is by the Garage A parking area near IDEA). Hit both while you're here.</p>"},
{gx:-33.2,gz:25.8,cat:"quest",g:"★",name:"Big Sale — Avokado (Ragman)",sub:"Main shop floor",body:"<p>Walk into the <b>Avokado</b> storefront (main mall floor — use the 2nd Floor view + Place names). Just entering the store area completes the locate.</p>"},
{gx:-24.7,gz:-103.5,cat:"quest",g:"★",name:"Big Sale — Kostin (Ragman)",sub:"Main shop floor",body:"<p><b>Kostin</b> store — same floor, IDEA-side corridor.</p>"},
{gx:64.2,gz:-155.4,cat:"quest",g:"★",name:"Big Sale — TRend (Ragman)",sub:"Main shop floor",body:"<p><b>TRend</b> store — east lane of the mall.</p>"},
{gx:94.4,gz:-120.6,cat:"quest",g:"★",name:"Big Sale — Dino Clothes (Ragman)",sub:"Main shop floor",body:"<p><b>Dino Clothes</b> — east lane, near EMERCOM side. One smooth loop covers all five stores: Kostin → Dino → TRend → Top Brand → Avokado.</p>"},
{gx:94.2,gz:10.2,cat:"quest",g:"★",name:"Big Sale — Top Brand (Ragman)",sub:"Main shop floor",body:"<p><b>Top Brand</b> — east lane toward the OLI end. ⚠ Remember Killa patrols these lanes — do the loop quiet and early.</p>"},
]),
...cur("streets-of-tarkov",null,[
{gx:-45,gz:-52,cat:"quest",g:"★",name:"Beyond the Red Meat (Skier)",sub:"Beluga restaurant - Chef&#39;s diary - key optional",body:"<p>Find the <b>Chef&#39;s diary</b> inside the <b>Beluga restaurant</b> (this building) and then <b>extract alive</b>. The diary has <b>4 spawn points</b> &mdash; only ONE sits behind a locked door, so check the free spots first:</p><p>&#9312; 2nd floor &mdash; shelf inside the oval bar, tucked between the towels<br>&#9313; Loose spawns around the restaurant floor/kitchen area<br>&#9314; Director&#39;s room &mdash; wooden shelf between the file cabinets and a small box (needs the <b>Beluga restaurant director key</b> &mdash; OPTIONAL: buy it only if the free spawns keep missing; check its live price in 🔍)</p><p>&#9888; The quest requires a SURVIVED raid &mdash; no run-throughs, no dying on the walk out.</p>"},
{gx:215.6,gz:360.7,cat:"quest",g:"★",name:"Needle in a Haystack ④ (Mechanic)",sub:"Construction area · exact zone",body:"<p>Investigate the construction-side zone, east Streets (by the construction site / collapsed crane street).</p>"},
{gx:-173,gz:228,cat:"quest",g:"★",name:"Audit (Ragman) — financial records",sub:"Financial institution offices",body:"<p>The financial records are in the <b>Financial institution building</b> (this block — it has two locked office doors: 'Financial institution office' and 'small office' keys, both shown on the Keys layer). The records have multiple possible spawns in the offices — sweep desks and folders; keys help but check open rooms first. Extract with them FIR for Ragman.</p>"},
]),
...cur("shoreline",null,[
{gx:-625.8,gz:482.2,cat:"quest",g:"★",name:"Needle in a Haystack ⑤ (Mechanic)",sub:"Coastal construction / crane · exact zone",body:"<p>Investigate the <b>coastside construction site</b> — the crane area on the far west shore (your map's 'Crane' place label).</p>"},
{gx:-351.3,gz:-134,cat:"quest",g:"★",name:"Needle in a Haystack ⑥ (Mechanic)",sub:"Children's playground by the resort · exact zone",body:"<p>Investigate the <b>playground next to the Health Resort</b> (east-wing side). ⚠ You're in resort sightlines — touch the zone and move.</p>"},
]),
...cur("woods",null,[
{gx:195.6,gz:-595.8,cat:"quest",g:"★",name:"Search Mission ① (Prapor)",sub:"Exact zone · south woods",body:"<p>First search zone — south-central Woods (toward the scav bunker side). Stand in the zone to tick it.</p>"},
{gx:283.1,gz:-439.4,cat:"quest",g:"★",name:"Search Mission ② (Prapor)",sub:"Exact zone · by USEC camp",body:"<p>Second zone — right by the <b>USEC camp</b> (see landmark). Both zones in one southern loop; watch for the Goons who favor this half of Woods.</p>"},
]),
...cur("customs",null,[
{gx:250,gz:-25,cat:"quest",g:"★",name:"Break the Deal (Ragman) — DVL stash spot",sub:"Old construction / plant corner · exact zones",body:"<p>Stash the <b>DVL-10 sniper rifle</b> at the marked spot — the game data shows a tight cluster of plant points <b>right here at the old-construction corner of the industrial plant</b> (just north of your Provide Viewership camera building). Bring the DVL (doesn't need FIR — buy/build it), hold F on the stash spot, ~30s plant.</p><p>Combo raid: plant the DVL, then do your four 📷 cameras next door.</p>"},
{gx:579.4,gz:-1.8,cat:"quest",g:"★",name:"Pharmacist ① (Therapist)",sub:"East checkpoint corner · exact zone",body:"<p>First suitcase-search zone: the far-east corner by the <b>Military checkpoint / Streamer house</b>. The device suitcase has multiple possible spots — check this zone and the dorms zone (Pharmacist ②).</p>"},
{gx:235.5,gz:160.1,cat:"quest",g:"★",name:"Pharmacist ② (Therapist)",sub:"Dorms area · exact zone",body:"<p>Second suitcase zone: at the <b>dorms</b>. Obtain the suitcase with the device (FIR), survive, hand to Therapist. Pairs naturally with your other dorms errands.</p>"},
]),
/* ---- KEY SPAWN POINTS (where keys themselves appear) ---- */
...cur("customs",null,[
{gx:174,gz:148,cat:"key",g:"🚪",badge:"🗄",name:"Overseer stash room (209↔211)",sub:"2F, 3-story dorms · Dorm overseer key",body:"<p><b>The Dorm overseer key door</b> — 2nd floor of the 3-STORY dorms, the unmarked stash room <b>between rooms 209 and 211</b>.</p><p>Inside: loose valuables / weapon loot — a quick, quiet payday while everyone else fights over 3F.</p><p><b>Where the key comes from:</b> ONE spawns <b>guaranteed every raid at the Scav Farm on Shoreline</b> (💎 marker there lists the three exact spots: red-container desk, warehouse bed, tent ashtray) — plus rare scav pockets/jackets.</p><p>⚠ Key is fragile: <b>breaks after a couple of uses</b>. Open, loot, leave.</p>"},
{gx:176,gz:150.3,cat:"quest",g:"🚪",badge:"🚪",name:"ROOM 303",sub:"Golden Swag — 3rd floor, 3-story dorms",body:"<p><b>This exact door.</b> Third floor of the <b>3-STORY dorms</b> (the bigger dorm building). Up the stairwell to 3F, room 303 — <b>Golden Zibbo lighter on the desk</b> (only spawns while Golden Swag is active).</p><p>Needs the <b>Dorm room 303 key</b> — see the two ♦ key-spawn markers east, or buy it cheap on flea (live price on the 303 lock marker right here).</p><p>⚠ Dorms 3F is the most-fought hallway on Customs. Clear sound before opening; the lighter goes to your quest inventory, so once grabbed, only extraction greed can hurt you.</p>"},
{gx:590,gz:-8,cat:"gem",g:"♦",name:"303 key spawn — Tigr vehicle",sub:"East military checkpoint · approx.",body:"<p><b>Dorm room 303 key</b> (Golden Swag) can spawn <b>inside the Tigr armored vehicle</b> parked at the east military checkpoint, by the Scav Checkpoint corner. Check the seats/interior. <i>Marker approximate to a few meters — the Tigr is unmissable at the checkpoint.</i></p>"},
{gx:478,gz:-60,cat:"gem",g:"♦",name:"303 key spawn — Warehouse 6 tool cabinet",sub:"Depot / fuel silos · approx.",body:"<p>Second <b>Dorm room 303 key</b> spawn: <b>Warehouse 6 by the Depot fuel silos</b> — go to the <b>2nd floor, north side</b>, and check the <b>hanging tool cabinet</b> on the wall. <i>Marker approximate within the warehouse.</i></p><p>Also: jackets, drawers and Scav pockets anywhere — or buy it cheap on flea (see the 303 lock marker for live price).</p>"},
]),
/* ---- MANUAL KEY LOCKS (not present in live lock data) ---- */
...cur("streets-of-tarkov",null,[
{gx:40,gz:92,cat:"key",g:"K",name:"Rus Post van (Rus Post car key)",sub:"In front of the Post Office · approx.",body:"<p>The blue post-service van parked in front of the <b>Post Office</b>. The key opens the <b>driver's door and the trunk</b> — parcel loot inside. The key itself spawns on the ground by the back-right wheel of this same van.</p>"},
{gx:99,gz:-71,cat:"key",g:"K",name:"Cardinal apartment key — apt 2 (secret)",sub:"Cardinal Apartments high-rise · 2F · 1.0 secret",body:"<p><b>Official wiki name: Cardinal apartment key</b> — 'an apartment in a luxury residential complex that once housed TerraGroup's senior executives.' Opens <b>apartment 2 AND its locked bedroom, 2nd floor of the Cardinal Apartments complex</b> (this high-rise — the one with the parking-garage Scav extract beneath it).</p><p><b>Getting the key:</b> per the wiki, one is <b>guaranteed to spawn every raid in the safe inside Kruglov's office</b> — community reports place that office in the Lab's new secret area (Black Keycard to enter, Keycard with a blue marking for the safe). This is endgame-chain content.</p><p><b>Inside the complex:</b> additional safes including one hidden <b>behind a wall painting</b> (interact with the painting → keypad → Black Keycard); bitcoin-tier loot reported.</p><p><i>1.0 secret content — not yet in live lock data, hand-mapped. Related new items to watch for: 'Keycard with a blue marking', 'Reprogrammed keycard for A.P.'s apartment lock (Green)', 'TerraGroup corporate apartment key'. Report corrections from the field and I'll refine.</i></p>"},
]),
...cur("customs",null,[
{gx:572,gz:0,cat:"key",g:"K",name:"Military checkpoint tower (key)",sub:"Far east road",body:"<p>The <b>Military checkpoint key</b> opens the tower door here, by the east-side checkpoint near the Scav checkpoint corner. Modest military loot — a convenience stop when extracting toward ZB-1011/Factory Far Corner.</p>"},
]),
...cur("shoreline",null,[
{gx:-278,gz:-88,cat:"key",g:"K",name:"East wing room 209 (key)",sub:"Resort 2F · approx. within wing",body:"<p><b>Health Resort east wing room 209 key</b> — 2nd floor of the east wing (this marker sits in the 209 corridor area; current game data doesn't list this lock, and recent reports say the room is sometimes open). One rare-loot spawn inside — sweep it as part of an east-wing key run (205/206/209/213).</p>"},
]),
/* ---- NOTABLE ITEM SPAWN AREAS (area markers on exact building coords — search the rooms listed) ---- */
...cur("interchange",null,[
{gx:450,gz:-300,cat:"extract",g:"P",name:"Path to River (Flare)",sub:"1.0 extract · GREEN FLARE · marker approximate",body:"<p><b>Another 1.0 extract the live database doesn't carry yet</b> — marker approximate: it sits at the new <b>Smuggler's Camp</b> in the expanded outdoor area (the same camp where the <b>Missing in Action</b> quest stash spawns), on the path down to the river.</p><p><b>HOW TO USE:</b> stand in the zone and fire a <b>GREEN FLARE</b> into the sky — the countdown starts when the flare goes up. Bring the flare in your rig; no other requirement, no item consumed except the flare.</p><p>Pairs well with the Smugglers' Tunnel marker nearby — both live in the expanded band past the rail yard. When the community database adds them, exact live markers replace these automatically.</p>"},
{gx:505,gz:-395,cat:"extract",g:"S",name:"Smugglers' Tunnel (conditional)",sub:"1.0 extract · needs Utility Plan + green flare · marker approximate",body:"<p><b>New 1.0 extract the live map data doesn't carry yet</b> — that's why it wasn't marked. Marker is <b>approximate</b>: it's in the expanded outdoor area past the rail yard — climb through the <b>freight containers / idle trains</b> near Railway Exfil, exit them, turn left and follow the <b>upward slope</b> to the tunnel by the <b>blue container</b>.</p><p><b>HOW IT WORKS (two parts):</b><br>① It only appears in your exit list when someone in the raid is carrying the <b>Interchange underground utility plan</b> — an 'extraction intel' item found as loose paper loot in-raid. It <b>cannot be taken out of a raid</b>, so it activates the tunnel for THAT raid only.<br>② In the zone, your HUD shows a <b>Signal Flare</b> indicator: fire a <b>green flare</b> into the air to start the extraction countdown. Bring one if you're hunting this exit.</p><p>So: no plan in the squad = no tunnel in the list. If you saw it once and not again, that's the plan item, not a bug.</p>"},
{gx:91,gz:47,cat:"gem",g:"♦",name:"Techlight — GPU shelves",sub:"Top level tech store",body:"<p>The <b>graphics card</b> spot: shelves and back room of Techlight, plus CPU fans/PSUs. Check Rasmussen and the other tech row stores in the same loop.</p>"},
{gx:18,gz:-111,cat:"gem",g:"♦",name:"EMERCOM medical — LEDX-tier meds",sub:"Main shop floor",body:"<p>Med store: high-end med spawns (LEDX-chance tier), medcase, meds for barter/quests. Quick in-and-out with the IDEA route.</p>"},
{gx:-18,gz:-33,cat:"gem",g:"♦",name:"KIBA — rare weapon spawns",sub:"Double-locked",body:"<p>Rare built-out weapons and weapon parts inside the gun store (two keys needed). The loudest loot commitment on the map.</p>"},
{gx:-34,gz:-243,cat:"gem",g:"♦",name:"IDEA office & registers",sub:"Upstairs office",body:"<p><b>Area marker.</b> IDEA's upstairs office (key) + register row: cash, office valuables, filing cabinets.</p>"},
{gx:0,gz:47,cat:"gem",g:"♦",name:"Object #14 container",sub:"Parking garage · approximate",body:"<p>The sealed shipping container in the <b>underground parking</b> — opened via the switch <b>inside the Saferoom</b> (see Burger Spot landmark) plus its key. High-value payoff for the full Saferoom sequence. <i>Position approximate — switch to the Garage floor view.</i></p>"},
]),
...cur("ground-zero",null,[
{gx:-50,gz:0,cat:"gem",g:"♦",name:"TerraGroup — tech & science items",sub:"PCs, drawers, lab items",body:"<p><b>Area marker.</b> Sweep the office floors: PCs (GPU chance, better on 21+), drawers with lab keys/intel-type items, suitcases. Office 4 (2F) and the top floors are the priority sweep.</p>"},
{gx:115,gz:285,cat:"gem",g:"♦",name:"Capital Insight — office valuables",sub:"Suitcases & PCs",body:"<p><b>Area marker.</b> Office loot loop: suitcases, PCs, filing cabinets across the floors; pair with the AGS visit for Shooting Cans.</p>"},
]),
...cur("customs",null,[
{gx:180.7,gz:183.7,cat:"gem",g:"♦",name:"Marked room 314 — jackpot floor",sub:"Weapon cases & rare barter",body:"<p>The marked room's floor/table can spawn <b>weapon cases, rare barter items and containers</b>. Needs the expensive marked key (limited uses). The whole lobby hears you open it.</p>"},
{gx:567,gz:-67,cat:"gem",g:"♦",name:"Streamer house — valuables",sub:"East village house",body:"<p><b>Area marker.</b> The lone house on the east side: jewelry/valuable spawns on shelves and tables inside.</p>"},
{gx:404,gz:31,cat:"gem",g:"♦",name:"New Gas office safe & registers",sub:"2F office",body:"<p><b>Area marker.</b> Office upstairs (gas station office key): safe, register, loose cash. Reshala's favorite building — clear first.</p>"},
]),
...cur("factory",null,[
{gx:30.5,gz:39,cat:"gem",g:"♦",name:"Locked office — Factory key room",sub:"3rd floor offices",body:"<p>The Factory-key office: weapon and rare spawns on the desks/shelves; safe in the adjacent main office. The key also opens the glass-hall exits.</p>"},
{gx:15.5,gz:39,cat:"gem",g:"♦",name:"Main office — safe & PC",sub:"Office building 3F",body:"<p><b>Area marker.</b> Safe, PC block, documents; Tagilla often stomps through here.</p>"},
]),
...cur("woods",null,[
{gx:10,gz:-3,cat:"gem",g:"♦",name:"Shturman's crate",sub:"Sawmill · needs his key",body:"<p>The locked crate by the sawmill office spawns <b>high-value valuables</b> — opened with the key from Shturman himself (or bought). Sawmill = boss territory.</p>"},
{gx:290,gz:-475,cat:"gem",g:"♦",name:"USEC camp — military loot",sub:"Crates & weapon spawns",body:"<p><b>Area marker.</b> Military crates, weapon spawns, ammo around the camp structures.</p>"},
{gx:-188,gz:235,cat:"gem",g:"♦",name:"Military camp — mil hardware",sub:"West side",body:"<p><b>Area marker.</b> Military tents/vehicles: grenade boxes, mil barter items, weapon crates.</p>"},
]),
...cur("shoreline",null,[
{gx:-622,gz:-202,cat:"gem",g:"🔑",name:"Dorm overseer key — GUARANTEED spawn",sub:"Scav Farm (smugglers' base) · 1 spawns EVERY raid",body:"<p><b>One Dorm overseer key is guaranteed to spawn here every raid</b> — check all three spots at the Scav Farm compound:</p><p>① On the <b>desk inside the red container</b> next to the northwestern warehouse<br>② On the <b>single bed inside the northwestern warehouse</b><br>③ In the <b>ashtray on the table in the tented area</b> next to the northern metal shack</p><p><b>What it opens:</b> the stash room <b>between rooms 209 and 211, 2nd floor of the 3-story dorms on Customs</b> (marked 🚪 on the Customs map) — loose valuables/weapon loot inside.</p><p>⚠ The key is <b>fragile — it breaks after a couple of uses</b>, so don't open the door for fun. It also drops from scav pockets/jackets occasionally, but this compound is the farm-it spot.</p>"},
{gx:-171,gz:-83,cat:"gem",g:"♦",name:"Resort West Wing — LEDX territory",sub:"Key rooms (216–222 classics)",body:"<p>The classic <b>LEDX & high-end med</b> rooms live in the keyed resort rooms — west wing rooms in the 216–222 range are the historic headliners. Bring keys, expect fights.</p>"},
{gx:-329,gz:-83,cat:"gem",g:"♦",name:"Resort East Wing — med & valuables",sub:"Key rooms (205–213 classics)",body:"<p>East wing keyed rooms: med spawns, safes (213), valuables. Sanitar patrols the resort.</p>"},
{gx:-252,gz:-146,cat:"gem",g:"♦",name:"Resort Admin — safe & intel",sub:"Center block",body:"<p><b>Area marker.</b> Admin block: safe, documents/intel-type spawns, med bag.</p>"},
{gx:-496,gz:257,cat:"gem",g:"♦",name:"Weather station",sub:"Historic moonshine/valuable spot",body:"<p><b>Area marker.</b> Historically a moonshine/valuable spawn point — still worth the detour on a west-side route.</p>"},
]),
...cur("reserve",null,[
{gx:167,gz:-222,cat:"gem",g:"♦",name:"Barracks — RB-key & marked rooms",sub:"Chess-named buildings",body:"<p>The RB-series keys open armories and <b>marked rooms</b> across the chess-named barracks — weapon cases, rare loot. Glukhar's guards live here; go in loud-ready.</p>"},
{gx:96,gz:30,cat:"gem",g:"♦",name:"Garage & vehicles — tank batteries",sub:"Heavy barter items",body:"<p><b>Area marker.</b> Tank batteries and vehicle-adjacent industrial loot around the garage/mechanic area — heavy but valuable.</p>"},
{gx:80,gz:-167,cat:"gem",g:"♦",name:"Warehouse bunkers — military tech",sub:"Underground",body:"<p><b>Area marker.</b> The bunker warehouses: military crates, tech spawns; connects to the underground system (D-2 route).</p>"},
]),
...cur("lighthouse",null,[
{gx:-65,gz:-600,cat:"gem",g:"♦",name:"Water Treatment — top tech",sub:"tech loot · Rogues moved out in 1.1.5",body:"<p>The plant buildings hold strong <b>tech/military hardware</b> spawns. <b>Since the Lighthouse rework (patch 1.1.5)</b> the Rogues no longer live here — they moved to the mountain chalets — and the plant's landmines and mounted guns were removed. Loot was redistributed in that patch, so treat this as a good tech loop, not a guaranteed jackpot. Turn on the Boss spawn zones layer to see where Rogues spawn now.</p>"},
{gx:-133,gz:100,cat:"gem",g:"♦",name:"Grand Chalet — valuables",sub:"Keyed rooms",body:"<p><b>Area marker.</b> High-end valuables in the chalet's keyed rooms and main floors.</p>"},
{gx:-120,gz:-841,cat:"gem",g:"♦",name:"Drug lab",sub:"North · chemical/valuable spawns",body:"<p><b>Area marker.</b> The hidden lab: chemical and valuable spawns; hot PvP corner near train yard.</p>"},
]),
...cur("streets-of-tarkov",null,[
{gx:66,gz:305,cat:"gem",g:"♦",name:"Lexos dealership — tech & offices",sub:"Kaban's fortress",body:"<p>Showroom + upstairs offices: tech, valuables, safes. <b>Kaban and his crew defend it</b> — treat as a raid-within-a-raid.</p>"},
{gx:-128,gz:-35,cat:"gem",g:"♦",name:"Kilmov Mall — store sweep",sub:"Multiple stores",body:"<p><b>Area marker.</b> Store row: registers, clothing/valuables, tech corners. Dense cover, dense PvP.</p>"},
{gx:-175,gz:400,cat:"gem",g:"♦",name:"Cinema — backstage valuables",sub:"West side",body:"<p><b>Area marker.</b> Valuable/intel spawns backstage and in the projection areas.</p>"},
{gx:42,gz:160,cat:"gem",g:"♦",name:"Pharmacy — med run",sub:"+ two more pharmacies labeled",body:"<p><b>Area marker.</b> Three pharmacies on this map (see Place names): meds, LEDX-tier chance in the back rooms.</p>"},
]),
/* ---- ORIENTATION LANDMARKS (exact label coordinates) ---- */
...cur("woods",null,[
{gx:10,gz:-3,cat:"land",g:"◆",name:"Sawmill — center anchor",sub:"Log piles & buildings",body:"<p>The giant log piles and sawmill buildings = <b>dead center of the map</b>. Shturman's turf. Every route can be read from here: USEC camp far east, crash site west, cultist village far south.</p>"},
{gx:-252,gz:-37,cat:"land",g:"◆",name:"Crashed plane",sub:"West-center",body:"<p>The downed cargo plane wreck — see it and you're <b>west-center</b>; old sawmill and Scav town lie further southwest.</p>"},
{gx:85,gz:-147,cat:"land",g:"◆",name:"Sniper Rock",sub:"Big boulder SE of sawmill",body:"<p>The huge climbable boulder overlooking sawmill from the southeast — a famous overwatch spot. Check it before crossing the clearing.</p>"},
{gx:239,gz:-65,cat:"land",g:"◆",name:"UN/RUAF checkpoint vehicles",sub:"East road",body:"<p>Armored vehicles on the east road = the <b>checkpoint</b>; outskirts and the eastern extracts are beyond it.</p>"},
{gx:-80,gz:-680,cat:"land",g:"◆",name:"Cultist village stones",sub:"Far south",body:"<p>The ritual circle and huts = <b>far south end</b>. At night, assume cultists. Scav bunker extract is east of here.</p>"},
{gx:-327,gz:19,cat:"land",g:"◆",name:"Jaeger's camp",sub:"West woods treestand",body:"<p>The hunter camp with the tree stand — quest territory (Acquaintance chain) and a solid west-side reference point.</p>"},
{gx:-256,gz:9.7,cat:"quest",g:"★",name:"Introduction (Mechanic) — Jaeger's camp",sub:"Exact zone · unlocks Jaeger",body:"<p>Go to the <b>hunter's camp area, west Woods</b> (this exact spot — the camp with the campfire and tree stand is just west of it). <b>Find Jaeger's note/message at the camp</b>, survive, and hand it to Mechanic — this unlocks <b>Jaeger as a trader</b>, so do it early; his cheap guns and meds matter.</p><p>Route: spawn-side dependent, but the camp sits between the crashed plane and the western border — quiet approach along the treeline. Watch for Partisan's tripwires in the woods.</p>"},
]),
...cur("shoreline",null,[
{gx:-258.2,gz:-71.2,cat:"land",g:"◆",name:"Resort — the U building",sub:"Map-dominating anchor",body:"<p>The giant U-shaped health resort. See its silhouette anywhere on the north half and you can orient instantly: admin center, west wing left, east wing right (from the courtyard side).</p>"},
{gx:-355,gz:188,cat:"land",g:"◆",name:"Tank bridge",sub:"Broken bridge + tank",body:"<p>The collapsed bridge with the abandoned tank — the classic west-side crossing and ambush point between resort and pier routes.</p>"},
{gx:-708.9,gz:93.9,cat:"land",g:"◆",name:"Radio tower (mountain)",sub:"Visible far anchor · west",body:"<p>The red-lit mast on the western mountain — visible from most of the map; it always points <b>far west</b>. Path to it passes the weather station.</p>"},
{gx:-338.6,gz:525,cat:"land",g:"◆",name:"Pier",sub:"North shore",body:"<p>The long pier into the bay — north edge; boat extract lives here and it's a quest magnet (Wet Job chain).</p>"},
{gx:-215.8,gz:178.4,cat:"land",g:"◆",name:"Power station",sub:"Between resort & pier",body:"<p>Transformer yard + building; a waypoint between resort and the north shore, with its own loot loop.</p>"},
{gx:418.4,gz:118,cat:"land",g:"◆",name:"Village",sub:"East side",body:"<p>The fishing village — east side reference; cottages loot loop and the road bends toward the tunnel from here.</p>"},
]),
...cur("interchange",null,[
{gx:46.5,gz:-358.5,cat:"land",g:"◆",name:"IDEA tower",sub:"Corner office tower · north side",body:"<p>One of the two tall office towers outside the mall — this one stands at the <b>IDEA end</b>. Tower pair = instant compass for the whole map.</p>"},
{gx:202.3,gz:219.4,cat:"land",g:"◆",name:"OLI tower",sub:"Corner office tower · opposite end",body:"<p>The second tower at the <b>OLI end</b>. If you see both towers, the mall axis runs between them: IDEA-side ↔ OLI-side.</p>"},
{gx:155,gz:-253,cat:"land",g:"◆",name:"Go-kart track",sub:"Outside, IDEA side",body:"<p>The kart circuit in the lot — you're outside the mall on the IDEA end; power station is across the map behind the mall.</p>"},
{gx:68.2,gz:312.9,cat:"land",g:"◆",name:"Cargo container yard",sub:"OLI-side lot",body:"<p>Stacked shipping containers on the OLI end — cover-rich route toward the railway side and hidden-stash territory (turn on Containers).</p>"},
{gx:373.5,gz:-391.2,cat:"land",g:"◆",name:"Highway construction",sub:"Elevated road · corner",body:"<p>The unfinished elevated highway — skyline landmark at the far corner near the railway exfil side.</p>"},
]),
...cur("reserve",null,[
{gx:-8.5,gz:175,cat:"land",g:"◆",name:"The Dome (observatory)",sub:"Highest point",body:"<p>The white radar dome on the hill — <b>highest point on Reserve</b>, visible everywhere. Cliff descent extract is behind it; snipers love it.</p>"},
{gx:-49.5,gz:15.5,cat:"land",g:"◆",name:"Chess buildings decoder",sub:"How Reserve names work",body:"<p>The barracks are named like chess pieces — <b>Pawn, Knight, Bishop, Rook, Queen, King</b>, in Black (east) and White (west) sets. Learn the pairs and every callout on this map makes sense. Turn on Place names to see them all.</p>"},
{gx:161,gz:-149,cat:"land",g:"◆",name:"Train station",sub:"Armored train arrives here",body:"<p>The station hall — the <b>Armored Train</b> extract rolls in here late-raid (loud horn = boarding call). Glukhar territory.</p>"},
{gx:-220,gz:-13,cat:"land",g:"◆",name:"E1 bunker entrance",sub:"West underground door",body:"<p>Hermetic bunker door, west side — gateway into the underground network (D-2 extract route). Its twin, E2, is on the east side.</p>"},
{gx:29.7,gz:29.5,cat:"land",g:"◆",name:"Gas station & helipad area",sub:"Center parade ground",body:"<p>Central fuel point by the parade ground — the helicopter and marked circle area sit nearby (center of the map). <i>Approximate for the heli itself.</i></p>"},
]),
...cur("lighthouse",null,[
{gx:382,gz:496,cat:"land",g:"◆",name:"The lighthouse itself",sub:"Island · far corner",body:"<p>The white lighthouse on the island — visible along the whole coast; it always marks the <b>far end</b> of the map (Lightkeeper/Zryachiy territory — don't cross the bridge unprepared).</p>"},
{gx:-65,gz:-600,cat:"land",g:"◆",name:"Water treatment towers",sub:"landmark",body:"<p>The big circular treatment tanks — the easiest landmark on the map. This was the Rogue base until patch 1.1.5; the Rogues, mines and mounted guns are gone from the plant now (Rogues hold the mountain chalets — see the Boss spawn zones layer).</p>"},
{gx:-182,gz:-552,cat:"land",g:"◆",name:"The pipeline",sub:"Follow-me rail across the map",body:"<p>The elevated pipes run for hundreds of meters — use the pipeline as a handrail: follow it to move between water treatment and the southern half without getting lost.</p>"},
{gx:-133,gz:100,cat:"land",g:"◆",name:"Grand Chalet",sub:"Hilltop · south-center",body:"<p>The alpine-style chalet on the hill — south-center anchor above the resort/village area.</p>"},
{gx:-30,gz:-882,cat:"land",g:"◆",name:"Train yard cranes",sub:"North end",body:"<p>Gantry cranes over the rail yard = the <b>north industrial end</b>; drug lab and northern checkpoint are close.</p>"},
]),
...cur("streets-of-tarkov",null,[
{gx:9,gz:104,cat:"land",g:"◆",name:"Street signs = your GPS",sub:"Read the blue plates",body:"<p>Streets' best orientation trick: <b>blue street-name plates on building corners</b>. Read one, then match it on the Place names layer (Primorsky, Kilmov, Nikitskaya…) — you're located in seconds.</p>"},
{gx:99,gz:-71,cat:"land",g:"◆",name:"Cardinal Apartments high-rise",sub:"Tallest silhouette",body:"<p>The big apartment complex — its tall silhouette marks the <b>Kilmov/Primorsky corner</b> of downtown; parking-garage extract underneath.</p>"},
{gx:230,gz:295,cat:"land",g:"◆",name:"Construction crane",sub:"East side skyline",body:"<p>The tower crane over the construction site — east-side skyline anchor near the collapsed-crane extract street.</p>"},
{gx:66,gz:305,cat:"land",g:"◆",name:"Lexos glass showroom",sub:"Kaban's dealership",body:"<p>The glass car showroom — bright, unmistakable, and <b>defended by Kaban's crew</b>. If you can read the LEXOS sign, you're in their engagement range.</p>"},
{gx:-175,gz:400,cat:"land",g:"◆",name:"Cinema marquee",sub:"West end",body:"<p>The old cinema with its marquee — west end anchor; courtyard extract territory beyond it.</p>"},
]),
...cur("factory",null,[
{gx:34,gz:26,cat:"land",g:"◆",name:"Sky bridge (glass hallway)",sub:"3rd floor crossing",body:"<p>The glass walkway connecting the office side over the shop floor — Factory's most famous sightline. Under it = center of the map.</p>"},
{gx:4.5,gz:10.5,cat:"land",g:"◆",name:"The silos",sub:"Center-floor anchor",body:"<p>The big tanks mid-floor — cover hub of the main hall; pit and tunnels entrances are steps away.</p>"},
{gx:-1,gz:16,cat:"land",g:"◆",name:"The pit + tunnel mouth",sub:"Below floor level",body:"<p>The open excavation leading down to the tunnel network — the below-deck route between gates when the top floor is loud.</p>"},
{gx:30,gz:-8.5,cat:"land",g:"◆",name:"Crashed helicopter",sub:"Expansion hall",body:"<p>The downed heli in the newer expansion hall — instant confirmation you're on the <b>Gate-3 side</b> of the plant.</p>"},
]),
...cur("the-lab",null,[
{gx:-230,gz:-400,cat:"land",g:"◆",name:"Parking garage",sub:"Vehicle level",body:"<p>The underground carpark — one end of the facility; parking gate extract needs the switch sequence.</p>"},
{gx:-172,gz:-342,cat:"land",g:"◆",name:"Main working area 'aquarium'",sub:"Glass center hall",body:"<p>The glass-walled central hall — the Lab's core reference: server room south of it, offices north, and everyone's sightlines crossing it.</p>"},
]),
...cur("the-lab",null,[
{gx:-125,gz:-308,cat:"gem",g:"♦",name:"Server room — GPU farm",sub:"Tech jackpot",body:"<p>Server racks: <b>GPUs, CPUs, tech loot</b> — the classic Lab money room. Raiders respond to noise.</p>"},
{gx:-260,gz:-364,cat:"gem",g:"♦",name:"Administrative office",sub:"Keycard room",body:"<p><b>Area marker.</b> High-end valuables and intel behind the keycard door (upstairs).</p>"},
{gx:-172,gz:-342,cat:"gem",g:"♦",name:"Main working area — weapon testing",sub:"Center hall",body:"<p><b>Area marker.</b> Weapon crates and gun-part spawns around the central hall floors.</p>"},
]),
];
/* spawn orientation notes for curated maps (matched by proximity, meters) */
const SPAWN_NOTES={"ground-zero":[[74,5,"Central street N — Skyside W, TerraGroup E."],[66,163,"Central street S — Empire beside you, Gagarin SW."],[111,175,"S of Fusion — Gagarin close, Horse W."],[127,190,"By Gagarin — Capital Insight down the road."],[139,-69,"North street — Emercom W, Skyside S."],[-8,-3,"East street by TerraGroup."],[120,-2,"Skyside east — ASAP around the corner."],[65,105,"Central street mid — Tarbank E, Fusion W."],[180,119,"Tartowers street — screen W, Fusion E."],[180,-6,"Mira Ave east side — yellow bus a block W."],[117,150,"By Horse restaurant."],[38,148,"Empire south — mined trash yard E: avoid."],[145,250,"SW street — Capital Insight SE."],[0,-60,"North street E — Police Cordon road S."],[73,-52,"Central street top — blockade NE."],[45,-103,"Top edge — Emercom W, Scav CP E."],[102,315,"South street — Capital Insight N, cranes E."],[132,270,"SW corner street."],[113,271,"By Capital Insight — AGS on 3F."]],
"customs":[[-220,-143,"Big Red spawn — red warehouse beside you."],[-193,-234,"Trailer park east."],[-322,-224,"Trailer park corner — Crossroads close."],[-308,-92,"Crossroads junction."],[-214,1,"Woods behind Big Red — river/crackhouse ahead."],[-150,-135,"Garages — main road in front."],[-131,39,"Crackhouse river bend."],[-17,120,"River / smugglers' boat."],[14,-126,"Bus station — RUAF right here."],[95,-106,"Boiler side — towers beside you."],[570,-53,"USEC camp / old road — ZB-1011 behind."],[584,145,"Rocks by military base."],[523,192,"Passage between rocks."],[543,47,"East field — new gas downhill."],[572,-114,"Near ZB-1011 wall."],[617,-99,"ZB-1011."],[644,46,"Admin gate fence line."],[479,-81,"East of fortress — ZB-1012 near."],[389,-100,"Fortress side — crane yard close."],[315,-84,"Construction east — stronghold beside."],[291,-198,"Old gas outskirts."],[357,152,"Road east of dorms."]]};
const EXTRACT_NOTES={
"ground-zero|Emercom Checkpoint":"Under the Unity CreditBank sign. No requirements — default exfil for everyone; med tents alongside.",
"ground-zero|Nakatani Basement Stairs":"Staircase in the back corner of the construction building, green EXIT sign; go down.",
"ground-zero|Scav Checkpoint (Co-op)":"Needs 1 PMC + 1 player Scav together at the blockade.",
"ground-zero|Mira Ave (Flare)":"Fire a GREEN flare into the sky inside the signal area by the yellow bus. Scav body on the bus holds one flare each raid. Don't cross the blockade — border sniper.",
"ground-zero|Police Cordon V-Ex":"5,000₽/player (Scav karma scales it), 60s timer, single use, max 4. Completes Burning Rubber.",
"ground-zero|Tartowers Sales Office":"Hidden — requires the Note with code word 'Adaptation'. By the flickering screen.",
"customs|Crossroads":"West-edge walk-out.",
"customs|Trailer Park":"SW corner behind the trailers.",
"customs|RUAF Roadblock":"Not open every raid — double-tap O to check.",
"customs|ZB-1011":"Always open; the reliable east-side out.",
"customs|ZB-013":"Bunker at the Stronghold; bring a Factory emergency exit key for the door.",
"customs|Old Gas Station":"Conditional — verify on your list.",
"customs|Dorms V-Ex":"Paid car behind dorms; 60s timer, single use, max 4.",
"customs|Railroad Passage (Flare)":"Green flare into the sky; killable Scav snipers watch these tracks.",
"customs|Smugglers' Boat":"River bank, quiet exit.",
"customs|Boiler Room Basement (Co-op)":"1 PMC + 1 Scav in the boiler basement, dead center.",
"interchange|Saferoom Exfil":"Multi-step: 1) power ON at the Power Station, 2) Burger Spot men's toilet — flush the urinal to reveal the keypad, 3) swipe an Object #11SR keycard → saferoom opens with the extract inside (lock the door behind you with the button).",
"interchange|Power Station V-Ex":"Paid car extract at the power station, SW corner. Single use, max 4, roubles fee.",
"interchange|Scav Camp (Co-Op)":"1 PMC + 1 player Scav together at the east-side scav camp.",
"interchange|Emercom Checkpoint":"Standard walk-out at the NW road. Check your list in raid — availability varies by spawn side.",
"shoreline|Tunnel":"The SW tunnel — the classic always-there walk-out. Long exposed road approach; hug the treeline.",
"shoreline|Road to Customs":"NE corner road. Standard walk-out when it's on your list.",
"shoreline|Pier Boat":"SOMETIMES ACTIVE — open only in a random share of raids, NO item needed. Burning green flares on the pier = open this raid; nothing burning (or 'access denied') = not this raid, and nothing you carry changes that. The boat's own lamp is bugged — trust the flares, or your double-tap-O list.",
"shoreline|Smugglers' Path":"North rocks path walk-out — spawn-side dependent; verify on your list.",
"shoreline|Climber's Trail":"CLIMBING EXIT — Red Rebel ice pick + Paracord in the special slot, NO armored vest equipped.",
"woods|Outskirts":"The NW classic — reliable walk-out for most spawns.",
"woods|UN Roadblock":"South-east road by the UN vehicles. Standard when listed.",
"woods|RUAF Gate":"Not active every raid — check your list before you commit to the walk.",
"woods|ZB-016":"South bunker hatch — go down the hatch, wait inside.",
"woods|ZB-014":"Locked bunker — needs the ZB-014 key on you to use it. Cheap key; keep one in your case.",
"woods|Factory Gate (Co-op)":"1 PMC + 1 player-Scav together at the gate. Solo PvE: skip it.",
"reserve|Sewer Manhole":"NO BACKPACK — drop it or hand it to your buddy, then crawl in. Fastest quiet exit on the map.",
"reserve|Cliff Descent":"CLIMBING EXIT — Red Rebel + Paracord, NO armored vest.",
"reserve|Scav Lands (Co-Op)":"1 PMC + 1 player-Scav together. Solo PvE: treat as unavailable.",
"reserve|Armored Train":"THE TRAIN — arrives in the last third of the raid with a loud horn, waits ~7 minutes, second horn = doors closing. Get in a wagon and stay in. Everyone else on the map has the same idea; hold the doors.",
"reserve|D-2":"Underground tunnel door — power must be on and the lever pulled (use 🎯 Focus on this marker: the ⚡ steps light up in press order).",
"reserve|Bunker Hermetic Door":"Flip its lever first (🎯 Focus shows the ⚡ switch), then the door opens for a window — move as a pair, it's loud.",
"lighthouse|Mountain Pass":"CLIMBING EXIT — Red Rebel + Paracord, NO armored vest.",
"lighthouse|Path to Shoreline":"South road walk-out — standard when listed.",
"lighthouse|Northern Checkpoint":"North road — standard walk-out, watch the road sightlines.",
"streets-of-tarkov|Sewer River":"NO BACKPACK — the river grate squeeze. Drop the bag or pass it over.",
"streets-of-tarkov|Stylobate Building Elevator":"Up through the Pinewood-side stairwell to the elevator — click 🎯 Focus for any switch steps the game data lists.",
"factory|Gate 3":"The always-open classic — everyone's exit, so expect company. Doorway camp check before you commit.",
"factory|Cellars":"Basement corner exit — reliable, fast, dark. Sound-check the stairs first.",
};
/* requirement inference for any extract without a curated note — covers future patches too */
function extractReq(name,faction){
  const n=(name||'').toLowerCase();
  if(/v-ex|vehicle/.test(n))return 'PAID CAR — bring roubles (≈5–8k, price varies), pay at the vehicle. 60s countdown, ONE use per raid, limited seats: first come, first served.';
  if(/co-?op/.test(n))return 'CO-OP EXIT — a PMC and a player-Scav must stand in it together. Solo PvE: treat it as unavailable.';
  if(/flare/.test(n))return 'SIGNAL EXIT — stand in the zone and fire a GREEN flare into the sky to start the timer.';
  if(/manhole|vent|shaft|hole in the fence|sewer/.test(n))return 'TIGHT SQUEEZE — NO backpack allowed. Drop it or hand it to a friend first.';
  if(/cliff|climber|mountain pass/.test(n))return 'CLIMBING EXIT — Red Rebel ice pick + Paracord in the special slot, NO armored vest equipped.';
  if(/train/.test(n))return 'ARMORED TRAIN — arrives late in the raid with a horn, waits ~7 minutes, second horn = doors closing. Be inside a wagon.';
  if(/boat|pier/.test(n))return 'SOMETIMES ACTIVE — open only in a random share of raids, no item needed. Green flares burning at the spot = open; "access denied" = not this raid.';
  if(faction==='scav')return 'Scav-only exit — not usable on your PMC.';
  return 'No special requirement known — stand in the zone and the timer runs. If it says "ACCESS DENIED", the exit simply isn\'t active this raid (several are random or spawn-side gated) — your real list is double-tap O at raid start.';
}
const KEY_NOTES={
"customs|Dorm room 314 marked key":"THE marked room (3F, 3-story dorms) — high-value floor spawns; often camped.",
"customs|Dorm room 303 key":"Golden Swag lighter room (3F, 3-story dorms). KEY SPAWNS: inside the Tigr armored vehicle at the east Military/Scav checkpoint corner, and in Warehouse 6 by the Depot fuel silos — 2nd floor north side, hanging tool cabinet. Also jackets/drawers/Scavs — or just buy it, it's a cheap key on flea (check live price above).",
"customs|Dorm room 206 key":"Operation Aquarius water stash.",
"customs|Machinery key":"Opens the fuel-tanker cab — Background Check pocket watch.",
"customs|Unknown key":"Extortionist crane-yard cabin; key guaranteed on the dead Scav behind the garages.",
"customs|Tarcone Director's office key":"THE 'director's office key' most players mean: opens the upstairs office in BIG RED (west side). Inside: secure folder 0022 for Delivery from the Past + office loot. Alternate entry via the balcony if you lack the key.",
"customs|Company director's room key":"The OTHER director key: locked office room in the boiler-building complex, dead center of the map (just south of the twin boiler towers, by the co-op extract building).",
"ground-zero|TerraGroup science office key":"Office 4, 2F — Saving the Mole hard drive. Key from the scientist body in the lobby.",
"ground-zero|Underground parking utility room key":"Utility room in the garage level.",
"ground-zero|Factory emergency exit key":"Opens two car trunks here (and doors on Customs/Factory) — cheap multi-map key.",
"interchange|Object #11SR keycard":"Swipes the hidden Burger Spot keypad for the Saferoom extract (power must be on first).",
"lighthouse|Police truck cabin key":"The abandoned police transport truck on the main road by the Water Treatment plant approach. Inside the cab: INTELLIGENCE FOLDER spawn (in front of the seat — check the hideout list, it's a valuable one) + AK-103 spawn on the seat. ⚠ Rogue territory — their mounted guns cover this road; hug the rocks/ditch side and open the cab from cover.",
"woods|Old house room key":"Room in the old house on the FAR WEST side of Woods (out past the old sawmill direction) — loose loot/valuables room. Long walk; pair it with a west-spawn raid.",
"woods|Shturman's stash key":"THE sawmill boss crate — Shturman's locked stash next to the sawmill office. High-value valuables. It's boss territory: clear or confirm Shturman is absent first.",
"reserve|RB-ORB3 key":"Military storage room on the west side of Reserve (Black Pawn/TB corner of the barracks district). Weapon crates and military loot inside — one of the three ORB storerooms.",
"interchange|OLI cash register key":"One key, EVERY OLI checkout register — the whole row along the front of OLI. Quiet cash run: walk the line, pop all ~10 registers.",
"customs|Dorm room 114 key":"2-story dorms, 1st floor — safe inside plus loose loot. Cheap key, reliable money.",
"streets-of-tarkov|Real estate agency office room key":"2nd floor of the real estate agency building — wooden door left of the stairs. Holds 2 of the 6 possible spawn spots for Ragman's 'Properties All Around' quest item, plus office loot.",
"streets-of-tarkov|Rus Post car key":"Blue Rus Post van parked in front of the POST OFFICE — opens the driver's door and trunk (parcel/valuable loot). Fun fact: the key itself spawns on the ground by the van's back-right wheel.",
"customs|Military checkpoint key":"Opens the military checkpoint TOWER door on the far east road (by the Scav checkpoint corner). Modest mil loot — grab it when exiting east.",
};

/* ============ PLACE LABELS (official tarkov.dev map labels: [x,z,text,size,topHeight,bottomHeight]) ============ */
const MAP_LABELS={"streets-of-tarkov":[[9,308,"Primorsky Ave.",80,1000,-1000],[9,104,"Primorsky Ave.",80,1000,-1000],[9,-80,"Primorsky Ave.",80,1000,-1000],[125,10,"Kilmov St.",80,1000,-1000],[-104,28,"Kilmov St.",80,1000,-1000],[-125,210,"Nikitskaya St.",80,1000,-1000],[-112,361,"Verhnyaya St.",80,1000,-1000],[-200,290,"Malevecha St.",80,1000,-1000],[111,251,"Chekannaya St.",80,1000,-1000],[-101,441,"Nizhnyaya St.",80,1000,-1000],[174,430,"Razvedchikov St.",80,1000,-1000],[140,150,"Zmejskij Alley",80,1000,-1000],[232,100,"Kamchatskaya St.",80,1000,-1000],[-128,-35,"Kilmov Shopping Mall",90,1000,-1000],[-45,-52,"Beluga",90,1000,-1000],[99,-71,"Cardinal Apartments",90,1000,-1000],[230,295,"Construction",90,1000,-1000],[66,305,"Lexos",90,1000,-1000],[140,300,"Sparja Grocery",90,1000,-1000],[-175,400,"Cinema",90,1000,-1000],[-218,135,"Shestyorochka",90,1000,-1000],[-35,64,"Pinewood Hotel",90,1000,-1000],[65,398,"Teppakot / Koener",70,1000,-1000],[140,362,"Concordia",70,1000,-1000],[89,-20,"Cardinal Bank",70,1000,-1000],[239,-60,"LERM Expo",70,1000,-1000],[-64,166,"Sparja Express",70,1000,-1000],[-30,138,"Burger Spot",70,1000,-1000],[42,97,"Post Office",70,1000,-1000],[42,160,"Pharmacy 1",70,1000,-1000],[-173,226,"Office",70,1000,-1000],[-197,340,"Corner Restaurant",70,1000,-1000],[-43,335,"Pharmacy 2",70,1000,-1000],[90,-277,"Pharmacy 3",70,1000,-1000],[67,230,"Tarbank",70,1000,-1000],[211,129,"School",70,1000,-1000],[222,173,"Vet Clinic",70,1000,-1000],[-212,300,"Hive",70,1000,-1000],[-223,279,"Family Market",70,1000,-1000],[-200,248,"Marked Hotel",70,1000,-1000],[-175,297,"South Hotel",70,1000,-1000],[-119,287,"Abandon Factory",70,1000,-1000],[-80,235,"Diner",70,1000,-1000],[-13,244,"Primorskij 49",70,1000,-1000],[39,230,"Prestigio Cafe",60,1000,-1000],[-70,343,"Bilbo Coffee",60,1000,-1000]],
"ground-zero":[[-50,0,"TerraGroup",80,1000,-1000],[150,1,"Skyside",80,1000,-1000],[141,142,"Fusion",80,1000,-1000],[14,201,"Empire",80,1000,-1000],[115,285,"Capital Insight",80,1000,-1000],[2,324,"Nakatani",80,1000,-1000],[80,-118,"Elemental Global",80,1000,-1000],[115,104,"Oasis",70,30,22],[115,30,"ASAP Winery",70,27,22],[43,150,"Tarbank",70,1000,-1000],[58,234,"GAGRIN Hotel",70,1000,-1000],[97,223,"M Showroom",70,1000,-1000],[-13,48,"Science Office",60,28,28]],
"customs":[[-215,-119,"Big Red",80,1000,-1000],[200,150,"Dorms",80,1000,-1000],[404,31,"New Gas",80,1000,-1000],[331,-173,"Old Gas",80,1000,-1000],[201,-127,"Fortress",80,1000,-1000],[83,-153,"Crackhouse",80,1000,-1000],[567,-67,"Streamer House",90,1000,-1000],[-69,9,"Main Bridge",90,1000,-1000],[110,85,"Sniper Hill",90,1000,-1000],[-288,-134,"Storage",90,1000,-1000],[-211,-219,"Trailer Park",90,1000,-1000],[-66,46,"Junk Bridge",90,1000,-1000],[106,-90,"Repair Shop",90,1000,-1000],[491,63,"Sniper Ridge",80,1000,-1000],[75,-9,"Old Construction",90,1000,-1000],[200,-13,"Skeleton",80,1000,-1000],[390,-94,"Warehouse 3",80,1000,-1000],[472,-67,"Depot",80,1000,-1000],[555,-118,"Warehouse 7",80,1000,-1000],[572,0,"Military Checkpoint",80,1000,-1000],[238,53,"Bus Station",90,1000,-1000],[333,-67,"Warehouse 4",80,1000,-1000],[497,110,"Powerline Tower",80,1000,-1000],[46,-59,"Warehouse 17",90,1000,-1000]],
"factory":[[21,39,"Office Building",80,10000,-1],[15.5,39,"Main Office",80,10000,6],[24.5,39,"Breach Room",80,10000,6],[30.5,39,"Locked Office",80,10000,6],[35,39,"North Stairs",80,10000,-1],[9,39,"South Stairs",80,10000,-1],[34,26,"Sky Bridge",80,10000,6],[29.5,17,"Connector",80,10000,-1],[29,41,"Locker Rooms",80,5,3],[15,41,"Sinks",80,5,3],[20,42,"Hole",80,5,3],[-3,37,"Platform",80,5,-1],[-21,27,"Servers",80,5,3],[-18,-29,"Med Tent",80,2,-1],[4.5,10.5,"Silos",80,2,-1],[30,-8.5,"Heli Crash",80,10000,-1],[-1,16,"Pit",80,-2,-10000],[-2,-24.5,"Underground Stash",80,-2,-10000],[-20.5,23,"Scav Bunker",80,2,-1],[-18,50,"Blue Containers",80,2,-1],[-45.5,61,"Wood Room",80,2,-1],[68.2,-20,"Glass Hall",80,2,-1],[56,5,"Boilers",80,5,-1],[41,-11,"Pumping Station",80,5,-1],[44,-36,"East Halls",80,2,-1],[66,-42,"Forklifts",80,2,-1],[18,4,"Rafters",80,10000,6]],
"interchange":[[-186.4,-318.7,"Power Station",100,10,-1],[155,-253,"Go Kart",80,10,-1],[158,-78.5,"Four Camp",80,10,-1],[68.2,312.9,"Cargo Containers",80,10,-1],[-260.2,123.8,"Wall Break",80,10,-1],[-175.5,145.1,"Ramps",80,10,-1],[202.3,219.4,"Oli Tower",80,10,-1],[46.5,-358.5,"Idea Tower",80,10,-1],[263.2,-11.1,"Scav Camp",80,10,-1],[373.5,-391.2,"Highway Construction",80,10,-1],[33,-222,"Garage A",80,24,-1000],[47,-112,"Garage B",80,24,-1000],[0,47,"Garage C",80,24,-1000],[20,138,"Garage D",80,24,-1000],[-34,-235,"IDEA",80,33,25],[-115,-45,"Goshan",80,33,25],[-28,140,"OLI",80,33,25],[87,-165,"Nortex",65,33,25],[60,-152,"TRend",65,33,25],[69.5,-134,"Mode7",65,33,25],[19,-129,"TTS",65,33,25],[-38,-129,"Book Store",65,33,25],[91,-119,"Dino Clothes",65,33,25],[18,-103,"EMERCOM",65,33,25],[-28,-103,"Kostin",65,33,25],[-65,-103,"Bizarro",65,33,25],[92,-87,"Spiel",65,33,25],[-18,-87,"Voyage",65,33,25],[57,-66,"Viking",65,33,25],[13,-66,"Mantis",65,33,25],[-18,-72,"German",65,33,25],[57,-32,"The National",65,33,25],[13,-32,"Brutal",65,33,25],[-18,-25,"Kiba",65,33,25],[-34,-20,"Pretty Lights",65,33,25],[92,-18,"Telespot",65,33,25],[62,-12,"Revis",65,33,25],[19,-6,"ADIK",65,33,25],[-28,0.5,"Generic",65,33,25],[92,15,"Top Brand",65,33,25],[61,15,"Sports",65,33,25],[70,32,"Yushka",65,33,25],[19.5,26,"Rasmussen",65,33,25],[-37,26,"Avokado",65,33,25],[91,55,"Boots 4 Life",65,33,25],[61,50,"Texho",65,33,25],[6,49,"Dom",65,33,25],[38,-170,"Father & Sons",65,999,34],[69,-150,"Tarkovstar",65,999,34],[26,-149,"Eastland",65,999,34],[71,-130,"Arena",65,999,34],[54,-128,"TARZDRAV",65,999,34],[20,-128,"MEBEL MK",65,999,34],[69,-116,"Intourist",65,999,34],[-27,-103,"Burger Spot",65,999,34],[70,-94,"FCK",65,999,34],[70,-87,"McDaniels",65,999,34],[64,-69,"Tarducks",65,999,34],[43,-69,"Coffee Joy",65,999,34],[15,-74,"Jacob & Jacob",65,999,34],[-34,-79,"PUSHKIN",65,999,34],[64,-34,"Sushi Huyushi",65,999,34],[-17,-32,"Underway",65,999,34],[67,-23.5,"Burger House",65,999,34],[-34,-24,"Philly Cute",65,999,34],[67,-16,"Shiccos",65,999,34],[17,0,"History Museum",65,999,34],[92,17,"Papillon",65,999,34],[58,13,"Closed (Repair)",60,999,34],[70,27,"Na-Svyazi",65,999,34],[54,24,"Opening Soon",65,999,34],[19,26,"Figaro",65,999,34],[71,47,"Apteka",65,999,34],[53,47,"SARA",65,999,34],[26,46,"Urban Clothes",65,999,34],[91,54,"TECHLIGHT",65,999,34],[39,67,"Fashion Store",65,999,34]],
"the-lab":[[-230,-400,"Parking",90,2,-0.8],[-246,-379,"Vestibules #1",90,2,-0.8],[-216,-379,"Vestibules #2",90,2,-0.8],[-172,-342,"Main Working Area",90,2,-0.8],[-148,-398,"Negotiation Room",90,2,-0.8],[-130,-398,"Infirmary Lvl 1",90,2,-0.8],[-130,-356,"Test Room",90,2,-0.8],[-125,-308,"Server Room",90,2,-0.8],[-116,-266,"Warehouse Tunnels",90,2,-0.8],[-163,-269,"Warehouse",90,2,-0.8],[-170,-248,"Warehouse Gate",90,2,-0.8],[-207,-305,"Lecture Hall",90,2,-0.8],[-221,-343,"Recreation Area",90,2,-0.8],[-236,-302,"Gym",90,2,-0.8],[-241,-280,"Men's Locker Room",90,2,-0.8],[-232,-280,"Women's Locker Room",90,2,-0.8],[-259,-366,"Boiler Room",90,2,-1000],[-260,-319,"Security Barracks",90,2,-0.8],[-260,-342,"Reception",90,2,-0.8],[-260,-364,"Administrative Office",90,1000,3],[-254,-320,"Security Office",90,1000,3],[-244,-378,"Security #1",90,1000,3],[-215,-379,"Security #2",90,1000,3],[-229,-343,"Conference Room",90,1000,3],[-219,-302,"Cafeteria",90,1000,3],[-189,-401,"Offices #1",90,1000,3],[-149,-401,"Offices #2",90,1000,3],[-130,-401,"Infirmary Lvl 2",90,1000,3],[-130,-361,"Sterile Laboratory",90,1000,3],[-169,-288,"Control Room",90,1000,3],[-250,-281,"Corridor To Building #2",90,1000,3]],
"lighthouse":[[-30,-882,"Train Yard",80,1000,-1000],[-120,-841,"Drug Lab",80,1000,-1000],[-65,-600,"Water Treatment",80,1000,-1000],[40,-618,"Plant 1",80,1000,-1000],[-97,-737,"Plant 2",80,1000,-1000],[-189,-665,"Plant 3",80,1000,-1000],[-182,-552,"Pipes",80,1000,-1000],[18,-453,"Gunner Nest",80,1000,-1000],[-177,-356,"Island",80,1000,-1000],[-278,-323,"Cabins",80,1000,-1000],[-162,-225,"Cottages",80,1000,-1000],[-55,-288,"Convenience",80,1000,-1000],[-75,-284,"Red Brick",80,1000,-1000],[-151,-243,"Hillside",80,1000,-1000],[125,-153,"Boathouses",80,1000,-1000],[62,-60,"Dead Tree",80,1000,-1000],[0,-188,"Construction",80,1000,-1000],[-107,-53,"Pikes Peak Resort",80,1000,-1000],[-133,100,"Grand Chalet",80,1000,-1000],[-70,129,"Tennis Court",80,1000,-1000],[382,496,"Lightkeeper Island",80,1000,-1000],[-125,296,"Crash Site",80,1000,-1000]],
"reserve":[[28,-102,"K Buildings",80,1000,-6],[-25,180,"White Queen",80,1000,-6],[-104,93,"White Pawn",80,1000,-6],[-140,-14.5,"Black Bishop",80,1000,-6],[-67,-30,"White Bishop",80,1000,-6],[-49.5,15.5,"White King",80,1000,-6],[14.5,-10.8,"Black Knight",80,1000,-6],[82.2,-30.2,"White Knight",80,1000,-6],[149,-124,"White Rook",80,1000,-6],[161,-149,"Train Station",80,1000,-6],[-165,57,"Black Pawn",80,1000,-6],[167,-222,"Barracks",80,1000,-6],[-220,-13,"E1 Bunkers",80,1000,-6],[173,-3,"E2 Bunkers",80,1000,-6],[80,-167,"D Warehouse Bunkers",80,1000,-6],[96,30,"Garage",80,1000,-6],[55.5,60.6,"Mechanic",80,1000,-6],[29.7,29.5,"Gas Station",80,1000,-6],[-31,-150,"Shipping Yard",80,1000,-6],[-1,-71,"K1",80,1000,-6],[66,-90,"K2",80,1000,-6],[-5.5,-94,"K3",80,1000,-6],[60,-112,"K4",80,1000,-6],[-10.5,-115,"K5",80,1000,-6],[54,-132,"K6",80,1000,-6],[-8.5,175,"Dome",80,1000,-6],[-120,37,"Tarmac",80,1000,-6]],
"shoreline":[[-258.2,-71.2,"Resort",100,-2,-4],[-215.8,178.4,"Power Station",80,-2,-4],[-189.3,420,"Gas Station",80,-2,-4],[-496,257,"Weather Station",80,-2,-4],[-708.9,93.9,"Radio Tower",80,-2,-4],[326,-118.5,"Swamp",80,-2,-4],[418.4,118,"Village",80,-2,-4],[288,144,"Cabins",80,-2,-4],[128,93,"Cottages",80,-2,-4],[-355,188,"Tank Bridge",80,-2,-4],[-338.6,525,"Pier",80,-2,-4],[216,424,"Scav Island",80,-2,-4],[-96,-6,"Bus Stop",80,-2,-4],[52,134,"Construction",80,-2,-4],[-153,-290,"Bunker",80,-2,-4],[-625,484,"Crane",80,-2,-4],[-622,-202,"Scav Farm",80,-2,-4],[-171,-83,"West Wing",80,100,-100],[-329,-83,"East Wing",80,100,-100],[-252,-146,"Admin",80,100,-100]],
"woods":[[10,-3,"Sawmill",80,1000,-1000],[-485,-390,"Scav Town",80,1000,-1000],[-517,-210,"Old Sawmill",80,1000,-1000],[-80,-680,"Cultist Village",80,1000,-1000],[290,-475,"USEC Camp",80,1000,-1000],[-188,235,"Military Camp",80,1000,-1000],[-5,-515,"Ponds",80,1000,-1000],[-252,-37,"Crash Site",80,1000,-1000],[239,-65,"Checkpoint",70,1000,-1000],[244,125,"Shack",70,1000,-1000],[-16,-122,"Lumber",70,1000,-1000],[-3,-74,"Cabins",70,1000,-1000],[-234,357,"Bus Stop",70,1000,-1000],[-327,19,"Jaeger's Camp",70,1000,-1000],[85,-147,"Sniper Rock",70,1000,-1000],[200,-606,"Convoy",70,1000,-1000]]};
/* vector floor layers (drawn in the official SVGs) */
const SVGFLOORS={
"interchange":{svg:"https://assets.tarkov.dev/maps/svg/Interchange.svg",ground:"Ground_Level",floors:[["2nd Floor","First_Floor"],["3rd Floor","Second_Floor"]]},
"shoreline":{svg:"https://assets.tarkov.dev/maps/svg/Shoreline.svg",ground:"Ground_Level",floors:[["Underground","Underground_Level"],["2nd Floor","Second_Floor"],["3rd Floor","Third_Floor"]]},
"terminal":{svg:"https://assets.tarkov.dev/maps/svg/Terminal.svg",ground:"Ground_Level",floors:[]},
"streets-of-tarkov":{svg:"https://assets.tarkov.dev/maps/svg/StreetsOfTarkov.svg",ground:"Ground_Level",floors:[["Underground","Underground_Level"],["2nd Floor","Second_Floor"],["3rd Floor","Third_Floor"],["4th Floor","Fourth_Floor"],["5th Floor","Fifth_Floor"]]}};
/* label height windows per floor (only where the data is floor-banded) */
const FLOOR_WINDOWS={
"interchange":{"Ground":[-1000,24.9],"2nd Floor":[25,33.9],"3rd Floor":[34,1000]},
"the-lab":{"Ground":[-1,2.9],"Second Level":[3,1000],"Technical":[-1000,-1.1]}};
/* ============ BOSS & LOOT INTEL ============ */
const BOSS_NOTES={
"Reshala":"BATTLE PLAN — favors New Gas & Dorms, 4 guards, he hides while they fight. Kill guards FIRST (he's the last, cowering with his golden TT). Loadout: 40+ pen rifle; frag the gas-station office or dorms room to flush. Never push the building blind — bait guards out the doors one at a time.",
"Killa":"BATTLE PLAN — Interchange center lanes. Heavy armor + tough helmet: either FACE with high-pen or LEGS with high-damage flesh ammo (shotgun leg-meta works on a budget). Never fight him in an open lane — he rushes; loop kiosks/pillars, crack his push angle, and burst when he re-peeks. He balks at chasing outside the mall.",
"Tagilla":"BATTLE PLAN — Factory. If he sees you close, he sledgehammer-sprints: NEVER hug doorways. Loadout: anything fast-handling; shoot the FACE (mask is strong but face gaps) or dump legs. Kite through window-vaults and ladders he has to path around. Fight ends in seconds either way — pick your engagement, don't let him pick.",
"Shturman":"BATTLE PLAN — Woods sawmill, 2 guards, engages 80-150m. Do NOT cross the open clearing. Loadout: scoped 7.62x54R/. 308 from treeline cover; or smoke + rush the log piles at close range where his sniper AI is weakest. His crate needs his key — take it off his body.",
"Sanitar":"BATTLE PLAN — Shoreline resort/pier/cottages, 2 guards. He HEALS mid-fight: sustained pressure or he resets the duel. Push immediately after your first hit connects. Stims/meds on his body are the prize. Guards flank while he retreats — count them before committing.",
"Glukhar":"BATTLE PLAN — Reserve barracks/train, 5-6 elite guards, the deadliest squad fight. Never enter the barracks solo-quiet: they hold hallway crossfires. Grenade spam the corridors, fight from outside-in through windows, and leave if you lose the first exchange. Loadout: armor-piercing + 6 frags minimum.",
"Kaban":"BATTLE PLAN — Streets Lexos dealership: a SIEGE, not a fight. Machine-gun nests cover the front; guards hold every floor + sniper support. Enter from the service/side doors, clear floor by floor with frags, never cross the showroom glass. Bring 45+ pen and double your normal ammo.",
"Kollontay":"BATTLE PLAN — Streets, police checkpoint side. His baton rush deletes you point-blank; his guards shoot straight. Keep 20m+ range at all times, drop him before he closes. Watch for his police-van cover positions.",
"Zryachiy":"BATTLE PLAN — Lighthouse island. Sniper with hidden guards + Lightkeeper politics (killing him affects your standing). Only approach with the bridge cleared, thermals help. If you're not doing Lightkeeper tasks, don't go.",
"Knight":"GOONS PLAN — roam Customs/Woods/Shoreline/Lighthouse (see live tracker in Intel). Knight rushes your position with elite accuracy. If you hear suppressed sniper shots + a grenade launcher: that's all three. Hard cover, smoke, and LEAVE unless you're geared and set up.",
"Big Pipe":"Goon grenadier — his M32 launcher punishes anyone static. Never hold a piece of cover for two of his volleys; reposition after every blast.",
"Birdeye":"Goon sniper — suppressed, patient, flanks wide. If a teammate drops with no gunshot sound, break line of sight instantly and rotate out.",
"Partisan":"BATTLE PLAN — trap hunter: TRIPWIRES on wood paths and loot approaches. Walk, don't sprint, near stashes/camps when he's on the map. He fights like a player — flanks, waits, uses silenced weapons. Check the ground before doorways.",
"Cultist Priest":"BATTLE PLAN — night raids. Silent squad with poisoned knives; they stalk before striking. Keep moving, hold open ground, use flashlight sweeps — they abort charges when lit. If knifed, antidote/meds IMMEDIATELY (poison ticks). Their loot justifies the fear.",
"Rogues":"Ex-USEC squads on Lighthouse — since patch 1.1.5 they hold the mountain chalets, not the water treatment plant (the Boss spawn zones layer shows the current spots). Where they have mounted guns the lanes are pre-set: approach from dead angles (rocks/ditches), take gunners with scoped shots first; on-foot rogues push after the guns go quiet.",
"Raiders":"Lab/Reserve elite AI — they push in pairs, use frags, and hold angles like players. Fight from hard cover with a fallback room; never reload in the open.",
};
const MAP_LOOT_NOTES={
"ground-zero":"Farm the office buildings: PCs (GPU chance on 21+), suitcases everywhere, med tents at Emercom. TerraGroup is the money building.",
"customs":"Dorms (marked room!) and New Gas registers; industrial loot in warehouses 4/17; jackets in Big Red offices.",
"factory":"Not a farming map — fast fights. Weapon crates in the breakroom/offices; Tagilla drops the real value.",
"woods":"Weapon + ammo crates at the lumber camp, hidden stashes ring the outer paths, med camp tents. Shturman's crate needs his key.",
"shoreline":"The resort wings are key-gated med/rare heaven (LEDX territory); village cottages and pier for keyless runs.",
"interchange":"Hideout heaven: OLI hardware aisles (bolts, hoses, tools), tech stores for GPUs/CPU fans, Ultra Medical, Kiba for guns (key).",
"reserve":"Military loot: weapon crates, ammo, gear rooms (marked keys), underground bunkers. High traffic, bring armor-piercing ammo.",
"lighthouse":"Water treatment plant has strong tech spawns (no Rogues or mines there since 1.1.5); the mountain chalets are Rogue territory now; village for quieter loops. Loot was redistributed in the rework and Rogue stashes were added around the map.",
"streets-of-tarkov":"Best urban loot in the game: tech stores, jewelry, Lexos, apartments — most of it key-gated. Bring keys, leave rich.",
"the-lab":"Everything is high-tier: tech, meds, weapon cases. Raiders patrol. Keycard-gated rooms pay for the run.",
"the-labyrinth":"Event dungeon — cultist gear and unique loot; expect heavy resistance.",
};
const ALWAYS_TAKE=`<b>Always pick up (fits your pockets, feeds the hideout):</b><br>
⚡ <b>Electronics:</b> GPU, CPU fan, power supply, PCB, wires, military cable, CPU<br>
🔧 <b>Hardware:</b> bolts, screw nuts, metal spare parts, duct tape, WD-40, toolset, pliers/screwdrivers<br>
🔋 <b>Power:</b> spark plugs, car battery, electric motor, dry fuel, fuel tanks (always drain/take fuel)<br>
🚿 <b>Plumbing:</b> corrugated hose, water filter, silicone tube<br>
💊 <b>Medical:</b> LEDX, medical tools, saline, disinfectant, bloodsets, Salewas (early quests)<br>
💰 <b>Sell/barter:</b> Rolers, gold chains, coins, cat figurines, lions, skull rings<br>
Exact current requirements are in the live list below.`;
/* crash reporter: any runtime error prints ON SCREEN so a friend can screenshot it instead of seeing silent nothing */
window.onerror=function(msg,src,line,col){
  try{
    let d=document.getElementById('booterr');
    if(!d){d=document.createElement('div');d.id='booterr';d.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#7f1d1d;color:#fecaca;font:12px/1.5 monospace;padding:10px 14px;cursor:pointer';d.title='click to dismiss';d.onclick=()=>d.remove();document.body.appendChild(d);}
    d.textContent='⚠ APP ERROR (screenshot this): '+msg+' — line '+line+':'+col+' — click to dismiss';
  }catch(e){}
};
/* storage-safe cache writer: if localStorage is full, evict legacy/bulky caches (NEVER user data) and retry.
   A silently-full storage is worse than it sounds: nothing caches, every view refetches, the API rate-limits you forever. */
function ammoVsArmor(pen){
  return [3,4,5,6].map(c=>{
    const good=pen>=c*10,mid=!good&&pen>=c*10-7;
    const col=good?'#4ade80':(mid?'#facc15':'#f87171');
    return `<span class="chip" style="border-color:${col};color:${col}" title="vs armor class ${c}">C${c} ${good?'✔ pens':(mid?'~ slow':'✖ bounces')}</span>`;
  }).join('');
}
/* curated builds — [title, tier, color, gunQuery, minPlayerLvl, scenarios[], objective, note, parts[[slot,label,itemQuery]], ammoPlan[[useCase,label,ammoQuery]]] */
const BUILDS=[
 ['M4A1 — "the laser"','S','#f87171','M4A1',23,['all','cqb'],'Lowest recoil full-auto AR — best all-around meta',
  'Full meta, ~250–350k all-in. If you can\'t afford a part, cut from the top down — ammo matters more than any attachment.',[
  ['Muzzle','SureFire SOCOM556-RC2 suppressor','SOCOM556-RC2'],
  ['Optic','Aimpoint Micro T-1 reflex sight','Micro T-1'],
  ['Foregrip','Zenit RK-1 tactical foregrip','RK-1 foregrip'],
  ['Magazine','Magpul PMAG D-60 drum','PMAG D-60']],[
  ['Scavs / daily','M855A1 — 44 pen workhorse','M855A1'],
  ['PMCs','M855A1 still fine — aim thorax','M855A1'],
  ['Killa / Tagilla','M995 — 53 pen, actually beats their plates','M995']]],
 ['AK-12 — your build RIGHT NOW','A','#fb923c','AK-12',15,['all','budget'],'Best damage-per-rouble at level 15–25',
  '~120–180k all-in, everything from Prapor/Skier. Run BT today; the moment Prapor hits LL3 (≈L26), switch to 7N40 and this rivals the S-tier.',[
  ['Muzzle','Stock AK-12 brake — already good, keep it',''],
  ['Optic','Any red dot (OKP-7, PK-06, Valday)','OKP-7'],
  ['Foregrip','Zenit RK-0 / RK-1 on B-11 handguard','RK-0 foregrip'],
  ['Magazine','Stock 30-rnd or RPK-16 95-rnd drum','RPK-16 drum']],[
  ['Now (≈L15+)','5.45 BT — 37 pen, Prapor','5.45x39mm BT'],
  ['At ≈L26','7N40 — 42 pen, the upgrade this build waits for','7N40'],
  ['Killa / Tagilla','5.45 BS (late) or aim face/legs — 5.45 struggles vs class 6','5.45x39mm BS']]],
 ['MDR .308 — one-tap machine','S','#f87171','MDR 7.62',23,['all','long'],'Highest damage-per-shot ergo platform',
  'Barely needs mods — that\'s the point of the platform. Suppressor + optic and go fight.',[
  ['Muzzle','SureFire SOCOM762-RC2 suppressor','SOCOM762-RC2'],
  ['Optic','EOTech EXPS3 holographic','EXPS3']],[
  ['Everything','M80 — 43 pen one-taps thorax on most','7.62x51mm M80'],
  ['Juiced / bosses','M61 — 64 pen, nothing stops it','7.62x51mm M61']]],
 ['SR-25 — overwatch DMR','S','#f87171','SR-25',23,['long'],'Best DMR: sniper velocity, semi-auto follow-ups',
  'Woods / Shoreline / Customs lanes. Realistic from ≈L23 (Peacekeeper LL2). Pair with a buddy running CQB — you hold the angle, he pushes.',[
  ['Muzzle','KAC QDC 7.62 suppressor','KAC 7.62 QDC'],
  ['Optic','1-6x LPVO or 4x Elcan','Nightforce ATACR']],[
  ['Daily','M80 — 43 pen at ~840 m/s','7.62x51mm M80'],
  ['Bosses / juicers','M61 — 64 pen','7.62x51mm M61']]],
 ['SKS — the DMR you can build TODAY','B','#facc15','OP-SKS',15,['long','budget'],'Budget DMR — real answer to "can a L20 run a DMR?" Yes.',
  'Jaeger LL1 / Prapor barter gun + cheap ammo. Not glamorous, hits like a truck. Upgrade path: this → SR-25 at ≈L23 → RSASS later.',[
  ['Stock','FAB Defense UAS-SKS buttstock','UAS-SKS'],
  ['Optic','PU 3.5x on dovetail (OP-SKS) or any dot','PU 3.5'],
  ['Magazine','Stock 10-rnd (cheap) — reload discipline','']],[
  ['Daily','7.62x39 PS — 35 pen for pocket change','7.62x39mm PS'],
  ['Better (≈L26)','7.62x39 PP — 41 pen','7.62x39mm PP'],
  ['Bosses','BP (47 pen) late, or aim legs','7.62x39mm BP']]],
 ['Mosin — boss-legger sniper','B','#facc15','Mosin',15,['boss','long','budget'],'Cheapest gun that scares everyone',
  'The classic broke-PMC answer to armor: 45-pen PS for ~30₽ a round. Legs for bosses, thorax for everyone else.',[
  ['Muzzle','Bramit suppressor (Jaeger)','Bramit'],
  ['Optic','PU 3.5x scope','PU 3.5']],[
  ['Everything','7.62x54R PS — 45 pen, dirt cheap','7.62x54mm R PS'],
  ['Long-range juicers','SNB — 62 pen (late unlock)','7.62x54mm R SNB']]],
 ['MP5 — starter CQB','B','#facc15','MP5',14,['cqb','budget'],'Cheapest real CQB gun (Peacekeeper LL1)',
  'Fast, cheap, everywhere. 9mm won\'t beat armor — win by hitting first and hitting face. Upgrade to MP7A2 when Peacekeeper levels.',[
  ['Muzzle','3-lug suppressor if you can, otherwise skip',''],
  ['Optic','Any red dot on the low mount','MRS'],
  ['Magazine','30-rnd mags ×4+','']],[
  ['Daily','9x19 Pst gzh — cheap and everywhere','9x19mm Pst'],
  ['Vs light armor','9x19 AP 6.3 — 30 pen ceiling of the caliber','9x19mm AP 6.3'],
  ['Scav heads','9x19 RIP — max flesh damage','9x19mm RIP']]],
 ['MP7A2 — CQB endgame','S','#f87171','MP7A2',30,['cqb'],'Highest practical DPS inside 50m',
  'Interchange aisles, Factory, dorms, resort. Fire rate does the work — bring 4+ mags. Realistic from ≈L30+ (Peacekeeper LL3+/flea).',[
  ['Muzzle','B&T Rotex-II Compact suppressor','Rotex-II'],
  ['Optic','Any micro red dot (T-1 / MRS)','Micro T-1'],
  ['Magazine','40-round 4.6x30 mags ×4','MP7 40']],[
  ['Everything','AP SX — 53 pen melts class 5 up close','AP SX'],
  ['Budget mags','FMJ SX for scav waves','FMJ SX']]],
 ['MP-153 — boss leg-meta shotgun','B','#facc15','MP-153',20,['boss','budget'],'Kills Killa & Tagilla WITHOUT armor-piercing ammo',
  'The armor cheat-code: bosses have no leg armor. 3–4 flechette pumps to the legs drops Killa. Cheap enough to lose. Keep a wall between you and him while you pump.',[
  ['Mag','+2 shell tube extension if available',''],
  ['Optic','Bead sight is fine — this is a 15m gun','']],[
  ['Boss legs','12/70 flechette — 8 darts per shell','12/70 flechette'],
  ['Alternative slug','Poleva-6u — single hard slug','Poleva-6u']]],
 ['KS-23 — the 23mm argument','B','#facc15','KS-23',26,['boss'],'Biggest single-shot slug in the game',
  'Barrikada: 192 damage, 39 pen — legs or thorax, something breaks. Slow pump; treat every shot like a sniper round. ≈Prapor LL3.',[
  ['Stock','Wooden stock (Prapor)',''],
  ['Optic','None — bead. Embrace it.','']],[
  ['Everything','23x75 Barrikada slug','Barrikada'],
  ['Crowds','Shrapnel-25 buckshot','Shrapnel-25']]]];
/* recommended kit per boss (shown on the boss card) */
const BOSS_KIT={
 'Reshala':'🎒 KIT: 40+ pen for his 4 guards (class 4-5 armor). Kill guards first — Reshala himself is soft and hides. ALT: no armor-pen? Hold a long angle; they rarely push far from dorms/gas.',
 'Killa':'🎒 KIT: 45+ pen (M61/M995/AP SX) to the face, or flechette/slugs to the legs. Faceshield helps vs his hipfire. ALT: cheap leg-meta — MP-133 + flechette + patience behind a kiosk corner.',
 'Tagilla':'🎒 KIT: face or legs ONLY — torso shots feed his plate. 40+ pen or shotgun legs, and fight through windows/rafters he can\'t vault.',
 'Glukhar':'🎒 KIT: best full-auto + 45+ pen; his 6 guards flank aggressively. Hold one doorway so they funnel. Never fight him in the open hermetic yard.',
 'Shturman':'🎒 KIT: 40+ pen and cover — he and his 2 guards snipe first. Push smoke-side onto the stash. ALT: Mosin from the treeline, legs then thorax.',
 'Sanitar':'🎒 KIT: hit hard and keep pressure — he heals mid-fight if you give him 10 seconds. 40+ pen; watch the 2 guards on cottages/pier.',
 'Goons':'🎒 KIT: class 5 + faceshield, 50+ pen, exit plan. Birdeye headtaps silently from behind. Honest ALT: leave — they\'re the deadliest fight in PvE.',
 'Knight':'🎒 KIT: class 5 + faceshield, 50+ pen, exit plan. Knight pushes while Big Pipe nades your cover. Fight from hard walls only.',
 'Kaban':'🎒 KIT: kill the booth machine-gunners first, use the car-lot vehicles as cover, 45+ pen. His shotgun guards rush when you reload.',
 'Kollontay':'🎒 KIT: keep range — his baton shreds through low-class armor up close. 40+ pen, reset through the two-door offices.',
 'Partisan':'🎒 KIT: check corners and tripwires — he traps. Any 40+ pen kills him fast once spotted.',
 'Zryachiy':'🎒 KIT: faceshield mandatory (he headtaps), silenced 45+ pen, break line of sight constantly on the island.',
 'Cultist':'🎒 KIT: headphones + hipfire-ready SMG — they knife-rush silently at night. Poisoned blade? Antidote/CMS + Salewa immediately.',
 'Tartar':'🎒 KIT: fast CQB gun + 40+ pen; he plays the Labyrinth corners. Frag the choke before you push.'
};
/* deep notes for iconic special items the normal databases don't explain */
const SPECIAL_NOTES={
 'Red Rebel':'⛏ Not a weapon — a ticket. With a <b>Paracord</b> in your special slot and <b>no armored vest</b> equipped, it unlocks 3 exclusive extracts: <b>Cliff Descent (Reserve)</b>, <b>Mountain Pass (Lighthouse)</b> and <b>Climber\'s Trail (Shoreline)</b>. The paracord is NOT consumed. Not trader-sold — it comes from Shturman\'s stash, buried barrel caches, or a very expensive flea purchase. Carry it in the sheath slot: it survives death.',
 'Paracord':'🧵 Pairs with the Red Rebel ice pick for the 3 climbing extracts (Reserve / Lighthouse / Shoreline). Sits in the special slot, isn\'t consumed on extract. Rule to remember: no armored vest while climbing.',
 'Graphics card':'🖥 KEEP. EVERY. ONE. Feeds the Bitcoin Farm (hideout L35+) — each GPU raises the BTC rate, the closest thing to printing money. Selling GPUs early is the classic new-player mistake.',
 'LEDX':'💡 Best small-loot in the game per slot (1×1). Needed for Medstation 3 and late quests, sells instantly. Spawns: Interchange Ultra Medical, Shoreline resort med rooms, Labs.',
 'Labs access keycard':'🗝 Your ticket INTO Labs — one is consumed per raid. The colored keycards (red / violet / blue / green / black / yellow) are room keys INSIDE Labs and sell for fortunes — never vendor a colored card.',
 'Physical Bitcoin':'₿ Pure currency, produced passively by the Bitcoin Farm. Sell on flea (or Therapist for instant cash) whenever you need roubles.',
 'Ophthalmoscope':'🔬 Deceptively valuable 1×1 — quests, hideout Medstation, barters. Keep at least 2 before selling any.',
 'Intelligence folder':'📁 Quest item, Intel Center input AND Scav case fuel. Keep 3+ in your stash before you sell a single one.',
 'Moonshine':'🥃 Scav case premium fuel and barter currency. Craftable in the Booze Generator; its Scav-case runs usually pay for themselves.',
 'Roler':'⌚ High value-per-slot AND wanted by Ragman barters/quests — check the 🔍 search before selling.'
};
/* per-map entry/exit guides shown in the Intel panel */
const MAP_GUIDES={
 reserve:'<b>MAP LOCKED FOR A FRIEND?</b> In the current patch the unlock is the <b>Tour story chapter</b>: when its task appears, hand in <b>5 PMC dog tags</b> (in PvE the AI PMCs drop them &mdash; loot the tag off the body) plus the item Jaeger asks for (his task card names it). Complete those turn-ins and Reserve joins the map-select screen. Prapor&#39;s Customs line (Background Check &rarr; Delivery From the Past &rarr; BP Depot &rarr; The Bunker Part 1) feeds the same story &mdash; do whichever tasks he actually offers; all are marked on Customs (search in 🔍). <b>Backdoor while locked:</b> transit in via the ⇄ Reserve door on Woods at the rail depot and extract here normally.',
 terminal:'<b>THE STORY FINALE MAP</b> — the southern port, held by the Russian Armed Forces since the blockade; the primary evacuation point of the story. <b>1–5 players · 50 min.</b> Enemy roster in the database: Scavs, <b>Black Division</b> and <b>AF</b> military units, plus rotating bosses (Sanitar, Glukhar, Killa, Reshala, Tagilla are all listed). Unlocked late in the story chapters. The community database has no extract coordinates for Terminal yet — the layout is for orientation; spawns, locks and mission zones attach automatically as data lands. <b>Note:</b> the ship is NOT this map — the icebreaker <i>Boreas</i> is its own map, the <b>Icebreaker</b> tab.',
 icebreaker:'<b>THE BOREAS</b> — a nuclear icebreaker (Paradigm Shipping) stuck in the Gulf of Finland. <b>1–3 players · 50 min · ship-interior map, decks are the floor buttons above</b> (Infirmary is the default deck; Engine Room, Bridge, Accommodation, Fuel Pumps…). <b>GETTING THERE:</b> it is a story map — the <i>Boreas</i> chapter starts with Mechanic (find the Paradigm ship poster on Ground Zero or Lighthouse, or use the Intelligence Center L3 radio), then Woods radio-tower repair (bring a Toolkit) → Lighthouse shipping documents → a Prapor branch (helicopter oil on Reserve) and a BTR Driver branch. You board a hovercraft at the <b>Shoreline pier</b> or (since 1.1.5) at the <b>Lighthouse pier near the water cottages</b>. <b>The fare is no longer roubles:</b> each trip uses up one <b>Sudak-Tudak marine repair kit</b> (special-slot item, not sold on the flea). Kits come from Ragman&#39;s task <b>“Pay the Fare!”</b> and from the operational tasks it unlocks. <b>GETTING OUT:</b> the only extract in the database is <b>Helicopter</b> (PMC) — guides say it needs a <b>green flare</b> plus a euro payment (sources disagree: 2,500–3,000 € — bring 3,000 to be safe); euros drop around the ship and on The Wedge. <b>WHO IS ABOARD:</b> Scavs, Rogues, <b>Black Division</b> squads, <b>Knight</b>, and the ship boss <b>The Wedge</b> (quest “A Wedge Between Us”). <b>KEYCARDS:</b> Boreas crew quarters, Boreas engine room, Compartment C-1 and C-3 — all marked 🔑 on the decks. Missions here: Peaceful Atom, Wiring the Vessel, A Wedge Between Us, Stick to It (Rogues), plus kill tasks — turn on the ★ Missions layer.',
 'the-lab':'<b>TWO WAYS IN (1.0):</b> ① Select The Lab from the map screen — needs a <b>TerraGroup Labs access keycard</b>, consumed on entry (flea, barters, rare loot). ② <b>Transit from Streets</b> — the underground entrance on <b>Klimova St, the building with the cosmonaut mural</b>: take the stairs beside the building down to the basement metal door (the ⇄ transit marker on the Streets map). Opens 1 minute after raid start and STILL consumes an access keycard. Your first-ever visit is unlocked through the story "Tour" chapter.<br><br><b>YOUR YELLOW KEYCARD</b> is a room key <i>inside</i> Labs, not the entry ticket — its door is marked 🔑 on this map (type "yellow" in the 🔍 search to jump to it). Don\'t confuse it with the white <i>access</i> keycard.<br><br><b>EASIEST FIRST RAID:</b> go as a duo, learn the extracts BEFORE looting — click the lettered markers: several need switches/power, the vent shaft takes no backpack. Raiders respond to noise and objectives; walk, don\'t sprint, and never chase gunfire you didn\'t start. Loot one wing (yellow card room + med blocks), leave early, count it as a win.',
 factory:'<b>⇄ LABS ENTRANCE on this map (the easy one):</b> the Transit to The Lab door — see the ⇄ marker. Factory is tiny, so it\'s 2–3 minutes from any spawn: wait out the 1-minute raid timer, use the door, your TerraGroup Labs <i>access</i> keycard is consumed, and you continue into Labs with your current kit. Also has transits to Woods and Customs.',
 'streets-of-tarkov':'<b>⇄ LABS ENTRANCE on this map:</b> Klimova St — the building with the <b>cosmonaut mural</b>; the stairwell beside it leads down to a basement metal door (see the ⇄ transit marker, or search "lab" in 🔍). Needs a TerraGroup Labs <i>access</i> keycard (consumed), usable from 1 minute after raid start.'
};
const FOCUS_ON={extract:1,transit:1,spawn:1,quest:1,qapi:1,lbl:1,hazard:1};
const MISSION_PATTERNS=[
 [/Camera \d|Provide Viewership/i,'Provide Viewership (Ref)'],
 [/Accidental Witness|Kozlov|Pasha/i,'Accidental Witness (story)'],
 [/Big Sale/i,'Big Sale (Ragman)'],
 [/Needle in a Haystack/i,'Needle in a Haystack (Mechanic)'],
 [/Search Mission/i,'Search Mission (Prapor)'],
 [/Pharmacist/i,'Pharmacist (Therapist)'],
 [/Break the Deal/i,'Break the Deal (Ragman)'],
 [/Audit/i,'Audit (Ragman)'],
 [/Shooting Cans/i,'Shooting Cans (Prapor)'],
 [/Saving the Mole/i,'Saving the Mole (Mechanic)'],
 [/Golden Swag/i,'Golden Swag (Skier)'],
 [/Shady Contractor/i,'Shady Contractor (Mechanic)'],
 [/Introduction/i,'Introduction (Mechanic)'],
 [/Luxurious Life/i,'Luxurious Life (Prapor)'],
 [/First in Line/i,'First in Line (Therapist)'],
 [/Burning Rubber/i,'Burning Rubber (Skier)'],
 [/Operation Aquarius/i,'Operation Aquarius (Therapist)'],
 [/Extortionist/i,'The Extortionist (Skier)'],
 [/Delivery [Ff]rom the Past/i,'Delivery from the Past (Prapor)'],
 [/Background Check|pocket watch/i,'Background Check (Prapor)'],
];
function missionOf(name){for(const [re,label] of MISSION_PATTERNS){if(re.test(name))return label;}return (name||'').replace(/\s*[—-].*$/,'').trim();}
/* ---- mission photo dossiers (wiki guide screenshots, CC BY-NC-SA · fandom) ---- */
const WQ='https://static.wikia.nocookie.net/escapefromtarkov_gamepedia/images/';
const MISSION_MEDIA={
'Accidental Witness (story)':[
 {i:WQ+'6/63/Accidental_Witness_Car.png',c:'START — the scribbled-on car in the Customs dorms courtyard'},
 {i:WQ+'0/0c/Customs_2_Story_Dorms_Map.png',c:'The 2-story dorms, marked on the map'},
 {i:WQ+'2/25/Room_110_Door.png',c:'Room 110 door — read the note on the wall below the number'},
 {i:WQ+'4/44/Letter_from_Kozlov%27s_room_spawn.png',c:'Inside 110 (needs key): the letter on the nightstand'},
 {i:WQ+'3/36/Zmeevsky3Apt8Map.png',c:'STREETS — Zmeisky 3 building location'},
 {i:WQ+'d/d1/Zmeevsky3Building.png',c:'Zmeisky 3 — entrance on the backyard side'},
 {i:WQ+'2/25/Zmeevsky3Door2.png',c:'Apartment 7 door (Zmeisky 3 apartment key)'},
 {i:WQ+'c/c1/FSB_Report_Spawn_1.png',c:'Docs inside: FSB report — drawers below the TV'},
 {i:WQ+'5/56/The_Ninth_Circle_Issue_19_Spawn_1.png',c:'Ninth Circle #19 — wall right of the living room entrance'},
 {i:WQ+'c/c5/AccidentalWitnessAnastasiaBuildingMap.png',c:'Anastasia: Chekannaya 13 building location'},
 {i:WQ+'f/f0/AccidentalWitnessAnastasiaBuildingEntrance.png',c:'Chekannaya 13 entrance — apt 7 on 2F, then the mailbox downstairs'},
 {i:WQ+'7/7b/AccidentalWitnessPashaMap.png',c:'CUSTOMS again — Pasha ambush spot behind 2-story dorms'},
 {i:WQ+'f/f6/AccidentalWitnessPashaLocation.png',c:'The bicycle — note next to it'},
 {i:WQ+'8/89/ReshalasBunkhouseKeyMap.png',c:'Reshala bunkhouse key location, marked'},
 {i:WQ+'5/5c/ReshalasBunkhouse.png',c:'Reshala\'s bunkhouse — 3 notes inside'},
 {i:WQ+'5/51/AccidentalWitnessKozlovsHideoutMap.png',c:'FINALE — SHORELINE: Kozlov\'s hideout, house №3 west village'},
 {i:WQ+'8/89/AccidentalWitnessKozlovsHideout1.png',c:'The house from the street'},
 {i:WQ+'e/e2/AccidentalWitnessKozlovsHideoutTapeClose.png',c:'The tape — in the flower bed by the entrance'},
],
'Pharmacist (Therapist)':[
 {i:WQ+'a/ab/Pharmacist_Customs.png',c:'Both possible case locations, marked on Customs'},
 {i:WQ+'7/7a/Carbon_Case_Location.png',c:'The carbon case — what you\'re looking for, in place'},
]};
/* ---- typo-tolerant matching ---- */
