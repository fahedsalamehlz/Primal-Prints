/* =====================================================================
   PRIMAL PRINTS — CATALOG
   This is the only file you need to touch to add, remove or reprice items.

   Each product:
     id        unique short name (letters, numbers, dashes)
     cat       category id from CATEGORIES below
     name      product name
     blurb     one or two sentences
     specs     short tags shown on the card
     price     base price (number)
     ship      shipping charge for this item (0 = free shipping)
     pkg       optional packed size for live USPS rates: { oz, l, w, h } (ounces, inches).
               Live rates only turn on when SETTINGS.SHIP_RATE_URL is set in app.js AND
               every item in the cart has a pkg; otherwise the flat "ship" amount is used.
     images    photo URLs or "photos/your-file.jpg"
     options   choices the buyer makes. If a choice changes the price,
               give it a price ("price" replaces the base price) or
               an "add" (added to the price).
     notes     true = show a "Name / personalization" box
     notesHint what to type in that box
     notesRequired true = the box must be filled before Add to cart
     (a single choice can also have requiresNotes: true, e.g. "Build Your Own")
   Every option must be picked before an item can go in the cart.
     featured  true = shows in the Featured row at the top
     featuredRank  optional; lower numbers show first in the Featured row (max 4 shown)

   Ideas on the bench (prototypes / coming soon) are in IDEAS at the bottom.
   OH SHOOT Bin (cosmetic flaws, fully working, one of each) items are in SECONDS at the bottom.
   ===================================================================== */

// Color choices for the coaster sets (keep in sync with Etsy)
const COASTER_COLORS = () => ["Black", "Gray", "Blue", "White", "Red", "OD Green"].map((name) => ({ name }));

const ETSY = "https://i.etsystatic.com/67938469/r/il/";
const img = (h) => ETSY + h.split("/")[0] + "/" + h.split("/")[1].split("_")[0] +
                   "/il_794xN." + h.split("/")[1] + ".jpg";

const CATEGORIES = [
  { id: "bundles",   name: "Gift Bundles" },
  { id: "safe",      name: "Gun Safe Organizer" },
  { id: "seconds",   name: "OH SHOOT Bin" },
  { id: "range",     name: "Range & Ammo" },
  { id: "duty",      name: "Police & First Responder" },
  { id: "christmas", name: "Christmas & Gifts" },
  { id: "desk",      name: "Coasters & Desk" },
  { id: "vehicle",   name: "Vehicle MOLLE" },
  { id: "home",      name: "Home & Health" },
  { id: "signs",     name: "Custom Business Signs" }
];

// Holder choices for the Full Set: up to 2 mags included; 3-mag holder +$5, 4-mag holder +$8
// Holder choices for the Starter Kit: 1-2 mag holders or the ear pro holder (no 3/4-mag holders)
function STARTER_HOLDERS() {
  return [
    { name: "AR 1-Mag Holder" }, { name: "AR 2-Mag Holder" },
    { name: "Pistol 1-Mag Holder" }, { name: "Pistol 2-Mag Holder" },
    { name: "Ear Pro Holder" } ];
}

function SET_HOLDERS() {
  return [
    { name: "AR 1-Mag Holder" }, { name: "AR 2-Mag Holder" }, { name: "AR 3-Mag Holder", add: 5 },
    { name: "Pistol 1-Mag Holder" }, { name: "Pistol 2-Mag Holder" }, { name: "Pistol 3-Mag Holder", add: 5 },
    { name: "Pistol 4-Mag Holder", add: 8 },
    { name: "Flashlight Holder" }, { name: "Ear Pro Holder" }, { name: "Battery Caddy" } ];
}

const PRODUCTS = [
  /* ---------------- GIFT BUNDLES (fixed price, never in a sale group, so no stacking) ---------------- */
  {
    id: "bundle-retirement", cat: "bundles", featured: true, featuredRank: 2,
    name: "Police Retirement Gift Bundle",
    blurb: "Our two most-gifted pieces in one box, both personalized: the large Shield Challenge Coin Display (12 coins, with a POLICE, SHERIFF or custom nameplate) and the Personalized EDC Valet Tray XL with charging phone stand and sunglasses stand. Ships together in one box.",
    specs: ["Shield coin display (12 coins)", "EDC tray XL", "Both personalized"],
    price: 64.99, ship: 7,
    images: ["photos/shield_coins.jpg", "edc-tray-xl_1.jpg", "photos/shield_1.jpg", "edc-tray-xl_2.jpg"],
    options: [
      { label: "Tray name text color", choices: [ { name: "Blue (on black plate)" }, { name: "Red (on black plate)" }, { name: "Gray (on black plate)" }, { name: "Black (on gray plate)" } ] }
    ],
    texts: [
      { label: "Shield nameplate text", short: "Shield", hint: "e.g. POLICE, SHERIFF or your agency", max: 20 },
      { label: "Name on EDC tray", short: "Tray name", hint: "e.g. J. SMITH #1234 (up to 20)", max: 20 }
    ]
  },
  {
    id: "bundle-shield-set", cat: "bundles",
    name: "Challenge Coin Collector Set — Large + Small Shields",
    blurb: "Both sizes of our Shield Challenge Coin Display in one box: the large shield (12 coins) and the small shield (9 coins), 21 coins in all. Each one gets its own nameplate: POLICE, SHERIFF, a last name, an agency, anything up to 12 letters. Stands on its kickstand or hangs on the wall. Great for a big coin collection, or one for the office and one for home. Bought separately it's $75.98. Ships together in one box.",
    specs: ["Large shield (12 coins)", "Small shield (9 coins)", "21 coins total", "2 custom nameplates", "Save $10.99 vs. separate"],
    price: 64.99, ship: 7,
    images: ["photos/shield_bundle.jpg", "photos/shield_coins.jpg", "photos/shield_6.jpg", "photos/shield_sheriff.jpg", "photos/shield_4.jpg"],
    options: [],
    texts: [
      { label: "Large shield nameplate", short: "Large", hint: "e.g. POLICE, SHERIFF or a last name (up to 12)", max: 12 },
      { label: "Small shield nameplate", short: "Small", hint: "e.g. POLICE, SHERIFF or a last name (up to 12)", max: 12 }
    ]
  },
  {
    id: "bundle-mancave", cat: "bundles",
    name: "Man Cave Gift Bundle — Safe Door Tile, 3 Holders + Custom Flag Coasters",
    blurb: "One gift that covers the safe and the bar. A rigid 9 x 8 in MOLLE gun safe door tile with a single AR mag holder, a single pistol mag holder and a flashlight holder (clips and lock pins included), plus our subdued American flag coaster set: 4 tan cork-backed coasters in a round caddy with a custom 2-line name plate, like SGT. J. SMITH / U.S. ARMY or THE MARTINEZ FAMILY / EST. 2026. Pick a magnetic back for bare steel safe doors or Velcro for felt-lined safes, in Black, Gray or Tan.",
    specs: ["9 x 8 in MOLLE tile", "AR, pistol & flashlight holders", "4 cork-backed coasters", "Custom 2-line name plate", "PETG"],
    price: 49.99, ship: 7,
    images: ["photos/mancave_bundle.jpg", "photos/mancave_included.jpg", "photos/mancave_colors.jpg", "photos/mancave_coasters.jpg", "photos/mancave_coaster.jpg"],
    options: [
      { label: "Tile backing", choices: [ { name: "Magnetic (steel doors)" }, { name: "Velcro (felt-lined safes)" } ] },
      { label: "Tile color", choices: [ { name: "Black" }, { name: "Gray" }, { name: "Tan", add: 5 } ] }
    ],
    texts: [
      { label: "Name plate line 1", short: "Line 1", hint: "e.g. SGT. J. SMITH (up to 18)", max: 18 },
      { label: "Name plate line 2", short: "Line 2", hint: "e.g. U.S. ARMY (up to 18)", max: 18 }
    ]
  },
  {
    id: "bundle-desk", cat: "bundles",
    name: "Thin Blue Line Desk Gift Set",
    blurb: "A personalized desk setup for an officer, deputy or police family: the Personalized EDC Valet Tray with charging phone stand, the Thin Blue Line Coaster Set with a two-line name plate, and the 7-coin Personalized Challenge Coin Display. Ships together in one box.",
    specs: ["EDC valet tray", "TBL coaster set", "7-coin display", "All personalized"],
    price: 59.99, ship: 7,
    images: ["edc-tray_1.jpg", "photos/tbl-coasters-1.jpg", "https://i.etsystatic.com/67938469/r/il/f5f127/8818935265/il_794xN.8818935265_c9ih.jpg", "edc-tray_2.jpg", "photos/tbl-coasters-3.jpg"],
    options: [
      { label: "Tray name text color", choices: [ { name: "Blue (on black plate)" }, { name: "Red (on black plate)" }, { name: "Gray (on black plate)" }, { name: "Black (on gray plate)" } ] }
    ],
    notes: true, notesRequired: true,
    notesHint: "Tray name (up to 20 characters), coaster plate (2 lines), and coin display name"
  },

  /* ---------------- GUN SAFE ORGANIZER ---------------- */
  {
    id: "safe-set", cat: "safe", featured: true,
    name: "Gun Safe Door Organizer — Full Set",
    blurb: "4 rigid MOLLE tiles plus 4 clip-on holders you pick: AR or pistol mag holders (1 or 2 mags included; upgrade to a 3-mag holder for +$5 or a pistol 4-mag holder for +$8), a flashlight holder, an ear pro holder or a battery caddy. Sticks on with magnets or heavy-duty Velcro — no drilling, no sagging fabric. Works on a safe door, fridge or tool box too.",
    specs: ["4 tiles, 9 x 8 in each", "4 holders of your choice", "No drilling", "PETG"],
    price: 89.99, ship: 7,
    images: ["photos/safe-door-setup-main.jpg", "photos/safe-door-setup-front.jpg", "photos/safe-door-setup-angle.jpg"].concat(["0b235d/8838040102_imby", "aae725/8811225894_3jw8", "828307/8729163176_4bct", "cb6769/8768336891_kkxo"].map(img)),
    options: [
      { label: "Tile backing", choices: [ { name: "Magnetic (steel doors)" }, { name: "Velcro (felt-lined safes)" } ] },
      { label: "Tile color", choices: [ { name: "Black" }, { name: "Gray" }, { name: "Tan", add: 10 } ] },
      { label: "Holder 1", choices: SET_HOLDERS() },
      { label: "Holder 2", choices: SET_HOLDERS() },
      { label: "Holder 3", choices: SET_HOLDERS() },
      { label: "Holder 4", choices: SET_HOLDERS() }
    ]
  },
  {
    id: "safe-starter", cat: "safe", featured: true,
    name: "Gun Safe Door Organizer — Starter Kit",
    blurb: "The easy way to start: 1 rigid MOLLE tile plus 2 clip-on holders you pick: any AR or pistol mag holder that holds 1 or 2 mags, or an ear pro holder for your headphones. Sticks on with magnets or heavy-duty Velcro, no drilling. Add more tiles and holders anytime.",
    specs: ["1 tile, 9 x 8 in", "2 holders of your choice", "No drilling", "PETG"],
    price: 39.99, ship: 7,
    images: ["aae725/8811225894_3jw8"].map(img).concat(["photos/safe-door-setup-front.jpg", "photos/safe-door-setup-angle.jpg", "photos/safe-door-setup-main.jpg"], ["2384e0/8719472474_atcp", "00d94e/8767301731_56r7", "83b1d2/8767301739_p97f", "0b235d/8838040102_imby"].map(img)),
    options: [
      { label: "Tile backing", choices: [ { name: "Magnetic (steel doors)" }, { name: "Velcro (felt-lined safes)" } ] },
      { label: "Tile color", choices: [ { name: "Black" }, { name: "Gray" }, { name: "Tan", add: 5 } ] },
      { label: "Holder 1", choices: STARTER_HOLDERS() },
      { label: "Holder 2", choices: STARTER_HOLDERS() }
    ]
  },
  {
    id: "safe-tile", cat: "safe",
    name: "Magnetic MOLLE Safe Panel — Tile Only",
    blurb: "The 9 x 8 in rigid MOLLE tile on its own, ready for any of our clip-on holders. Magnetic back for bare steel or Velcro back for felt-lined safes, plus built-in screw holes.",
    specs: ["9 x 8 in", "Magnetic or Velcro", "Screw holes"],
    price: 22.99, ship: 7,
    images: ["2384e0/8719472474_atcp"].map(img).concat(["photos/safe-door-setup-angle.jpg", "photos/safe-door-setup-front.jpg", "photos/safe-door-setup-main.jpg"], ["83b1d2/8767301739_p97f", "0b235d/8838040102_imby"].map(img)),
    options: [
      { label: "Tile backing", choices: [ { name: "Magnetic (steel doors)" }, { name: "Velcro (felt-lined safes)" } ] },
      { label: "Tile color", choices: [ { name: "Black" }, { name: "Gray" }, { name: "Tan", add: 5 } ] }
    ]
  },
  {
    id: "safe-holders", cat: "safe",
    name: "Clip-On Holders & Add-Ons",
    blurb: "Add to a tile you already have. Spring-grip mag holders hold loaded mags securely, and every holder comes with its clips and lock pin. Black.",
    specs: ["Fits our MOLLE tiles", "Clips + pin included"],
    price: 12.99, ship: 7,
    images: ["00d94e/8767301731_56r7"].map(img).concat(["photos/safe-door-setup-angle.jpg", "photos/safe-door-setup-front.jpg", "photos/safe-door-setup-main.jpg"], ["0b235d/8838040102_imby", "828307/8729163176_4bct"].map(img)),
    options: [
      { label: "Holder", choices: [
        { name: "AR 3-Mag Holder", price: 18.99 },
        { name: "AR 2-Mag Holder", price: 17.99 },
        { name: "AR 1-Mag Holder", price: 17.99 },
        { name: "Pistol 4-Mag Holder", price: 19.99 },
        { name: "Pistol 3-Mag Holder", price: 18.99 },
        { name: "Pistol 2-Mag Holder", price: 17.99 },
        { name: "Pistol 1-Mag Holder", price: 17.99 },
        { name: "Battery Caddy (CR123, AA, CR2032)", price: 19.99 },
        { name: "Flashlight Holder", price: 14.99 },
        { name: "Ear Pro Holder (headphones)", price: 14.99 },
        { name: "Extra Clips 2-Pack", price: 12.99 } ] }
    ]
  },
  {
    id: "ar-6pack", cat: "safe",
    name: "AR-15 6-Pack Mag Holder (2 Rows of 3)",
    blurb: "Six AR-15 mags in the footprint of our 3-mag holder: a front row of 3 and a back row of 3, with the back row raised so those mags are easy to grab. Spring-grip pockets fit PMAGs and GI aluminum mags. Clips onto our MOLLE safe door tile and comes with its 2 clips and lock pin. Black PETG. Tip: 6 loaded mags is about 7 lb, so we recommend screwing the tile to the door liner, not magnets alone.",
    specs: ["Holds 6 AR-15 mags", "2 rows of 3", "Clips + pin included", "8.6 x 2.4 x 3.4 in", "PETG"],
    price: 32.99, ship: 7,
    images: ["photos/ar-6pack-1.jpg", "photos/ar-6pack-2.jpg", "photos/ar-6pack-3.jpg", "photos/ar-6pack-2row-mockup.jpg"]
  },
  {
    id: "upper-mount", cat: "safe",
    name: "Magnetic Cabinet Mount for AR-15 Uppers",
    blurb: "Hangs your AR-15 inside a steel cabinet or safe, or on the outside of a steel safe, with no drilling. Four rubber-coated neodymium magnets grip the steel without bare metal against your paint, and it hangs muzzle up on a solid hook that fits a handguard slot about 1-1/4 in long and 1/4 in wide. Magnets come installed. Two extra screw holes let you bolt it down for more hold (bolts not included). Weight limit: 8 lb on magnets alone. Magnets hold less on thin, painted, dirty or uneven steel, so pull down firmly to test your spot before you hang anything, and bolt it down if it slips at all. Won't stick to aluminum, most stainless steel, or felt-lined walls. Safety & liability: Clear the chamber and remove all ammunition before storing. This is a storage mount, not a lock or a child-safe device. Keep the magnets away from pacemakers and other medical implants. Primal Prints is not responsible for injury, damage or loss from the use, misuse or installation of this product.",
    specs: ["8 lb weight limit", "4 magnets installed", "No drilling", "4 x 5 in", "Black PETG"],
    price: 44.99, ship: 7,
    images: ["photos/upper-mount-1.jpg", "photos/upper-mount-2.jpg", "photos/upper-mount-3.jpg", "photos/upper-mount-4.jpg", "photos/upper-mount-5.jpg", "photos/upper-mount-6.jpg", "photos/upper-mount-front.jpg", "photos/upper-mount-back.jpg"]
  },
  {
    id: "wall-pistol-holder", cat: "safe",
    name: "Wall-Mount Pistol Holder with Spare Mag Pouch",
    blurb: "Keeps your pistol and a spare mag within reach on the wall, beside the bed, or inside a safe. The pistol sits muzzle-down with the trigger guard fully enclosed by rigid walls, and a built-in spring tongue holds the slide snug so it won't rattle but draws with a firm pull. The grip stands clear of the wall for a full firing grip, and the side pouch holds a spare mag base-up with its own spring retention. Mounts with 4 screws (not included). Mounting tip: snug the screws by hand until the holder sits flat, then stop. Overtightening, especially with a drill, can crack the plastic. Use wall anchors in drywall. Safety & liability: Always unload your firearm and clear the chamber before test-fitting, holstering or mounting. This holder keeps a firearm within reach. It is not a lock or a child-safe storage device. Mount it only where children and unauthorized people can't reach it, and follow your state's safe-storage laws. Primal Prints is not responsible for injury, damage or loss from the use, misuse or installation of this product. By purchasing, you accept responsibility for safe storage and handling.",
    specs: ["Glock 43X / 48 rail with TLR-7 Sub", "Red-dot friendly", "Spare mag pouch", "5.8 x 3 x 3.9 in", "PETG"],
    price: 35.99, ship: 7,
    images: ["wall-holder_1.jpg", "wall-holder_2.jpg", "wall-holder_3.jpg", "wall-holder_4.jpg", "wall-holder_5.jpg"],
    options: [
      { label: "Grip points", choices: [ { name: "Left (as pictured)" }, { name: "Right" } ] }
    ]
  },

  {
    id: "custom-qr-sign", cat: "signs", featured: false,
    name: "Custom QR Code Sign with Your Logo (3D Printed)",
    blurb: "Turn foot traffic into customers. Your QR code, logo and business name are 3D printed right into a rigid multi-color plate, not a sticker or a print that peels or fades. Link it to your website, Instagram, Google reviews, payment page, menu or Wi-Fi. How it works: order, type your link, business name and colors in the box, then email your logo (PNG or SVG) to hello@primalprints3d.com. We send you a digital proof within 1-2 business days and print after you approve it. Every QR code is test-scanned before it ships. Static QR code: no subscription, never expires, no scan limit. Great for vendor and craft-show booths, salons and barbershops, food trucks, restaurants, open houses, contractors and gyms. Only send logos you own or have permission to use. For indoor use; keep out of long direct sun.",
    specs: ["Your QR code + logo + name", "Up to 3 colors", "4 mm rigid plate", "Proof before printing", "PLA"],
    price: 25.00, ship: 7,
    images: ["photos/custom-qr-sign-1.jpg", "photos/custom-qr-sign-2.jpg"],
    options: [
      { label: "Size", choices: [ { name: "Small - 5.5 x 7 in (counter)", price: 25.00 }, { name: "Medium - 9 x 11 in (table / front desk)", price: 35.00 }, { name: "Large - 10.5 x 13.5 in (booth / wall)", price: 45.00 } ] },
      { label: "Counter stand", choices: [ { name: "No stand" }, { name: "Add counter stand", add: 6.99 } ] }
    ],
    notes: true, notesRequired: true,
    notesHint: "Your QR link, business name and colors (then email your logo to hello@primalprints3d.com)"
  },

  /* ---------------- RANGE & AMMO ---------------- */
  {
    id: "cr2032-keychain", cat: "range",
    name: "CR2032 Battery Keychain with Carabiner",
    blurb: "Your red dot dies at the range, or your key fob quits in a parking lot, and the only spare CR2032 is buried in a range bag or sealed in a hard plastic blister pack. This keychain keeps 2 spare CR2032 batteries on your keys or bag, out of the package and ready to go. Press a battery in and it clicks into place; push your thumb through the hole in the back and it pops right out. Built-in spring fingers lock each battery in on its own. We threw it on the ground and the batteries didn't budge. Carabiner included. A great gift for shooters, police officers, military, first responders, hunters, moms and dads. Safety notice: Coin batteries can cause serious internal injury if swallowed. Keep batteries and this product away from children and pets. If you think a battery has been swallowed, get medical help immediately. This holder is for storing and carrying spare batteries only; it does not power or charge anything. Check it regularly and stop using it if it is cracked or damaged. Primal Prints is not responsible for lost or damaged batteries, or for injury or damage caused by misuse of this product.",
    specs: ["Holds 2 CR2032", "Carabiner included", "Batteries not included", "2.6 x 1.1 x 0.22 in", "ASA"],
    price: 5.99, ship: 7,
    images: ["photos/cr2032-keychain-1.jpg", "photos/cr2032-keychain-2.jpg", "photos/cr2032-keychain-3.jpg", "photos/cr2032-keychain-4.jpg", "photos/cr2032-keychain-5.jpg", "photos/cr2032-keychain-6.jpg"],
    options: [
      { label: "Pack", choices: [
        { name: "Single", price: 5.99 },
        { name: "2-Pack", price: 9.99 },
        { name: "3-Pack", price: 12.99 } ] }
    ]
  },
  {
    id: "target-stand-brackets", cat: "range",
    name: "Target Stand Brackets for 2x4 & 1x2 Furring Strip (Pair)",
    blurb: "Build your own target stand from cheap hardware-store lumber. These brackets slide onto a 2x4 base and hold a 1x2 furring strip upright. Add cardboard and a target and you're ready for the range. Made from ASA, not PLA: ASA is a tough outdoor plastic that's UV resistant and stays rigid up to about 200°F, so it won't warp in the Arizona sun or a hot truck. Small ridges inside the bracket grip the 2x4 tight, and we recommend screwing each bracket down for a solid stand. What you get: 2 brackets (enough for one stand). What you need (not included): one 18\" piece of 2x4 for each bracket, two 1x2 furring strips, cardboard and targets, and #8 x 1-1/4\" washer head or pan head wood screws, recommended (pocket-hole screws work great). Use the right screws: do NOT use flat head (cone-shaped) screws. The cone acts like a wedge and can split the plastic. The screw holes have a flat seat made for washer head or pan head screws. Please read before using screws: these brackets are plastic, and like any plastic part they WILL crack if the screws are overtightened. Push the bracket all the way onto the board first, drill a pilot hole, set your drill's clutch low or finish the last turn by hand, and tighten until snug, then stop. Fits standard 2x4 (1.5\" thick) and 1x2 furring strips (0.75\" x 1.5\").",
    specs: ["Pair (2 brackets)", "Fits 2x4 + 1x2 furring strip", "Wood & screws not included", "2.8 x 2.3 x 3.9 in each", "ASA"],
    price: 19.99, ship: 7,
    images: ["photos/target-stand-bracket-5.jpg", "photos/target-stand-bracket-6.jpg", "photos/target-stand-bracket-2.jpg", "photos/target-stand-bracket-1.jpg", "photos/target-stand-bracket-3.jpg", "photos/target-stand-bracket-4.jpg"]
  },
  {
    id: "ammo-can", cat: "range", featured: true,
    name: "5.56 Ammo Can Organizer System",
    blurb: "Snap trays and vertical inserts that stack and mix inside a steel 50 cal M2A1 can — up to 732 rounds. Each round clicks into place, so a tipped tray doesn't spill.",
    specs: ["M2A1 50 cal can", "Up to 732 rds", "Ammo not included"],
    price: 67.99, ship: 7,
    images: ["8a09bf/8756732253_gr1q", "15aa0a/8756732257_gz0n", "2b5330/8756732259_fyqj", "54198a/8644755854_419o"].map(img),
    options: [
      { label: "Configuration", choices: [
        { name: "Full Can Kit — 732 rds", price: 67.99 },
        { name: "4 Vert Plates — 572 rds", price: 50.99 },
        { name: "2 Vert Plates — 286 rds", price: 33.99 },
        { name: "1 Vert Plate — 143 rds", price: 22.99 },
        { name: "6 Snap Trays — 120 rds", price: 45.99 },
        { name: "4 Snap Trays — 80 rds", price: 33.99 },
        { name: "2 Snap Trays — 40 rds", price: 24.99 },
        { name: "Top Cap (spare)", price: 18.99 } ] }
    ]
  },
  {
    id: "223-can-set", cat: "range",
    name: ".223 / 5.56 Ammo Can Organizer — Full-Length Trays with T-Key",
    blurb: "Two full-length trays for one steel 50 cal M2A1 can, 285 rounds each and 570 in all, standing upright case-head down. A lock-down lid keeps every round seated even if the can tips, and the T-key lifts each tray straight out: drop it in, quarter turn, lift.",
    specs: ["M2A1 50 cal can", "570 rds", "T-key lift", "Lock-down lid", "ASA", "Ammo not included"],
    price: 79.99, ship: 7,
    images: ["photos/223-set-tray-in-can.jpg", "photos/223-set-loaded.jpg", "photos/223-set-included.jpg", "photos/223-set-tray.jpg", "photos/223-set-tray-2.jpg", "photos/223-set-tray-bottom.jpg", "photos/223-set-lid-top.jpg", "photos/223-set-lid-inside.jpg"]
  },
  {
    id: "30cal-556-set", cat: "range",
    name: "30 Cal Ammo Can Organizer — 5.56, .308 or .270 — Vertical + Snap Trays with T-Key",
    blurb: "Turns one steel 30 cal M19A1 can into a rifle ammo organizer. Pick your caliber: 5.56 / .223 (316 rounds), .308 Win (184 rounds) or .270 Win (142 rounds). Two vertical trays hold rounds standing upright, case-head down, and two lay-down snap trays on top click every round into its own cradle. The T-key lifts each vertical tray straight out: drop it in, quarter turn, lift.",
    specs: ["M19A1 30 cal can", "5.56, .308 or .270", "T-key lift", "Snap trays", "ASA", "Ammo not included"],
    price: 64.99, ship: 7,
    options: [
      { label: "Caliber", choices: [ { name: "5.56 / .223 (316 rds)" }, { name: ".308 Win (184 rds)" }, { name: ".270 Win (142 rds)", add: 5 } ] }
    ],
    images: ["photos/30cal-556-snap-tray-in-can.jpg", "photos/30cal-556-vertical-loaded.jpg", "photos/30cal-556-snap-tray.jpg", "photos/30cal-556-vertical-tray.jpg"]
  },
  {
    id: "9mm-can-set", cat: "range", featured: true,
    name: "9mm Ammo Can Organizer — Full Set with T-Key",
    blurb: "Everything for one steel 50 cal M2A1 can: 10 stacking trays, 2 top lids and a twist-lock T-key. Every 9mm round stands upright in its own pocket. Drop the key through the keyhole, quarter turn, and lift any layer straight out.",
    specs: ["M2A1 50 cal can", "1,190 rds", "T-key lift", "ASA", "Ammo not included"],
    price: 99.99, ship: 7,
    images: ["photos/9mm-tkey-in-stack.jpg", "photos/9mm-tray-empty.jpg", "photos/9mm-stack-in-can.jpg", "photos/9mm-tray-in-can.jpg", "photos/9mm-tray-loaded.jpg", "photos/9mm-tkey.jpg", "photos/9mm-lid.jpg"]
  },
  {
    id: "9mm-can-parts", cat: "range",
    name: "9mm Ammo Can Organizer — Trays, Lids & T-Key",
    blurb: "Single parts for the 9mm organizer, so you can start small, add a layer or replace a piece. One Tray A and one Tray B sit side by side to make a layer of 238 rounds. Lids cap the top layer, and one T-key lifts any layer out. Filling a whole can? The Full Set costs far less.",
    specs: ["M2A1 50 cal can", "119 rds per tray", "ASA", "Ammo not included"],
    price: 24.99, ship: 7,
    images: ["photos/9mm-tray-loaded.jpg", "photos/9mm-tray-empty.jpg", "photos/9mm-tkey.jpg", "photos/9mm-lid.jpg", "photos/9mm-tkey-in-stack.jpg"],
    options: [
      { label: "Part", choices: [
        { name: "Tray A — 119 rds", price: 24.99 },
        { name: "Tray B — 119 rds", price: 24.99 },
        { name: "Top Lid", price: 15.00 },
        { name: "T-Key", price: 15.00 } ] }
    ]
  },
  {
    id: "9mm-box", cat: "range",
    name: "9mm Ammo Box",
    blurb: "Rounds stand upright in tapered pockets that grip the case, so nothing rattles in a range bag. Pin hinge, full-length snap closure, custom colors.",
    specs: ["50 or 25 round", "Pin hinge", "Custom colors"],
    price: 19.99, ship: 7,
    images: ["c33352/8756740091_h8nz", "00f481/8708923544_gk1h", "754947/8756740093_hrbb", "5a1e06/8651144394_fr1g"].map(img),
    options: [
      { label: "Size", choices: [ { name: "50 Round", price: 19.99 }, { name: "25 Round", price: 14.99 } ] },
      { label: "Colors", choices: [
        { name: "All one color" },
        { name: "Custom lid color", add: 1, requiresNotes: true },
        { name: "Custom lid and base", add: 2, requiresNotes: true },
        { name: "Lid, base and text", add: 3, requiresNotes: true } ] }
    ],
    notes: true, notesHint: "Which colors? (e.g. black base, red lid)"
  },

  /* ---------------- POLICE & FIRST RESPONDER ---------------- */
  {
    id: "tbl-flag", cat: "duty", featured: true,
    name: "Light-Up Thin Blue Line Flag",
    blurb: "A glowing thin blue line flag for a desk, shelf or wall. A strong retirement or academy-graduation gift.",
    specs: ["LED", "Desk or wall"],
    price: 43.99, ship: 7,
    images: ["photos/flag-lit.jpg"].concat(["966528/8869116283_ww2w", "6f7680/8821308930_2s3z", "07974d/8821308932_gkin"].map(img))
  },
  {
    id: "shield-coin", cat: "duty", featured: true, featuredRank: 1,
    name: "Shield Challenge Coin Display (Custom Nameplate)",
    blurb: "A challenge coin display built like a real tactical shield: bolted clear viewport, raised nameplate and heavy edge trim. Choose POLICE, SHERIFF or your own text (DETENTION, CORRECTIONS, ARMY, NAVY, a last name, anything up to 12 letters). Stands on its kickstand or hangs on the wall. A strong academy graduation, promotion or retirement gift.",
    specs: ["9 or 12 coins", "Coins up to 1.75 in", "Desk or wall", "Custom nameplate"],
    price: 34.99, ship: 7,
    images: ["photos/shield_coins.jpg", "photos/shield_sheriff.jpg", "photos/shield_1.jpg", "photos/shield_2.jpg", "photos/shield_3.jpg", "photos/shield_4.jpg", "photos/shield_5.jpg", "photos/shield_6.jpg"],
    options: [
      { label: "Size", choices: [ { name: "Small - 9 coins (6.3 x 9.8 in)", price: 34.99 }, { name: "Large - 12 coins (6.9 x 11.6 in)", price: 40.99 } ] },
      { label: "Nameplate", choices: [ { name: "POLICE" }, { name: "SHERIFF" }, { name: "Custom text", requiresNotes: true } ] }
    ],
    notes: true, notesHint: "Custom nameplate text, up to 12 letters (e.g. DETENTION, ARMY, NAVY)"
  },
  {
    id: "shield-coin-xl", cat: "duty",
    name: "XL Shield Challenge Coin Display (16 Coins, Custom Nameplate)",
    blurb: "Our biggest shield: a challenge coin display built like a real tactical shield that holds 16 coins in 4 rows of 4. Bolted viewport, wide raised nameplate and heavy edge trim. Choose POLICE, SHERIFF or your own text (FBI, ATF, DETENTION, ARMY, NAVY, a last name, anything up to 12 letters). Stands on its kickstand or hangs on the wall. A strong academy graduation, promotion or retirement gift. Coins not included.",
    specs: ["Holds 16 coins", "Coins up to 1.75 in", "About 8.9 x 11.6 in", "Desk or wall", "Custom nameplate"],
    price: 49.99, ship: 7,
    images: ["photos/shield-xl_1.jpg", "photos/shield-xl_2.jpg", "photos/shield-xl_3.jpg", "photos/shield-xl_4.jpg", "photos/shield-xl_5.jpg", "photos/shield-xl_6.jpg", "photos/shield-xl_7.jpg", "photos/shield-xl_8.jpg", "photos/shield-xl_9.jpg"],
    options: [
      { label: "Nameplate", choices: [ { name: "POLICE" }, { name: "SHERIFF" }, { name: "Custom text", requiresNotes: true } ] }
    ],
    notes: true, notesHint: "Custom nameplate text, up to 12 letters (e.g. FBI, ATF, DETENTION, ARMY)"
  },
  {
    id: "vest-coin", cat: "duty",
    name: "Tactical Vest Challenge Coin Display (10 Coins, Custom Nameplate)",
    blurb: "A challenge coin desk display shaped like a police vest, with shoulder straps, side wraps, rows of webbing and a raised white-on-black nameplate with a color line under it in blue, red, green or black. Holds 10 coins on three shelves and leans back slightly so every coin faces you. Choose POLICE, SHERIFF or your own text (FBI, DETENTION, ARMY, NAVY, a last name, anything up to 12 letters). A strong academy graduation, promotion or retirement gift. Decorative display only, not body armor. Coins not included.",
    specs: ["Holds 10 coins", "Coins up to 2 in", "About 8.7 x 9.8 x 6.1 in", "Desk or shelf", "Custom nameplate", "Choice of line color"],
    price: 39.99, ship: 7,
    images: ["photos/vest_1.jpg", "photos/vest_2.jpg", "photos/vest_3.jpg"],
    options: [
      { label: "Nameplate", choices: [ { name: "POLICE" }, { name: "SHERIFF" }, { name: "Custom text", requiresNotes: true } ] },
      { label: "Line color", choices: [ { name: "Blue" }, { name: "Red" }, { name: "Green" }, { name: "Black (as pictured)" } ] }
    ],
    notes: true, notesHint: "Custom nameplate text, up to 12 letters (e.g. FBI, DETENTION, ARMY)"
  },
  {
    id: "shield-coin-11", cat: "duty",
    name: "Thin Line Challenge Coin Display Stand (11 Coins, Custom Name)",
    blurb: "A shield-shaped desk stand that holds 11 challenge coins on three shelves, with a thin line across the top and your name and badge or unit number on a raised nameplate. Pick the nameplate, lettering and thin line colors. Top row fits coins up to about 2 in and shaped coins; the middle and bottom rows fit standard coins up to 1.75 in only. Coins not included.",
    specs: ["Holds 11 coins", "Top row up to 2 in", "Lower rows up to 1.75 in", "Custom name"],
    price: 49.99, ship: 7,
    images: ["photos/coin-stand-11_1.jpg", "photos/coin-stand-11_2.jpg", "photos/coin-stand-11_3.jpg", "photos/coin-stand-11_4.jpg"],
    options: [
      { label: "Nameplate Color", choices: [ { name: "Black" }, { name: "Wood" } ] },
      { label: "Name Text Color", choices: ["Blue", "Red", "Gray", "Wood", "Green"].map((name) => ({ name })) },
      { label: "Thin Line Color", choices: ["Blue", "Red", "Gray", "Wood", "Green"].map((name) => ({ name })) }
    ],
    notes: true, notesRequired: true, notesLabel: "Nameplate text", notesHint: "Name and badge or unit number, up to 16 characters (e.g. Sgt. Smith #1234)"
  },
  {
    id: "halligan-coin", cat: "duty", featured: true, featuredRank: 2,
    name: "Halligan Bar Challenge Coin Display",
    blurb: "A challenge coin display built around the fire service's most iconic tool. A Halligan bar in red, gray or wood tone rides on two posts above angled coin slots, with a matching snap-in FIRE nameplate up front, or your own station, engine or ladder number. Small holds 5 coins in one row; Large holds 10 in two staggered rows so every coin shows. A strong academy graduation, promotion, retirement or station gift.",
    specs: ["5 or 10 coins", "Coins 1.5–2 in", "Snap-in nameplate"],
    price: 29.99, ship: 7,
    images: ["halligan_5.jpg", "halligan_1.jpg", "halligan_6.jpg", "halligan_2.jpg", "halligan_3.jpg", "halligan_4.jpg"],
    options: [
      { label: "Size", choices: [ { name: "Small - 5 coins (9.4 x 5.2 in)", price: 29.99 }, { name: "Large - 10 coins (10.3 x 6.4 in)", price: 36.99 } ] },
      { label: "Color", choices: [ { name: "Red" }, { name: "Gray" }, { name: "Wood Tone", adds: [5, 4] } ] },
      { label: "Nameplate", choices: [ { name: "FIRE" }, { name: "Custom text", add: 5, requiresNotes: true } ] }
    ],
    notes: true, notesOnlyIfNeeded: true, notesLabel: "Custom nameplate text", notesHint: "Up to 14 letters (e.g. ENGINE 7, LADDER 12, STATION 3)"
  },
  {
    id: "coin-rack", cat: "duty",
    name: "Personalized Challenge Coin Display",
    blurb: "Shows off 7 challenge coins on a thin blue line rack with your name across the front.",
    specs: ["Holds 7 coins", "Custom name"],
    price: 16.99, ship: 7,
    images: ["f5f127/8818935265_c9ih", "a1cd40/8771117912_iodh", "f5c8da/8818935271_mgjk"].map(img),
    notes: true, notesRequired: true, notesHint: "Name for the front plate"
  },
  {
    id: "bodycam-dock", cat: "duty",
    name: "Body Camera Dock — Axon Body 4 (Uses Your USB-C Cable)",
    blurb: "A desk stand only, with no charger or electronics inside. Push the USB-C cable you already use up through the base, drop the camera in, and it charges. Cable not included.",
    specs: ["Axon Body 4", "Stand only, no charger inside", "USB-C cable not included"],
    price: 24.99, ship: 7,
    images: ["103617/8717523664_gvap", "105c3c/8717523662_ab0l", "3c7c73/8765351331_a1s1", "b1be2b/8765351333_sfvh"].map(img).concat(["photos/bodycam-dock-green_1.jpg", "photos/bodycam-dock-green_2.jpg"]),
    options: [ { label: "Color", choices: [ { name: "Matte Black" }, { name: "OD Green" } ] } ]
  },
  {
    id: "narcan-visor", cat: "duty",
    name: "Naloxone Visor Holder",
    blurb: "Keeps a Narcan 4 mg nasal spray pack clipped to your sun visor, where you can grab it fast. Heat-resistant.",
    specs: ["Fits Narcan 4 mg", "Heat-resistant"],
    price: 16.99, ship: 7,
    images: ["f1d770/8852220139_t90u", "13f2d1/8852220157_gikl", "14d6e1/8852220133_scea", "1241fd/8804404218_nvos"].map(img),
    options: [ { label: "Size", choices: [ { name: "Single (holds 1)", price: 16.99 }, { name: "Double (holds 2)", price: 22.99 } ] } ]
  },
  {
    id: "tbl-switch-plate", cat: "duty",
    name: "Thin Blue Line Light Switch Cover",
    blurb: "Show your support every time you hit the lights. The flag is printed right into the plate in black, white and blue, so the colors are part of the plastic and won't peel, fade or scratch off like a sticker. Fits standard single-gang switches and outlets and installs in a minute with the screws from your old plate. Snug the screws by hand; overtightening can crack the plate. Decorative cover, not UL listed.",
    specs: ["Standard 2.75 x 4.5 in", "Rocker, toggle or outlet", "Uses your existing screws", "PETG"],
    price: 16.99, ship: 7,
    images: ["photos/tbl-switch_3.jpg", "photos/tbl-switch_1.jpg", "photos/tbl-switch_2.jpg", "photos/tbl-switch_4.jpg"],
    options: [
      { label: "Plate type", choices: [ { name: "Rocker / Decora switch (as pictured)" }, { name: "Toggle switch" }, { name: "Outlet" } ] }
    ]
  },
  {
    id: "card-holder", cat: "desk",
    name: "Tactical Pistol Business Card Holder",
    blurb: "The pistol sits inverted on its stand and cards feed up through a slot in the frame. Add a name or badge number on the base.",
    specs: ["6 or 8 in", "Custom name"],
    price: 20.99, ship: 7,
    images: ["ec6d8b/8650364252_q8u9", "8ef965/8549941773_to5f", "3c013f/8502069528_8agw", "83214e/8502069526_2f8j"].map(img),
    options: [ { label: "Size", choices: [ { name: "Large (about 8 in)", price: 20.99 }, { name: "Small (about 6 in)", price: 11.99 } ] } ],
    notes: true, notesHint: "Name or badge number (optional)"
  },

  /* ---------------- CHRISTMAS & GIFTS ---------------- */
  {
    id: "tbl-tree", cat: "christmas",
    name: "Thin Blue Line Spiral Christmas Tree",
    blurb: "A tabletop spiral tree in black with a thin blue line, with ornaments included.",
    specs: ["Tabletop", "Ornaments included"],
    price: 38.99, ship: 7,
    images: ["d5a98a/8792599377_2cc3", "a1371f/8744771928_rb2t", "e0893e/8744771930_4y0w", "922993/8792599379_c0u4"].map(img),
    options: [ { label: "Ornaments", choices: [ { name: "16 ornaments", price: 38.99 }, { name: "32 ornaments (full)", price: 47.99 } ] } ]
  },
  {
    id: "tbl-tree-name", cat: "christmas",
    name: "Personalized Thin Blue Line Mantel Tree",
    blurb: "A slat tree for the mantel with an optional custom-engraved base — a strong retirement gift.",
    specs: ["Mantel decor", "Engraved base option"],
    price: 43.99, ship: 7,
    images: ["e9079e/8783706909_552v", "94c289/8735879398_a2ih", "e138f0/8783706879_ewrc", "748938/8735879402_qrla"].map(img),
    options: [ { label: "Base", choices: [ { name: "No engraving", price: 43.99 }, { name: "Custom engraved base", price: 55.99, requiresNotes: true } ] } ],
    notes: true, notesHint: "Engraving text (if you chose the engraved base)"
  },
  {
    id: "gift-card-can", cat: "christmas",
    name: "Mini Ammo Can Gift Card Holder",
    blurb: "A mini ammo can that holds a gift card or cash, with a holiday saying on the front. Great stocking stuffer.",
    specs: ["Holds a gift card", "7 sayings"],
    price: 11.99, ship: 7,
    images: ["73a42c/8768811687_qtf8", "54c21d/8768811691_g6h0", "af608b/8768811697_sd4b", "9ff7a0/8768811689_2v7u"].map(img),
    options: [
      { label: "Number of cans", choices: [
        { name: "1 can", price: 11.99 }, { name: "2 cans", price: 22.99 }, { name: "3 cans", price: 32.99 },
        { name: "4 cans", price: 42.99 }, { name: "5 cans", price: 51.99 }, { name: "6 cans", price: 59.99 } ] },
      { label: "Saying", choices: ["Merry Christmas", "Happy Holidays", "Season's Greetings", "Ho Ho Ho", "Naughty or Nice?", "Happy New Year", "Mix & Match (list in notes)"].map(n => ({ name: n, requiresNotes: /Mix/.test(n) })) }
    ],
    notes: true, notesHint: "Mixing sayings? List them here."
  },

  /* ---------------- COASTERS & DESK ---------------- */
  {
    id: "edc-valet-tray", cat: "desk", featured: true, featuredRank: 0,
    name: "Personalized EDC Valet Tray with Charging Phone Stand",
    blurb: "Keeps your phone, wallet, keys, watch, knife and flashlight in one place on the nightstand or desk, and charges your phone while it sits. Your cable runs under the tray and comes up through the floor of the stand, so the phone sits right on its plug. Fits large phones in most cases, including rugged cases. Wide flashlight / knife channel, big wallet and watch pockets that run back past the stand, and a small pocket for pens or change. Snap-in flag (Thin Blue Line or American red, white & blue) and custom name plate, no glue. Charging cable not included.",
    specs: ["Charging phone stand", "Snap-in TBL flag + name plate", "8.5 x 6.7 x 2.9 in", "PETG"],
    price: 34.99, ship: 7,
    images: ["edc-tray_1.jpg", "edc-tray_2.jpg", "edc-tray_3.jpg"],
    options: [
      { label: "Name text color", choices: [ { name: "Blue (on black plate)" }, { name: "Red (on black plate)" }, { name: "Gray (on black plate)" }, { name: "Black (on gray plate)" } ] }
    ],
    notes: true, notesRequired: true,
    notesHint: "Name and/or badge # for the name plate, up to 20 characters (e.g. J. SMITH #12345)"
  },
  {
    id: "edc-valet-tray-xl", cat: "desk",
    name: "Personalized EDC Valet Tray XL with Charging Phone Stand + Sunglasses Stand",
    blurb: "Everything the original tray does, plus a built-in sunglasses stand. Your phone charges in the stand: the cable runs under the tray and comes up through the floor, so the phone sits right on its plug, and it fits large phones in most cases, including rugged cases. The glasses post in the back corner holds sunglasses two ways: balance them on the nose, or hang them by the arms in the back nook, with a lip that keeps them from sliding out. Fits Ray-Ban and Oakley style frames. Wider flashlight / knife channel, big wallet and watch pockets, and a pocket for pens or change. Snap-in flag (Thin Blue Line or American red, white & blue) and custom name plate, no glue. Charging cable not included.",
    specs: ["Charging phone stand", "Sunglasses stand", "Snap-in TBL or US flag + name plate", "9.9 x 6.7 x 3.5 in", "PETG"],
    price: 44.99, ship: 7,
    images: ["edc-tray-xl_4.jpg", "edc-tray-xl_5.jpg", "edc-tray-xl_6.jpg", "edc-tray-xl_7.jpg", "edc-tray-xl_8.jpg", "edc-tray-xl_1.jpg", "edc-tray-xl_2.jpg", "edc-tray-xl_3.jpg"],
    options: [
      { label: "Flag", choices: [ { name: "Thin Blue Line" }, { name: "American (red, white & blue)" } ] },
      { label: "Name text color", choices: [ { name: "Blue (on black plate)" }, { name: "Red (on black plate)" }, { name: "Gray (on black plate)" }, { name: "Black (on gray plate)" } ] }
    ],
    notes: true, notesRequired: true,
    notesHint: "Name and/or badge # for the name plate, up to 20 characters (e.g. J. SMITH #12345)"
  },
  {
    id: "ipsc-coasters", cat: "desk",
    name: "IPSC Target Coaster Set",
    blurb: "Four silhouette coasters with A, C and D zones in a target-shaped caddy with your name on the plate. PETG, cork backed.",
    specs: ["PETG", "Cork backed", "Custom name"],
    price: 27.99, ship: 7,
    images: ["8919ad/8756722973_mqt1", "19c5f4/8756722971_5web", "023bc8/8756722975_75ln", "2a4267/8708906496_6vzl"].map(img),
    options: [
      { label: "Set", choices: [ { name: "Caddy + 4 coasters", price: 27.99 }, { name: "Caddy only", price: 18.99 } ] },
      { label: "Caddy color", choices: COASTER_COLORS() },
      { label: "Target color", choices: COASTER_COLORS() },
      { label: "Outline color", choices: COASTER_COLORS() }
    ],
    notes: true, notesRequired: true, notesHint: "Name for the plate (2 lines max)"
  },
  {
    id: "ammo-coasters", cat: "desk",
    name: "Ammo Can Coaster Set",
    blurb: "Coasters that live in their own .30 cal-style ammo can with a custom plaque. Red dot reticle or bullseye designs, cork backed.",
    specs: ["PETG", "Cork backed", "Custom plaque"],
    price: 24.99, ship: 7,
    images: ["cf2f6a/8650359806_1v6t", "9b660e/8650359804_jltn", "ef16ef/8698187301_9act", "aacc9d/8650359808_etpz"].map(img),
    options: [
      { label: "Set", choices: [ { name: "Can + 4 coasters", price: 24.99 }, { name: "Can only", price: 16.99 } ] },
      { label: "Main color", choices: COASTER_COLORS() },
      { label: "Font / outline color", choices: COASTER_COLORS() },
      { label: "Plate background", choices: COASTER_COLORS() }
    ],
    notes: true, notesRequired: true, notesHint: "Plaque text + reticle or bullseye"
  },
  {
    id: "tbl-coasters", cat: "desk",
    name: "Thin Blue Line Coaster Set",
    blurb: "Four thin blue line flag coasters in a round caddy with a custom two-line name plate: name, rank, badge number or department. PETG, cork backed.",
    specs: ["PETG", "Cork backed", "2-line name plate"],
    price: 24.99, ship: 7,
    images: ["photos/tbl-coasters-1.jpg", "photos/tbl-coasters-2.jpg", "photos/tbl-coasters-3.jpg", "photos/tbl-coasters-4.jpg"],
    notes: true, notesRequired: true, notesHint: "Name plate text, 2 lines (e.g. Ofc. J. Smith / Badge 1234)"
  },
  {
    id: "subdued-coasters", cat: "desk",
    name: "Subdued American Flag Coaster Set",
    blurb: "Four tan subdued American flag coasters in a round caddy with a custom two-line name plate, like SGT. J. SMITH / U.S. ARMY or THE MARTINEZ FAMILY / EST. 2026. PETG, cork backed.",
    specs: ["4 tan coasters", "Cork backed", "2-line name plate", "PETG"],
    price: 30.00, ship: 7,
    images: ["photos/mancave_coasters.jpg", "photos/mancave_coaster.jpg"],
    texts: [
      { label: "Name plate line 1", short: "Line 1", hint: "e.g. SGT. J. SMITH (up to 18)", max: 18 },
      { label: "Name plate line 2", short: "Line 2", hint: "e.g. U.S. ARMY (up to 18)", max: 18 }
    ]
  },
  {
    id: "name-coasters", cat: "desk",
    name: "Personalized Coaster Holder",
    blurb: "A round coaster caddy with a two-line name plate — name, rank, badge number or unit. Reticle, bullseye or thin blue line coasters.",
    specs: ["PETG", "Cork backed", "2-line name plate"],
    price: 24.99, ship: 7,
    images: ["851f1e/8756696427_ffow", "0e8b9a/8756692973_912y", "5a5ef4/8756692971_hm2f", "8aab7a/8756692981_3kx0"].map(img),
    options: [
      { label: "Set", choices: [ { name: "Caddy + 4 coasters", price: 24.99 }, { name: "Caddy only", price: 16.99 } ] },
      { label: "Main color", choices: COASTER_COLORS() },
      { label: "Font / outline color", choices: COASTER_COLORS() }
    ],
    notes: true, notesRequired: true, notesHint: "Name plate text + coaster design"
  },

  /* ---------------- HOME & HEALTH ---------------- */
  {
    id: "syringe-stand", cat: "home",
    name: "7-Day Syringe Holder Stand",
    blurb: "Holds 28 syringes upright by day of the week, plus 4 vials, so you can see at a glance what's been taken.",
    specs: ["Mon–Sun", "28 syringes + 4 vials"],
    price: 26.99, ship: 7,
    images: ["4cf781/8816584340_svyw", "80fd60/8864398035_299k", "418e9e/8864398025_l84c", "5ddf6c/8816584344_a09y"].map(img)
  },
  {
    id: "syringe-organizer", cat: "home",
    name: "Weekly Syringe & Vial Organizer",
    blurb: "A fridge organizer with Mon–Sun columns for 28 syringes plus 6 vial wells.",
    specs: ["Mon–Sun labels", "28 syringes + 6 vials", "PETG"],
    price: 32.99, ship: 7,
    images: ["e0354d/8863572841_5wfi", "2375ae/8863572843_gdiw", "94cfc1/8863572845_nmxp"].map(img)
  },
  {
    id: "fridge-insert", cat: "home",
    name: "Fridge Door Syringe & Vial Insert",
    blurb: "A weekly Mon–Sun insert that fits a fridge door shelf, holding 28 syringes and 6 vials.",
    specs: ["Fridge door", "28 syringes + 6 vials", "PETG"],
    price: 27.99, ship: 7,
    images: ["7f5e9c/8880797631_pdrf", "ca26d4/8880797629_6wdl", "290632/8880797609_8vis", "607907/8832996814_5dbw"].map(img)
  }
];

/* =====================================================================
   FROM THE BENCH — new ideas, prototypes and things coming soon.
   status: "Prototype", "Testing", "Coming soon" (anything you like)
   ===================================================================== */
const IDEAS = [];

/* =====================================================================
   SECONDS BIN — prints with cosmetic flaws that still work 100%.
   One of each. When one sells, delete its block (or set sold: true).
   Each item:
     id      unique, start with "sec-"
     name    what it is
     flaw    what's wrong with it, in plain words (shown to the buyer)
     was     normal price (shown crossed out)
     price   seconds price
     images  ["photos/seconds/your-photo.jpg", ...] — show the flaw!
     options (optional) same as above, if the buyer still picks anything
     sold    true = shows as SOLD and can't be added to the cart
   Example:
   {
     id: "sec-tile-1", name: "Magnetic MOLLE Tile (Gray)",
     flaw: "Layer lines on one corner and a small scuff on the back. Magnets and fit are perfect.",
     was: 36.99, price: 24.99,
     images: ["photos/seconds/tile-1.jpg", "photos/seconds/tile-1-flaw.jpg"]
   },
   ===================================================================== */
const SECONDS = [
];

/* seconds are sold through the same cart, one of each */
SECONDS.forEach(s => PRODUCTS.push(Object.assign({
  cat: "seconds", second: true, max: 1, ship: 7, specs: ["Cosmetic flaw", "Fully functional", "Only 1"],
  blurb: "A cosmetic second: it looks a little off but works exactly like a new one."
}, s)));

/* Halligan coin display: hold the 15% sale price through Dec 2 (matches Etsy) */
(function () {
  const t = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Phoenix" }).format(new Date());
  const p = PRODUCTS.find((x) => x.id === "halligan-coin");
  if (p && t >= "2026-11-21" && t <= "2026-12-02") p.price = 33.99;
})();

/* Shipping box per product, for live USPS rates (weights and sizes from the Etsy listings).
   oz = packed weight in ounces, l/w/h = box inches. "ship" above is only the fallback if rates are down. */
(function () {
  const PKG = {
    "bundle-retirement":     { oz: 38, l: 12, w: 10, h: 5 },
    "bundle-shield-set":     { oz: 26, l: 13, w: 12, h: 4 },
    "bundle-mancave":        { oz: 36, l: 12, w: 10, h: 4 },
    "bundle-desk":           { oz: 40, l: 12, w: 10, h: 5 },   // estimate: valet tray + coasters + coin rack
    "safe-set":              { oz: 56, l: 12, w: 10, h: 4 },
    "safe-starter":          { oz: 20, l: 10, w: 9,  h: 4 },   // estimate: tile + 2 holders
    "safe-tile":             { oz: 12, l: 10, w: 9,  h: 3 },
    "safe-holders":          { oz: 8,  l: 8,  w: 5,  h: 3 },   // estimate: holders without the tile
    "ar-6pack":              { oz: 18, l: 10, w: 6,  h: 5 },   // estimate: ~12 oz part + clips, plus box
    "upper-mount":           { oz: 14, l: 8,  w: 6,  h: 3 },   // 4 magnets ~5.1 oz + PETG ~3.2 oz + screws, plus 5 oz packing
    "wall-pistol-holder":    { oz: 12, l: 9,  w: 6,  h: 4 },   // estimate
    "cr2032-keychain":       { oz: 6,  l: 3,  w: 2,  h: 1 },
    "target-stand-brackets": { oz: 16, l: 6,  w: 4,  h: 4 },
    "custom-qr-sign":        { oz: 24, l: 15, w: 12, h: 3 },   // sized for the large plate + stand
    "ammo-can":              { oz: 52, l: 12, w: 8,  h: 6 },
    "223-can-set":           { oz: 32, l: 12, w: 6,  h: 7 },
    "30cal-556-set":         { oz: 32, l: 12, w: 6,  h: 8 },
    "9mm-can-set":           { oz: 56, l: 12, w: 8,  h: 6 },
    "9mm-can-parts":         { oz: 15, l: 7,  w: 7,  h: 3 },
    "9mm-box":               { oz: 7,  l: 6,  w: 4,  h: 2 },
    "tbl-flag":              { oz: 15, l: 10.5, w: 6.5, h: 2.5 },
    "shield-coin":           { oz: 16, l: 11, w: 8,  h: 3 },
    "shield-coin-xl":        { oz: 24, l: 14, w: 10, h: 3 },
    "vest-coin":             { oz: 24, l: 12, w: 12, h: 8 },
    "shield-coin-11":        { oz: 19, l: 12, w: 10, h: 4 },
    "halligan-coin":         { oz: 21, l: 13, w: 6,  h: 8 },
    "coin-rack":             { oz: 6,  l: 9,  w: 3,  h: 2 },
    "bodycam-dock":          { oz: 10, l: 6,  w: 5,  h: 5 },
    "narcan-visor":          { oz: 5,  l: 7,  w: 4,  h: 3 },
    "tbl-switch-plate":      { oz: 6,  l: 6,  w: 4,  h: 1 },
    "card-holder":           { oz: 10.5, l: 11, w: 6, h: 6 },
    "tbl-tree":              { oz: 24, l: 10, w: 10, h: 8 },
    "tbl-tree-name":         { oz: 18, l: 10, w: 5,  h: 4 },
    "gift-card-can":         { oz: 8,  l: 5,  w: 3,  h: 4 },
    "edc-valet-tray":        { oz: 16, l: 10, w: 8,  h: 4 },   // estimate (Etsy uses fixed shipping)
    "edc-valet-tray-xl":     { oz: 24, l: 12, w: 9,  h: 4 },   // estimate (Etsy uses fixed shipping)
    "ipsc-coasters":         { oz: 16, l: 6,  w: 6,  h: 4 },
    "ammo-coasters":         { oz: 16, l: 6,  w: 6,  h: 4 },
    "tbl-coasters":          { oz: 16, l: 6,  w: 6,  h: 4 },
    "subdued-coasters":      { oz: 16, l: 6,  w: 6,  h: 4 },   // same box as the other coaster sets
    "name-coasters":         { oz: 16, l: 6,  w: 6,  h: 4 },
    "syringe-stand":         { oz: 14, l: 8,  w: 3,  h: 2 },
    "syringe-organizer":     { oz: 28, l: 10, w: 5,  h: 4 },
    "fridge-insert":         { oz: 8,  l: 8,  w: 4,  h: 3 }
  };
  PRODUCTS.forEach((p) => { if (PKG[p.id]) p.pkg = PKG[p.id]; });
})();

/* Etsy listing for each product (international buyers order there) */
(function () {
  const ETSY = {
    "bundle-retirement": "4629215070",
    "bundle-shield-set": "4633186920",
    "bundle-mancave": "4633200520",
    "safe-set": "4600524482",
    "safe-starter": "4646532239",
    "safe-tile": "4615283000",
    "safe-holders": "4615283000",
    "cr2032-keychain": "4629909521",
    "target-stand-brackets": "4630841188",
    "custom-qr-sign": "4647500763",
    "ammo-can": "4591281149",
    "223-can-set": "4641907924",
    "9mm-can-set": "4617333749",
    "9mm-can-parts": "4617335721",
    "9mm-box": "4592086667",
    "tbl-flag": "4612804280",
    "shield-coin": "4617384551",
    "shield-coin-11": "4635706586",
    "halligan-coin": "4620656453",
    "coin-rack": "4606621583",
    "bodycam-dock": "4600268026",
    "narcan-visor": "4610699249",
    "tbl-switch-plate": "4622250734",
    "card-holder": "4572398753",
    "tbl-tree": "4603462307",
    "tbl-tree-name": "4601869823",
    "gift-card-can": "4596937388",
    "edc-valet-tray": "4624880741",
    "edc-valet-tray-xl": "4625187553",
    "ipsc-coasters": "4590410110",
    "ammo-coasters": "4590386871",
    "tbl-coasters": "4622858499",
    "name-coasters": "4590216800",
    "syringe-stand": "4611954835",
    "syringe-organizer": "4611728296",
    "fridge-insert": "4614213858"
  };
  PRODUCTS.forEach((p) => { if (ETSY[p.id]) p.etsy = "https://www.etsy.com/listing/" + ETSY[p.id]; });
})();
