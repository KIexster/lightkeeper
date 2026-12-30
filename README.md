# Project Lightkeeper website

Static English-language website for presentation, installation, release downloads and news.

## Local preview

From this folder, run:

    py -3.14 -m http.server 47880 --bind 127.0.0.1

Open http://127.0.0.1:47880.

## Publishing

[Visit Lightkeeper](https://kiexster.github.io/lightkeeper/)

GitHub Pages publishes the root of the main branch. Keep all site assets relative to the project URL.

## Releases and news

app.js reads the public GitHub releases API for
KIexster/Project-Lightkeeper. It displays stable published releases only.
Download links open the corresponding GitHub release page so visitors can
select an appropriate published artifact. Links and titles are validated
and rendered as text, not HTML from the API.

If GitHub is unavailable or rate limited, the static release links remain
usable. Update the fallback version and news entries in index.html when
publishing a new version of the site. Current fallback releases were
verified as v0.1.1 and v0.1.0.

## Assets and typography

The mark and banner lettering are from the Project Lightkeeper repository.
The layout uses a pointer-responsive electric blue dithered smoke canvas that slows under reduced motion and supports keyboard pause.
Barlow and IBM Plex Mono load from Google Fonts with system fallbacks.
The project information and installation steps follow the repository README,
docs/launcher.md and docs/release.md.

## Verification

The page was checked in a desktop browser and a 390-pixel mobile viewport.
The landing page links to Discord, GitHub and downloads, installation panels expand,
there is no mobile horizontal overflow, and the release link updates from
the public API.

The emblem stays still while the background responds to the pointer. Click it or press Enter or Space while focused to send three waves through the field. Scroll down for project details.
