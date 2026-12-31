/* Run cards. One entry per town, one line per card, in the order of the pictures.
   n = picture number, t = title, d = date printed on the card ("" = none)
   h = when Hopkinton goes: [alarm, unit, "scene" | "cover" | "call", note]
   s = picture size, c = part of the picture to show (left, top, width, height), so the white border is hidden.
   o = older District 14 contact printed on the card; shows the note with the number below. Remove it when a new card has the right number.
   x = the card retyped as text in its original grid: b = button name, info = top line, title / head / sub = headings for the two halves,
       rows = [alarm, left half, right half], yellow = the alarm where phase two begins, blue = RIT column, notes = Notes column from top to bottom.
       A card without x shows its picture instead.
   When a card changes: replace the picture, then check h, d, o and x here against the new card. */
window.D14_CONTROL = { name: 'Holbrook Regional Comms Center', phone: '781-767-6820' };
window.RUN_CARDS = [
{"slug":"hopkinton-hydrant","name":"Hopkinton Hydrant District","dir":"hopkinton hydrant district","pre":"hopkinton","cards":[
  {"n":1,"t":"Hydrant area","d":"12/1/2024","h":[],"s":[2200,1838],"c":[149,148,1895,1144]}
]},
{"slug":"hopkinton-non-hydrant","name":"Hopkinton Non-Hydrant District","dir":"hopkinton non-hydrant district","pre":"hopkinton","cards":[
  {"n":1,"t":"Non-hydrant area","d":"12/1/2024","h":[],"s":[2200,1848],"c":[148,149,1896,1127]}
]},
{"slug":"ashland","name":"Ashland","dir":"ashland","pre":"ashland","cards":[
  {"n":1,"t":"North side of 135","d":"2/21/23","h":[["1st alarm","Ladder 1","scene","Card reads \"Ash Eng / Hopk Ladder 1\""],["Special call","Tanker","call",""]],"s":[2200,1549],"c":[124,124,1952,1144],"x":{
    "b":"North",
    "name":"ASHLAND",
    "info":[["NORMAL AVAILABILITY","1 Engine OR 1 Ladder"],["EMG. DISPATCH #","508-881-0127"],["BUSINESS LINE #","508-881-2323"]],
    "title":["NORTH SIDE of 135","STATION ASSIGNMENT"],
    "head":[["ENGINE","ENGINE","ENGINE","LADDER"],["ENGINE","AMBULANCE","SPECIAL","LADDER"]],
    "sub":[["","","R. I. T.",""],["Sta-2 Cedar St","To Scene","To Scene",""]],
    "rows":[
      ["1",["ASHLAND ENGINE","ASH ENG / HOPK LADDER 1","SOUTHBORO","ASHLAND TOWER"],["SHERBORN","Framingham Brewster","EVERSOURCE GAS/ELECTRIC",""]],
      ["2",["SHERBORN","HOLLISTON","","FRAMINGHAM LADDER 3"],["MILFORD","","",""]],
      ["3",["MILFORD","FRAMINGHAM","",""],["NATICK","","State Rehab\nCar-14",""]],
      ["4",["NATICK","WESTBORO","","MILFORD"],["MEDWAY","","Worcester Box 4 Canteen WFD 508-799-3473",""]],
      ["5",["MEDWAY","MARLBORO","",""],["HOPEDALE","","",""]],
      ["6",["HOPEDALE","NORTHBORO","","HOLLISTON"],["SUDBURY","","",""]],
      ["7",["SUDBURY","UPTON","",""],["WELLESLEY","","",""]],
      ["8",["WELLESLEY","HUDSON","","MARLBORO"],["WAYLAND","","",""]],
      ["9",["WAYLAND","FRANKLIN","",""],["SHREWSBURY","","",""]],
      ["10",["SHREWSBURY","BELLINGHAM","","NATICK"],["MILLIS","","",""]]],
    "yellow":4,
    "blue":2,
    "notes":[["rd","DISPATCH FREQUENCY"],["g","FREQ.","PL"],["g","TRANSMIT\n487.3875","PL 123.0"],["g","RECEIVE\n484.3875","PL 123.0"],["rd","ADDITIONAL LADDERS"],["g","southboro","westboro"],["rd","SPECIAL CALL - Tankers"],["g","SHERBORN","ENG-3"],["g","HOPKINTON",""],["g","HOLLISTON",""],["g","UPTON",""],["g","HOPEDALE","TANKER-2"]],
    "foot":[["y","PHASE TWO BEGINS"],["b","R = DEDICATED RIT TEAM"],["w","UPDATED:","2/21/23"]],
    "note":"NOTE: ALARM ASSIGNMENTS MAY VARY DEPENDING ON INCIDENT LOCATION",
    "add":"ADDITIONAL TENDERS:",
    "dist":1}},
  {"n":2,"t":"South side E of 135","d":"2/21/23","h":[["1st alarm","Ladder 1","scene","Card reads \"Ash Eng / Hopk Ladder 1\""],["Special call","Tanker","call",""]],"s":[2200,1538],"c":[124,124,1952,1168],"x":{
    "b":"South",
    "name":"ASHLAND",
    "info":[["NORMAL AVAILABILITY","1 Engine OR 1 Ladder"],["EMG. DISPATCH #","508-881-0127"],["BUSINESS LINE #","508-881-2323"]],
    "title":["SOUTH SIDE E of 135","STATION ASSIGNMENT"],
    "head":[["ENGINE","ENGINE","ENGINE","LADDER"],["ENGINE","AMBULANCE","SPECIAL","LADDER"]],
    "sub":[["","","R. I. T.",""],["Sta-2 Cedar St","To Scene","To Scene",""]],
    "rows":[
      ["1",["ASHLAND ENGINE","ASH ENG / HOPK LADDER 1","SHERBORN","ASHLAND TOWER"],["SOUTHBORO","Framingham Brewster","Eversource GAS/ELECTRIC",""]],
      ["2",["SOUTHBORO","HOLLISTON","","FRAMINGHAM LADDER 3"],["MILFORD","","",""]],
      ["3",["MILFORD","FRAMINGHAM","",""],["NATICK","","State Rehab\nCar-14",""]],
      ["4",["NATICK","WESTBORO","","MILFORD"],["MEDWAY","","Worcester Box 4 Canteen WFD 508-799-3473",""]],
      ["5",["MEDWAY","MARLBORO","",""],["NORTHBORO","","",""]],
      ["6",["NORTHBORO","HOPEDALE","","HOLLISTON"],["SUDBURY","","",""]],
      ["7",["SUDBURY","UPTON","",""],["HUDSON","","",""]],
      ["8",["HUDSON","WELLESLEY","","NATICK"],["FRANKLIN","","",""]],
      ["9",["FRANKLIN","WAYLAND","",""],["SHREWSBURY","","",""]],
      ["10",["SHREWSBURY","BELLINGHAM","","MARLBORO"],["MILLIS","","",""]]],
    "yellow":4,
    "blue":2,
    "notes":[["rd","DISPATCH FREQUENCY"],["g","FREQ.","PL"],["g","TRANSMIT\n487.3875","PL 123.0"],["g","RECEIVE\n484.3875","PL 123.0"],["rd","ADDITIONAL LADDERS"],["g","southboro","westboro"],["rd","SPECIAL CALL - Tankers"],["g","SHERBORN","ENG-3"],["g","HOPKINTON",""],["g","HOLLISTON",""],["g","UPTON",""],["g","HOPEDALE","TANKER-2"]],
    "foot":[["y","PHASE TWO BEGINS"],["b","R = DEDICATED RIT TEAM"],["w","UPDATED:","2/21/23"]],
    "note":"NOTE: ALARM ASSIGNMENTS MAY VARY DEPENDING ON INCIDENT LOCATION",
    "add":"ADDITIONAL TANKERS:",
    "dist":1}},
  {"n":3,"t":"Brush, town wide","d":"2/21/2023","h":[["1st alarm","Brush 11","scene",""],["3rd alarm","Brush 6","scene","Listed in the tanker column"],["Special call","Tender","call","Card reads \"Hopkinton ENG 3\""]],"s":[2200,1636],"c":[132,132,1941,1240],"x":{
    "b":"Brush",
    "name":"Ashland",
    "info":[["NORMAL AVAILABILITY","1 Engine OR 1 Ladder"],["EMG. DISPATCH #","508-881-0127"],["BUSINESS LINE #","508-881-2323"]],
    "title":["TOWN WIDE","ASSIGNED TO STATION 2"],
    "head":[["Brush Unit","Brush Unit","Tanker",""],["COVER ENGINE","","SPECIAL CALL","SPECIAL CALL"]],
    "sub":[["","","",""],["","","",""]],
    "rows":[
      ["1",["Ashland Engine","Hopkinton Brush 11","Ashland Brush 1",""],["Southboro","","DCR Fire 14",""]],
      ["2",["Southboro SQ24","Holliston Brush","Sherborn Brush 1",""],["Framingham","","",""]],
      ["3",["Framingham Brush","Westboro Brush","Hopkinton Brush 6",""],["","","DFS Rehab","Box 4 Canteen"]],
      ["4",["Milford Brush 1","Sherborn Brush","Holliston Tanker 2",""],["Natick","","Car 14",""]],
      ["5",["Medway Brush","Natick Brush","Milford Tanker 1",""],["","","",""]],
      ["6",["Northboro Brush","Hopedale Brush","Upton Brush Tanker",""],["Medway","","",""]],
      ["7",["Sudbury Brush","Upton Brush","Hopedale Tanker 1",""],["","","",""]],
      ["8",["Marlboro Brush","Dover Brush","Grafton Forestry 1",""],["Marlboro","","",""]],
      ["9",["Medfield Brush","Millis Brush","Walpole Brush 2",""],["","","",""]],
      ["10",["Wayland Brush","Hudson Brush","*Covering Engine",""],["Northboro","","",""]]],
    "yellow":4,
    "blue":null,
    "notes":[["rd","DISPATCH FREQ"],["g",""],["g","Tx 487.3875 PL123.0"],["g","Rx 484.3875 PL123.0"],["g",""],["rd","Special Call Tenders*"],["g","Sherborn ENG 3"],["g","Hopkinton ENG 3"],["g","Upton Tanker"],["g","Hopedale Tanker 2"],["g","Northboro ENG 3"],["g","Medway Tanker 1"]],
    "foot":[["rd","* Denotes On Road"],["w","UPDATED: 2/21/2023"]],
    "note":"NOTE: ALARM ASSIGNMENTS MAY VARY DEPENDING ON INCIDENT LOCATION",
    "add":"",
    "dist":0,
    "more":[["Dover Fire","508-785-1130"],["Grafton Fire","508-839-4555"],["Medfield Fire","508-359-2323"],["Medway Fire","508-533-3209"],["Millis Fire","508-376-5112"],["Upton Fire","508-529-3421"],["Walpole Fire","508-668-2323"],["Box 4 Canteen","508-799-3473 (Worcester Fire)"]]}},
  {"n":4,"t":"EMS response","d":"2/21/23","h":[["3rd alarm","Ambulance","scene",""]],"s":[2200,1559],"c":[124,124,1952,1015],"x":{
    "b":"EMS",
    "name":"ASHLAND",
    "info":[["NORMAL AVAILABILITY","1 Engine OR 1 Ladder"],["EMG. DISPATCH #","508-881-0127"],["BUSINESS LINE #","508-881-2323"]],
    "title":["EMS RESPONSE","STATION ASSIGNMENT"],
    "head":[["AMBULANCES","","",""],["ENGINE","ENGINE","ENGINE","LADDER"]],
    "sub":[["","","",""],["","","",""]],
    "rows":[
      ["1",["ASHLAND","","",""],["","","",""]],
      ["2",["ASHLAND","","",""],["","","",""]],
      ["3",["HOPKINTON","","",""],["","","",""]],
      ["4",["SOUTHBORO","","",""],["","","",""]],
      ["5",["FRAMINGHAM","","",""],["","","",""]],
      ["6",["HOLLISTON","","",""],["","","",""]],
      ["7",["SHERBORN","","",""],["","","",""]],
      ["8",["NATICK","","",""],["","","",""]],
      ["9",["WESTBORO","","",""],["","","",""]],
      ["10",["NORTHBORO","","",""],["","","",""]]],
    "yellow":0,
    "blue":null,
    "notes":[["rd","DISPATCH FREQUENCY"],["g","FREQ.","PL"],["g","TRANSMIT\n487.3875","PL 123.0"],["g","RECEIVE\n484.3875","PL 123.0"],["rd","ADDITIONAL LADDERS"],["g","",""],["rd","SPECIAL CALL - Tankers"],["g","",""],["g","",""],["g","",""],["g","",""],["g","",""]],
    "foot":[["y","PHASE TWO BEGINS"],["b","R = DEDICATED RIT TEAM"],["w","UPDATED:","2/21/23"]],
    "note":"NOTE: ALARM ASSIGNMENTS MAY VARY DEPENDING ON INCIDENT LOCATION",
    "add":"ADDITIONAL TANKERS:",
    "dist":1}},
  {"n":5,"t":"Strike team response","d":"2/21/23","h":[],"s":[2200,1577],"c":[124,125,1952,1031],"x":{
    "b":"Strike",
    "name":"ASHLAND",
    "info":[["NORMAL AVAILABILITY","1 Engine OR 1 Ladder"],["EMG. DISPATCH #","508-881-2323"]],
    "title":["STRIKE TEAM RESPONSE","STRIKE TEAM RESPONSE"],
    "head":[["ENGINE","ALT. ENGINE","FORESTRY","ALT. FORESTY"],["EMS","ALT. EMS","",""]],
    "sub":[["","","",""],["","","",""]],
    "rows":[
      ["",["14-B","14-A","14-B","14-A"],["14-B","14-A","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]],
      ["",["","","",""],["","","",""]]],
    "yellow":0,
    "blue":null,
    "notes":[["rd","DISPATCH FREQUENCY"],["g","FREQ.","PL"],["g","TRANSMIT\n487.3875","PL 123.0"],["g","RECEIVE\n484.3875","PL 123.0"],["rd","ADDITIONAL LADDERS"],["g","",""],["rd","SPECIAL CALL - Tankers"],["g","",""],["g","",""],["g","",""],["g","",""],["g","",""]],
    "foot":[["w","UPDATED:","2/21/23"]],
    "note":"NOTE: ALARM ASSIGNMENTS MAY VARY DEPENDING ON INCIDENT LOCATION",
    "add":"ADDITIONAL TANKERS:",
    "dist":1,
    "odd":"This card lists 508-881-2323 for emergency dispatch. The other Ashland cards list 508-881-0127."}}
]},
{"slug":"bellingham","name":"Bellingham","dir":"bellingham","pre":"bellingham","cards":[
  {"n":1,"t":"District 22","d":"5/15/2025","h":[["2nd alarm","Engine","scene",""]],"s":[2200,1700],"c":[36,236,2107,1462]},
  {"n":2,"t":"District 11","d":"5/15/2025","h":[],"s":[2200,1700],"c":[36,236,2107,1462]}
]},
{"slug":"blackstone","name":"Blackstone","dir":"blackstone","pre":"blackstone","cards":[
  {"n":1,"t":"Run card","d":"12/1/2022","h":[["Tanker level 3","Tanker","scene",""]],"s":[2200,1700],"c":[111,28,2045,1601]}
]},
{"slug":"boxborough","name":"Boxborough","dir":"boxborough","pre":"boxborough","cards":[
  {"n":1,"t":"Incident response","d":"04/30/23","h":[["6th alarm","Tanker","scene",""]],"s":[2200,1175],"c":[77,77,2038,1015],"o":"Ashland"},
  {"n":2,"t":"Ambulance","d":"10/18/16","h":[],"s":[2200,1084],"c":[84,84,2032,640],"o":"Ashland"},
  {"n":3,"t":"Tender","d":"10/18/16","h":[],"s":[2200,1108],"c":[84,84,2032,640],"o":"Ashland"},
  {"n":4,"t":"Forestry","d":"10/18/16","h":[],"s":[2200,1108],"c":[84,84,2028,720],"o":"Ashland"},
  {"n":5,"t":"District 14 strike teams","d":"Jan 2020","h":[["Strike Team 14-C","Hopkinton","call","Listed as a member"]],"s":[2200,2200],"c":[184,183,1828,1315]}
]},
{"slug":"framingham","name":"Framingham","dir":"framingham","pre":"framingham","cards":[
  {"n":1,"t":"Incident response","d":"5/24/24","h":[["3rd alarm","Engine","cover","Covers Station 5. Natick or Hopkinton"],["4th alarm","Engine","scene",""]],"s":[2200,1428],"c":[103,108,1989,1208]},
  {"n":2,"t":"Brush or forestry","d":"1/1/18","h":[["3rd alarm","Engine","cover","Covers Station 5. Natick or Hopkinton"],["8th alarm","Brush","scene",""]],"s":[2200,1359],"c":[102,108,1990,968]}
]},
{"slug":"franklin","name":"Franklin","dir":"franklin","pre":"franklin","cards":[
  {"n":1,"t":"Headquarters District","d":"","h":[["3rd alarm","Engine","scene",""]],"s":[2200,1700],"c":[68,92,2080,1552]},
  {"n":2,"t":"Station 2 District","d":"","h":[["3rd alarm","Engine","scene",""]],"s":[2200,1700],"c":[68,84,2072,1576]}
]},
{"slug":"grafton","name":"Grafton","dir":"grafton","pre":"grafton","cards":[
  {"n":1,"t":"Structure fire, hydrants","d":"","h":[["2nd alarm","Ladder","cover","Covers Station 1"],["3rd alarm","Ladder","scene",""]],"s":[2200,1700],"c":[187,92,1833,1416]},
  {"n":2,"t":"Structure fire, no hydrants","d":"","h":[["1st alarm","Ladder","cover","Covers Station 1"],["2nd alarm","Ladder","scene",""]],"s":[2200,1700],"c":[187,92,1833,1409]}
]},
{"slug":"holliston","name":"Holliston","dir":"holliston","pre":"holliston","cards":[
  {"n":1,"t":"Hydrant","d":"4/5/24","h":[["2nd alarm","Engine","scene",""]],"s":[2200,1821],"c":[148,148,1903,1416]},
  {"n":2,"t":"Out of hydrant","d":"6/23/25","h":[["1st alarm","Tanker","scene","Marked * on the card: ask the Incident Commander first"],["Special call","Ambulance","call","3rd on the list"]],"s":[2200,1821],"c":[148,148,1903,1416]},
  {"n":3,"t":"Brush fire","d":"4/15/25","h":[["3rd alarm","Tanker","scene","Off-road, unless Command says otherwise"],["Special call","Engine","call","3rd on the list"],["Special call","Ambulance","call","3rd on the list"],["Special call","Off-road tanker","call","3rd on the list"],["Special call","On-road tanker","call","2nd on the list"]],"s":[2200,1821],"c":[148,148,1903,1416]},
  {"n":4,"t":"Mass casualty incident","d":"3/14/25","h":[["1st alarm","Ambulance","scene",""]],"s":[2200,1821],"c":[148,148,1903,1416]}
]},
{"slug":"hopedale","name":"Hopedale","dir":"hopedale","pre":"hopedale","cards":[
  {"n":1,"t":"North of Route 16","d":"2/1/25","h":[["Working fire","Ladder","scene","RIT"]],"s":[2200,1953],"c":[158,164,1877,1288],"o":"508-881-2323"},
  {"n":2,"t":"South of Route 16","d":"8/21/24","h":[["Working fire","Ladder","scene","RIT"]],"s":[2200,1953],"c":[156,164,1880,1376],"o":"508-881-2323"},
  {"n":3,"t":"Out of water, North","d":"8/21/24","h":[["Working fire","Ladder","scene","RIT"],["Working fire","Tanker","scene",""]],"s":[2200,1771],"c":[140,147,1912,1260],"o":"508-881-2323"},
  {"n":4,"t":"Out of water, South","d":"8/21/24","h":[["Working fire","Ladder","scene","RIT"],["Working fire","Tanker","scene",""]],"s":[2200,1771],"c":[140,147,1912,1241],"o":"508-881-2323"},
  {"n":5,"t":"Brush / forest fire","d":"8/21/24","h":[["2nd alarm","Brush","scene",""],["2nd alarm","Tanker","scene",""]],"s":[2200,1708],"c":[134,141,1926,1199],"o":"508-881-2323"}
]},
{"slug":"marlborough","name":"Marlborough","dir":"marlborough","pre":"marlborough","cards":[
  {"n":1,"t":"East District","d":"4/30/24","h":[["4th alarm","Engine","cover","Covers Station 1"],["5th alarm","Engine","scene",""]],"s":[2200,1371],"c":[100,100,1994,1168]},
  {"n":2,"t":"West District","d":"4/30/24","h":[["3rd alarm","Engine","cover","Covers Station 2"],["4th alarm","Engine","scene",""]],"s":[2200,1370],"c":[100,100,1994,1168]},
  {"n":3,"t":"Central District","d":"4/30/24","h":[["4th alarm","Engine","cover","Covers Station 1"],["5th alarm","Engine","scene",""]],"s":[2200,1383],"c":[100,100,1993,1176]},
  {"n":4,"t":"District map","d":"","h":[],"s":[2200,1610],"c":[239,182,1829,1150]}
]},
{"slug":"maynard","name":"Maynard","dir":"maynard","pre":"maynard","cards":[
  {"n":1,"t":"Incident response","d":"5/2/23","h":[["8th alarm","Engine","cover",""],["9th alarm","Engine","scene","Moves up from cover"]],"s":[2200,1173],"c":[92,92,2016,871]},
  {"n":2,"t":"High risk response","d":"5/2/23","h":[["9th alarm","Engine","cover",""],["10th alarm","Engine","scene","Moves up from cover"]],"s":[2200,1382],"c":[100,101,1992,1175]},
  {"n":3,"t":"Ambulance","d":"3/19/20","h":[],"s":[2200,1374],"c":[100,100,1992,1168]},
  {"n":4,"t":"Mass casualty incident","d":"3/19/20","h":[],"s":[2200,1373],"c":[100,99,2008,1177],"o":"Ashland Fire"}
]},
{"slug":"medway","name":"Medway","dir":"medway","pre":"medway","cards":[
  {"n":1,"t":"25, East Medway","d":"2/25/2024","h":[["3rd alarm","Engine","cover","Covers Station 1"],["4th alarm","Engine","scene",""],["Special call","Ambulance","call","11th on the list"],["Special call","Engine","call","10th on the list"],["Special call","Tanker","call","5th on the list, card reads \"Hopkinton E-3\""]],"s":[1434,998],"c":[5,4,1423,984]},
  {"n":2,"t":"35, West Medway","d":"2/25/2024","h":[["2nd alarm","Engine","cover","Covers Station 1"],["3rd alarm","Engine","scene",""],["Special call","Ambulance","call","11th on the list"],["Special call","Engine","call","10th on the list"],["Special call","Tanker","call","5th on the list"]],"s":[1426,944],"c":[0,4,1412,925]},
  {"n":3,"t":"45, Non-hydrant","d":"2/25/2024","h":[["Working fire","Engine","scene","To dump tank"],["Special call","Ambulance","call","11th on the list"],["Special call","Tanker","call","8th on the list, card reads \"Hopkinton E-3\""]],"s":[1428,1104],"c":[0,0,1428,1092]},
  {"n":4,"t":"65, High life safety hazards","d":"2/25/2024","h":[["Working fire","Engine","cover","Covers Station 1"],["2nd alarm","Engine","scene",""],["Special call","Ambulance","call","11th on the list"],["Special call","Engine","call","10th on the list"],["Special call","Tanker","call","5th on the list, card reads \"Hopkinton Eng\""]],"s":[1438,1130],"c":[0,0,1438,1108]},
  {"n":5,"t":"Brush response","d":"","h":[["4th alarm","Brush 11","scene",""],["Special call","Ambulance","call","10th on the list"],["Special call","Engine","call","10th on the list"],["Special call","Tanker","call","8th on the list"]],"s":[1442,986],"c":[0,0,1442,972]},
  {"n":6,"t":"55, ASHE card","d":"","h":[["2nd alarm","Ambulance","scene",""],["2nd alarm","Chief","scene",""],["Special call","Tanker","call","8th on the list, card reads \"Hopkinton E-3\""]],"s":[1534,994],"c":[0,0,1534,980]},
  {"n":7,"t":"15, Sanford Mill","d":"2/25/2024","h":[["Working fire","Engine","scene","RIT"],["Special call","Ambulance","call","11th on the list"],["Special call","Engine","call","10th on the list"],["Special call","Tanker","call","5th on the list, card reads \"Hopkinton E-3\""]],"s":[1432,978],"c":[0,0,1432,972]},
  {"n":8,"t":"75, Exelon tank fire, 9 Summer St","d":"2/25/2024","h":[["2nd alarm","Engine","cover","Covers Station 1"],["2nd alarm","Ladder","cover","Covers Station 1"],["3rd alarm","Engine","scene",""],["Special call","Ambulance","call","11th on the list"],["Special call","Engine","call","10th on the list"],["Special call","Tanker","call","5th on the list, card reads \"Hopkinton E-3\""]],"s":[1420,1000],"c":[0,0,1420,996]}
]},
{"slug":"mendon","name":"Mendon","dir":"mendon","pre":"mendon","cards":[
  {"n":1,"t":"District 1","d":"","h":[["3rd alarm","Ladder","scene",""],["Tanker level 3","Tanker","scene",""]],"s":[2200,1700],"c":[124,132,1934,848]},
  {"n":2,"t":"District 2","d":"","h":[["2nd alarm","Ladder","scene",""],["Tanker level 3","Tanker","scene",""]],"s":[2200,1700],"c":[124,132,1928,872]},
  {"n":3,"t":"District 3","d":"","h":[["3rd alarm","Ladder","scene",""],["Tanker level 3","Tanker","scene",""]],"s":[2200,1700],"c":[116,132,1952,832]},
  {"n":4,"t":"Ambulance MCI","d":"8/19/2022","h":[["2nd alarm","Ambulance","scene",""]],"s":[2200,1700],"c":[36,132,1360,1416]},
  {"n":5,"t":"District map","d":"","h":[],"s":[1700,2200],"c":[232,412,1236,1376]}
]},
{"slug":"milford","name":"Milford","dir":"milford","pre":"milford","cards":[
  {"n":1,"t":"Master card","d":"","h":[["1st alarm","Ladder","scene","RIT"]],"s":[961,792],"c":[52,58,850,634]}
]},
{"slug":"millville","name":"Millville","dir":"millville","pre":"millville","cards":[
  {"n":1,"t":"Structure fire","d":"","h":[["5th alarm","Tanker","scene",""]],"s":[1649,1274],"c":[7,20,1629,1128]},
  {"n":2,"t":"Brush fire","d":"","h":[["8th alarm","Brush","scene",""]],"s":[1649,1274],"c":[20,11,1544,1161]},
  {"n":3,"t":"Off-road tanker shuttle","d":"","h":[],"s":[1649,1274],"c":[12,92,1600,1088]}
]},
{"slug":"natick","name":"Natick","dir":"natick","pre":"natick","cards":[
  {"n":1,"t":"Run card","d":"4-2-25","h":[["6th alarm","Engine","cover","Covers Station 4"],["7th alarm","Engine","scene",""]],"s":[2200,2174],"c":[152,151,1887,1861]}
]},
{"slug":"northborough","name":"Northborough","dir":"northborough","pre":"northborough","cards":[
  {"n":1,"t":"District 1","d":"03.05.2025","h":[["4th alarm","Engine","scene",""]],"s":[2200,1327],"c":[84,84,2032,1160]},
  {"n":2,"t":"District 2","d":"03.05.2025","h":[["4th alarm","Engine","scene",""]],"s":[2200,1328],"c":[84,84,2030,1160]},
  {"n":3,"t":"District 3, out of water","d":"03.05.2025","h":[["2nd alarm","Tanker","scene",""]],"s":[2200,1318],"c":[84,84,2038,1151]},
  {"n":4,"t":"Forestry","d":"03.05.2025","h":[["4th alarm","Brush","scene",""]],"s":[2200,1457],"c":[88,92,2012,1270]},
  {"n":5,"t":"Mass casualty incident","d":"03.04.2025","h":[["MCI Levels 1 to 6","Ambulance","scene","ALS. To the scene and/or staging"],["MCI Levels 3 to 6","MCI trailer","call","If the Incident Commander asks"]],"s":[2200,1786],"c":[68,68,2064,1648],"o":"508-881-0119"},
  {"n":6,"t":"District map","d":"03.04.2025","h":[],"s":[2200,2084],"c":[106,104,1986,1870]}
]},
{"slug":"northbridge","name":"Northbridge","dir":"northbridge","pre":"northbridge","cards":[
  {"n":1,"t":"District 1, Box 1","d":"","h":[["4th alarm","Engine","cover",""],["5th alarm","Engine","scene","From cover"]],"s":[2200,1700],"c":[204,134,1791,1427]},
  {"n":2,"t":"District 2, Box 2","d":"","h":[["4th alarm","Ladder","scene",""]],"s":[2200,1700],"c":[132,132,1933,1432]},
  {"n":3,"t":"District 3, Box 3","d":"","h":[["4th alarm","Tanker","scene",""]],"s":[2200,1700],"c":[44,134,2112,1247]},
  {"n":4,"t":"District 4, Box 4","d":"","h":[["4th alarm","Tanker","scene",""]],"s":[2200,1700],"c":[43,132,2113,1304]},
  {"n":5,"t":"District map","d":"","h":[],"s":[2200,1700],"c":[180,183,1525,1317]}
]},
{"slug":"sherborn","name":"Sherborn","dir":"sherborn","pre":"sherborn","cards":[
  {"n":1,"t":"Structural","d":"August 1st, 2025","h":[["2nd alarm","Tanker","scene",""],["Special call","Tanker","call","3rd on the list"],["Special call","Ambulance","call","9th on the list, ALS"],["Special call","Rescue","call","5th on the list"]],"s":[1513,1075],"c":[52,55,1400,964],"o":"508-881-0119"},
  {"n":2,"t":"Brush","d":"August 1st, 2025","h":[["2nd alarm","Off-road tanker","scene",""],["Special call","Tanker","call","3rd on the list"],["Special call","Ambulance","call","9th on the list, ALS"]],"s":[1577,1099],"c":[52,55,1464,989],"o":"508-881-0119"},
  {"n":3,"t":"MCI response","d":"August 1st, 2025","h":[["2nd alarm","Ambulance","scene",""],["3rd alarm","MCI trailer","scene",""],["Special call","Tanker","call","3rd on the list"],["Special call","Ambulance","call","9th on the list, ALS"],["Special call","Rescue","call","5th on the list"]],"s":[1425,1076],"c":[52,55,1320,965],"o":"508-881-0119"},
  {"n":4,"t":"Special response: water, ice, hazmat","d":"August 1st, 2025","h":[["Hazmat, 2nd alarm","Tanker","scene",""],["Special call","Tanker","call","3rd on the list"],["Special call","Ambulance","call","9th on the list, ALS"]],"s":[1515,1109],"c":[52,52,1408,1000]}
]},
{"slug":"shrewsbury","name":"Shrewsbury","dir":"shrewsbury","pre":"shrewsbury","cards":[
  {"n":1,"t":"Run card","d":"","h":[["4th alarm","Engine","cover","Covers Headquarters"],["5th alarm","Engine","scene",""]],"s":[2200,1404],"c":[84,84,2036,1232],"o":"508-881-0119"}
]},
{"slug":"southborough","name":"Southborough","dir":"southborough","pre":"southborough","cards":[
  {"n":1,"t":"Southboro Fire","d":"11-14-25","h":[["1st alarm","Ladder","scene",""],["3rd alarm","Chief","cover","Command column, station assignment side"],["Special call","Tanker","call","First alarm, out of water district"]],"s":[2200,1264],"c":[100,100,1997,1064]},
  {"n":4,"t":"Forestry","d":"3-21-24","h":[["2nd alarm","Brush","scene","Forestry column"],["3rd alarm","Chief","cover","Command column, station assignment side"],["Special call","Tanker","call","Out of water district"]],"s":[2200,1257],"c":[100,100,2000,975]},
  {"n":5,"t":"Mass casualty incident","d":"3/21/24","h":[["1st alarm","Ambulance","scene",""]],"s":[2200,1273],"c":[100,100,1996,1072]}
]},
{"slug":"sudbury","name":"Sudbury","dir":"sudbury","pre":"sudbury","cards":[
  {"n":1,"t":"District 81, North West","d":"3/28/24","h":[["9th alarm","Engine","cover","Covers Station 2"],["10th alarm","Engine","cover","Covers Headquarters"],["Special call","Tanker","call",""]],"s":[2200,1699],"c":[116,116,1960,1464],"o":"508-881-0119"},
  {"n":2,"t":"District 82, North East","d":"3/28/24","h":[["8th alarm","Engine","cover","Covers Station 2"],["9th alarm","Engine","cover","Covers Headquarters"],["10th alarm","Engine","scene",""],["Special call","Tanker","call",""]],"s":[2200,1705],"c":[116,116,1960,1465],"o":"508-881-0119"},
  {"n":3,"t":"District 83, South East","d":"3/28/24","h":[["6th alarm","Engine","cover","Covers Station 2"],["7th alarm","Engine","scene",""],["Special call","Tanker","call",""]],"s":[2200,1677],"c":[116,116,1963,1440],"o":"508-881-0119"},
  {"n":4,"t":"District 84, South West","d":"3/28/24","h":[["8th alarm","Engine","cover","Covers Station 2"],["9th alarm","Engine","scene",""],["Special call","Tanker","call",""],["Special call","Ambulance","call","Listed under additional ambulances"]],"s":[2200,1703],"c":[116,116,1960,1464],"o":"508-881-0119"},
  {"n":5,"t":"District 85, West","d":"3/28/24","h":[["6th alarm","Engine","cover","Covers Station 2"],["7th alarm","Engine","scene",""],["Special call","Tanker","call",""]],"s":[2200,1724],"c":[116,116,1960,1483],"o":"508-881-0119"},
  {"n":6,"t":"Brush, District 81, North West","d":"3/28/24","h":[["Special call","Tanker","call",""]],"s":[2200,1675],"c":[116,116,1965,1438],"o":"508-881-0119"},
  {"n":7,"t":"Brush, District 82, North East","d":"3/28/24","h":[["Special call","Tanker","call",""]],"s":[2200,1663],"c":[116,116,1964,1429],"o":"508-881-0119"},
  {"n":8,"t":"Brush, District 83, South East","d":"3/28/24","h":[["Special call","Tanker","call",""]],"s":[2200,1634],"c":[108,111,1976,1405],"o":"508-881-0119"},
  {"n":9,"t":"Brush, District 84, South West","d":"3/28/24","h":[["Special call","Tanker","call",""],["Special call","Ambulance","call","Listed under additional ambulances"]],"s":[2200,1642],"c":[108,109,1975,1414],"o":"508-881-0119"},
  {"n":10,"t":"Brush, District 85, West","d":"3/28/24","h":[["Special call","Tanker","call",""]],"s":[2200,1667],"c":[116,116,1968,1431],"o":"508-881-0119"},
  {"n":11,"t":"District map","d":"","h":[],"s":[2030,2200],"c":[186,185,1656,1370]}
]},
{"slug":"upton","name":"Upton","dir":"upton","pre":"upton","cards":[
  {"n":1,"t":"Box 5-1, Center","d":"","h":[["Working fire","Ladder","scene",""],["Special call","Tender","call","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,144,1784,1412],"o":"Ashland Fire Alarm"},
  {"n":2,"t":"Box 5-4, East","d":"","h":[["Working fire","Ladder","scene",""],["Special call","Tender","call","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,144,1784,1412],"o":"Ashland Fire Alarm"},
  {"n":3,"t":"Box 6-4, East","d":"","h":[["Working fire","Ladder","scene",""],["Working fire","Tender","scene","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,143,1952,1397],"o":"Ashland Fire Alarm"},
  {"n":4,"t":"Box 7-4, Crockett Road","d":"","h":[["Working fire","Ladder","scene",""],["Working fire","Tender","scene","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,143,1952,1397],"o":"Ashland Fire Alarm"},
  {"n":5,"t":"Box 5-2, North","d":"","h":[["Working fire","Ladder","scene",""],["Special call","Tender","call","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,144,1784,1412],"o":"Ashland Fire Alarm"},
  {"n":6,"t":"Box 6-2, North","d":"","h":[["Working fire","Ladder","scene",""],["Working fire","Tender","scene","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,143,1952,1397],"o":"Ashland Fire Alarm"},
  {"n":7,"t":"Box 5-3, South","d":"","h":[["Working fire","Engine","cover",""],["2nd alarm","Engine","scene","From coverage"],["Special call","Tender","call","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,144,1784,1412],"o":"Ashland Fire Alarm"},
  {"n":8,"t":"Box 6-3, South","d":"","h":[["Working fire","Engine","cover",""],["Working fire","Tender","scene","Tender Group 1"],["2nd alarm","Engine","scene","From coverage"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,143,1952,1397],"o":"Ashland Fire Alarm"},
  {"n":9,"t":"Ambulance","d":"","h":[["1st due","Ambulance","scene","District 2, North"],["2nd due","Ambulance","scene","District 4, East"],["3rd due","Ambulance","scene","District 1, Center"],["4th due","Ambulance","scene","District 3, South"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,148,1952,1160]},
  {"n":10,"t":"Forestry, Box 4","d":"","h":[["Working fire","Off-road tender","scene",""],["Special call","Tender","call","Tender Group 1"],["Special call","Off-road tender, UTV","call","1st on the list"],["Special call","Brush, on-road tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,146,1784,1410],"o":"Ashland Fire Alarm"},
  {"n":11,"t":"Hazmat, Box 8","d":"","h":[["1st alarm","Rescue and tender","scene",""],["Special call","Tender","call","Tender Group 1"],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[124,140,1896,1416],"o":"Ashland Fire Alarm"},
  {"n":12,"t":"MCI","d":"","h":[["1st group","Ambulance","scene",""],["Special call","Ladder, heavy rescue","call","1st on the list"],["Special call","Engine, tender, ambulance","call","2nd on the list"]],"s":[2200,1700],"c":[125,154,1935,1328],"o":"Ashland Fire Alarm"},
  {"n":13,"t":"District map","d":"","h":[],"s":[1700,2200],"c":[118,0,1469,2200]}
]},
{"slug":"wayland","name":"Wayland","dir":"wayland","pre":"wayland","cards":[
  {"n":1,"t":"North District","d":"12/12/23","h":[["9th alarm","Engine","cover","Covers Station 1"],["10th alarm","Engine","scene",""]],"s":[2200,1436],"c":[99,99,2001,1236]}
]},
{"slug":"westborough","name":"Westborough","dir":"westborough","pre":"westborough","cards":[
  {"n":1,"t":"Run card","d":"3/3/22","h":[["Working fire","Engine","scene",""]],"s":[890,792],"c":[52,52,784,624],"o":"508-881-0119"}
]}
];
