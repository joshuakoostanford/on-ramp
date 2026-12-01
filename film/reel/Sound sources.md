# After Eleven

Sound edit for the On-Ramp classroom film. The 58-second stereo programme follows Maya, an example student, from the end of her shift to a working late-night study-group finder. The second half follows the people who can carry the work on. Cue positions are editorial targets for the redesigned screens.

## Music

“Carbon Copy,” the original On-Ramp score, supplies the clarinet, horn, strings, bass and percussion. This edit reprises Maya’s reed phrase across the opening rest, adds a spiccato cello pickup and brings the later strings in underneath it. The cello notes come from the same Versilian Studios / Ivy Audio VS Chamber Orchestra 2 Community Edition recordings used by the music editor. Sam Gossner, Simon Dalzell and sample editor Elan Hickler are credited in the supplied instrument ledger. Source samples are CC0. [VSCO 2 CE](https://versilian-studios.com/vsco-community/) · [Versioned source license](https://github.com/sgossner/VSCO-2-CE/blob/6dd651d55dde97fd4028699be9d4481f26917891/LICENSE)

“Floating Cities” by Kevin MacLeod, incompetech.com, ISRC USUAN1600018. Licensed under Creative Commons Attribution 4.0. The music editor excerpted, transposed and filtered the recording. This edit prelaps and filters the excerpt and mixes it with the chamber arrangement. Retain this credit and both links with the film, audio-only releases and the isolated electronic stem. [Source](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600018) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Sound recordings

| Recording | Use and treatment | Source and terms |
| --- | --- | --- |
| “mab-bigboard-stereo.wav” by mab | Philadelphia 30th Street Station split-flap board. Excerpt 1.34–2.82 seconds of the public HQ MP3 preview. Band-pass, fades, stereo reflections and detent overlay. The clock and station cues both use this excerpt. Retain title, author, changes and links on separate distribution. | [Recording](https://freesound.org/people/mab/sounds/23017/) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| “Old calculator, ticket #1” by Joseph SARDIN, BigSoundBank.com | Olivetti Logos 49 printer, captured with a Sennheiser ME66 and Sound Devices MixPre-3. The ticket feed and prototype build use the 48 kHz/24-bit mono BWF, band-passed and layered with paper or a detent. | [Recording](https://bigsoundbank.com/old-calculator-ticket-1-s3264.html) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| “Sound Atmosphere in a House” by Joseph SARDIN, BigSoundBank.com | Stereo interior room tone from Neumann KM184 microphones. Excerpt 8–66 seconds, filtered and level-ridden through the opening and return to the room. Illustrative ambience. | [Recording](https://bigsoundbank.com/sound-atmosphere-in-a-house-s2458.html) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Mechanical button by qubodup | Cropped press, pitched variants and reflected tails from the supplied decoded WAV. | [Recording](https://opengameart.org/content/7-mechanical-clicks-and-buzzes) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Book page flip by StarNinjas | Edited paper movement and catches from the supplied Vorbis-to-PCM derivative. | [Recording](https://opengameart.org/content/10-book-page-flips) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| “Paper Sketchbook Page Flips 1” by Ashe Kirk / Owlish Media (OwlStorm) | Card slip and page-turn elements from the Carbon Copy one-shots. Cropped, tuned and mixed with recorded paper. | [Recording](https://freesound.org/people/OwlStorm/sounds/320148/) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| “Hole Punch.wav” by sophiehall3535 | RØDE NT1-A punch recording, used in the supplied transfer strike and final mark. | [Recording](https://freesound.org/people/sophiehall3535/sounds/248034/) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| “impactMetal_heavy_000” by Kenney | Low-passed layer in the supplied transfer strike and final mark. | [Impact Sounds](https://kenney.nl/assets/impact-sounds) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

The workspace and station in these recordings serve as illustrative sound design. The supplied Foothill and Menlo photographs have separate classroom-use clearance. The picture editor will carry their documentary credits and release limits with the film.

## Editing and rebuild

The five stereo PCM stems start at sample zero and sum at unity to the 24-bit master. Each contains 2,784,000 samples per channel at 48 kHz. The effects are also supplied as twelve separate stereo WAVs. “Edit/Effect placements.csv” gives clip starts, clip gains and story anchors. Its gains are premaster. Apply the common master gain in “Edit/Master readings.json” to reproduce the printed effects stem. The REAPER session includes individually placed effects, the other four stems and story markers.

The archive contains source media under “Sources,” the mixer under “Rebuild,” and the music editor’s full sample provenance under “Credits.” With FFmpeg, Python 3, NumPy and SciPy installed, run the following command from the unzipped archive root.

```sh
python3 Rebuild/sound.py --inputs Sources --output Reprint
```

The input filenames ending in .mp3 refer to the HQ preview supplied by Freesound. The original Olivetti and interior recordings are preserved in the source archive as WAVs. All supplied third-party sound material retains its original license.
