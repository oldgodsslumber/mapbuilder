# Houses and apartments: the interior plan

Status (2026-12-20): **not walk-in.** A first pass put a house's ground floor in as one big room
(RECIPES.home in js/interiors.js). It worked like a shop with home furniture in it, so it was taken
out: `K.recipeOf` in js/interior-kinds.js returns null for room 8. RECIPES.home stays for the probe
tools only. Nothing in this plan is built yet.

Houses are their own project, as big as the shop interiors were. They need things the shops never
did: rooms, stairs, upper floors, cellars, and a household that lives there. This plan lists what
the user asked for, what it depends on, and the order of work.

## 1. What the user asked for (the acceptance list)

Every one of these has to be true before houses go back on:

1. **Stairs on every house of two or more storeys**, and a way down to the cellar where the region
   has cellars. No storey is reachable only in the exterior model.
2. **Cellars and basements** where the region builds them (section 4), with what is really down there.
3. **Laid out like a house, not a shop.** No open floor with furniture down the walls; no sales-floor
   grid; no front-of-house and back-of-house.
4. **Side and back doors.** The kitchen door to the yard, the side door to the driveway, the door from
   the garage into a mudroom. Each one matches a door on the exterior (the inside = outside rule).
5. **A bathroom in every home.** At least one full bath; a half bath on the main floor in most
   two-storey American houses; Japan's toilet room and bath room are separate rooms.
6. **Regional layouts.** A Cape is not a shotgun is not a Japanese LDK (section 4).
7. **Regional decoration and style.** What hangs on the walls, the floors, the furniture's era and
   wood, all from the region and the household (section 5).
8. **A style for each house.** Every home rolls a household taste, not one generic look.
9. **Plants, decorations, rugs and the things people own.** Family photos, books, throw blankets,
   lamps, plants, rugs, kitchen counters with things on them.
10. **Rooms.** Living room, dining, kitchen, bedrooms, baths, halls, closets, laundry, each a real
    room with walls and doors.
11. **Different colors per room.** Each room its own paint, an accent wall sometimes, wallpaper in
    older houses, tile in the baths and kitchen.
12. **Japan done separately** (section 6). Japanese houses share almost nothing with American ones.
13. **Medium and high density** (section 7): two- and three-family houses, walk-ups, apartment
    complexes and towers each have their own plan, from the shared stairs and halls to the units.

## 2. What it depends on

- **Walls inside the room** (INTERIORS_PLAN.md item 5, not started). A house is a set of rooms, so
  partitions with doors are the base of everything here. The shops need these too (back offices,
  stock rooms, kitchens), so build them for both.
- **More than one floor inside.** The interiors today are one ground-floor room. Houses need upper
  floors and a cellar: a stair that joins two floors' plans, ceilings that are the next floor's
  floor, and the exterior's floor heights.
- **The exterior's doors and windows.** The plan reads where the house's doors and windows are
  (js/yard.js already knows the front door; side, back and garage doors have to be added) and fits
  the rooms behind them: no wall across a window, a bedroom with a window, a bath on an outside wall
  or vented.
- **A furniture pass for homes.** Beds and dressers exist (furnish-beds.js, furnish-home.js). Still
  needed: kitchen cabinets for a house (not commercial stainless), a home bath (tub and shower,
  vanity, toilet), a washer and dryer, closets, a staircase family for houses (furnish-stairs.js has
  commercial ones), the clutter (section 5), and Japan's own set.

## 3. A house's plan: how to lay it out

Generate the plan, then furnish each room. Don't place furniture in an open box.

- **The program.** From the footprint, storeys and region: which rooms, how big, on which floor.
  A small Cape has a living room, kitchen, one bath and two bedrooms under the roof. A big
  Colonial has a foyer, living, dining, family room, kitchen, half bath and laundry downstairs,
  and four bedrooms and two baths up.
- **Circulation first.** Place the front door, the stair and the hall, then the rooms off them.
  Every room is reached from a hall or another room (the shotgun's is room-to-room on purpose).
  The kitchen goes by the back or side door, and the garage door opens into a mudroom or the
  laundry.
- **Wet rooms stacked.** Put the upstairs bath over the kitchen or the downstairs bath, which is
  how plumbing runs. The water heater and furnace go in the cellar, or in a closet where there is none.
- **Daylight.** Bedrooms and living rooms on outside walls with windows. Halls, closets, baths and
  stairs take the inside.
- **Checks** (an interiors-check for houses):
  - every room is reachable;
  - every floor is reached by a stair;
  - each bedroom has a window and a door;
  - at least one full bath;
  - every exterior door opens into a room;
  - no furniture blocks a door or window;
  - the stair's head height is at least 2.0 m.

## 4. Regional layouts (the US packs)

One or more plan types per pack, picked by the house's type and size. Cellars by region: basements
in the Northeast, Midwest, Chicago and the mountain West. None in the Gulf and New Orleans (water
table), Southern California, Las Vegas and Honolulu. Crawlspaces or slabs there.

- **Coastal New England** (Cape Cod, shingle cottage, farmhouse with an ell, Victorian village house,
  two- and three-family): the Cape's central chimney with the stair squeezed in front of it, rooms
  either side, bedrooms under the roof with knee walls and dormers; the farmhouse's ell as the
  kitchen and mudroom; stone cellars; wide pine floors, braided rugs, nautical things.
- **Northeast Colonial** (center-hall Colonial, Federal row house, double house, merchant mansion):
  the center hall with the stair, a formal room either side, the kitchen at the back; the row
  house's side hall; fireplaces in most rooms; heart pine and painted trim, wallpaper.
- **Classic Northeast urban, NYC, Boston** (row houses, brownstones, three-deckers, tenements,
  walk-ups): the brownstone's stoop to the parlor floor, the garden level below, the stair along
  the party wall; the three-decker's one flat per floor, front and back porches with their own stairs;
  railroad flats in the tenements.
- **Chicago** (bungalow, two-flat, six-flat, worker's cottage): the bungalow's front room across the
  front, the bedrooms down one side, a full basement; the two-flat's one unit per floor.
- **New Orleans** (shotgun, double shotgun, camelback, raised center-hall cottage, double gallery):
  the shotgun's rooms in a line, no hall, door to door front to back; the camelback's stair at the
  back up to the second storey over the rear rooms; tall ceilings, transoms, raised floors, no
  basements.
- **Southern Gulf**: raised houses, the hall down the middle for the breeze, porches, slabs.
- **Suburban Midwest, Pacific Northwest, rural farmland** (ranch, split-level, foursquare, farmhouse):
  the ranch's living side and bedroom wing off a hall; the split-level's half-flights; the
  foursquare's four rooms a floor; basements with the rec room, the laundry and the furnace; the
  farmhouse's big kitchen and mudroom.
- **Desert Southwest and Las Vegas** (adobe, Sonoran row house, stucco ranch): rooms round a
  courtyard or in a row, thick walls, tile and saltillo floors, no basement.
- **Los Angeles and San Diego** (Spanish revival, Craftsman bungalow, bungalow court, dingbat,
  beach house): the bungalow's living room with its built-ins, the Spanish house's arches and tile,
  the dingbat's units over the carports.
- **Jackson** (log cabin, frame bungalow, mountain house): the mudroom and boot room, the great room
  under the roof, the stone fireplace, the lodge decoration.
- **Honolulu** (plantation house, walk-ups): single-wall construction, jalousie windows, a lanai;
  slippers at the door; no basements.

## 5. Style, decoration and the household

- **The household** (rolled once on the building's seed, like everything else):
  - its size and age (young couple, family with children, retirees, roommates);
  - its means;
  - its taste: traditional, farmhouse, mid-century, modern, eclectic, dated (a house nobody has
    redone since the 1970s), coastal, lodge, Southwestern.
  - The region weights the tastes: lodge in Jackson, coastal on the coast, Southwestern in the desert.
- **Per room:**
  - its own wall color (an accent wall sometimes);
  - wallpaper in older houses and dated tastes;
  - tile in the baths and kitchen;
  - hardwood, carpet in the bedrooms (where the region and era do), vinyl or tile in the wet rooms;
  - rugs on the hard floors.
- **The things people own:**
  - photos and art on the walls, books, lamps, plants;
  - throws on the sofa, toys where there are children;
  - shoes by the door;
  - the kitchen's counters with the coffee maker, knife block and fruit bowl;
  - the bath's towels;
  - the bedroom's nightstand things.
  - Clutter scales with the household: a retiree's house is tidy and full, a young family's messy.
- The shops' rules still apply: no bare walls, nothing floats, nothing clips, roll once.

## 6. Japan

Japanese houses are a separate plan with their own furniture:

- **The genkan:** the step up at the door, the getabako (shoe cabinet), slippers. Shoes stay at the step.
- **The LDK:** living, dining and kitchen in one room, named by bedroom count (2LDK, 3LDK). Often a
  washitsu (tatami room) off it, behind sliding fusuma, with a tokonoma alcove, maybe a butsudan
  (household altar).
- **Wet rooms:**
  - the toilet in its own small room;
  - the bath: a washing area and a deep tub;
  - the datsuijo (changing room), with the washbasin and the washing machine, in front of the bath.
- **The stair:** steep and narrow, often rising out of the LDK or the entry hall.
- **Upstairs:** bedrooms with western beds or futons in closets (oshiire), and a balcony for drying laundry.
- **Doors and floors:** sliding doors throughout; no basements.
- **Region:** Okinawa's concrete houses with flat roofs and the hinpun screen wall at the gate;
  machiya (townhouses) in the old towns, with the long earthen passage (toriniwa) down one side.
- **Apartments (mansions, danchi):**
  - the corridor or stair to the unit door;
  - the genkan, the unit bath (one molded room);
  - the LDK and its balcony.

## 7. Density tiers

- **Low** (single family): sections 3–6.
- **Medium:**
  - two-family and three-family houses (one unit per floor, separate entries and back stairs);
  - duplexes side by side;
  - row houses and townhomes.
  - Each unit is a small house plan; the shared stair hall is its own space.
- **High:**
  - walk-ups: a stair hall with two to four units a floor, mailboxes at the entry;
  - garden-apartment complexes: breezeways or exterior stairs;
  - mid-rises and towers: a lobby with mailboxes, the elevator core, corridors, the units off them.
  - The lobby can reuse the hall recipe's pieces. The units are the apartment plans (one-bed,
    two-bed, studios) in the region's style.
- **Mixed use:** a shop with flats over it gets the flats' stair from the street door next to the
  shop (the shops gate this today: K.recipeOf skips a shop with a home over it).

## 8. Order of work

1. **Research pass**, written into this file the way INTERIORS_GUIDE.md was:
   - the real plans per region (room sizes, which rooms, where the stair goes);
   - Japanese house and apartment plans;
   - code minimums (stair rise and run, head height, bath clearances).
2. **Walls inside the room** (shared with the shops, INTERIORS_PLAN.md item 5).
3. **Multi-floor interiors:** the stair joining two floor plans, cellars, the upper floor's ceiling
   and roof (knee walls and dormers under a pitched roof).
4. **The plan generator for one region** (Coastal New England's Cape and Colonial), with the house
   checks, before any furniture.
5. **Home furniture and clutter:** kitchen, bath, laundry, closets, stairs, the things people own.
6. **The household roll, style and decoration**, per room.
7. **The other US regions**, one pack group at a time.
8. **Japan** (section 6).
9. **Medium density:** two- and three-family houses, rows.
10. **High density:** walk-ups, complexes, towers.
11. **Turn houses back on** (K.recipeOf) only when a region passes the acceptance list (section 1).
