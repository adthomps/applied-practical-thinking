# Trips

Each folder here is one trip exported from APT Media Manager with **Share this trip**. It becomes a page at
`/about/visual-gallery/trips/<folder name>` and a card on the Visual Gallery Maps tab.

An export of several trips (a folder with `map.json` and one folder per trip) can be copied here too. Each trip in it
gets its own page; the export's own title and story are not used yet.

To add a trip, copy the whole exported folder here and commit it. To remove one, delete its folder.

**This repository is public and keeps old versions.** A trip deleted later can still be found in its history, so check
the route, photos and captions before you commit.

`scripts/build-trips.cjs` checks every trip during the build and stops the build, naming the file, when:

- `trip.json` is not a version 1 `apt-trip` file
- the folder name has anything other than lower-case letters, digits and hyphens
- two trips have the same folder name
- a listed photo or video is missing, or is larger than the 25 MiB that Cloudflare Pages accepts
- a photo or video still holds camera details, such as where it was taken

Only `trip.json` and the files it lists are published. The export's stand-alone page (`index.html` and its scripts)
is not needed here and is left out.
