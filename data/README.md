# DIGI-CAT research data

This folder stores data schemas, provenance records, and user-authorized research inputs. Large external datasets are not copied into this repository by default.

## External research sources

See [external-datasets.json](./external-datasets.json) for machine-readable source metadata, content descriptions, license notes, and review status.

Recommended order:

1. **Domestic Cat Ethogram** — start with the published behavior vocabulary and observation protocol. It is a reference for consistent labels, not a raw video training set. Cite the paper and check supplementary-file terms separately.
2. **CRCD** — use a small authorized subset of pose/action annotations when access and license terms permit. Do not download the entire archive or redistribute its videos/derived materials without rights-holder permission.
3. **CatCam** — useful for visual-scene research from a cat-worn camera perspective; its record says academic use only. Do not assume commercial or redistribution rights.
4. **Feline Environmental Variables Data** — inspect the actual table and study methodology before using any variable as a model input.

## Important scientific boundary

A behavior label such as eating, resting, or playing does not directly measure hunger, fatigue, emotion, intention, or neural activity. Those internal variables must remain unknown unless independently measured and documented. Keep source, license, annotation protocol, and train/test split with every imported dataset.

## Sütlaç individual profile

The file \`cats/sutlac.profile.json\` reserves a profile for Sütlaç as an individual digital cat in DIGI-CAT. Only the name and species are currently known in this project context. Appearance, age, sex, preferences, and behavior are intentionally left blank until reliable information or user-provided media is available. The profile is not a claim that Sütlaç's brain has been measured or copied.

## Existing observation format

\`behavior-observations-template.csv\` is the normalized DIGI-CAT evaluation format. It requires independently measured/annotated input features and source metadata. Do not fill unknown values with guesses. The current CRCD adapter maps only a limited subset of action labels and still requires separately measured model inputs.
