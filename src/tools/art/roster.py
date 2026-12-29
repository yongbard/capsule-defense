# 누구를 어떤 모습으로 그릴지. build.py 가 읽는다
STYLE = ("Semi-realistic cinematic fantasy character render, modern AAA Korean MMORPG quality, beautiful refined attractive face, realistic hair, skin, "
         "leather and engraved metal materials, intricate tasteful costume, dramatic rim lighting. Full body visible from head to toe, centered, "
         "battle-ready pose, three-quarter view facing right. Plain flat solid light gray background, no floor shadow, no text.")
MOB = ("Semi-realistic cinematic dark fantasy monster render, modern AAA game quality, highly detailed realistic textures, dramatic rim lighting. "
       "Full body visible, centered, side three-quarter view walking to the right. Plain flat solid light gray background, no floor shadow, no text.")
UNITS = {
    "b0": "An adult woman novice archer with a brown ponytail, simple leather tunic and green scarf, holding a plain wooden bow",
    "c0": "An adult male militia gunner with short brown hair, linen shirt and leather apron, holding a small iron hand cannon",
    "m0": "An adult woman apprentice mage with short dark hair, plain grey-violet hooded robe, holding a wooden wand with a faint violet spark",
    "b1": "A handsome male forest ranger in a hooded moss-green cloak and studded leather armor, holding a yew longbow",
    "c1": "A confident adult woman artillery soldier with a red braid, polished steel breastplate, holding a heavy bronze hand cannon",
    "m1": "An adult woman herbal witch with wavy dark green hair, embroidered forest-green robe, glowing emerald potion vials on her belt, holding a gnarled staff",
    "b2": "An adult woman falconer archer with short black hair, teal and brown feathered leather coat, a hawk perched on her shoulder, holding a recurve bow",
    "c2": "A rugged dwarf bombardier with a big red braided beard, soot-stained iron armor, holding a wide-barreled bomb launcher",
    "m2": "An elegant adult woman frost sorceress with pale blue hair, sapphire robe with ice crystals, holding a crystal staff",
    "b3": "A graceful adult elven woman archer with long silver hair, ornate white and silver light armor with long skirt panels, holding a glowing moonlight longbow",
    "c3": "A handsome dark-haired male artillery knight in black and crimson plate armor, holding a massive ornate hand cannon with glowing embers",
    "m3": "A mysterious adult woman moon priestess with long straight black hair, layered white and deep purple Korean hanbok inspired robes, floating glowing paper talismans, holding a ritual bell staff",
    "b4": "A radiant adult woman star ranger with golden blonde hair, midnight blue and gold armor with a star-embroidered cape, holding a golden longbow wreathed in starlight",
    "c4": "A fierce adult woman dragon gunner with crimson hair, red dragon-scale armor with golden trim, holding a dragon-head shaped cannon breathing fire",
    "m4": "A majestic blizzard queen, adult woman with white hair and an ice crown, flowing white and ice-blue fur-trimmed gown, a snowstorm swirling around her raised staff",
    "b5": "A noble handsome male paladin with short silver-blond hair, brilliant silver and white holy plate armor with blue cape, holding a huge ornate silver crossbow glowing with holy light",
    "c5": "A knight piloting a towering brass and steel magitek exosuit armor with glowing orange core and an enormous arm cannon",
    "m5": "A wise handsome male astrologer sage with long white hair, deep teal robes with golden constellations, orbiting glass planets, holding an astrolabe staff",
    "b6": "The goddess of the moon hunt, adult woman with flowing indigo hair, black and silver celestial armor with long veil, a huge crescent moon halo behind her, holding a giant crescent bow of moonlight",
    "c6": "The volcano overlord, a colossal armored king with molten lava glowing through black obsidian plate armor, a flaming crown, one arm transformed into a gigantic volcanic cannon",
    "m6": "The witch of time, adult woman with long rose-gold hair, black and gold baroque gown, giant glowing golden clockwork rings behind her, holding a clock-hand scepter",
    "b7": "A divine six-winged seraph archer with glowing white-gold armor, radiant wings of light, golden halo, holding an immense bow made of pure light",
    "c7": "A cosmic dragon knight in star-filled black and turquoise armor with nebula energy flowing inside, dragon wings of galaxies, wielding a colossal celestial cannon with a black hole core",
    "m7": "The goddess of dreams, adult woman with long flowing pearlescent hair, ethereal turquoise and gold gown, butterfly wings of light, floating dream orbs, serene divine expression",
    "king": "A young adult male commoner king with messy brown hair, patched peasant clothes under a worn royal red cape and a simple golden crown, holding a sturdy hunting bow",
    "clown": "A mysterious elegant harlequin jester, adult, half white and half black mask, red and gold diamond-pattern costume, glowing playing cards orbiting, holding a jester scepter",
    "god": "A fallen forgotten god, handsome man with long dark hair, cracked golden-black divine armor, broken black feathered wings, purple flames, holding a shattered divine cannon",
    "monk": "A calm male warrior monk with shaved head, saffron and brown robes, large prayer beads, glowing golden energy bow of light in his hands",
    "piggy": "A majestic small golden dragon with jewel-encrusted scales sitting on a pile of gold coins, breathing golden fire",
    "robot": "An ancient broken stone and bronze golem overgrown with moss, one glowing cyan eye, cracked chest core sparking, one arm a cannon",
    "shadow": "A shadow enchantress, adult woman with short black hair and glowing violet eyes, black silk hooded cloak dissolving into smoke, conjuring dark violet magic",
    "cuckoo": "The bell keeper, an elderly dignified man in a long dark coat with brass clock gears, holding a tall staff topped with a great glowing bronze bell and clock face",
}
MOBS = {
    "grunt": "An undead skeleton soldier in rusty broken armor holding a chipped sword, glowing blue eyes",
    "swarm": "A sinister giant vampire bat hovering in mid-air, both leathery wings fully spread upward, small furry body with legs tucked under, not standing, glowing red eyes",
    "runner": "A snarling hellhound running, charred black fur with glowing ember cracks",
    "armor": "A hulking undead heavy knight in thick dark iron full plate armor carrying a huge tower shield",
    "healer": "A sinister plague priest in tattered green robes with a bird mask, swinging a glowing green censer",
    "split": "A large translucent toxic green slime monster with bones floating inside, glossy realistic gel",
    "bit": "A simple dome-shaped blob of translucent toxic green slime jelly with two glowing eyes, no arms, no legs, no human shape, glossy wet realistic gel puddle creature",
    "treasure": "A sneaky goblin thief running with a huge sack overflowing with shining gold coins",
    "elite": "A massive muscular ogre brute with tusks, iron shoulder armor, dragging a giant spiked club",
}
BOSSES = [
    "A terrifying skeleton overlord king with a jagged crown, tattered royal purple cape, glowing blue soul fire, giant sword",
    "A colossal black iron knight commander with a horned helmet, red glowing visor, massive tower shield and flail",
    "A gigantic monstrous black widow spider with eight long armored legs, spiked crown-like carapace, many glowing green eyes and dripping venom fangs, purely arachnid, no human parts",
    "A towering spectral wraith of torn dimensions, hooded cloak of blue-white ghost flame, long scythe, body fading into rifts",
    "A titanic abyssal golem of black obsidian and glowing purple crystals, huge fists",
    "A sinister nightmare sorceress witch in a dark feathered gown with an owl mask, purple sleep mist, long claws",
    "A gigantic two-headed hydra dragon, one head breathing fire and the other breathing frost, scaled body",
    "An ancient colossal armored drake covered in overlapping rusted iron plates and spikes, glowing orange eyes",
    "A corrupted fallen emperor in cracked golden armor with dark tentacle corruption, broken halo, huge black greatsword",
    "The demon lord of eternal night, colossal horned demon king with black and crimson armor, huge dark wings, starry void cape, burning red eyes",
]
RELICS = {
    "even": "a double-faced ancient silver coin", "mirror": "a cracked ornate magic mirror shard", "loner": "a lonely thorned golden crown", "rebel": "a torn red rebel flag on a pitchfork",
    "note": "a worn leather notebook with burnt pages", "contract": "a black demonic contract scroll with a red wax seal", "heat": "a red-hot glowing cannon barrel", "string": "a taut glowing bowstring on a spool of silver thread",
    "prism": "a crystal prism splitting rainbow light", "bank": "an old ledger book with gold coins", "spring": "a rusty clockwork gear", "lens": "a hawk eye amulet with golden iris",
    "tack": "a steel bear trap with spikes", "crowd": "a besieged miniature castle tower on fire", "clean": "a peaceful glowing white lantern", "dice": "a pair of carved bone dice with glowing pips",
    "sale": "a pawnshop brass balance scale with coins", "trio": "a badge with three crossed swords", "glass": "a triangular pendant with red, blue and green gems", "mono": "a single burning candle in an iron ring with an oath ribbon",
    "sand": "a large ornate golden hourglass", "battery": "a glowing blue mana crystal in a metal cage", "glue": "a jar of sticky amber tar", "jar": "a glass jar full of glowing stardust",
    "black": "a black cat statuette with yellow gem eyes", "white": "a white cat statuette with blue gem eyes", "trophy": "a mounted demon skull trophy with horns", "scrap": "a dark cloth sack leaking blue souls",
    "candle": "a last melting candle with a bright golden flame", "blade": "a transparent glass dagger",
}
ICON = "Fantasy RPG inventory item icon, single object centered, realistic highly detailed render, dramatic lighting, dark indigo smoky background, no text."
KEEP = "Exactly the same character with identical face, hair, outfit, colors, art style, same size and same position in frame, same plain light gray background. "
POSE = {
    "b": KEEP + "Now in the instant of releasing a shot: leaning forward, bow arm fully extended to the right, a glowing arrow of light bursting forward from the bow.",
    "c": KEEP + "Now firing the cannon weapon to the right: bracing against recoil, bright fiery muzzle flash bursting from the barrel.",
    "m": KEEP + "Now casting a powerful spell to the right: weapon arm thrust forward, bright magic energy bursting from it, hair and clothes blown by the wind.",
}
POSE_KIND = {"king": "b", "clown": "m", "god": "c", "monk": "b", "piggy": "c", "robot": "c", "shadow": "m", "cuckoo": "m"}
WALK = KEEP.replace("character", "monster") + "Now in the opposite phase of its walk cycle: the other leg stepping forward, arms swung the other way, body slightly lower."
WALKS = {"swarm": KEEP.replace("character", "monster") + "Now the wings are swept fully downward in mid flap.",
         "bit": KEEP.replace("character", "monster") + "Now squashed flat and wide in mid hop."}
# 구역 배경: 바닥 재질, 길 재질, 놓을 물건을 따로 뽑아 build.py 가 정확한 자리에 합친다 (통째로 뽑으면 길 자리가 안 맞았다)
TEX = "Seamless ground texture filling the whole image edge to edge, photographed straight from above, top-down orthographic, flat, even soft lighting, realistic highly detailed AAA game texture, {}. No objects, no characters, no border, no text."
PROP = "Single realistic game prop, {}, seen from a high three-quarter angle, highly detailed, dramatic rim light, centered, whole object visible, plain flat light gray background, no floor shadow, no text."
MAPS = {
    "gate": ("large worn blue-grey castle stone slabs with thin mossy gaps", "warm brown worn cobblestones", "a stone brazier with a burning warm fire"),
    "mine": ("packed dark earth and flat rock mine floor with small pebbles", "sandy ochre gravel path with wheel ruts", "a cluster of large glowing amber and purple ore crystals on rock"),
    "hive": ("slate purple cave rock floor with fine cracks", "pale bone colored rocky cave path", "a tall sharp cave stalagmite cluster with small red glowing mushrooms"),
    "fog": ("old mossy green stone slabs in a swamp, damp", "muddy wooden plank walkway boards", "a gnarled dead swamp tree stump with green ghost flames"),
    "casino": ("ornate dark crimson and gold patterned floor tiles", "warm sandstone brick paving", "a stack of wooden barrels with a glowing red paper lantern and scattered gold coins"),
    "tower": ("dark violet-grey marble tiles with thin faint violet magic inlay lines", "pale lavender-grey stone paving", "a gothic gargoyle statue holding a violet flame"),
    "store": ("old grey-green cemetery stone slabs with sparse dry grass in gaps", "pale grey fine gravel path", "a weathered gothic tombstone with lit blue candles"),
    "ice": ("frozen blue-grey stone slabs with thin frost and ice", "snow covered cobblestones with footprints", "a tall cluster of glowing blue ice crystals in snow"),
    "mirror": ("polished dark teal marble floor with subtle water-like reflections", "white marble paving with silver inlay", "a silver ornate standing mirror shard surrounded by white glowing lilies"),
}
FX = {"fire": "A single realistic fiery explosion burst with sparks", "arcane": "A single swirling white magical energy burst with glowing particles, white and pale grey only",
      "light": "A single sharp white star-shaped light impact flash with fine streaks, white only", "smoke": "A single wispy ghostly pale smoke puff, white and grey only"}
FXS = ", centered, isolated on a pure solid black background, game visual effect sprite, no text"
TITLE = ("Epic cinematic dark fantasy key art, vertical poster, AAA Korean MMORPG quality. In the center a beautiful moon goddess archer with flowing indigo hair and black and silver armor drawing a glowing crescent bow, "
         "on her left a handsome dark-haired knight in black and crimson plate armor holding a flaming ornate hand cannon, on her right an elegant frost sorceress with white hair and an ice crown raising a glowing staff. "
         "They stand on a castle wall under a gigantic full moon, below a dark horde of monsters with glowing eyes. Dramatic rim light, embers, realistic detail. Heroes in the upper two thirds, dark lower third. No text, no logo.")
