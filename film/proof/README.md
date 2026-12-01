# Motion proof (classroom review only)

Ten-second 1080p60 proof. Not a film cut and not part of the product build.

- index.html, proof.js: every visual is a function of time. The NightShift page is the real generated site in an iframe; the shift field and Join button are driven through their own DOM events.
- render.cjs: steps the page offline, eight sub-frames per frame across a 180 degree shutter, piped to FFmpeg.
- sound.py: synthesized bed and accents plus the supplied punch, detent, page, card, feed and split-flap recordings (credits as in film/reel).

Stage assets under .shots/proof/stage/m (press art, studio tickets, NightShift export, fonts, wordmark), serve that folder on port 8377, then:

    node film/proof/render.cjs picture.mp4 60 8
    python3 film/proof/sound.py .shots/reel sound-raw.wav

Timing references studied (nothing copied): Grok Bot 1.0 film 0:08.97-0:10.03 type punch; Grok Imagine API film 0:00-0:08 and 0:14-0:17.
