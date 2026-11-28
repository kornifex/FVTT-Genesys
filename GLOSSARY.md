# Genesys for Foundry VTT

An unofficial implementation of the Genesys RPG rules as a Foundry VTT game system.

## Language

### Rules

**Core Rulebook**:
The Genesys Core Rulebook published by Fantasy Flight Games in 2017: the authority for the rules the system implements.
_Avoid_: CRB in player-facing text, the PDF

**Alternate Rule**:
An optional rule the Core Rulebook itself offers, such as Uncoupling Skills from Characteristics, Nemesis Extra Activation or Super-characteristics.
_Avoid_: House rule, variant

**House Rule**:
A deliberate departure from the Core Rulebook, either turned on by the GM in the world settings or adopted by the system by default.
_Avoid_: Alternate rule, variant

### Combat

**Combatant**:
An actor taking part in an encounter, as listed in the combat tracker.
_Avoid_: Participant, token

**Initiative Slot**:
A position in the turn order belonging to a side (PC or NPC), not to a specific combatant. A combatant gives slots of its side: a combatant whose actor a player owns is a PC, any other is an NPC, whatever its token's disposition.
_Avoid_: Turn, initiative entry

**Extra Slot**:
An Initiative Slot added for a combatant from a given round on, on top of its own. Its initiative is rolled by its combatant, and it belongs to that combatant's side.
_Avoid_: Extra activation, additional turn

**Claim**:
The act of a combatant taking an unoccupied Initiative Slot of its own side for the current round.
_Avoid_: Take, assign

**Initiative Skill**:
A skill flagged as usable for rolling initiative (Cool and Vigilance by default). Each combatant rolls with one chosen Initiative Skill; when none is chosen, it rolls Vigilance, or the first Initiative Skill of the Skills Compendium when none is named Vigilance.
_Avoid_: Initiative type, initiative stat

**Attack Skill**:
The skill an actor rolls to attack with a weapon, among the skills the weapon lists. The actor may choose one for each of their weapons; when none is chosen, they roll the listed skill they have the highest rank in, then the first the weapon lists, as an Unranked Skill Check if they have none of them.
_Avoid_: Weapon skill, combat skill

**Silhouette**:
An abstract of an actor's size: 0 is smaller than a human, 1 is about human-sized (every character and Adversary starts at 1), and vehicles range from 0 to 10 or more. An attack against a target whose silhouette is two or more points larger than the attacker's is one difficulty easier, and against a target two or more points smaller, one difficulty harder.
_Avoid_: Size, scale

**Critical Injury**:
A lasting harm suffered by an actor, which a vehicle calls a Critical Hit. Its severity, from Easy to Formidable, sets the difficulty of the check that heals it, or that repairs it on a vehicle. A successful attack **triggers** one each time its net Advantage reaches the Critical rating, and once per Triumph; it is rolled on the world's **Critical Injury table**, the Roll Table the GM picks in the settings, with a d100 plus a modifier: +10 per trigger spent past the first and per Critical Injury the actor already has, and what the effects of talents and qualities add, such as Vicious's +10 per rating.
_Avoid_: Crit, wound

**Recovery**:
What a check that heals gives its **Patient**, the character, rival or nemesis it heals: the wounds and strain its results heal, by the rule it is rolled for, as a Medicine check heals a wound per Success and a strain per Advantage once it succeeds, and the Discipline or Cool check a character makes at the end of an encounter a strain per Success. A full night's rest heals all strain and one wound without a check, and gives no Recovery. Effects add whole numbers to them, in the effect sheet's « Modify Healing » group, each counting once per rank of a talent that scales with rank or of a weapon's or an armor's rated quality, a quality held by several Weapon Profiles counting once at its highest rating, without a condition: the healer's to the wounds and strain their Medicine checks heal once they succeed (`genesys.healing.wounds`, as Surgeon, and `genesys.healing.strain` on top of their Advantages, which a Threat that cancels them leaves whole, as the table rules), which a Heal spell doesn't take; the character's own to the wounds their night's rest heals on top of its one, never more than they suffer (`genesys.healing.rest.wounds`, as Apothecary when the table puts it on the patient), and to the strain and wounds their end of encounter check recovers, whatever its results (`genesys.healing.encounterEnd.strain` on top of its Successes, `genesys.healing.encounterEnd.wounds`, whose card then shows its wounds). A Recovery's chat card shows them, and its Apply button lowers the Patient's wounds and strain by them, never below zero, for the GM, the user who rolled the check and the Patient's owners. How often a Patient may receive one is left to the table.
_Avoid_: Heal payload, healing result

**Status Effect**:
A state that hinders an actor during an encounter: Immobilized (no maneuvers), Staggered (no actions) or Disoriented (a Setback die on every check). It lasts for the duration its source gives, or until the end of the actor's next turn when none is given; suffering it again adds to its duration, never beyond the encounter.
_Avoid_: Condition

**Combat Check**:
A check made to attack with a weapon, melee or ranged, as the defense it meets: the kind the Skills Compendium's skill rolled gives its attacks, whatever the weapon's range (melee for Brawl and the Melee skills, ranged for the Ranged skills and Gunnery); when that skill gives none, as a magic skill does, melee when the weapon's range is engaged and ranged otherwise. Pool Modifications can apply to an actor's combat checks only, to their own melee or ranged attacks only, or to the melee or the ranged attacks against them only. Aim, a maneuver of the character's Combat tab, brings a Boost to their next combat check, two after two Aim maneuvers, and that check uses it up once rolled; Guarded Stance brings a Setback to their combat checks and provides melee defense 1, which doesn't stack with the armor's, as a Lapsing Effect of one round.
_Avoid_: Attack roll, combat roll

**Token State**:
A state the system adds to the token's status menu, beside Foundry's own, which puts it on the actor as an Active Effect with the state's name, icon and changes: the three Status Effects, In Cover and Prone, and Incapacitated, a Threshold State. Disoriented carries its Setback as a Pool Modification of every check; Immobilized and Staggered change no dice, and the Dice Prompt reminds the roller of them. A Status Effect is a Lapsing Effect, applied for the rounds the user enters, one by default. In Cover provides ranged defense 1, which doesn't stack with the armor's, the best being kept, and Prone, which takes the place of Foundry's own prone state, brings a Setback to the ranged attacks against the actor and a Boost to the melee ones, and a Setback to the actor's own melee attacks; both stay until removed, and only characters and adversaries have them.
_Avoid_: Condition, status

**Threshold State**:
The state an actor gets while their wounds or strain exceed their threshold, not when they reach it: Incapacitated, a Token State, for a character past either threshold and a nemesis past their strain threshold; Defeated, Foundry's own, which marks the combatant defeated, for a rival or nemesis past their wound threshold. The system sets or clears it when the actor's standing against a threshold changes, whoever changes the wounds or strain, and leaves alone a state the GM sets by hand while the standing stays; a character going past their wound threshold is also offered their Critical Injury in the chat. A threshold of 0 counts as none. A Minion Group has none: it loses its members instead.
_Avoid_: Condition, knocked out

**Lapsing Effect**:
A temporary Active Effect whose duration in rounds counts its actor's turns: the end of its actor's first turn of each round takes a round off, but the turn it was applied during, and it is removed at the end of the turn that takes its last round, so that one round lasts until the end of the actor's next turn. An actor with an Extra Slot, or two Claims in a round, loses one round per round, as any other actor; an effect applied after the actor's first turn of a round counts from their first turn of the next. The actor's turn is the Initiative Slot its combatant Claimed, or for an NPC its own unclaimed slot; an unclaimed PC slot is nobody's turn. A turn the GM goes back to and ends again doesn't count twice. Out of combat, no turn ends, and it stays until removed. Unlike an Expired Effect, it is deleted, not suspended, and Foundry's own count of rounds never applies to it.
_Avoid_: Timed state, countdown effect

**Expired Effect**:
A temporary Active Effect whose duration in rounds or turns has run out. It stops applying but isn't deleted: it stays on its actor or item, suspended, until its duration is extended. Turning an effect off by hand is a different thing: an effect can be expired, turned off, both or neither. A Lapsing Effect never expires: it is removed instead.
_Avoid_: Finished effect, ended effect

### Skills

**Skills Compendium**:
The compendium, chosen in the world settings, that defines the list of skills available in the world.
_Avoid_: Skill pack, skill list

**Unranked Skill Check**:
A check of a skill the actor doesn't have, though the Skills Compendium defines it: the dice pool comes from the skill's linked characteristic alone, but it remains a check of that skill, and Pool Modifications for that skill apply. Any actor can make one; adversaries make them most, since they only list skills they have ranks in. Skill names match whatever their case.
_Avoid_: Unskilled check

**Characteristic Check**:
A check that uses a characteristic alone, with no skill involved at all.
_Avoid_: Unskilled check, raw roll

**Super-characteristic**:
A characteristic marked as super, under the optional rule the world settings turn on: the Proficiency dice of a check that uses it explode. A character marks or unmarks super-characteristics only during Character Creation; an Adversary at any time.
_Avoid_: Super stat

**Difficulty**:
The Difficulty and Challenge dice a check starts with, before any Pool Modification: a level from Simple (none) to Formidable (five Difficulty dice), some of whose dice may be upgraded into Challenge dice, for skilled opposition, an opposed check or a Story Point. Above Formidable, an Impossible task rolls a Formidable one's dice, once the roller spends a Story Point to attempt it. Boost and Setback dice are not part of it. What asks for the check sets it (a check link, a Critical Injury's severity); when nothing does, the default difficulty of the Skills Compendium's skill rolled (Average for the melee skills), else the world's default difficulty; and the roller can change it in the Dice Prompt. Pool Modifications then apply to it: upgrades and downgrades of the difficulty act on it, and a die removed by hand is removed after them, so removing a die does not lower the difficulty.
_Avoid_: Base difficulty, difficulty modifier

**Pool Modification**:
A change to the dice pool of a check: adding, removing, upgrading or downgrading dice, or adding symbols. The dice prompt lists each one so the roller can turn it on or off, or count it, for a talent Up to Rank. It comes from an effect of the actor or of their target, from the target's defense, from the silhouette difference of an attack, or is entered by hand. An effect comes from one of the actor's or target's items, such as a talent or a piece of equipment, or from the actor itself; the Dice Prompt names that item and opens it, so the roller can read when the effect applies. The Difficulty is not one.
A change to the dice pool of a check: adding, removing, upgrading or downgrading dice, or adding symbols. The dice prompt lists each one so the roller can turn it on or off. It comes from an effect of the actor or of their target, from the target's defense, from the silhouette difference of an attack, or is entered by hand. An effect comes from one of the actor's or target's items, such as a talent or a piece of equipment, or from the actor itself; the Dice Prompt names that item and opens it, so the roller can read when the effect applies. An effect's Pool Modification applies to the checks its key names: every check, those of a characteristic or a skill, the combat checks or the melee or ranged attacks (see **Combat check**), or the actor's initiative checks alone (`genesys.pool.initiative.self`, « Initiative Check »), whatever skill they are rolled with, and no other check of that skill; initiative has no target, so no key of the checks that target the actor names it. The Difficulty is not one.
_Avoid_: Dice modifier, pool mod

**Dice Roller**:
The Dice Prompt opened from the `/gendr` chat command or the chat's dice button: for the actor of the single controlled token, or bare, without an actor, when no token is controlled.
_Avoid_: Free roll, generic roll

### Advancement

**Advancement**:
Spending XP to raise a characteristic, to buy a rank of a skill, or to buy a talent or a rank of one. Every Advancement is recorded in the character's Experience Journal, and can be undone from it.
_Avoid_: Purchase, upgrade, level-up

**Experience Journal**:
The ordered record of a character's XP awards and Advancements.
_Avoid_: XP log, history

**Character Creation**:
The period before a character receives their first XP award. Characteristics can only be raised, and super-characteristics only marked or unmarked, during Character Creation, and a skill rank bought during it can't go above 2.
_Avoid_: Creation phase, chargen

**Free Rank**:
A skill rank gained or lost without spending XP: granted by the archetype or the career, or given or taken by hand, for instance for a talent or by the GM. An archetype grants one per time it lists the skill, so the Deep Elf's two grants of Knowledge (Forbidden) give 2 ranks (RoT p. 63). A Free Rank is not an Advancement and is not recorded in the Experience Journal; a skill's rank never goes below 0.
_Avoid_: Bonus rank, manual rank

**Non-career skill choice**:
A Free Rank an archetype gives in a skill of the player's choice, as the Human gives one in each of two different skills (RoT p. 61). The skill must not be a career skill for the character when the archetype is taken; a Career taken later that lists it makes it a career skill, and the rank stays. Under the Career-Only Magic Skills alternate rule, a magic skill can't be chosen, since the character could never raise it (RoT p. 115). Replacing or removing the archetype takes the ranks back.
_Avoid_: Bonus skill, free skill

**Career skill**:
A skill whose ranks cost the career price, 5 XP less than a non-career skill's (CRB p. 44), and the only kind of magic skill a character can buy under the Career-Only Magic Skills alternate rule. A skill is one from three sources: the character's Career lists it, it is marked by hand, or a Career Skill change of an effect that applies names it. The first two are stored on the skill; the third follows its effect, so it comes and goes with the talent, the archetype or the ability that holds it. A talent can't be undone while a later skill rank was bought at the career price it gave.
_Avoid_: Class skill, trained skill

**Career Skill change**:
A change of an actor's effect that makes the skill it names (`genesys.careerSkill.<skill>`) a career skill for the character while the effect applies, as Bard does for Knowledge (Lore) and Verse (RoT p. 87). The effect sheet lists its key, marked 🧑, and the skill is picked beside it as for a Pool Modification of a skill. The skills tab stars the skill, and its menu names the effect, which opens from there, instead of offering to unmark it.

### Equipment

**Equipment State**:
Where a piece of a character's or vehicle's equipment is: Equipped, Carried or Dropped. The effects of equipment that can be equipped (a character's weapons, armor and Wearable Gear, a vehicle's vehicle weapons) apply only while it's Equipped and held in no container, and of any other equipment only while it's Carried, but a consumable's effects never apply, whatever its state: the system has no way to use one ([out of scope for now](.out-of-scope/using-consumables.md)). Adversaries have no Equipment State: the effects of their equipment always apply, consumables included.
_Avoid_: Inventory category, equipment status

**Container**:
A piece of equipment that holds other equipment. Its contents always share its Equipment State, go wherever it goes and are deleted with it. Equipment that can be equipped is put away in a container: its effects never apply, whatever the container's state. A container can't hold another container.
_Avoid_: Bag, pack

**Worn Armor**:
The armor a character wears: Equipped and held in no container. A character wears one armor: equipping an armor puts the one worn before back to Carried. When older data still has several worn, only the one with the best soak, then the best defense, then the first in item order adds its soak and defense. An armor in a container never adds soak or defense, whatever the container's state.
_Avoid_: Active armor, armor in use

**Wearable Gear**:
Gear a character puts on rather than carries, such as a fine cloak or a magic ring: each piece of gear says whether it is wearable. Wearable Gear can be Equipped, any number of pieces at once, and its effects then apply as those of any equipment that can be equipped. Other gear, such as a tool, can't be Equipped, and its effects apply while it's Carried. Gear that stops being wearable while Equipped goes back to Carried. Only characters wear gear: on a vehicle or an adversary, being wearable changes nothing.
_Avoid_: Accessory

**Worn Gear**:
The Wearable Gear a character wears: Equipped and held in no container. A piece of Wearable Gear may have a worn encumbrance, 0 or more, which counts instead of its encumbrance for one of its quantity while it is worn, as a fine cloak's 0; without one, it counts its encumbrance.
_Avoid_: Equipped gear, accessory in use

**Encumbrance**:
The total encumbrance of a character's or vehicle's equipment (its value), against the threshold above which they are encumbered. Each item adds its encumbrance to the value once per item of its quantity; an item with a negative encumbrance raises the threshold instead, also once per item. On a character, Dropped equipment, including the contents of a Dropped container, counts towards neither the value nor the threshold, an Equipped armor counts 3 less, to a minimum of 0, for one of its quantity, and Worn Gear counts its worn encumbrance, when it has one, for one of its quantity. On a vehicle, all equipment counts, whatever its Equipment State.
_Avoid_: Weight, load

**Weapon Profile**:
One way to attack with a weapon: its skills, damage, Critical rating, range and qualities. Every weapon has a main profile, and may have more, such as a dagger that is also thrown. The weapon stays one piece of equipment, whatever its number of profiles: it counts once towards Encumbrance, and has one Equipment State. An attack is made with one of its profiles. A vehicle weapon has a single profile.
_Avoid_: Mode, stat line

**Quality**:
A rule that a weapon or an armor carries, such as Pierce, Disorient or Defensive, with a rating when it's rated. A passive quality always applies; an active one applies only when the attacker triggers it by spending its Advantage cost, two by default. A quality dropped on a weapon or an armor is copied whole, and its Active Effects become the item's own: they apply while the item's do, its rating counts each of their changes once per rank, and they go with the quality. A weapon's quality changes the dice of the attacks made with the Weapon Profile that holds it alone; an armor's, every check its changes name. In the Dice Prompt, an active quality's Pool Modifications start off.
_Avoid_: Trait, property

**Hard Points**:
How many attachments a weapon or an armor can hold: half its base encumbrance, rounded up, and none for an encumbrance of 0 or less (CRB p. 206). The base encumbrance is the stored one, whatever an Item Change does to it. An item that is an exception sets its own number, which wins over the computed one. Attachments that take more than the item has are warned about, never refused. A vehicle weapon has none: a vehicle's own hard points are a vehicle rule.
_Avoid_: Slots, mod slots

**Attachment**:
Equipment installed on a weapon or an armor that takes some of its Hard Points (CRB pp. 206–209). An attachment dropped on a weapon or an armor is copied whole, as a quality is: its Active Effects become the item's own, and go with it. Its enabled effects are its base modifiers; its disabled ones, its modification options, which the table installs by enabling them. On a weapon, its Pool Modifications change the attacks made with any of the weapon's profiles, and its Critical Injury changes count only for the injuries those attacks inflict; on an armor, they change every check they name and every Critical Injury its wearer inflicts or suffers. Its qualities, dropped on it as on a weapon, go to every profile of the item it is installed on, a Weapon Profile added later included: one the profile lacks is added at the attachment's rating, with its effects; one the profile holds is raised by that rating (Pierce 1 on Pierce 2 gives Pierce 3). Removing the attachment takes back what it added: the rating comes down, never below 1 for a quality the item holds itself, and a quality it brought goes with its effects, unless another attachment still raises it or the table dropped the quality on the item too. Qualities an attachment lowers or removes (the Bipod's Cumbersome) stay with the table. The same attachment dropped twice is installed twice, raising a rating twice. An attachment an actor holds as is changes nothing, nor does a quality.
_Avoid_: Mod, upgrade

**Weapon Effect**:
An Active Effect a weapon or a vehicle weapon holds, which counts in one of three places. A quality's changes the attacks made with the Weapon Profile that holds it; an attachment's, the attacks made with any of the weapon's profiles. The weapon's own effects, written on it rather than brought by a quality or an attachment, apply to its holder as any item's do: their Pool Modifications count on every check their keys name, with this weapon, another one or none. The effect sheet of a weapon's own effect has a "This weapon's attacks only" option, off by default: with it on, the effect's changes to its holder's own checks (Pool Modifications of the holder, Attack Changes, changes to the Critical Injuries inflicted) count as an attachment's do, only for an attack made with that weapon, with any of its profiles, and for the injuries it inflicts; its other changes, those to the checks against the holder and to the Critical Injuries the holder suffers included, still apply to the holder. The option isn't offered on a quality's or an attachment's effect, nor on another item type's, a vehicle weapon's included: its effects never reach the Critical Injuries its crew inflicts.
_Avoid_: Weapon-scoped effect, weapon bonus

**Item Change**:
A change of a weapon's or an armor's own effect that adds its value to the item itself rather than to its actor: damage (`genesys.item.baseDamage`) and Critical rating (`genesys.item.critical`) on every Weapon Profile (a quality's on the profile that holds it alone), defense (`genesys.item.defense`), soak (`genesys.item.soak`), encumbrance (`genesys.item.encumbrance`; a quality held by several profiles once, at its highest rank). The effect sheet lists these keys, marked 🔧; any other `genesys.item.*` key changes nothing. A Critical rating of 0 stays 0. It applies while its effect is enabled, whatever the item's Equipment State. The item's sheet edits the stored values, and shows the changed ones beside them.
_Avoid_: Item override

**Attack Change**:
A change of an actor's effect that adds its value to the attacks the actor makes rather than to the actor: to their damage (`genesys.attack.damage.*`) or to their Critical rating (`genesys.attack.critical.*`), on every combat check (`combat`), on the melee attacks alone (`melee`) or on the ranged ones alone (`ranged`), by the kind of attack the skill makes, as a Pool Modification of attacks. The effect sheet lists these keys, marked 👇. The Dice Prompt lists it on the row of its effect, after the effect's Pool Modifications, and the roller turns both on or off at once: Battle Rage is one effect holding a Setback and +2 damage (RoT p. 67). The attack's card shows the changed damage and Critical rating, names the effects counted in each, and counts the Critical Injuries triggered by the changed rating. A ranked talent's counts once per rank, an unranked one's once. A Critical rating of 0 stays 0, and any other stays at 1 or more. When the effect applies stays with the roller: nothing checks a condition such as strain above half the threshold (Hot Tempered, RoT p. 67).
_Avoid_: Damage modifier, damage bonus

### Vehicles

**Crew**:
The actors aboard a vehicle: its passengers and the members of its roles. An actor is at most once in a vehicle's crew, but may be in the crew of several vehicles.
_Avoid_: Occupants

**Role**:
A post in a vehicle's crew (pilot, gunner…) with the skills its members roll for the vehicle.
_Avoid_: Station, position

**Pilot Role**:
The Role marked as the one that pilots the vehicle, whatever its name; a vehicle has at most one. Its first member is the **Pilot**, whose Piloted Vehicle Defense, raised by a talent such as Defensive Driving, adds to the vehicle's defense, still up to 4. Without a Pilot Role, or with an empty one, the vehicle has no Pilot.
_Avoid_: Driver, helm

### Adversaries

**Adversary**:
A character the GM runs against the players with a stat block of its own: a Minion Group, a rival or a nemesis.
_Avoid_: Enemy

**Minion Group**:
Identical minions acting as one Adversary. Its members share one wound threshold, and the group's is theirs times its group size. A member falls each time the group's wounds exceed another member's threshold, not when they reach it; with a threshold of 0, no member stands. The group rolls every skill at its group skill rank: one per remaining member beyond the first, up to 5.
_Avoid_: Squad

### Talents

**Ability**:
A special ability of a character or an Adversary, distinct from their talents: it has no rank and no tier, costs no XP and doesn't count in the Talent Pyramid. A character gets abilities from their archetype, for as long as they keep it, or by hand; an Adversary's are part of its stat block. The character sheet calls it a Special Ability; it has nothing to do with the Ability die.

**Talent Pyramid**:
The rule that a character must have more talents at each tier than at the tier above it. A ranked talent counts once at each tier its ranks have reached, and every rank bought at tier 5 counts at tier 5.

**Up to Rank**:
How a ranked talent's effects scale, beside scaling with rank (once per rank) or not (once): « Jusqu'au rang » on the talent sheet, for a talent that adds up to its ranks in dice or symbols for a cost, as Rapid Reaction's Successes for as much strain (CRB p. 74). In the Dice Prompt, each of its effects' rows has a count from 0 to the talent's rank in place of its checkbox, which starts at 0 whatever the world's auto-apply setting, also for an initiative rolled without the prompt; its Pool Modifications count as many times as the count, through the pool's rules, the upgrades and downgrades of a pool short of dice to change included. A target's effect Up to Rank, as one that adds Setbacks to the attacks against it, gets a count too, which the roller sets as the target announces: the target pays the cost. Its other changes (Attack Changes, Critical Injury and healing changes) count once per rank, as when it scales with rank, those of a row with a count once the count is above 0. The cost stays the table's to pay.
_Avoid_: Variable rank, chosen rank

### Magic

**Spell**:
A magic action written as an item, which a character owns as they own an ability and casts with a magic skill (CRB pp. 210–219): one of the Core Rulebook's eight actions, or Custom, at a base difficulty, as an attack or not, castable with the magic skills it lists, and with the Additional Effects it holds. Picking an action fills its difficulty, attack flag and skills from the Core Rulebook, which stay editable. A character's sheet lists their spells in its Magic tab, which shows while the character has a rank in a skill of the magic category or owns a spell, unless their window's menu hides it.
_Avoid_: Power, incantation

**Additional Effect**:
An option a spell's caster may add to it, written as an item (Tables III.2–5 to III.2–11): the Difficulty dice it adds, whether it starts checked when the spell is cast, whether it can be added more than once, as Range, which the Dice Prompt then counts in place of a checkbox, and for an attack the qualities it gives, each unrated, at a fixed rating or at the caster's ranks, the Critical rating it gives, and whether it doubles the damage characteristic. Dropped on a spell, it is copied whole, as a quality is on a weapon; the same effect dropped twice is held twice. The spell, not the effect, names the skill whose ranks its effects' qualities count (Knowledge by default, as every effect of the Core Rulebook): what changes it, a setting's Knowledge or a talent, applies to the caster's effects all at once. A quality dropped on it gives its data alone, without its Active Effects.
_Avoid_: Spell effect, modifier

### Table

**Acting GM**:
The one connected GM who writes what a player's client may not, for the whole table: a player's Story Point spend, Claim or Extra Slot initiative, or the Aim used up by an attack a player rolls for an actor they don't own. It is the connected Gamemaster, an Assistant GM only when no Gamemaster is connected, and the one of the lowest id among equals, as Foundry's `game.users.activeGM`.
_Avoid_: Primary GM, GM hub, first GM

**Story Point**:
A point of one of the two pools the whole table shares: the Player pool (« Destin » in the French edition) and the GM pool (« Fatalité »). A session starts with one point per player in the Player pool and one in the GM pool, and a point spent from one pool goes to the other. From the Dice Prompt, the roller spends one point of their own pool to upgrade the ability of a check once, and one to attempt an Impossible task; a GM also spends a player's point to upgrade the difficulty of an NPC's check against their character.
_Avoid_: Destiny Point, narrative point

### Presentation

**Palette**:
The set of colors the system draws with, exposed as `--genesys-<name>` CSS custom properties that worlds and modules may override. The names published before 0.6.0 describe the Genesys color they started from (blue, gold, paper…); the names added since name a role (ink, text-blue, field…). Each keeps its meaning whatever the Style and the Theme, and its color unless a Style or the dark Theme overrides it: a color whose role changes gets a new name rather than a new value.
_Avoid_: color scheme

**Style**:
The palette variant chosen by the GM in the world settings ("Genesys" by default, or "Realms of Terrinoth"). A Style only changes colors, never the sheets' layout.
_Avoid_: Theme, skin

**Theme**:
Foundry's light or dark theme, which each user chooses for themselves, for the applications and for the interface apart, or for one sheet. The dark Theme darkens the paper and lightens the ink of the Palette, in each Style; the published colors such as blue and gold, and the dice, keep theirs. Unlike a Style, chosen by the GM for the whole table, two users at one table may see different Themes.
_Avoid_: color scheme, mode, Style

## French terms

`yaml/lang/fr.yml` names the game's notions with the French edition's terms, as the table's GM reads them, not with a translation of the English word. The ones that recur in labels, notices and issues:

| English | French | _Avoid_ |
| --- | --- | --- |
| Attachment | Amélioration | Accessoire |
| Hard Points | Points d'emplacement | Points de montage |
| Quality | Attribut (d'objet) | |
| Gear | Équipement | |
| Equipped, Carried, Dropped | Équipé, Porté, Stocké/abandonné | Transporté |
| Wearable Gear's field, its worn encumbrance | S'équipe, Encombrement équipé | Se porte, Encombrement porté |
| Container | Conteneur | |
| Spell, Additional Effect | Sort, Effet supplémentaire | |
| Spell actions: Attack, Augment, Barrier, Conjure, Curse, Dispel, Heal, Utility, Custom | Attaque, Augmentation, Barrière, Invocation, Malédiction, Annulation, Guérison, Utilitaire, Personnalisée | Amélioration for Augment, Dissipation, Soin |
| Ability (a special ability) | Aptitude spéciale | |
| Talent tier, rank, Up to Rank | Catégorie, Rang, Jusqu'au rang | |
| Critical Injury | Blessure critique | |
| Wounds, Strain, Soak, Defense | Blessures, Stress, Encaissement, Défense | |
| Brawn, Agility, Intellect, Cunning, Willpower, Presence | Vigueur, Agilité, Intelligence, Ruse, Volonté, Présence | |
| Boost, Ability, Proficiency dice | Dé de fortune, d'aptitude, de maîtrise | |
| Setback, Difficulty, Challenge dice | Dé d'infortune, de difficulté, de défi | |
| Success, Failure, Advantage, Threat, Triumph, Despair | Succès, Échec, Avantage, Menace, Triomphe, Désastre | |
| Simple, Easy, Average, Hard, Daunting, Formidable | Simple, Facile, Moyen, Difficile, Intimidant, Exceptionnel | Formidable |
| Story Points: the players', the GM's | Points de Destin, Points de Fatalité | |
| Aim, Guarded Stance, In Cover, Prone | Viser, Posture défensive, Abrité, À terre | Position défensive, À couvert |
| Dice Prompt | Réserve de dés | |
| Minion, Rival, Nemesis | Sbire, Rival, Némésis | |
| Silhouette, Handling, Hull Trauma, System Strain, Crew | Gabarit, Maniabilité, Dégâts de la coque, Stress mécanique, Équipage | |

A notion missing from this table takes its term from `fr.yml`; one `fr.yml` lacks too is asked of the GM in the issue or the PR.
