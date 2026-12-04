# Water polo player – Claude Code / Three.js package (v12)

## Files
| File | Use | Triangles | Clips | Size |
|---|---|---|---|---|
| player_pool_replay.glb | Close-ups, replays, celebrations | 10890 | 35 | 5.1 MB |
| player_pool_game.glb | Wide in-game view (all players in the pool) | 7546 | 35 | 4.9 MB |
| player_pool_celebrations_anim.glb | tread_water + 9 celebration/goalie clips only | 10890 | 10 | 3.8 MB |
| team_color_mask.png | UV mask: white = cap and briefs (tintable) | | | |
| manifest.json | Clip names and durations, morph names, checksums | | | |

Both models share the same 52-bone skeleton (bone names without a `mixamorig` prefix), the same 18 face morph targets and the same clip names, so one code path drives both. Swap meshes by distance (e.g. replay model when the camera is closer than ~6 m).

## Loading
```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
const gltf = await new GLTFLoader().loadAsync('player_pool_game.glb');
const player = SkeletonUtils.clone(gltf.scene);          // one clone per roster player
const mixer = new THREE.AnimationMixer(player);
const clip = THREE.AnimationClip.findByName(gltf.animations, 'tread_water');
mixer.clipAction(clip).play();
```
Use `SkeletonUtils.clone` (not `scene.clone`) so each player gets its own skeleton. All clips start and end close to the tread_water pose; crossfade with `action.crossFadeTo(next, 0.25, true)`.

## Face (morph targets)
All 18 morph weights load at 0 (neutral, mouth closed). Names: bocca_aperta, labbro_su, bocca_larga, sorriso_d, sorriso_s, bocca_giu, labbra_strette, mento_su, sopracciglia_giu, sopracciglia_aggrottate, sopracciglia_su, sopracciglia_su_interno, occhi_stretti, occhi_spalancati, occhio_chiuso_d, occhio_chiuso_s, guance_su, naso_arricciato.
The face uses `bocca_aperta` (mouth open; teeth and mouth interior follow it), `sorriso_d`/`sorriso_s` (smile right/left), `sopracciglia_aggrottate` (angry brows), `occhio_chiuso_d`/`occhio_chiuso_s` (winks), etc.
Many clips animate these morphs (shots: focus → effort shout; celebrations: grin/roar). While a clip plays, its face tracks overwrite values you set in code. To drive the face yourself, strip them per clip:
```js
clip.tracks = clip.tracks.filter(t => !t.name.includes('morphTargetInfluences'));
```
Keep `bocca_aperta` at or below ~0.75 for close-ups; the mouth corners get jagged at 1.0.

## Team colors and roster variation
- Cap and briefs are neutral white in the base texture. Use `team_color_mask.png` (same UV layout as the body texture) in `material.onBeforeCompile` to multiply the masked area by a team color, or bake per-team textures at load time.
- Hands use the same skin tone via per-vertex color (COLOR_0); keep `vertexColors` enabled on the hand materials if you replace materials.
- Body scaling: scale bones (e.g. `spine`, `spine1`, `leftUpLeg`/`rightUpLeg`) for height/build. Moderate values (0.9–1.15) were tested on earlier rigs without tearing.
- Teeth have their own material (`denti`), mouth interior `bocca_interno`.

## Clips (35)
- `back_sit_counter` – 1.62 s
- `block_defend` – 1.62 s
- `celebrate` – 1.62 s
- `celebrate_bolt_to_di_world` – 3.33 s
- `celebrate_charge_up_fist_pump` – 3.00 s
- `celebrate_double_fist_pump` – 3.02 s
- `celebrate_fist_pump_overhead` – 3.36 s
- `celebrate_point_assist` – 3.36 s
- `celebrate_water_slap` – 3.02 s
- `fake_back_to_front_tight_fast` – 0.71 s
- `fake_back_to_front_tight_slow` – 1.50 s
- `fake_back_to_front_wide_fast` – 0.71 s
- `fake_back_to_front_wide_slow` – 1.50 s
- `fake_front_to_back_tight_fast` – 0.71 s
- `fake_front_to_back_tight_slow` – 1.50 s
- `fake_front_to_back_wide_fast` – 0.71 s
- `fake_front_to_back_wide_slow` – 1.50 s
- `fake_left_to_right_tight_fast` – 0.71 s
- `fake_left_to_right_tight_slow` – 1.50 s
- `fake_left_to_right_wide_fast` – 0.71 s
- `fake_left_to_right_wide_slow` – 1.50 s
- `fake_right_to_left_tight_fast` – 0.71 s
- `fake_right_to_left_tight_slow` – 1.50 s
- `fake_right_to_left_wide_fast` – 0.71 s
- `fake_right_to_left_wide_slow` – 1.50 s
- `goalie_save_arms_wide` – 3.02 s
- `goalie_save_fist_roar` – 3.02 s
- `shot_bounce` – 1.21 s
- `shot_colonnello` – 1.42 s
- `shot_flat_drive` – 2.62 s
- `shot_lob` – 1.42 s
- `swim_head_up` – 1.12 s
- `tread_water` – 2.50 s
- `wrestle_boa_attack` – 2.42 s
- `wrestle_boa_defend` – 2.42 s

## Changes in v12
- Resting/open hands: fingers almost straight with a light even curl and slight spread (matched to the user's open-hand reference); thumb opened outward ~24° away from the index finger on open hands. Fists and grips unchanged.
- Unused animation data removed from all files (smaller downloads).

## Known limitations
- Only `shot_flat_drive` is motion-captured (Plask). The other clips are hand-keyed and stiffer than mocap.
- Faint faceted shading lines can show on the forearm/back of the hand in extreme close-ups; a very faint line can show at the wrist at some angles.
- Validation was done with still renders in Blender; test playback in your own Three.js scene.
- Bench player is not included in this package.

Hand assets derive from MakeHuman (CC0 1.0).
