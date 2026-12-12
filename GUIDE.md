# LOWLINE · Game and development guide

Play LOWLINE at https://mopeyjellyfish.github.io/destruction/ or open [play.html](play.html) locally on a desktop with WebGL 2, WebAssembly, a keyboard and a mouse. The standalone page includes all models, shaders, fonts, sounds and physics code.

## License

The [MIT License](LICENSE) covers LOWLINE’s original code and associated documentation. Artwork, textures, models, renders and videos are outside this grant. Third-party assets, libraries and fonts retain their respective licenses. See [Art and lighting](#art-and-lighting) for asset sources. The standalone HTML files include the software and font license notices.

## Career

Select a plot with the mouse or **Q / E**. Drag to orbit. Press **Space** to inspect a property, then **Escape** to pull back. **Enter** takes the selected job.

Open **Job board** and choose **Accept job**, then **Enter site**. The first contract puts you in front of a white corner post with the sledgehammer equipped. Hold left mouse to swing. Walk around the shed and knock out another corner. Keep the clearance percentage at or above the contract target for three seconds without new breaks or a held load. Clearance measures the reduction in estimated scored mass above the line, 0.90 m above the slab.

| Job | Equipment required | Clearance | Fee | Bonus deadline |
| --- | --- | ---: | ---: | ---: |
| Garden shed | Starter sledgehammer | 80% | $1,250 | 2 min |
| Garage | Either saw | 84% | $5,000 | 3 min 30 s |
| Bungalow | Excavator | 90% | $12,000 | 6 min |
| Two-story house | D10 dozer | 92% | $24,000 | 8 min |
| Office block | Wrecking ball | 93% | $42,000 | 9 min |
| The tower | Complete the office | 95% | $90,000 | 11 min |
| Pergola | Starter sledgehammer | 86% | $850 | 1 min 10 s |
| Glasshouse | Starter sledgehammer | Free 48 panes | $980 | 1 min 35 s |
| Brick stack | SDS breaker | 88% | $3,100 | 2 min 30 s |

The last three are optional side jobs. They earn cash without advancing the six main contracts. The glasshouse pays for removing every pane, including panes released by collapsing the frame.

To move between browsers or origins, use **Equipment → Export career** on the original site. On the new site, use **Equipment → Import career** and confirm the replacement. The file includes cash, gear, completions and best times. In-progress job checkpoints stay on the original site. Importing replaces the destination career and clears its active contract checkpoints.

Finish before the deadline to earn 20% extra. Running over time keeps the full base fee. Buy equipment on the **Equipment** tab. Each purchase is permanent within this browser profile. Jobs can be repeated for the same fee and a new best time. Completing the tower finishes the campaign.

The garage begins beside the sectional door. Aim low on the white posts. Hold left mouse and sweep along the ghost line. If you begin in the middle, drag to both ends. Later contracts start next to an owned machine. On commercial sites, each pier carries a slab and the column above. After the frame falls, use the tracks to bring down the remaining piles. The six buildings use one shared suburban lot. The commercial interiors are open structural shells. Load transfer, pricing, deadlines and payouts are gameplay approximations.

Career progress, purchases and best times use local browser storage. The game checkpoints each job about every 30 seconds of simulation and on pause. Press **P**, then **Job board**, to leave a site. Select **Continue job** and **Resume job** to reload it. Restarting a job keeps your purchases. A contract can only pay out once per accepted run.

## Free play and controls

Select **Free play** on the board to play any building with all equipment. Free play has independent checkpoints and no career payout. The bungalow uses the existing Alder Lane sandbox checkpoint. The original sandbox is also available at `play.html?sandbox=1`. Direct practice links take `?free=shed`, `?free=garage`, `?free=bungalow`, `?free=house`, `?free=office` or `?free=tower`.

In free play you start on foot beside the excavator. The three machines are parked along the edge of the property and stay where you leave them. Use WASD to walk, the mouse to look, Shift to run and Space to jump. Select the sledgehammer, reciprocating saw, chainsaw or SDS breaker with 1 / 2 / 3 / 4 or the wheel. Walk close enough for a ring to appear around the aiming dot with the hammer or a pair of short alignment marks with a saw.

- **Left click** to swing once. Steer the swing with the mouse. The center dot determines the hit when the head arrives. Hold to repeat, or click again during a swing to queue one more. A miss carries through. A solid hit kicks the hammer back.
- With either saw, aim near one edge of a beam. A dashed guide with mint endpoints shows the crosscut and follows the plane you choose. Hold **left mouse** and drag to the opposite edge. Your first deliberate movement sets the cutting plane. Drag diagonally for a slanted cut. If you start in the middle, sweep to one edge and back through the other. Hold until the blade catches up. Release to lift the saw and choose a new angle. You can re-enter a partial groove with a parallel stroke. Walking cancels the anchored stroke.
- On sheets and door inserts, hold left to feed the blade through the surface. Hold **right mouse** for the alternate plane. On framing, holding right before the first drag constrains the stroke along the member. The aiming marks follow the blade.
- With the **SDS breaker**, hold left over the face of a chimney brick for repeated impacts. A concentrated strike chips and splits the unit into two falling pieces. At a mortar joint, the block can come loose whole. The breaker has its own chisel motion, motor sound and impact pulses.
- Try hitting the red door near its handle, then step inside and hit the drywall between the windows. For a comparison, strike the same surface over a stud. The wall rings and yields differently. Aim the chainsaw at the center of a lower red panel. Hold left to cut across the panel. For a lengthwise cut on the other side, hold right while cutting. To test a through-cut, aim near the side of a porch post and drag across it while holding left. Release partway and return to the same groove to continue. After the top falls, try cutting the remaining post lower down. The clip in art/crosscut.mp4 shows this first cut from the player's view and a separate side camera. The capture in art/impact.mp4 shows separate takes from saved test positions.

Walk up to a machine and press **E** to take the driver's seat. Press **R** to get out. Use `?classic=1` for the previous machine-only start, number-key machine switching and the old checkpoint slot.

| Machine | Mouse | Left / right button | Space |
| --- | --- | --- | --- |
| Excavator | Swing and lift | Curl / dump | Toggle thumb |
| D10-class dozer | Pitch and lift | Lower / raise blade | Level at ground |
| Wrecking ball | Swing and hoist | Hoist / lower | Free fall / brake |

WASD drives the tracks. Use the wheel or Q / E to change reach, blade pitch or line length. Hold C and move the mouse for independent camera control. Shift slows the controls. Press V to cycle cab, chase, tool and high views. Press B to return to the cab and look forward. F highlights remaining height violations and labels the highest one. Run the tracks over high debris and spread it out. In free play, all scored pieces must stay at or below 0.90 m above the slab for 180 consecutive 60 Hz ticks, with no held piece, new breaks or significant movement. Glass, loose items, insulation and wrap are exempt. The percentage uses the estimated mass above the line and reserves the last point for verification.

Esc or P pauses and stores a checkpoint in local browser storage. Load it from the title screen on the same browser and origin. Checkpoints preserve damage, poses and elapsed ticks. They release the grip and resume with zero velocities. The pause menu includes sensitivity, inverted lift, sound, resolution and restart. The graphics preset is saved locally.

To start facing a porch post with the chainsaw selected, use `play.html?start=beam`. For the masonry and plasterboard tests, open `play.html?start=chimney` or `play.html?start=wall` and choose **Enter site**. Each start has a separate checkpoint. The sandbox starts on the property edge. Old saves keep the original framing IDs. Previously damaged grouped chimney sections, ceiling and insulation may look different because those parts now have independent bodies.

The current controls are demonstrated in `art/handtools.mp4` with a horizontal chainsaw pass, a diagonal reciprocating saw pass and an SDS fracture. The earlier video in `art/materials.mp4` shows four first-person tests. They cover a layered wall, a timber post, an individual brick and a weakened chimney. The last test begins with five bricks already missing from one course.

## Garden tree and falling objects

Open `play.html?start=tree` and choose **Enter site** for a separate checkpoint facing the garden maple. The tree is optional and does not count toward the house height target. Watch `art/felling.mp4` for a complete pass.

1. Aim at the trunk with the chainsaw selected. At this start the default guide points toward the house. Hold **right mouse** before the first stroke to mirror it toward the fence.
2. Hold **left mouse** and drag along the bright dashed line. The saw follows the guide as you move. Wait for the release prompt, then let go. Repeat for the second line. The two cuts release a wedge and leave a stump.
3. Drag along the third line and release. Hold **S** and look up and right to follow the default fall.

The game uses an assisted three-pass notch. The trunk rotates under gravity about a temporary hinge and carries its momentum into free motion. The trunk and main branches use simplified collision shapes. The leaves and small branches move with the crown. They cannot break off individually. The tree uses the Sculta kit and Poly Haven’s CC0 Island Tree 02 textures. Tall crosscut posts can also tip from the supporting edge. Impact damage depends on mass, closing speed and the struck material. These are gameplay approximations.

## Scale and visibility

One world unit represents one metre. The player is 1.76 m tall with standing eyes at 1.64 m, a width of 0.46 m and a walking speed of 1.55 m/s. The camera sits at the operator position on each moving machine. On level ground the eye heights are about 2.81 m in the excavator, 3.67 m in the dozer and 2.86 m in the crane. These are estimates based on the game models. Vertical field of view is 63° on foot and 69° seated. Edit tools/game/scale.mjs to change the shared camera and simulation dimensions.

Hand tools have separate reach limits. Holes and saw cuts in thin panels expose the layer behind them to subsequent strikes. Each piece stores up to twelve local marks. Saw slots let a blade reach the next layer. A hammer still meets the narrow slot edges. Full body collisions still use the larger pieces, so remove the panel or clear the door to walk through. The cab guards and glazing are visual details and cannot break. The neighboring homes, cars, background trees and street furniture are scenery outside the demolition contract. The original walking boundary still ends on the street.

## Laptop graphics

The district board uses WebGPU when available, with WebGL 2 as a fallback. It draws on camera changes and stops when the view settles. On WebGPU the **F** survey uses an instanced model of the site, with amber pieces above the line and a cyan position marker. The detailed first-person renderer uses WebGL 2. Append `?renderer=webgl` to force the WebGL board and survey.

Auto starts with the Balanced budget of 1.24 million rendered pixels and targets 60 FPS. It can reduce resolution, remove shadows and trim effects under sustained load. High enables the depth-based lighting pass and multisampling. Performance omits real-time shadows and grass and renders at most 610,000 pixels. All modes use the same physics settings and scoring. The game interface stays at the browser's native resolution.

Press **G** while playing to see rendered FPS, simulation ticks per second, game speed relative to real time, the active physics solver and peak physics step time. Add `?stats=1` to open with the readout enabled. A URL can select a preset for that visit using `?quality=auto`, `?quality=balanced`, `?quality=high` or `?quality=performance`.

In the graphics benchmark before the physics update, headless Chromium at a 1512 × 982 CSS viewport and 2× device scale on an RTX 4060 Ti produced the following figures. Each drive followed a cab swing and return, then 6.8 seconds holding W. Both drives released 449 pieces. GPU figures are asynchronous WebGL timer queries and vary with clock speed. The frame rate was display-limited at 60 FPS in both runs. Mac hardware performance has not been measured.

| Drive measurement | Original default | Auto |
| --- | ---: | ---: |
| Internal resolution | 1980 × 1285 | 1381 × 897 |
| Mean draw calls per frame | 656 | 39 |
| Mean submitted triangles per frame | 908,354 | 504,293 |
| Median GPU time | 5.21 ms | 3.74 ms |
| 95th percentile GPU time | 5.69 ms | 3.93 ms |

## Physics timing

The simulation runs in a worker using fixed 1/60-second steps. At 60 Hz the speed meter reads 1.00×. At 17 Hz it reads about 0.28× even if the display draws 60 FPS. A single expensive step can cause a brief dip. The worker retains unfinished steps across callbacks and catches up in short batches, with a 250 ms backlog limit for long stalls. Pausing resets the clock. The renderer interpolates between poses. See Glenn Fiedler’s [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/).

- `play.html?physics=auto&stats=1` starts with Rapier. After repeated expensive steps, the game transfers the moving pieces to Fast and stays there until reset or reload. This is the default physics mode.
- `play.html?physics=fast&stats=1` starts with Fast to reduce the cost of first contact. It uses a spatial grid and simplified collision and friction calculations. Rubble may bounce and stack differently. Structural failure, scoring and controls are shared across both modes.
- `play.html?physics=rapier&stats=1` keeps Rapier active for comparison.

## Hand tools and construction materials

The [USDA Wood Handbook](https://research.fs.usda.gov/download/treesearch/7149.pdf) distinguishes indentation, impact bending and loading across the grain. The [gypsum impact study](https://hrcak.srce.hr/en/clanak/274433) distinguishes penetration from perforation and examines different facings. The [WDMA hinge test](https://www.wdma.com/assets/docs/store/WDMA_TM-8-2023%20outline.pdf) evaluates hinge withdrawal separately from the rest of the door. These distinctions informed the game. The numbers in tools/game/materials.mjs are gameplay estimates. A static withdrawal test cannot predict the number of dynamic impacts required to detach a door.

| Material or assembly | Local response | Larger failure |
| --- | --- | --- |
| Gypsum board | Crushed face, radial cracks, ragged opening and pale chips | Sheet separates after mounting damage |
| Lap siding, OSB and roof deck | Wood grain, elongated splits or strand tear, reduced travel with backing | Accumulated damage loosens the section |
| Studs, plates and rafters | Dents, brief deflection, grain splitting on repeated contact | Crosscuts can divide the timber at the blade. Impacts can release it at its joints |
| House wrap | Thin puncture with little resistance | Fastenings pull loose |
| Insulation | Local compression, little rebound, then a ragged tear | Separate batts can fall from each stud bay or ceiling section |
| Window glass | Adjacent triangles in the same pane shatter | Other panes can remain in the sash |
| Chimney | Chips and cracks on fired faces, weaker mortar at the joints | Loose bricks fall and tumble. Loss of bearing can propagate upward |
| Porch bases, ceramic and metal | Hard rebound, chips or dents | Groups detach at tuned thresholds |
| Door | Glazing, two breakaway lower inserts, latch and three hinge loads | Swings, sags with lost support, falls when the last support fails |
| Furniture and contents | Wood, soft filling, appliance and loose-item profiles | A detached heavy part can be knocked away |

The chimney is a hollow stack of 64 courses with 10 modular bricks per course. The Sculta kit includes four fired-clay tones, exposed headers and recessed mortar. The bond alternates at the corners. Two half-length bearings carry each brick above the first course. Damage can remove a single brick, leave a partial bearing or cause several courses to lose support. The model checks remaining contact area and a height-based load estimate. The 2.32 kg unit mass, chip thresholds and failure delays are tuning choices. Mortar stays on the brick meshes and the crown is a separate rigid assembly.

The [Brick Industry Association dimensioning notes](https://www.gobrick.com/resources/technical-notes/post/10-dimensioning-and-estimating-brick-masonry) informed the modular layout. The [Owens Corning wall insulation guide](https://www.owenscorning.com/en-us/insulation/residential/blog/best-insulation-for-walls) describes friction fitting fiberglass in the cavity between studs. In the game a hit compresses the local surface before a tear exposes the sheathing. Each batt moves as one body once released. The interior finish is paper-faced gypsum board. Traditional plaster on wood lath would need a different assembly.

The worker integrates hammer angle and speed under a driving torque and gravity in two substeps per 60 Hz tick. The effective 4 kg head, pivot radius and input torque are tuning assumptions. Hit energy depends on closing speed and incidence. The center ray picks the surface as the swing crosses the contact plane. The visual arm solver positions the hands on the grip, then bends the elbows to meet the wrists. It does not simulate a whole-body skeleton or sweep a solid tool mesh through the scene. The saw motors accelerate and coast. A rotating loop carries the chain links around the guide bar. The saw lifts and briefly disengages while changing planes. Cuts store the direction and slope of entry in the local frame so they follow the timber through its thickness. The blade advances with the depth of the groove. When a through-cut spans the section of a supported timber or door insert, the game clips the mesh on both sides of the cut and exposes the wood grain. The loose piece falls and the attached piece can be cut again. Larger assemblies can still release at their modeled joints.

The operator Sculta source contains 1,086 parts including cab and site details. The renderer smooths curved glove seams and shapes the sleeves. The close-up shader separates knit fabric, leather, painted housings, steel and molded rubber. The hand rig uses a separate camera overlay. It limits visual reach at very short distances to keep the grip in view. The worker uses the actual picked distance for damage.

For another building, assign a supported kind to every structural node, then set an optional material override such as `flooring` or `flashing`. Keep structural links separate from the local damage profile. Orient thin parts with their thickness along the shortest local axis, and provide picking triangles for complex outlines. To add a door, author a frame with a jamb link, a `swing` fitting and child panels. Use the local hinge positions, pivot edge, offset and latch coordinates in tools/game/layout.mjs as an example. The door solver uses a limited pivot with angular damping. Its swing does not resolve every obstruction. The old two-piece door checkpoints may place damaged door fragments differently.

The visible marks, depth pass and tool queries share piece-local coordinates. Crumpling and shallow indentation use shading. Torn edges use additional triangles. Small dust and chips are cosmetic. The structural solver uses box collision shapes for the cut pieces. It supports up to 2,048 additional pieces. Loose debris cannot be subdivided with a saw. This is a reduced-order game model without engineering validation.

## How the machines break the house

A [Cat 320](https://www.cat.com/en_US/products/new/equipment/excavators/medium-excavators/126532.html) lists a 22.6 t operating mass and 141 kN ISO bucket digging force. The [D10](https://www.cat.com/en_US/products/new/equipment/dozers/large-dozers/115080.html) is a 70.3 t machine. These are scale references for original Sculta models. Digging force alone cannot predict the collapse of a wood-frame house.

Each contact measures travel into a surface. Glancing contact transfers less work. Framing and sheathing take more work than glass or gypsum, and simultaneous contacts share a force budget. Resistance takes momentum from the tracks. A dozer engages a wider area, while the bucket can pull on an individual member. The crane simulates gravity, limited cable extension and ball momentum. It removes energy for breakage from the component of velocity along the impact normal. The cable can go slack and does not collide with the building.

[NIST’s wood shear wall review](https://nvlpubs.nist.gov/nistpubs/gcr/2017/NIST.GCR.17-917-45.pdf) and [roof connection tests](https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir6938.pdf) informed the failure modes. Unsupported studs can hang briefly on remaining connections. Some detached members stay linked through compliant pivots that slip and tear apart under strain. Ceiling mass is calculated separately for the board and insulation. The strengths, slip limits and drive forces are game tuning values. The simulation has no engineering validation.

## Implementation

The site uses 13,295 Sculta part instances in 3,719 physical groups with 6,602 support links. The editable structural kit is in assets/kit.sculta. The game also uses assets/interior.glb, crawler.glb, dozer.glb, crane.glb, operator.glb, site.glb and neighbors.glb from their matching Sculta sources. The game layout places repeated sections and furniture in assets/level.json. Three.js shares rigid transforms between glazing, intact solids, damaged solids and exposed edges. The damaged pass reuses the intact vertex buffers. Each new mark uploads the 384-byte block of its piece after initialization. The crawler uses vertex material properties and instanced track shoes. The worker sends only changed poses through reusable buffers and the score tracks changes to the height and mass of active pieces. Joint motion follows a limited kinematic rig, with contact tests for damage and a force-limited grip. Loose parts use rigid body dynamics. Roof seats transfer a share of the load to adjacent caps when their local support fails.

This build uses authored fracture seams, tuned strengths and simplified box colliders. The machine has simplified traction and hydraulic response. It can push through standing sections. Soft layers and small fragments have reduced collision filtering, and a second pass over loose material can rotate and settle it flat without holding up other pieces. This can produce overlapping rubble. Ground, slab, landscaping, boundary fence and machine remain intact. The design studies below include future work such as flexible materials and fully dynamic suspension.

### Alder Lane neighborhood

The game uses 26 m frontages on three parallel residential streets. One of the 42 lots contains the playable ranch. Each of the other homes has an attached garage, an apron through a break in the curb, a driveway and a path to the porch. House positions and setbacks are deterministic. The closest pair of building bounds has a 7.62 m gap. The site uses a conservative box for the ranch. The other 41 bounds come from the transformed Sculta meshes, including the eaves. The browser draws those neighbors and five parked cars together. The distant rows use simpler geometry.

The ground shader samples 2048 × 2048 base colors and packed 1024 × 1024 surface normal and roughness maps. Texture scale is in world metres. A static ground shadow texture supplements the real-time shadow map outside the site. Pavement joints, patches, tire marks, manhole covers and grass wear are visual. Walking follows the curb, sidewalk, entrance slope and path. The heavy machines and detached rubble still use simplified ground contact.

The 60 street and garden trees use a custom Three.js implementation inspired by [Andrea Gargaro’s octahedral impostor project](https://github.com/agargaro/octahedral-impostor). The baker renders three crown shapes from two glTF sources. Each atlas has a 9 × 9 grid of 256 px square orthographic views, including 32 horizon angles. A vertex shader maps the camera to the upper half of an octahedron and projects into the three neighboring frames. The fragment shader blends by coverage and direction. Each tree uses two triangles and each shape is one instanced draw. Lighting is baked into the views. Some fine branches can soften as angles change. Shrubs and the outermost tree line use simpler cutouts.

A comparative drive in Chromium on an RTX 4060 Ti used Balanced at 1381 × 897, Fast physics and the classic start. Before the street changes it measured 59.1 FPS, 4.39 ms median GPU time and 61 draw calls. After the changes it measured 58.2 FPS, 4.82 ms median GPU time and 66 draw calls. Both drives released 352 pieces. These are single runs on the test computer. M4 Safari performance is unmeasured.

### Art and lighting

Sculta sources include the cab frames, controls, glazing, hands and hand tools in assets/operator.sculta. The livery was generated with Nano Banana via agy. Other generated art includes distant vegetation, paint and instrument textures. The old street facade sheet is retained as source art. All new homes and parked cars use assets/neighbors.sculta.

The game uses [Poly Haven CC0](https://polyhaven.com/license) sources for the [daylight sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), [field reflections](https://polyhaven.com/a/suburban_field_02), [grass](https://polyhaven.com/a/grass_ground), [gravel](https://polyhaven.com/a/gravel_road), [asphalt](https://polyhaven.com/a/asphalt_02), [concrete](https://polyhaven.com/a/brushed_concrete), [wood](https://polyhaven.com/a/weathered_plank_siding), [small tree](https://polyhaven.com/a/tree_small_02) and [island tree](https://polyhaven.com/a/island_tree_02).

## GitHub Pages

In the GitHub repository, open **Settings → Pages → Build and deployment** and select **GitHub Actions** as the source. The [Pages workflow](.github/workflows/pages.yml) runs on pushes to `main`. You can also run it manually from the Actions tab on `main`.

The workflow installs the locked dependencies with Node 24, runs the career tests and builds the game from the included assets. It runs `node tools/game/build.mjs --pages` and publishes the generated `_site` directory. The board loads first. Accepting a job loads the site runtime, GLBs and textures. Relative asset URLs work at both a repository path and a domain root. The deployment summary links to the playable site. The design studies, videos and source files stay in the repository. Browser saves are local to the site where you play.

## Rebuild and test the game

Use Node 24 with npm dependencies in tools and research. Sculta is needed to regenerate the asset kit. ImageMagick provides convert for texture generation. The HTML bundler can use the included GLBs, level data and WebP files in assets/web directly. Run these from the project root.

```sh
npm ci --prefix tools
npm ci --prefix research
python3 tools/kit.py
python3 tools/fleet.py
python3 tools/cockpit.py
python3 tools/neighbors.py
# Optional source downloads and offline atlas regeneration
python3 tools/surfaces.py
python3 tools/surfaces.py --trees
sh tools/game/tree-textures.sh
node tools/game/forest-bake.cjs
node tools/game/textures.mjs
node tools/game/layout.mjs
node tools/game/build.mjs
# Optional refresh of the six job-board images from the live renderer
node tools/game/portraits.cjs
node tools/game/build.mjs
node tools/game/play.mjs
node tools/game/contact-test.mjs
node tools/game/career-test.mjs
node tools/game/career-check.cjs
FAST=1 VEHICLE=excavator CONTRACT=bungalow node tools/game/drive-test.mjs
for site in house office tower; do
  FAST=1 VEHICLE=dozer CONTRACT=$site node tools/game/drive-test.mjs
done
node tools/game/block-test.mjs
node tools/game/street-check.cjs
node tools/game/site-test.mjs
node tools/game/impact-test.mjs
node tools/game/masonry-test.mjs
node tools/game/tree-test.mjs
RESTORE=1 node tools/game/tree-check.cjs
node tools/game/samples-check.cjs
node tools/game/impact-bench.mjs
node tools/game/impact-check.cjs
node tools/game/walk-check.cjs
node tools/game/grab-test.mjs
node tools/game/drive-test.mjs
FAST=1 node tools/game/grab-test.mjs
FAST=1 node tools/game/drive-test.mjs
SWITCH_AT_WALL=1 node tools/game/drive-test.mjs
FAST=1 VEHICLE=dozer node tools/game/drive-test.mjs
node tools/game/fleet-test.mjs
node tools/game/fleet-check.cjs
node tools/game/timing-test.cjs
node tools/game/check.cjs
node tools/game/quality-test.cjs
node tools/game/bench.cjs
```

The layout test checks building clearance, driveways, curb openings, parked cars and tree bounds. The street check captures walking and survey views in /tmp/alder-*.jpg. The other tests cover joint limits, 60 seconds of idle stability, gripping and releasing debris, driving to completion, dropping a ball through the roof, switching to the dozer, then browser controls and checkpoint flow. The timing test checks four worker wake intervals, simulates repeated 61 ms impact steps in a test copy of the worker and verifies recovery and pause handling. The browser check uses /usr/bin/chromium and accepts a game URL as its first argument.

## Design review 03

Open [wall.html](wall.html) for the live Sculta wall test. See [the research report](fracture.pdf) for construction references, simulation stills and results. These files also work offline in a desktop browser with WebGL 2 and WebAssembly.

1. Choose **Stud**, then **Pull here**. Watch the lap ends and note the released count.
2. Use **Reset wall**. Switch to **Fast strike**, leave the target and intensity unchanged and strike. Compare the opening from the kitchen.
3. Reset, then choose **Cabinet rail**. This selects the kitchen camera and a 1.20× strike preset. Try quarter speed. Drag to orbit and scroll to zoom. A click chooses a point on the wall. The action button applies a load.
4. A cutaway hides geometry for inspection only. The pulse always starts outside. Reset clears accumulated damage. Each input runs up to six seconds of simulation, and **+1 tick** advances 1/60 s while paused.

Open [LOWLINE.html](LOWLINE.html) locally in a desktop browser. No web server or package installation is needed to read it. Select **Controls → Try the 3D controls** to start the WebGL 2 study. Select **Take mouse control** to operate. Press Esc to release the mouse. While inspecting, drag to orbit and scroll to zoom. The keyboard and on-screen keys work with or without mouse capture.

| Operation | PC input |
| --- | --- |
| Travel and steer | WASD |
| Swing and boom | Move horizontally to swing and vertically to lift or lower |
| Reach | Wheel forward or E to extend, wheel back or Q to retract |
| Bucket | Hold left to curl toward the yellow thumb, right to dump away from it |
| Thumb | Tap Space to toggle, or hold U / O to close / open incrementally |
| Fine motion | Hold Shift |
| Free look | Hold C or middle mouse to orbit, then scroll to zoom |
| Keyboard alternatives | Z / X swing, K / I lift and lower, J / L curl and dump |

Sensitivity and vertical inversion are adjustable before capture. Joint angles on screen are relative to the starting pose. The gap readout shows the angle between the thumb tips and bucket teeth. A shared pivot and travel limits prevent the two sets of teeth from passing through one another. Inputs clear when focus is lost. When browser capture is unavailable the mouse works within the viewport.

The **House** section shows a standalone 655-part Sculta living room and kitchen. The task list includes a stocked cupboard as the first test of support loss. Large furnishings and appliances are proposed score blockers. Loose crockery and chips are excluded.

- [Twelve-page PDF](LOWLINE.pdf) includes the default choices and source links.
- [Task list](LOWLINE-tasks.csv) includes priority, dependencies and acceptance criteria. The HTML board can save and export a separate updated copy.
- The **Review** panel prepares a short note to copy. Nothing is submitted or sent.
- The **Finish** slider uses five example heights in centimetres. The staged renders keep the proposed 0.90 m survey plane.

## Scope

This is a design proposal, original model set, pose preview and research harness. The wall study uses Rapier for detached pieces. Its input is an imposed game load, separate from the crawler. The outside views of the complete house remain staged. The separate play.html game integrates the excavator and the whole house. The cab, rams, rocker, hoses and track geometry require a production rig pass. The preview approximates the linkages and permits intersections. It does not implement traction, ground limits, collision, joystick input, hydraulic response, structural damage or the game loop.

## Wall study

All visible modeled parts come from Sculta. The lab uses the 1,890 watertight meshes in assets/bay.glb and their authored support map in assets/bay.json. The base and ground are included in the 335 groups. The 587 links represent grouped connections or dependencies. The part names and links are generated together in tools/bay.py. Collision proxies are boxes and glass hulls. The support graph is directed and uses tuned dimensionless thresholds, with no structural calibration. Flexible layers collide with the ground and slab only. The nail heads are visual detail. The browser uses Three.js materials and the offline stills use Cycles.

The response table in research/bay.mjs distinguishes withdrawal from shear or splitting by load preset. These labels are heuristic. Units are fixed until their last support goes. They receive approximate release impulses, then have rigid-body motion, damping and contact. The mugs become independent when the cupboard comes off. They do not shatter yet. The separate game adds bucket contacts and simplified gravity load sharing. A full gravity solver and flexible sheets remain future work.

The four stills in the report are offline renders of the recorded poses in research/poses.json. To inspect the complete outputs, see research/bay-results.json. A replay assertion compares the default strike with a repeat. Its findings apply only to this build and these inputs.

## Source layout

- `assets/` contains editable Sculta-Pipe and exported GLB pairs. Use `lot` with **one** of `ranch`, `breach` or `flat`. The last two are staged alternatives. The crawler and the interior cutaway are separate. The interior is authored at its own origin and is not installed in the exterior model. The base slab top is at Z = 0.204 m in Sculta. The proposed survey plane is Z = 1.104 m. GLB axes convert to Y up.
- `art/` contains the Cycles renders. All modeled geometry comes from Sculta. The Blender script supplies cameras, lighting, shader variation and shot placement.
- `board/` contains the template, styles, interactions and task definitions. The template is build input. Open the root HTML for the finished experience.
- `tools/` builds the review package, tests the interactive file and contains the pose viewer. The viewer uses the exported part names to identify hydraulic linkage groups. Update the index ranges in rig.js when changing model part order.
- `research/` contains the locked physics dependencies, benchmark and raw run. Milliseconds refer to the CPU time around a solver step. The first 512-body run per engine is warmup. Results are hardware and workload specific. Compare contact behavior and constraint stability before committing to a solver.

## Reproduce

Run from the project root. The original environment used Node 24.22.3, Sculta 0.4.6, Python 3.12, Blender 5.3 and Chromium. No asset downloads are required. The HTML embeds its images, model, fonts and JavaScript.

```sh
npm ci --prefix tools
npm ci --prefix research
node tools/build.mjs
node tools/check.cjs
node tools/test-controls.cjs
node tools/check-wall.cjs
node tools/report.cjs
```

The check regenerates the PDF and an all-open task CSV using Chromium. Set the CHROMIUM environment variable if the browser executable is outside /usr/bin/chromium. Keep edited task exports under another name.

To regenerate every model and shot, use this order to repeat the seeded variations. The render script selects OptiX when available.

```sh
python3 tools/model.py rig lot house clear
python3 tools/interior.py
python3 tools/bay.py
node research/run-bay.mjs
blender -b --factory-startup -t 8 --python-exit-code 1 -P tools/bay-render.py -- 1920 24
blender -b --factory-startup -t 8 --python-exit-code 1 -P tools/bay-render.py -- 1344 12 peel punch spill shatter
sh tools/shoot.sh 1920 20
node tools/build.mjs
node tools/check.cjs
node tools/test-controls.cjs
node tools/check-wall.cjs
node tools/report.cjs
```

To repeat the CPU experiment separately and preserve the original run, use the following commands.

```sh
npm ci --prefix research
node research/bench.mjs > research/repeat.json
```

The board displays the original results.json. If publishing a rerun, update the narrative figures and hardware identification alongside the data file. The printed and interactive board link directly to driving, construction, destruction and engine references.
