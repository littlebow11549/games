// Each row is an authored line in world metres [east, altitude, south].
// The first hoop opens along the runway. Leave room to brake before the
// tightest bend, then give the player a long exit for a timed sprint.
export const routes={
  // Xinyi: pass west of 101 and over the Dome, bank back to the Keelung.
  taipei:[[4104,572,2068],[3830,478,1550],[3660,335,980],[3410,211,195],
    [3750,172,-285],[4330,141,-640],[4700,105,-1110],[4620,84,-1790]],
  // Pudong, the Huangpu bend, then the riverfront north of the Bund.
  shanghai:[[899,333,975],[521,260,465],[118,197,78],[-170,131,-362],
    [-181,87,-797],[133,111,-1285],[698,155,-1515],[1435,218,-1515]],
  // From Tokyo Tower, over Marunouchi, aiming for the Skytree.
  tokyo:[[-2067,343,2240],[-1750,369,1555],[-1175,344,710],[-442,310,-240],
    [211,332,-1190],[1160,283,-2040],[2380,255,-3110],[3850,402,-4020]],
  // Sign face, Mt. Lee and across Griffith Park to the observatory.
  hollywood:[[4218,556,-8610],[4355,566,-9270],[4777,602,-9720],[5342,569,-9600],
    [5695,529,-9245],[6090,491,-8670],[6373,448,-8042],[6320,416,-7475]],
  // Two reversing arcs along the wind-sculpted crests.
  dunes:[[-1071,154,-8904],[-1430,246,-9320],[-1230,222,-9850],[-670,188,-10200],
    [-350,159,-10670],[-560,152,-11240],[-1100,206,-11560],[-1610,184,-12180]],
  // Leave the narrow tree clearing, then slalom across the lower lake.
  grove:[[376,132,13800],[160,116,13370],[0,94,12950],[240,89,12530],
    [758,105,12100],[937,76,11600],[617,90,11140],[316,134,10620]],
  // Pull up over the waterfall lip before tracing the upper shelf upstream.
  cascade:[[1383,155,15535],[1368,231,15970],[1275,245,16400],[1076,216,16890],
    [822,229,17330],[723,268,17875],[790,310,18420],[883,438,19060]],
  // Alpine descent, saddle crossing, then a rising traverse of the west ridge.
  frost:[[-7683,1830,10948],[-7860,1530,10460],[-8080,1240,9930],[-7990,1340,9390],
    [-7670,1405,8920],[-7510,1200,8400],[-7810,1290,7910],[-8350,1410,7500]],
  // Follow both walls through the full hairpin without crossing a mesa.
  canyon:[[5530,205,-11460],[5980,173,-11900],[6471,193,-12300],[6818,219,-12700],
    [6820,170,-13100],[6446,209,-13500],[5861,165,-13900],[5311,145,-14300]],
  // Drape a climbing line over the central island, then dive to its north beach.
  isles:[[-620,185,2196],[-389,248,1720],[-242,351,1235],[-258,401,695],
    [-537,524,137],[-860,365,-435],[-719,236,-1000],[-366,138,-1610]],
  // Exit past the headland and follow the coast west toward the outer island.
  shore:[[-1790,233,4878],[-1570,217,4350],[-1390,181,3720],[-1500,120,3000],
    [-1890,94,2400],[-2440,76,1930],[-3090,84,1590],[-3850,117,1470]]
};
