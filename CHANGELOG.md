# Changelog

What's new in Isometric Sandbox, newest first, written for players.

An entry is added only when Deta says a finished todo is ready to log: a todo can be done but still buggy, or not quite as wished. Until then it waits under "Waiting to be logged" (in this file only, not shown to players).

Each entry has the date it was logged and the todo numbers it covers, so it can be traced back to the Done table in `Todos.md`.

## Waiting to be logged

Finished, not yet confirmed by Deta:

- #38 Beach and sea (2026-12-11): Shallow sea and Deep sea tiles with a 4-tile sandy slope into the shallows, stream mouths, the Beach, Boats and Breakwater tabs, a volleyball court, a dune fence, and a Coastal New game that can start with a sea.

## Log

### 2026-12-10: Farms, animals, crops, and laying floors in one drag

**Fields** (#41)
- A new Fields tab in Flooring: Plowed field, Sprouting field, Wheat, Corn, Vegetables, Rice paddy, Sunflower field, Lavender field and Tea. Paint them like water.
- Rows run straight across a whole field, and R turns them for the next strokes. Turning the camera never changes them.
- Each field gets a low earth bank where it ends, raised banks round a rice paddy, and a thin furrow where two fields meet.

**Farm and animals** (#41)
- Farm: silo, chicken coop, tractor, water trough, hay bales and scarecrow. Build barns and greenhouses with walls and doors, and fence a run with the fences you already have.
- Orchard: apple tree, orange tree and vine trellis.
- Animals: chickens, ducks and cows in three colors each, plus a pig, a sheep and a goat.
- A duck swims on canals and streams and stands on its legs on land, at the same size. The duck from Waterside now lives in Animals.

**Crops** (#41b)
- A Crops tab in Scenery: corn stalks, wheat sheaves, cabbages, a pumpkin patch, tomato plants, a strawberry bed, a berry bush and rice seedlings.
- Place them on any field, or anywhere else for a vegetable garden.

**Laying floors** (#58)
- Floors, paths and fields can be laid as a Line (a straight run) or a Box (a filled rectangle) in one drag. Pick Brush, Line or Box in the tool chip, or press T.
- While you drag, the shape and its size show before anything is laid, and the whole shape is one undo step.
- Walls pick Line or Square in the tool chip too, instead of on their item cards. M still switches them.

### 2026-12-07: A faster game, a splash screen, an About popup and road updates

**Speed** (#53, #53b)
- The game is much faster on busy maps: moving the pointer, holding an item and placing things stay smooth, even with thousands of trees.
- Turning the camera is quick, even with lots of terrain and streams, and the old view no longer flashes as it turns.
- Painting streams and terrain is smoother.
- Add ?perf to the game's address to see a small frame time readout.

**Starting up** (#54)
- A splash screen shows while the game starts, with a line that says what it is doing.
- Opening a save or starting a new game shows a short Loading box instead of freezing.
- If the game cannot start, you get a clear message and a Reload button instead of a blank page.
- The browser tab is now called Isometric Sandbox.

**About** (#48)
- The new i button next to ? opens About: the version, how much storage your saves and blueprints use, and credits. On phones it is at the top of the help panel.
- Copy build info puts the details on your clipboard, handy for a bug report.
- The help panel scrolls on phones, so all of its lines can be read.

**Roads** (#55, #56)
- Roads have grain: fine specks on asphalt, matching the Asphalt path, and grit and pebbles on dirt roads, matching the Dirt path. Lines and markings stay clean on top.
- Maps with lots of roads are smoother to build on.
- A Narrow crosswalk for narrow roads, in the Markings tab.
- The Bus stop box now sits in the Bus bay tab, next to the bay pieces it goes in.
- Crosswalks, like lane arrows, stay off dirt roads.

### 2026-11-30: Biomes, new plants, branching trees and ground that fits

**Biomes** (#43a, #51a)
- Nine biomes, each with its own Terrain tab: Grassland, Woodland, Desert, Savanna, Tropical, Wetland, Coastal, Cold and Alpine.
- 19 new grounds, among them Forest floor, Bluebells, Red sand, Cracked earth, Jungle floor, Marsh grass, Mud, Wet sand, Pebbles, Snow, Ice, Scree and Bare rock. Mix them freely on any map.
- New game is tidier and has a Biome choice for the ground a map starts with.

**Plants and nature** (#43c, #43d, #43e, #43f, #51a)
- Woodland: oak, beech, chestnut tree, hazel, holly, toadstools, mossy stump, bramble and woodland fern.
- Desert: saguaro, barrel cactus, prickly pear, agave, Joshua tree, dry bush, dead tree and boulder.
- Savanna: acacia, baobab, thorn bush, golden grass, termite mound and kopje rock.
- Tropical: banana plant, fern, monstera, bird of paradise, jungle tree, tree fern, banyan, jackfruit tree and areca palm.
- Wetland: cattails, weeping willow, swamp cypress, mangrove and young mangrove, alder, sedge clump and fallen log.
- Coastal: marram grass, wind-bent pine, coconut palm, sea grape, driftwood, shore rocks, tide pool, seashells, seaweed and a rock arch.
- Cold: snowy pines, bare tree, snowy bush and rock, log pile and a snowman.
- Alpine: fir, larch, dwarf pine, rowan, alpine flowers, granite boulder and stone cairn.

**Trees** (#51b)
- The Trees tab is redone with real branches: round tree, birch, palm, cherry blossom, maple and shade tree each grow their own shape. Trees you already placed get the new look.

**Ground and paths** (#43b, #52)
- Grid lines take a shade of the ground they cross, so they stay soft on snow and sand.
- Dirt and Leafy dirt fade into whatever ground is around them, Overgrown grows that ground up between its stones, and the dirt road's middle strip shows the ground under it.
- Stream banks are a damp shade of the ground they run through, so streams look right on snow, sand or forest floor.

**Tools** (#49)
- Selecting, moving, copying and blueprints leave terrain and Canal and Stream water where they were painted.

### 2026-11-27: Roads, tracks, school rooms, textured ground and wall finishes

**Roads** (#31, #31b, #31c)
- Roads now come in three widths: Wide, Medium (the old narrow roads) and a new Narrow road with edge lines on both sides.
- Dirt roads in packed earth, with two wheel tracks and a grassy strip; their junctions curve into each other, and Dirt to paved joins them to a paved road.
- Links between every width: T junctions (including one that joins only the near side of a wide road), crossings and tapers, each kept in the tab of the narrower road.
- Narrow corner and Dirt corner for the tightest turns.
- Lane arrows sit in the middle of a narrow road's lanes and cannot go on dirt roads.
- Bus stop box: a yellow outline with BUS that fits a bus bay, in its own Bus bay tab.

**Running track** (#32)
- A Track tab with straights you drag out, curves, a start line with lane numbers and a checkered finish line.
- Six lanes, two runners to a tile; a full oval is 26 by 14 tiles and a mini soccer court fits in the middle.

**Furniture** (#36, #42)
- Gym: gym bench, wall hoop, gym mat, vaulting box, wall bars, balance beam, scoreboard and ball cart.
- Dorm: bunk bed, single bed, wardrobe, study desk, desk chair, nightstand, wall shelf, locker row and waste basket.
- Laundry: washer, dryer, laundry desk, ironing stand and laundry rack.

**Floors and paths** (#11, #45, #45b)
- Every floor and path now has a texture: wood planks, stone slabs, tile grout, marble veins, terrazzo chips, brick, cobbles, concrete slabs, and fine grain on asphalt, carpets and turf. Patterns keep their direction when you turn the camera.
- Paths follow diagonals: lay them in steps and they get clean 45 degree edges.
- The Dirt path blends into the grass, with grass creeping in at its edges.
- New paths: Overgrown, Crazy paving, Leafy dirt, Diamond plate, Steel grating, Perforated metal and Rusty steel.
- Turf grass now comes in light and dark, for mowing stripes by hand.
- Path names are shorter (Stone, Dirt, Overgrown, Leafy dirt), and the Dirt terrain is now called Soil.

**Walls** (#11b, #11c)
- A new Finishes tab next to Paints: Brush painted, Brickwork, Stonework, Concrete block, Wood panels, Wainscot, Tiles, Striped paper and Diamond paper.
- Finishes and paints mix: paint a wall any color and its finish stays, so you can have painted brick or striped paper in navy. No finish takes the texture off again.
- On plain walls, brick, stone, block and wood keep their natural colors.
- Wainscot puts wood panelling on the lower part and the paint above it.
- Textures carry on from one wall to the next, stop neatly around doors and windows, and look the same from every side.

### 2026-11-22: Everything so far

The first entry: a summary of the whole game up to today.

**Building** (#2, #3, #6, #8, #9, #29)
- Build walls in a line or a square; enclosed spaces become rooms with roofs, and the roof view and 1st floor view show them.
- Wall materials, including glass panes and pole walls (posts with a beam that turn a room into a covered walkway).
- Paint each side of a wall separately, 12 colors plus Plain; paint on glass shows as a tint.
- Doors, windows and arches go into walls.
- Fences (picket, wooden, metal railing, chain-link, hedge row, low brick wall, pillar fence, rope fence) and gates, including a wide arched gate with stone pillars.

**Scenery** (#4, #16, #28, #33, #34, #35)
- Outdoor seating and tables, many trees and shrubs, flowers, rose and wooden arches, a floral clock, and dolphin and owl statues.
- Lamps and street furniture: a bus pole sign and a parking gate.
- Waterside things: footbridge, lily pads, reeds, stepping stones, rowboat, duck, fountain and pond.
- Sports: a basketball hoop, a soccer goal and a tennis net, each sized to stand right on its court's lines.

**Furniture** (#5)
- Eight room tabs for a school: Office, Canteen, Lab, Class, Hallway, Toilet, Lounge and Kitchen.

**Floors and paths** (#27, #33, #35)
- 20 floors, including wood, tile, marble, terrazzo, carpets, a gym floor, court colors (blue, green, red, yellow), turf grass, and mowed grass with stripes.
- Paths: asphalt, concrete, red brick, cobblestone, running track and more.

**Roads** (#8, #40)
- A road kit in two widths: wide roads (four lanes and a middle row for a median) and narrow roads (two lanes).
- Straights laid by dragging, with plain and dashed-side versions; bends, curves, T-junctions, crossroads and road ends.
- Links between the widths: T junctions, a mixed crossroads, narrowing pieces, and a bus bay.
- Junctions and links placed on a road swap out the road under them and line up with its lanes.
- Markings: crosswalks, a median strip that rounds its ends, car bays, a loading bay, and lane arrows that size themselves to the road and sit in the middle of their lane.

**Courts** (#33, #34, #35)
- Basketball court, half court, mini soccer court and tennis court, as white line markings over any floor you like.

**Water** (#4, #17)
- Canals with stone banks and water sunken below the ground, and natural streams with soft earthy banks.
- Culverts across a channel's end, and stone joints where a canal pours into a stream or a stream falls into a canal.
- Painting streams is quick, even on busy maps.

**Terrain** (#18)
- Paint the ground with a round brush: six kinds of grass plus dirt, mulch, clay, gravel and sand, blending softly into each other.
- Pick the ground a new map starts with.

**Tools** (#1, #10, #20, #21, #23, #24, #25, #26, #37)
- Bulldoze with a click or a box, filtered by kind (Scenery, Furniture, Flooring, Building, Terrain); Shift + click clears a whole room.
- Shift + click fills a floor or a paint across an area; Shift + Ctrl + click fills over everything.
- Select things with a box or Shift + click, then move them, turn them with R, or delete them.
- Copy (Ctrl + C) picks up a copy right away to place as many times as you like; cut (Ctrl + X) picks things up to move; Ctrl + V picks up the last copy again.
- Blueprints: save a selection with a name and place it again any time.
- Turn the camera to see from all four sides, and hide the grid with G.
- Undo and redo for every change.

**Games and saves** (#15)
- Start a new game with a name and a map size from 16 to 256 tiles a side.
- Save, Save as, load, rename and delete games kept in your browser, with autosave.
