# GLB rig preflight check

Run this before adding a downloaded model to the DIGI-CAT asset folder:

```bash
python tools/validate_cat_glb.py path/to/model.glb
```

The report checks the GLB 2.0 container, the presence of a skinned mesh, skin joint references, and embedded animation clips. Exit codes:

- `0`: a structurally usable skinned rig was found.
- `1`: the file/container is invalid or unreadable.
- `2`: the file is valid GLB, but no usable skinned rig was found.

For machine-readable output, add `--json`.

**Important:** this is an asset-structure check, not an animal classifier. It cannot prove that a model depicts a cat, has correct feline anatomy, has good skin weights, or deforms correctly in Unity. Always inspect the model visually and test the rig in Unity before marking it approved.
