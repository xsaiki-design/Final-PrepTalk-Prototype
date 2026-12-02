# PrepTalk avatar

The in-app avatar is a 3D figure modelled and rigged in Blender, then recoloured, dressed, posed and rendered with three.js.

- `reference.png`: the target character sheet. It is the source of truth for shape, proportions, material and lighting.
- `current.png`: the previous avatar, for comparison.
- `render.png`: the latest render of the same 8 views.
- `compare.png`: the reference (top) above the latest render (bottom).

## How it's built

| Step | Where |
|---|---|
| Model and rig (Blender, Python) | `tools/avatar/build_avatar.py` writes `src/app/avatar/avatar.glb` |
| Load, recolour, outfits, hats, face, poses, lighting | `src/app/avatar/avatar3d.js` |
| Face drawing (eyes, brows, mouth, blush) | `src/app/avatar/face2d.js` |
| Options, colours, unlock costs | `src/app/avatar/catalog.js` |
| Visual check of 8 views next to the reference | `dev/avatar-sheet.html` (add `?compare`) |
| Every hat, outfit and face option | `mockups/avatar-3d-gallery.html` |

The model is generated from numbers in the script. Change the script and rebuild; never hand-edit the `.glb`.

```bash
pip install bpy            # Blender as a Python module (bpy 5.3 needs Python 3.13)
python tools/avatar/build_avatar.py
npx @gltf-transform/cli@4.1.1 meshopt src/app/avatar/avatar.glb src/app/avatar/avatar.glb   # compress (or: npm run avatar:build)
```

Then run `npm run dev` and open `/dev/avatar-sheet.html?compare` to check the result against the reference.

### Model

- Units: total height 2.0, origin at the floor centre. Measured from the reference front view (about 220 px per unit).
- Head: a soft bun (superellipsoid), 1.30 wide, 1.02 tall, 1.15 deep. It is widest just below its middle, with a domed top and a narrower, rounded bottom resting on the collar.
- Face: a decal shell over the front of the head with UVs projected from the front. It is painted at runtime from a canvas, so expressions and blinks swap instantly.
- Named materials: `skin`, `shirt`, `trousers`, `shoeUpper`, `shoeSole`, `face`.
- Arms and mittens are one seamless shape (Blender metaballs), so the thumb blends into the palm with no wrist joint. Sleeves continue the shoulder line, and each trouser leg is a single tube with a soft turned-up hem and a front crease. Sneaker soles have tread.
- Outfits are modelled in the same script as `outfit_<id>_*` meshes (hoodie, blazer, Santa suit, wizard robe; long sleeves come from `sleeveLong`). They are hidden by default, and the app shows the chosen set and hides the base pieces it covers. Each outfit stays at or under about 40,000 triangles. Check them with `/dev/avatar-outfits.html`.
- Faces: 18 eye styles, 18 mouths and 6 eyebrow styles, drawn in `face2d.js`. Cheeks and face extras were removed. The editor's tabs are Eyes (with eyebrows, glasses and head colour), Hair (with facial hair), Smiles, Outfits and Hats; eyes, eyebrows and smiles show on their own, and hair on a blank head.
- Fitted hats: the beanie, cap, bucket hat, top hat and wizard hat are built at runtime by casting rays at the head mesh and laying the fabric a set distance above it, so the head never pokes through. Check every hat from four angles with `/dev/avatar-hats.html`.
- Glasses (9 styles: outlines turned into rims, with tinted lenses) and facial hair (moustache, handlebar, goatee, full beard, Santa beard) are built in `avatar3d.js` on the head surface. Stubble and makeup are painted into the face texture.
- Rig: `root > hips > spine > head`, `spine > shoulder.L/R > hand.L/R`, `hips > thigh.L/R > shin.L/R > foot.L/R`. Meshes are bone-parented, so each part moves rigidly like a vinyl toy. At load time the bones become axis-aligned pivots, so poses are simple rotations. Raised arms lift and stretch slightly, toy-style.
- Each look renders about 35,000 to 41,000 triangles. The `.glb` holds every item; meshopt compression brings it to about 1.9 MB (1.2 MB gzipped). It loads lazily after the first paint.

### Rendering

- ACES Filmic tone mapping and sRGB output, with `RoomEnvironment` through PMREM for soft reflections.
- A warm key light from the upper front left (VSM soft shadows), a hemisphere fill and a rim light from behind right.
- A blurred depth contact shadow under the feet, and GTAO ambient occlusion on the editor stage and the dev sheet.
- Procedural normal maps: soft noise on the skin (clay) and a fine weave on the fabric.
- Poses (`idle`, `cheer`, `wave`, `sit`, `step`) are data in `POSES`, each with a matching expression. Motion marks are drawn as sprites.
- Editor stage: drag to spin (horizontal only), breathing, random blinks, a hop with squash on each change, and a spring tween between poses. It is throttled to about 30 fps, and shadows refresh only while something moves. With `prefers-reduced-motion`, only the blinks remain.
- Clean edges: the ambient occlusion pass renders into a 4x multisampled target, the stage uses the full device pixel ratio (up to 2), the face texture is 2048 px, and still images render at twice their size and are scaled down.
- Small avatars (profile, tab icon, voice lines, option thumbnails) are cached PNG snapshots. They render one per frame, so screens never stall.

## Remaining differences from the reference

- In the cheer pose, the stretched sleeves cover a little more of the raised arms than in the reference.
- Shirt fabric folds are softer and fewer than the reference's.
